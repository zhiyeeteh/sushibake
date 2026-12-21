import UniformTypeIdentifiers
import ServiceManagement
import SwiftUI

struct SettingsView: View {
    @ObservedObject var store: Store
    @State private var opensAtLogin = SMAppService.mainApp.status == .enabled
    @State private var newHabit = ""
    private var en: Bool { store.english }

    var body: some View {
        Form {
            Section {
                Picker("Language / 语言", selection: $store.english) {
                    Text("中文").tag(false)
                    Text("English").tag(true)
                }
                .pickerStyle(.segmented)
                Toggle(en ? "Open at login" : "登录时打开", isOn: Binding(get: { opensAtLogin }, set: setLogin))
            }
            Section(en ? "Show in" : "显示位置") {
                // One of the two always stays on, so the cards can't vanish completely.
                Toggle(en ? "Notch (hover to open)" : "刘海（鼠标移上去展开）", isOn: $store.showNotch)
                    .disabled(store.showNotch && !store.showDesktop)
                Toggle(en ? "Desktop" : "桌面", isOn: $store.showDesktop)
                    .disabled(store.showDesktop && !store.showNotch)
            }
            Section(en ? "Size" : "大小") {
                sizePicker(en ? "Habit tracker" : "打卡", $store.habitScale)
                sizePicker(en ? "To-do list" : "今日待办", $store.todoScale)
            }
            Section(en ? "Look" : "外观") {
                LabeledContent(en ? "Font" : "字体") { FontPickerButton(store: store) }
                LabeledContent(en ? "Orb shimmer" : "光泽") {
                    HStack {
                        Slider(value: $store.shimmer, in: 0...3)
                        HStack(spacing: 4) {
                            ForEach(Store.colors.prefix(3), id: \.self) { Orb(color: $0, size: 16) }
                        }
                    }
                }
                .help(en ? "Left: one plain color. Right: a full rainbow." : "左：纯色。右：彩虹色。")
            }
            Section(en ? "Data" : "数据") {
                LabeledContent(en ? "Habit history" : "打卡记录") {
                    Button(en ? "Export CSV…" : "导出 CSV…", action: exportCSV)
                }
            }
            Section(en ? "Habits" : "打卡项目") {
                ForEach(store.data.habits) { HabitRow(store: store, habit: $0) }
                HStack {
                    TextField(en ? "New habit" : "新项目", text: $newHabit,
                              prompt: Text(en ? "New habit" : "新项目"))
                        .labelsHidden()
                        .onSubmit(add)
                    Button(en ? "Add" : "添加", action: add).disabled(trimmed.isEmpty)
                }
            }
        }
        .formStyle(.grouped)
        .storeStyle(store)
    }

    private var trimmed: String { newHabit.trimmingCharacters(in: .whitespacesAndNewlines) }

    private func add() {
        guard !trimmed.isEmpty else { return }
        store.addHabit(trimmed)
        newHabit = ""
    }

    private func sizePicker(_ label: String, _ value: Binding<Double>) -> some View {
        Picker(label, selection: value) {
            Text(en ? "Small" : "小").tag(1.0)
            Text(en ? "Medium" : "中").tag(1.25)
            Text(en ? "Large" : "大").tag(1.5)
            Text(en ? "Extra large" : "特大").tag(2.0)
        }
        .pickerStyle(.segmented)
    }

    private func exportCSV() {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = "DeskCheckin habits \(store.todayKey).csv"
        panel.allowedContentTypes = [.commaSeparatedText]
        panel.canCreateDirectories = true
        NSApp.activate(ignoringOtherApps: true)
        guard panel.runModal() == .OK, let url = panel.url else { return }
        do { try store.habitsCSV().write(to: url, atomically: true, encoding: .utf8) }
        catch { NSAlert(error: error).runModal() }
    }

    private func setLogin(_ on: Bool) {
        do {
            if on { try SMAppService.mainApp.register() } else { try SMAppService.mainApp.unregister() }
        } catch { NSAlert(error: error).runModal() }
        opensAtLogin = SMAppService.mainApp.status == .enabled
    }
}

private struct HabitRow: View {
    @ObservedObject var store: Store
    let habit: Habit
    @State private var name = ""
    @FocusState private var focused: Bool
    private var en: Bool { store.english }

