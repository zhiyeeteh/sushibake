import SwiftUI

enum Layout {
    static let maxNameWidth: CGFloat = 130

    private static func width(of name: String, _ s: Store) -> CGFloat {
        let font = nsFont(s.fontStyle, size: 12, weight: .semibold)
        return ceil((name as NSString).size(withAttributes: [.font: font]).width)
    }
    /// Wide enough for the longest habit name, up to 130 points. Longer names wrap instead.
    static func nameWidth(_ s: Store) -> CGFloat {
        let longest = s.data.habits.map { width(of: $0.name, s) }.max() ?? 0
        return min(maxNameWidth, max(58, longest + 4))
    }
    /// A name too long for one line gets a taller row with room for two.
    /// Past two lines it's cut off with "…" and shows in full on hover.
    static func rowHeight(_ habit: Habit, _ s: Store) -> CGFloat {
        width(of: habit.name, s) + 4 > maxNameWidth ? 40 : 28
    }
    static func habitSize(_ s: Store, _ c: CardState) -> NSSize {
        let rows = s.data.habits.reduce(0) { $0 + rowHeight($1, s) } + (c.addingHabit || s.data.habits.isEmpty ? 28 : 0)
        return scaled(286 + nameWidth(s), 76 + rows, s.habitScale)
    }
    /// Grows with the list up to 12 rows, then scrolls.
    static func todoSize(_ s: Store, _ c: CardState) -> NSSize {
        let rows = CGFloat(min(12, s.data.todos.count + (c.addingTodo ? 1 : 0)))
        return scaled(165, max(165, 52 + 21 * rows), s.todoScale)
    }
    private static func scaled(_ w: CGFloat, _ h: CGFloat, _ k: Double) -> NSSize {
        NSSize(width: (w * k).rounded(), height: (h * k).rounded())
    }
}

/// Font choice, as saved in Store.fontStyle: one of Store.fontStyles (the Mac's own font
/// in one of its four styles), or "family:<name>" for any installed font family.
func fontFamily(_ style: String) -> String? {
    style.hasPrefix("family:") ? String(style.dropFirst(7)) : nil
}

/// The font for a style at a size and weight. Card text and name-width measuring both use this,
/// so the habit column is always sized for the font it's drawn in.
func nsFont(_ style: String, size: CGFloat, weight: NSFont.Weight) -> NSFont {
    let base = NSFont.systemFont(ofSize: size, weight: weight)
    if let family = fontFamily(style) {
        // NSFontManager weighs 0–15: 5 is regular, 9 is bold. It picks the nearest face the family has.
        let w: Int = [NSFont.Weight.medium: 6, .semibold: 8, .bold: 9, .heavy: 11, .black: 12][weight] ?? 5
        return NSFontManager.shared.font(withFamily: family, traits: [], weight: w, size: size) ?? base
    }
    let design: NSFontDescriptor.SystemDesign? =
        ["rounded": .rounded, "serif": .serif, "mono": .monospaced][style]
    guard let design, let d = base.fontDescriptor.withDesign(design) else { return base }
    return NSFont(descriptor: d, size: size) ?? base
}

func cardFont(_ store: Store, _ size: CGFloat, _ weight: NSFont.Weight = .regular) -> Font {
    Font(nsFont(store.fontStyle, size: size, weight: weight) as CTFont)
}

func fontName(_ style: String, english: Bool) -> String {
    if let family = fontFamily(style) { return NSFontManager.shared.localizedName(forFamily: family, face: nil) }
    return english ? ["default": "System", "rounded": "System Rounded", "serif": "System Serif", "mono": "System Mono"][style] ?? style
                   : ["default": "系统", "rounded": "系统圆体", "serif": "系统衬线", "mono": "系统等宽"][style] ?? style
}

private struct OrbShimmerKey: EnvironmentKey { static let defaultValue = 1.0 }
extension EnvironmentValues {
    var orbShimmer: Double {
        get { self[OrbShimmerKey.self] }
        set { self[OrbShimmerKey.self] = newValue }
    }
}

extension View {
    /// The orb look picked in Settings.
    func storeStyle(_ store: Store) -> some View {
        environment(\.orbShimmer, store.shimmer)
    }
}

private let cardColor = Color(red: 0.115, green: 0.137, blue: 0.185)

