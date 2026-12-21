import AppKit
import Combine
import SwiftUI

/// Where the camera cutout is. Screens without one get a same-sized spot at the top center.
struct NotchSpot: Equatable {
    var rect: NSRect
    var isReal: Bool

    init(_ screen: NSScreen) {
        let f = screen.frame
        if screen.safeAreaInsets.top > 0, let l = screen.auxiliaryTopLeftArea, let r = screen.auxiliaryTopRightArea {
            let height = screen.safeAreaInsets.top
            rect = NSRect(x: f.minX + l.width, y: f.maxY - height, width: f.width - l.width - r.width, height: height)
            isReal = true
        } else {
            let height = max(24, f.maxY - screen.visibleFrame.maxY)
            rect = NSRect(x: f.midX - 92, y: f.maxY - height, width: 184, height: height)
            isReal = false
        }
    }

    /// Without a cutout only the very top edge counts, so menus there stay usable.
    func isHit(_ p: NSPoint) -> Bool {
        p.x >= rect.minX && p.x <= rect.maxX && p.y >= (isReal ? rect.minY : rect.maxY - 3) && p.y <= rect.maxY + 1
    }
}

final class NotchModel: ObservableObject {
    @Published var isOpen = false
    @Published var spot = NSSize(width: 184, height: 32)
}

final class NotchPanel: NSPanel {
    override var canBecomeKey: Bool { true }
    // The default would push the panel down below the menu bar.
    override func constrainFrameRect(_ frame: NSRect, to screen: NSScreen?) -> NSRect { frame }
}

final class NotchController {
    let panel: NotchPanel
    let state = CardState()
    let model = NotchModel()
    var mouse: () -> NSPoint = { NSEvent.mouseLocation }

    private let store: Store
    private var spot: NotchSpot?
    private var monitors: [Any] = []
    private var pendingOpen: DispatchWorkItem?
    private var watch: Timer?
    private var lastInside = Date()
    private var closings = 0
    private var subscriptions: Set<AnyCancellable> = []

    init(store: Store) {
        self.store = store
        panel = NotchPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                           backing: .buffered, defer: false)
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.hidesOnDeactivate = false
        panel.level = NSWindow.Level(rawValue: NSWindow.Level.mainMenu.rawValue + 3)
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        let host = FirstClickHostingView(rootView: NotchView(store: store, state: state, model: model))
        host.sizingOptions = []
        host.safeAreaRegions = []
        panel.contentView = host

        // Lay the cards out once now, so the first opening doesn't stutter.
        if let screen = NSScreen.screens.first {
            spot = NotchSpot(screen)
            model.spot = spot!.rect.size
            place()
            host.layoutSubtreeIfNeeded()
            panel.displayIfNeeded()
        }

        // Watching pointer movement needs no special permission. Only its position is read.
        if let m = NSEvent.addGlobalMonitorForEvents(matching: .mouseMoved, handler: { [weak self] _ in self?.mouseMoved() }) {
            monitors.append(m)
        }
        if let m = NSEvent.addLocalMonitorForEvents(matching: .mouseMoved, handler: { [weak self] e in self?.mouseMoved(); return e }) {
            monitors.append(m)
        }

        store.objectWillChange.merge(with: state.objectWillChange).receive(on: DispatchQueue.main)
            .sink { [weak self] _ in
                guard let self else { return }
                if !self.store.showNotch { self.close() } else if self.model.isOpen { self.place() }
            }.store(in: &subscriptions)
    }

    private func hitSpot() -> NotchSpot? {
        let p = mouse()
        return NSScreen.screens.lazy.map(NotchSpot.init).first { $0.isHit(p) }
    }

    /// Opens after a short rest on the notch, so passing over it to a menu does nothing.
    func mouseMoved() {
        guard store.showNotch, !model.isOpen else { return }
        guard NSEvent.pressedMouseButtons == 0, hitSpot() != nil else {
            pendingOpen?.cancel(); pendingOpen = nil
            return
        }
        guard pendingOpen == nil else { return }
        let work = DispatchWorkItem { [weak self] in
            guard let self else { return }
            self.pendingOpen = nil
            if let spot = self.hitSpot() { self.open(at: spot) }
        }
        pendingOpen = work
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.15, execute: work)
    }

    private func open(at spot: NotchSpot) {
        self.spot = spot
        model.spot = spot.rect.size
        state.weekOffset = 0
        store.refreshDay()
        place()
        panel.orderFrontRegardless()
        lastInside = Date()
        // Let the closed shape reach the screen first, so the motion starts from the notch.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.02) { [weak self] in
            guard let self, self.watch != nil else { return }
            withAnimation(NotchMotion.open) { self.model.isOpen = true }
        }
        watch?.invalidate()
        let timer = Timer(timeInterval: 0.1, repeats: true) { [weak self] _ in self?.closeIfLeft() }
        RunLoop.main.add(timer, forMode: .common)
        watch = timer
    }

    /// The visible black area, without the spare room around it.
    private var visibleRect: NSRect {
        guard let spot else { return .zero }
        let size = NotchView.size(store, state, spot.rect.size)
        return NSRect(x: spot.rect.midX - size.width / 2, y: spot.rect.maxY - size.height,
                      width: size.width, height: size.height)
    }

    /// The window is larger than the black area so a springy overshoot isn't cut off. It never
    /// shrinks while open, which leaves the shape free to animate to a smaller size.
    private func place() {
        guard let spot else { return }
        var width = (visibleRect.width + 2 * NotchMotion.margin).rounded()
        var height = (visibleRect.height + NotchMotion.margin).rounded()
        if model.isOpen { width = max(width, panel.frame.width); height = max(height, panel.frame.height) }
        let frame = NSRect(x: (spot.rect.midX - width / 2).rounded(), y: spot.rect.maxY - height,
                           width: width, height: height)
        if panel.frame != frame { panel.setFrame(frame, display: true) }
    }

    private func closeIfLeft() {
        let menuIsOpen = RunLoop.current.currentMode == .eventTracking
        let typing = state.isTyping && panel.isKeyWindow
        let p = mouse(), area = visibleRect.insetBy(dx: -12, dy: -12)
        if menuIsOpen || typing || area.contains(p) { lastInside = Date() }
        else if Date().timeIntervalSince(lastInside) > 0.3 { close() }
    }

    func close() {
        pendingOpen?.cancel(); pendingOpen = nil
        guard watch != nil else { return }
        watch?.invalidate(); watch = nil
        withAnimation(NotchMotion.close) { model.isOpen = false }
        // The closing spring has fully settled by 0.7 s. Removing the window sooner would cut it short.
        closings += 1
        let closing = closings
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.7) { [weak self] in
            guard let self, self.watch == nil, self.closings == closing else { return }
            self.panel.orderOut(nil)
        }
    }
}

