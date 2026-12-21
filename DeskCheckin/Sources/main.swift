import AppKit
import Combine
import SwiftUI

/// Sits just above the desktop icons and below every normal window.
final class DesktopPanel: NSPanel {
    override var canBecomeKey: Bool { true }

    init<V: View>(name: String, view: V, size: NSSize, topLeft: NSPoint) {
        super.init(contentRect: NSRect(origin: .zero, size: size),
                   styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        title = name
        isOpaque = false
        backgroundColor = .clear
        hasShadow = false
        hidesOnDeactivate = false
        isMovableByWindowBackground = true
        level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopIconWindow)) + 1)
        collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
        let host = FirstClickHostingView(rootView: view)
        host.sizingOptions = []
        contentView = host

        setFrameTopLeftPoint(topLeft)
        setFrameUsingName(name)
        resize(to: size)
        // A saved position can be on a monitor that is no longer plugged in.
        if !NSScreen.screens.contains(where: { $0.visibleFrame.intersects(frame) }) {
            setFrameTopLeftPoint(topLeft)
        }
        setFrameAutosaveName(name)
    }

    /// Keeps the top edge still while the list grows or shrinks.
    func resize(to size: NSSize) {
        guard frame.size != size else { return }
        var new = NSRect(x: frame.minX, y: frame.maxY - size.height, width: size.width, height: size.height)
        // A card that got bigger near a screen edge moves back into view.
        if let area = screen?.visibleFrame, size.width > frame.width || size.height > frame.height {
            new.origin.x = max(area.minX, min(new.minX, area.maxX - new.width))
            new.origin.y = min(area.maxY - new.height, max(new.minY, area.minY))
        }
        setFrame(new, display: true)
    }
}

/// Lets the first click tick a circle instead of only focusing the panel.
final class FirstClickHostingView<V: View>: NSHostingView<V> {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    private var store: Store!
    private let desk = CardState()
    private var notch: NotchController!
    private var panels: [DesktopPanel] = []
    private var settingsWindow: NSWindow?
    private var subscriptions: Set<AnyCancellable> = []

    func applicationDidFinishLaunching(_ note: Notification) {
        let directory = ProcessInfo.processInfo.environment["DESKCHECKIN_DATA"].map { URL(fileURLWithPath: $0) }
            ?? FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
                .appendingPathComponent("DeskCheckin")
        let store = Store(directory: directory)
        self.store = store
        store.openSettings = { [weak self] in self?.showSettings() }
        installEditMenu()

        let screen = (NSScreen.screens.first ?? NSScreen.main!).visibleFrame
        let habitSize = Layout.habitSize(store, desk)
        let start = NSPoint(x: screen.minX + 16, y: screen.maxY - 16)
        let habits = DesktopPanel(name: "Habits", view: HabitWidget(store: store, state: desk), size: habitSize, topLeft: start)
        let todos = DesktopPanel(name: "Todos", view: TodoWidget(store: store, state: desk),
                                 size: Layout.todoSize(store, desk),
                                 topLeft: NSPoint(x: start.x, y: start.y - habitSize.height - 20))
        panels = [habits, todos]
        if store.showDesktop { panels.forEach { $0.orderFrontRegardless() } }
        notch = NotchController(store: store)

        store.objectWillChange.merge(with: desk.objectWillChange).receive(on: DispatchQueue.main).sink { [unowned self] _ in
            let before = habits.frame
            habits.resize(to: Layout.habitSize(store, desk))
            // If the to-do card is parked right under the habits, keep the gap between them.
            let gap = before.minY - todos.frame.maxY
            if habits.frame != before, (0...60).contains(gap),
               todos.frame.minX < before.maxX, todos.frame.maxX > before.minX {
                todos.setFrameOrigin(NSPoint(x: todos.frame.minX,
                                             y: todos.frame.minY + habits.frame.minY - before.minY))
            }
            todos.resize(to: Layout.todoSize(store, desk))
            for panel in self.panels where panel.isVisible != store.showDesktop {
                if store.showDesktop { panel.orderFrontRegardless() } else { panel.orderOut(nil) }
            }
            self.settingsWindow?.title = store.english ? "DeskCheckin Settings" : "DeskCheckin 设置"
        }.store(in: &subscriptions)

        NotificationCenter.default.publisher(for: .NSCalendarDayChanged)
            .merge(with: NSWorkspace.shared.notificationCenter.publisher(for: NSWorkspace.didWakeNotification))
            .receive(on: DispatchQueue.main)
            .sink { [unowned self] _ in
                let day = store.todayKey
                store.refreshDay()
                if store.todayKey != day { desk.weekOffset = 0 }
            }.store(in: &subscriptions)
    }

    /// Opening the app again while it is running brings up Settings.
    func applicationShouldHandleReopen(_ app: NSApplication, hasVisibleWindows: Bool) -> Bool {
        showSettings()
        return false
    }

    func showSettings() {
        notch.close()
        if settingsWindow == nil {
            let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 440, height: 680),
                                  styleMask: [.titled, .closable, .resizable], backing: .buffered, defer: false)
            window.isReleasedWhenClosed = false
            window.contentView = NSHostingView(rootView: SettingsView(store: store))
            window.contentMinSize = NSSize(width: 400, height: 420)
            window.setContentSize(NSSize(width: 440, height: 680))
            window.center()
            settingsWindow = window
        }
        settingsWindow?.title = store.english ? "DeskCheckin Settings" : "DeskCheckin 设置"
        NSApp.activate(ignoringOtherApps: true)
        settingsWindow?.makeKeyAndOrderFront(nil)
        settingsWindow?.orderFrontRegardless()
    }

    /// Without an Edit menu, Cmd-C, Cmd-V and Cmd-A do nothing in the text boxes.
    private func installEditMenu() {
        let edit = NSMenu(title: "Edit")
        edit.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
        edit.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        edit.addItem(withTitle: "Close Window", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        let item = NSMenuItem()
        item.submenu = edit
        let main = NSMenu()
        main.addItem(NSMenuItem())
        main.addItem(item)
        NSApp.mainMenu = main
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