/// Hue (0–1) of a habit color: one of Store.colors, or "hue:0.42" for a custom pick.
func orbHue(_ color: String) -> Double {
    if color.hasPrefix("hue:"), let h = Double(color.dropFirst(4)) { return h }
    return ["orange": 0.07, "blue": 0.60, "yellow": 0.135, "green": 0.36, "pink": 0.92, "purple": 0.75][color] ?? 0.07
}

/// A pearly ball that shifts through the colors next to the habit's own.
/// When the pointer moves onto it, it rolls once like a glass marble.
struct Orb: View {
    let color: String
    let size: CGFloat
    @Environment(\.orbShimmer) private var shimmer
    @State private var turns = 0.0   // goes up by 1 per hover

    var body: some View {
        MarbleFace(hue: orbHue(color), size: size, shimmer: shimmer, turn: turns)
            .frame(width: size, height: size)
            .background(PointerEnter {
                // Hovering again mid-roll lets the current roll finish instead of restarting it.
                withAnimation(.easeInOut(duration: 1.3)) { turns = turns.rounded(.down) + 1 }
            })
    }
}

/// Draws the marble turned `turn` times around its upright axis.
/// The color patches inside sit at fixed spots on the ball: as it turns they slide across the front,
/// narrow toward the edge and fade out round the back. The light reflection and rim stay still,
/// because the light in the room doesn't move. Animatable, so each frame is drawn from `turn`
/// directly, which keeps the motion smooth.
private struct MarbleFace: View, Animatable {
    let hue: Double
    let size: CGFloat
    let shimmer: Double
    var turn: Double
    var animatableData: Double {
        get { turn }
        set { turn = newValue }
    }

    private func tint(_ shift: Double, _ sat: Double, _ bright: Double = 1) -> Color {
        Color(hue: (hue + shift * shimmer + 2).truncatingRemainder(dividingBy: 1), saturation: sat, brightness: bright)
    }

    /// A color patch at a longitude (radians, 0 = facing you) and height (0 top, 1 bottom).
    private func patch(_ c: Color, longitude: Double, y: Double, radius: Double) -> some View {
        let a = longitude + turn * 2 * .pi
        let depth = cos(a)                                  // 1 front, -1 back
        let x = 0.5 + 0.5 * sin(a)
        return Circle()
            .fill(RadialGradient(colors: [c, c.opacity(0)], center: .center, startRadius: 0, endRadius: size * radius))
            .frame(width: size * radius * 2, height: size * radius * 2)
            .scaleEffect(x: 0.45 + 0.55 * max(depth, 0), y: 1)   // squeezed as it curves away
            .position(x: size * x, y: size * y)
            .opacity(min(1, max(0, depth * 2 + 0.35)))
    }

    var body: some View {
        ZStack {
            Circle().fill(LinearGradient(colors: [tint(0, 0.5), tint(0, 0.78, 0.97)], startPoint: .top, endPoint: .bottom))
            // At rest these two sit where the old orb's color pools were.
            patch(tint(0.16, 0.6), longitude: 0.93, y: 0.3, radius: 0.6)
            patch(tint(-0.17, 0.62), longitude: -0.64, y: 0.95, radius: 0.6)
            // Hidden round the back at rest; comes into view mid-roll.
            patch(tint(0.33, 0.55), longitude: .pi, y: 0.6, radius: 0.5)
            patch(tint(-0.33, 0.55), longitude: .pi * 0.6, y: 0.15, radius: 0.45)
            Circle().fill(RadialGradient(colors: [.white.opacity(0.95), .white.opacity(0)],
                                         center: UnitPoint(x: 0.32, y: 0.25), startRadius: 0, endRadius: size * 0.36))
            Circle().strokeBorder(LinearGradient(colors: [.white.opacity(0.7), .white.opacity(0.1)],
                                                 startPoint: .topLeading, endPoint: .bottomTrailing), lineWidth: size * 0.045)
        }
        .frame(width: size, height: size)
        .clipShape(Circle())
        .compositingGroup()
        .shadow(color: tint(0, 0.7).opacity(0.45), radius: size * 0.16)
    }
}

/// Calls back when the pointer moves onto the view, even while another app is in front
/// (SwiftUI's onHover can stay silent in these never-focused panels). Clicks pass through.
private struct PointerEnter: NSViewRepresentable {
    let entered: () -> Void
    final class Tracker: NSView {
        var entered: () -> Void = {}
        override func updateTrackingAreas() {
            super.updateTrackingAreas()
            trackingAreas.forEach(removeTrackingArea)
            addTrackingArea(NSTrackingArea(rect: .zero, options: [.mouseEnteredAndExited, .activeAlways, .inVisibleRect],
                                           owner: self))
        }
        override func mouseEntered(with event: NSEvent) { entered() }
        override func hitTest(_ point: NSPoint) -> NSView? { nil }
    }
    func makeNSView(context: Context) -> Tracker { let v = Tracker(); v.entered = entered; return v }
    func updateNSView(_ view: Tracker, context: Context) { view.entered = entered }
}