    var body: some View {
        HStack(spacing: 8) {
            Menu {
                ForEach(Store.colors, id: \.self) { c in
                    Button((c == habit.color ? "✓ " : "") + colorName(c, english: en)) {
                        store.updateHabit(habit.id) { $0.color = c }
                    }
                }
            } label: {
                Orb(color: habit.color, size: 14)
            }
            .menuStyle(.button).buttonStyle(.plain).fixedSize()
            .accessibilityLabel(en ? "Color" : "颜色")

            // Any hue at all; the orb keeps its own brightness and shimmer.
            ColorPicker(en ? "Custom color" : "自定义颜色", selection: Binding(
                get: { Color(hue: orbHue(habit.color), saturation: 0.75, brightness: 1) },
                set: { picked in
                    guard let rgb = NSColor(picked).usingColorSpace(.deviceRGB) else { return }
                    store.updateHabit(habit.id) { $0.color = String(format: "hue:%.3f", rgb.hueComponent) }
                }), supportsOpacity: false)
                .labelsHidden()
                .help(en ? "Pick any color" : "选择任意颜色")

            TextField(en ? "Name" : "名称", text: $name)
                .labelsHidden()
                .focused($focused)
                .onAppear { name = habit.name }
                .onChange(of: name) {
                    let new = name.trimmingCharacters(in: .whitespacesAndNewlines)
                    if !new.isEmpty && new != habit.name { store.updateHabit(habit.id) { $0.name = new } }
                }
                .onChange(of: habit.name) { if !focused { name = habit.name } }
                .onChange(of: focused) { if !focused { name = habit.name } }   // an emptied box gets its name back

            button("chevron.up", en ? "Move up" : "上移") { store.moveHabit(habit.id, by: -1) }
                .disabled(store.data.habits.first?.id == habit.id)
            button("chevron.down", en ? "Move down" : "下移") { store.moveHabit(habit.id, by: 1) }
                .disabled(store.data.habits.last?.id == habit.id)
            button("trash", en ? "Delete" : "删除") { confirmDelete(habit, in: store) }
        }
    }

    private func button(_ icon: String, _ label: String, _ action: @escaping () -> Void) -> some View {
        Button(action: action) { Image(systemName: icon).frame(width: 18, height: 18).contentShape(Rectangle()) }
            .buttonStyle(.borderless).help(label).accessibilityLabel(label)
    }
}

/// Shows the current font in itself; click for a searchable list of every font on this Mac.
private struct FontPickerButton: View {
    @ObservedObject var store: Store
    @State private var open = false
    var body: some View {
        Button { open = true } label: {
            HStack(spacing: 6) {
                Text(fontName(store.fontStyle, english: store.english))
                    .font(Font(nsFont(store.fontStyle, size: 13, weight: .regular) as CTFont))
                Image(systemName: "chevron.up.chevron.down").font(.system(size: 9, weight: .semibold)).opacity(0.6)
            }
        }
        .popover(isPresented: $open, arrowEdge: .trailing) { FontList(store: store) }
    }
}

private struct FontList: View {
    @ObservedObject var store: Store
    @State private var search = ""
    private static let families = NSFontManager.shared.availableFontFamilies
        .filter { !$0.hasPrefix(".") }   // hidden system faces
    private var en: Bool { store.english }

    private var matches: [String] {
        let q = search.trimmingCharacters(in: .whitespaces)
        guard !q.isEmpty else { return Self.families }
        return Self.families.filter {
            $0.localizedCaseInsensitiveContains(q)
                || NSFontManager.shared.localizedName(forFamily: $0, face: nil).localizedCaseInsensitiveContains(q)
        }
    }

    var body: some View {
        VStack(spacing: 0) {
            TextField(en ? "Search fonts" : "搜索字体", text: $search)
                .textFieldStyle(.roundedBorder)
                .padding(10)
            List {
                if search.isEmpty {
                    Section(en ? "System" : "系统") {
                        ForEach(Store.fontStyles, id: \.self) { row($0) }
                    }
                }
                Section(en ? "All fonts" : "所有字体") {
                    ForEach(matches, id: \.self) { row("family:" + $0) }
                }
            }
            .listStyle(.sidebar)
        }
        .frame(width: 300, height: 420)
    }

    private func row(_ style: String) -> some View {
        Button { store.fontStyle = style } label: {
            HStack {
                // Each name is drawn in its own font, with a bit of sample text after it.
                Text(fontName(style, english: en))
                    .font(Font(nsFont(style, size: 14, weight: .regular) as CTFont))
                Text(en ? "Habit 打卡" : "打卡 Habit")
                    .font(Font(nsFont(style, size: 12, weight: .regular) as CTFont))
                    .foregroundStyle(.secondary)
                Spacer()
                if store.fontStyle == style { Image(systemName: "checkmark").foregroundStyle(.tint) }
            }
            .lineLimit(1)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}