enum NotchMotion {
    static let margin: CGFloat = 40
    static var reduced: Bool { NSWorkspace.shared.accessibilityDisplayShouldReduceMotion }
    static var open: Animation { reduced ? .linear(duration: 0.01) : .spring(response: 0.42, dampingFraction: 0.78) }
    static var close: Animation { reduced ? .linear(duration: 0.01) : .spring(response: 0.36, dampingFraction: 1) }
    /// The cards appear just after the shape starts growing and fade before it shrinks.
    static func content(_ opening: Bool) -> Animation {
        if reduced { return .linear(duration: 0.01) }
        return opening ? .easeOut(duration: 0.24).delay(0.07) : .easeOut(duration: 0.13)
    }
}

/// Hangs from the top center. The upper corners flare outward into the screen edge.
struct NotchShape: Shape {
    var width: CGFloat
    var height: CGFloat
    var corner: CGFloat
    var flare: CGFloat

    var animatableData: AnimatablePair<AnimatablePair<CGFloat, CGFloat>, AnimatablePair<CGFloat, CGFloat>> {
        get { .init(.init(width, height), .init(corner, flare)) }
        set { (width, height, corner, flare) = (newValue.first.first, newValue.first.second, newValue.second.first, newValue.second.second) }
    }

    func path(in rect: CGRect) -> Path {
        let l = rect.midX - width / 2, r = rect.midX + width / 2, t = rect.minY, b = rect.minY + height
        let f = max(0, flare), c = max(0, min(corner, width / 2, height - f))
        var p = Path()
        p.move(to: CGPoint(x: l - f, y: t))
        p.addQuadCurve(to: CGPoint(x: l, y: t + f), control: CGPoint(x: l, y: t))
        p.addLine(to: CGPoint(x: l, y: b - c))
        p.addQuadCurve(to: CGPoint(x: l + c, y: b), control: CGPoint(x: l, y: b))
        p.addLine(to: CGPoint(x: r - c, y: b))
        p.addQuadCurve(to: CGPoint(x: r, y: b - c), control: CGPoint(x: r, y: b))
        p.addLine(to: CGPoint(x: r, y: t + f))
        p.addQuadCurve(to: CGPoint(x: r + f, y: t), control: CGPoint(x: r, y: t))
        p.closeSubpath()
        return p
    }
}

struct NotchView: View {
    @ObservedObject var store: Store
    @ObservedObject var state: CardState
    @ObservedObject var model: NotchModel

    static func size(_ store: Store, _ state: CardState, _ spot: NSSize) -> NSSize {
        let h = Layout.habitSize(store, state), t = Layout.todoSize(store, state)
        return NSSize(width: h.width + t.width + 25, height: spot.height + max(h.height, t.height) + 4)
    }

    var body: some View {
        let full = Self.size(store, state, model.spot)
        let habits = Layout.habitSize(store, state), todos = Layout.todoSize(store, state)
        let open = model.isOpen
        let shape = NotchShape(width: open ? full.width : model.spot.width,
                               height: open ? full.height : model.spot.height,
                               corner: open ? 30 : 10, flare: open ? 10 : 0)
        ZStack(alignment: .top) {
            Color.black
            HStack(alignment: .top, spacing: 8) {
                HabitWidget(store: store, state: state, bare: true).frame(width: habits.width, height: habits.height)
                Rectangle().fill(.white.opacity(0.14)).frame(width: 1).padding(.vertical, 16)
                TodoWidget(store: store, state: state, bare: true).frame(width: todos.width, height: todos.height)
            }
            .frame(width: full.width, height: full.height - model.spot.height, alignment: .top)
            .padding(.top, model.spot.height)
            .overlay(alignment: .topTrailing) {
                Button { store.openSettings() } label: {
                    Image(systemName: "gearshape.fill").font(.system(size: 15)).foregroundStyle(.white.opacity(0.9))
                        .frame(width: 32, height: 28).contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .help(store.english ? "Settings" : "设置")
                .accessibilityLabel(store.english ? "Settings" : "设置")
                .padding(.top, 8)
                // Centered over the + button: 4 at the panel edge, then 22 (scaled) to the middle of the +.
                .padding(.trailing, 4 + 22 * store.todoScale - 16)
            }
            .opacity(open ? 1 : 0)
            .blur(radius: open ? 0 : 6)
            .animation(NotchMotion.content(open), value: open)
            .scaleEffect(open ? 1 : 0.86, anchor: .top)
        }
        .clipShape(shape)
        .animation(NotchMotion.close, value: full)   // growing and shrinking as to-dos come and go
        .environment(\.colorScheme, .dark)
        .ignoresSafeArea()
    }
}