/// Reports the window a view lands in.
private struct WindowReader: NSViewRepresentable {
    let found: (NSWindow) -> Void
    final class Probe: NSView {
        var found: ((NSWindow) -> Void)?
        override func viewDidMoveToWindow() {
            guard let window else { return }
            DispatchQueue.main.async { [found] in found?(window) }
        }
    }
    func makeNSView(context: Context) -> Probe { let v = Probe(); v.found = found; return v }
    func updateNSView(_ view: Probe, context: Context) {}
}

/// Text box used for adding and renaming. Return saves, Esc cancels, clicking away saves.
struct InlineField: View {
    let initial: String
    let label: String
    var keepOpen = false
    let save: (String) -> Void
    let close: () -> Void

    @State private var text = ""
    @State private var finished = false
    @State private var window: NSWindow?
    @FocusState private var focused: Bool

    var body: some View {
        TextField(label, text: $text)
            .textFieldStyle(.plain)
            .focused($focused)
            .background(WindowReader { window = $0; $0.makeKey(); focused = true })
            .onAppear { text = initial }
            .onDisappear { if !finished && !trimmed.isEmpty { finished = true; save(trimmed) } }
            .onSubmit {
                if keepOpen && !trimmed.isEmpty {
                    save(trimmed); text = ""
                    DispatchQueue.main.async { focused = true }
                } else { finish() }
            }
            .onExitCommand { finished = true; close() }
            .onReceive(NotificationCenter.default.publisher(for: NSWindow.didResignKeyNotification)) { note in
                if let window, note.object as? NSWindow === window { finish() }
            }
    }

    private var trimmed: String { text.trimmingCharacters(in: .whitespacesAndNewlines) }

    private func finish() {
        guard !finished else { return }
        finished = true
        if !trimmed.isEmpty { save(trimmed) }
        close()
    }
}

struct CommonMenu: View {
    @ObservedObject var store: Store
    var body: some View {
        Button(store.english ? "Settings…" : "设置…") { store.openSettings() }
        Divider()
        Button(store.english ? "Quit" : "退出") { NSApp.terminate(nil) }
    }
}

struct Card<Content: View>: View {
    let scale: CGFloat
    var bare = false   // the notch panel draws its own black background
    @ViewBuilder let content: Content
    var body: some View {
        content
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .background(bare ? .clear : cardColor, in: RoundedRectangle(cornerRadius: 20 * scale, style: .continuous))
            .environment(\.colorScheme, .dark)
    }
}

func colorName(_ c: String, english: Bool) -> String {
    if c.hasPrefix("hue:") { return english ? "Custom" : "自定义" }
    if english { return c.capitalized }
    return ["orange": "橙色", "blue": "蓝色", "yellow": "黄色", "green": "绿色",
            "pink": "粉色", "purple": "紫色"][c] ?? c
}

func confirmDelete(_ habit: Habit, in store: Store) {
    let en = store.english
    let alert = NSAlert()
    alert.messageText = en ? "Delete “\(habit.name)”?" : "删除“\(habit.name)”？"
    alert.informativeText = en ? "Its whole check-in history goes too." : "它的所有打卡记录也会被删除。"
    alert.addButton(withTitle: en ? "Delete" : "删除").hasDestructiveAction = true
    alert.addButton(withTitle: en ? "Cancel" : "取消")
    NSApp.activate(ignoringOtherApps: true)
    if alert.runModal() == .alertFirstButtonReturn { store.deleteHabit(habit.id) }
}

struct HabitWidget: View {
    @ObservedObject var store: Store
    @ObservedObject var state: CardState
    var bare = false
    private var en: Bool { store.data.english }
    private var k: CGFloat { store.habitScale }
    private let names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

    var body: some View {
        let week = store.week(state.weekOffset)
        Card(scale: k, bare: bare) {
            VStack(spacing: 0) {
                header(week).frame(height: 24 * k).padding(.bottom, 6 * k)
                HStack(spacing: 4 * k) {
                    labels
                    ForEach(0..<7, id: \.self) { column($0, week[$0]) }
                }
            }
            .padding(.horizontal, 12 * k).padding(.top, 12 * k)
            .coordinateSpace(name: "habitCard")
            .overlayPreferenceValue(BurstOrigin.self) { origin in
                if let origin, let c = state.celebration {
                    Confetti(origin: origin, hue: c.hue, scale: k, seed: UInt64(truncatingIfNeeded: c.id.hashValue)) {
                        state.celebration = nil
                    }
                        .id(c.id)   // a new streak restarts the burst instead of reusing the old one
                }
            }
        }
        .storeStyle(store)
        .contextMenu {
            Button(en ? "Add habit" : "添加打卡项目") { state.addingHabit = true }
            Divider()
            CommonMenu(store: store)
        }
    }

    private func header(_ week: [Date]) -> some View {
        HStack(spacing: 4 * k) {
            Text((state.weekOffset == 0 ? (en ? "This week · " : "本周 · ") : "")
                 + Day.span(week[0], week[6], english: en))
                .font(cardFont(store, 13 * k, .bold))
            Spacer()
            Button { state.weekOffset -= 1 } label: { arrow("chevron.left") }
                .accessibilityLabel(en ? "Previous week" : "上一周")
            Button { state.weekOffset += 1 } label: { arrow("chevron.right") }
                .disabled(state.weekOffset >= 0)
                .opacity(state.weekOffset >= 0 ? 0.4 : 1)
                .accessibilityLabel(en ? "Next week" : "下一周")
            Button { state.weekOffset = 0 } label: {
                Text(en ? "Today" : "今天").font(cardFont(store, 13 * k, .semibold))
                    .padding(.horizontal, 4 * k).frame(height: 24 * k).contentShape(Rectangle())
            }
            if !bare {   // the notch panel has its own, larger gear
                Button { store.openSettings() } label: {
                    Image(systemName: "gearshape.fill").font(.system(size: 12 * k)).opacity(0.85)
                        .frame(width: 20 * k, height: 24 * k).contentShape(Rectangle())
                }
                .accessibilityLabel(en ? "Settings" : "设置")
            }
        }
        .buttonStyle(.plain)
    }

    private func arrow(_ name: String) -> some View {
        Image(systemName: name).font(.system(size: 10 * k, weight: .bold))
            .frame(width: 24 * k, height: 24 * k).contentShape(Rectangle())
    }

    private var labels: some View {
        VStack(alignment: .leading, spacing: 0) {
            Color.clear.frame(height: 22 * k)
            ForEach(store.data.habits) { habit in
                Group {
                    if state.editing == habit.id {
                        InlineField(initial: habit.name, label: "") { new in
                            store.updateHabit(habit.id) { $0.name = new }
                        } close: { state.editing = nil }
                    } else {
                        Text(habit.name).lineLimit(2).help(habit.name)
                            .lineSpacing(-1 * k)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .contentShape(Rectangle())
                            .contextMenu { habitMenu(habit) }
                    }
                }
                .frame(height: Layout.rowHeight(habit, store) * k)
            }
            if state.addingHabit {
                InlineField(initial: "", label: en ? "Name" : "名称") { store.addHabit($0) }
                    close: { state.addingHabit = false }
                    .frame(height: 28 * k)
            }
        }
        .font(cardFont(store, 12 * k, .semibold))
        .frame(width: Layout.nameWidth(store) * k)
    }

    @ViewBuilder private func habitMenu(_ habit: Habit) -> some View {
        Button(en ? "Rename" : "重命名") { state.editing = habit.id }
        Menu(en ? "Color" : "颜色") {
            ForEach(Store.colors, id: \.self) { c in
                Button((c == habit.color ? "✓ " : "") + colorName(c, english: en)) {
                    store.updateHabit(habit.id) { $0.color = c }
                }
            }
        }
        Button(en ? "Move up" : "上移") { store.moveHabit(habit.id, by: -1) }
        Button(en ? "Move down" : "下移") { store.moveHabit(habit.id, by: 1) }
        Button(en ? "Delete…" : "删除…") { confirmDelete(habit, in: store) }
        Divider()
        Button(en ? "Add habit" : "添加打卡项目") { state.addingHabit = true }
        Divider()
        CommonMenu(store: store)
    }

    private func column(_ i: Int, _ date: Date) -> some View {
        let key = Day.key(date), isToday = key == store.todayKey, future = key > store.todayKey
        return VStack(spacing: 0) {
            Text(names[i]).font(cardFont(store, 11 * k, isToday ? .bold : .semibold)).frame(height: 22 * k)
            ForEach(store.data.habits) { habit in
                let done = habit.days.contains(key)
                Button {
                    if store.toggle(habit.id, on: date) {
                        state.celebration = Celebration(habit: habit.id, day: key, hue: orbHue(habit.color))
                    }
                } label: {
                    ZStack {
                        if done { Orb(color: habit.color, size: 16 * k) }
                        else { Circle().strokeBorder(.white.opacity(future ? 0.28 : 0.6), lineWidth: k) }
                    }
                    .frame(width: 16 * k, height: 16 * k)
                    .background {
                        // The orb that set off the confetti says where it is, so the burst starts there.
                        if let c = state.celebration, c.habit == habit.id, c.day == key {
                            GeometryReader { g in
                                Color.clear.preference(key: BurstOrigin.self,
                                                       value: CGPoint(x: g.frame(in: .named("habitCard")).midX,
                                                                      y: g.frame(in: .named("habitCard")).midY))
                            }
                        }
                    }
                    .frame(maxWidth: .infinity).frame(height: Layout.rowHeight(habit, store) * k)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .disabled(future)
                .accessibilityLabel("\(habit.name) \(names[i]) \(Day.short(date, english: en))")
                .accessibilityValue(done ? "done" : "not done")
            }
            if state.addingHabit { Color.clear.frame(height: 28 * k) }
        }
        .frame(maxWidth: .infinity)
        .background(isToday ? Color.white.opacity(0.1) : .clear, in: RoundedRectangle(cornerRadius: 7 * k))
    }
}

struct TodoWidget: View {
    @ObservedObject var store: Store
    @ObservedObject var state: CardState
    var bare = false
    private var k: CGFloat { store.todoScale }
    private var en: Bool { store.data.english }

    var body: some View {
        Card(scale: k, bare: bare) {
            VStack(alignment: .leading, spacing: 2 * k) {
                HStack {
                    Text(en ? "To-do" : "今日待办").font(cardFont(store, 14 * k, .bold))
                    Spacer()
                    Button { state.addingTodo = true } label: {
                        Image(systemName: "plus").font(.system(size: 13 * k, weight: .semibold))
                            .frame(width: 24 * k, height: 24 * k).contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(en ? "Add to-do" : "添加待办")
                }
                ScrollViewReader { scroll in
                    ScrollView(showsIndicators: false) {
                        VStack(alignment: .leading, spacing: 0) {
                            ForEach(store.data.todos) { row($0) }
                            if state.addingTodo {
                                HStack(spacing: 6 * k) {
                                    bullet(false)
                                    InlineField(initial: "", label: en ? "New to-do" : "新待办", keepOpen: true) {
                                        store.addTodo($0)
                                        DispatchQueue.main.async { scroll.scrollTo("new", anchor: .bottom) }
                                    } close: { state.addingTodo = false }
                                }
                                .frame(height: 21 * k).id("new")
                                .onAppear { scroll.scrollTo("new", anchor: .bottom) }
                            } else if store.data.todos.isEmpty {
                                Text(en ? "Nothing yet. Tap +" : "还没有待办，点 + 添加")
                                    .font(cardFont(store, 11 * k)).foregroundStyle(.white.opacity(0.6))
                                    .padding(.top, 4 * k)
                            }
                        }
                    }
                }
            }
            .font(cardFont(store, 12 * k, .medium))
            .padding(.leading, 12 * k).padding(.trailing, 10 * k).padding(.vertical, 10 * k)
        }
        .storeStyle(store)
        .contextMenu {
            Button(en ? "Add to-do" : "添加待办") { state.addingTodo = true }
            Divider()
            CommonMenu(store: store)
        }
    }

    private func bullet(_ done: Bool) -> some View {
        Group {
            if done { Image(systemName: "checkmark").font(.system(size: 9 * k, weight: .bold)) }
            else { Circle().frame(width: 5 * k, height: 5 * k) }
        }
        .frame(width: 14 * k)
    }

    @ViewBuilder private func row(_ todo: Todo) -> some View {
        let done = todo.doneOn != nil
        if state.editing == todo.id {
            HStack(spacing: 6 * k) {
                bullet(done)
                InlineField(initial: todo.text, label: "") { new in
                    store.updateTodo(todo.id) { $0.text = new }
                } close: { state.editing = nil }
            }
            .frame(height: 21 * k)
        } else {
            Button { store.toggleTodo(todo.id) } label: {
                HStack(spacing: 6 * k) {
                    bullet(done)
                    Text(todo.text).strikethrough(done).lineLimit(1)
                    Spacer(minLength: 0)
                }
                .opacity(done ? 0.75 : 1)
                .frame(height: 21 * k).contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .help(todo.text)
            .accessibilityValue(done ? "done" : "not done")
            .contextMenu {
                Button(en ? "Edit" : "编辑") { state.editing = todo.id }
                Button(en ? "Delete" : "删除") { store.deleteTodo(todo.id) }
                Divider()
                CommonMenu(store: store)
            }
        }
    }
}

private struct BurstOrigin: PreferenceKey {
    static var defaultValue: CGPoint?
    static func reduce(value: inout CGPoint?, nextValue: () -> CGPoint?) { value = value ?? nextValue() }
}

/// Paper confetti that pops up out of a point, tumbles and falls, then fades.
/// Drawn in one Canvas so 48 pieces cost about the same as one view.
struct Confetti: View {
    let origin: CGPoint
    let hue: Double
    let scale: CGFloat
    let seed: UInt64
    let done: () -> Void

    private struct Piece {
        let angle, speed, spin, spinSpeed, flip, width, height: Double
        let round: Bool
        let color: Color
    }

    private static let duration = 1.8

    @State private var start = Date()

    /// Same seed, same pieces: SwiftUI rebuilds this view often, and the drawing code
    /// must see the full set from the first frame. (Filling them in onAppear left it drawing an empty list.)
    private var pieces: [Piece] {
        var rng = SeededRandom(seed: seed)
        // The habit's own color, the orb's two neighbor colors, plus gold and white.
        let colors = [Color(hue: hue, saturation: 0.7, brightness: 1),
                      Color(hue: (hue + 0.16).truncatingRemainder(dividingBy: 1), saturation: 0.6, brightness: 1),
                      Color(hue: (hue + 0.83).truncatingRemainder(dividingBy: 1), saturation: 0.6, brightness: 1),
                      Color(hue: 0.13, saturation: 0.65, brightness: 1),
                      .white]
        return (0..<48).map { _ in
            let round = Double.random(in: 0...1, using: &rng) < 0.3
            let w = Double.random(in: 3...5, using: &rng)
            return Piece(angle: -.pi / 2 + .random(in: -1.1...1.1, using: &rng), speed: .random(in: 110...230, using: &rng),
                         spin: .random(in: 0...(2 * .pi), using: &rng), spinSpeed: .random(in: -9...9, using: &rng),
                         flip: .random(in: 4...11, using: &rng), width: w, height: round ? w : w * 1.7,
                         round: round, color: colors.randomElement(using: &rng)!)
        }
    }

    var body: some View {
        TimelineView(.animation) { timeline in
            let pieces = pieces
            Canvas { ctx, _ in
                let t = timeline.date.timeIntervalSince(start)
                let fade = t < 1.2 ? 1 : max(0, 1 - (t - 1.2) / (Self.duration - 1.2))
                for p in pieces {
                    // Thrown up and out, slowed by the air sideways, pulled down by gravity.
                    let drift = t * (1 - min(t, 1.4) * 0.3)
                    let x = origin.x + cos(p.angle) * p.speed * drift * scale
                    let y = origin.y + (sin(p.angle) * p.speed * t + 0.5 * 420 * t * t) * scale
                    var c = ctx
                    c.opacity = fade
                    c.translateBy(x: x, y: y)
                    c.rotate(by: .radians(p.spin + p.spinSpeed * t))
                    c.scaleBy(x: cos(p.flip * t), y: 1)   // the paper flipping over as it falls
                    let rect = CGRect(x: -p.width / 2 * scale, y: -p.height / 2 * scale,
                                      width: p.width * scale, height: p.height * scale)
                    c.fill(p.round ? Path(ellipseIn: rect) : Path(rect), with: .color(p.color))
                }
            }
        }
        .allowsHitTesting(false)
        .onAppear {
            DispatchQueue.main.asyncAfter(deadline: .now() + Self.duration) { done() }
        }
    }
}

/// A tiny repeatable random number source (SplitMix64).
struct SeededRandom: RandomNumberGenerator {
    var state: UInt64
    init(seed: UInt64) { state = seed }
    mutating func next() -> UInt64 {
        state &+= 0x9E3779B97F4A7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58476D1CE4E5B9
        z = (z ^ (z >> 27)) &* 0x94D049BB133111EB
        return z ^ (z >> 31)
    }
}
