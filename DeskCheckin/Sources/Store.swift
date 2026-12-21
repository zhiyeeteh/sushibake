import Foundation

struct Habit: Codable, Identifiable, Equatable {
    var id = UUID()
    var name: String
    var color: String
    var days: Set<String> = []   // "yyyy-MM-dd"
}

struct Todo: Codable, Identifiable, Equatable {
    var id = UUID()
    var text: String
    var doneOn: String?          // day it was ticked off, nil while open
}

struct SavedData: Codable {
    var habits: [Habit]
    var todos: [Todo]
    var english: Bool
    // Optional so files saved before these settings existed still load.
    var habitScale: Double?
    var todoScale: Double?
    var showDesktop: Bool?
    var showNotch: Bool?
    var fontStyle: String?
    var shimmer: Double?
}

/// Weeks run Monday to Sunday whatever the system region says.
enum Day {
    static var calendar: Calendar {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = .autoupdatingCurrent
        c.firstWeekday = 2
        return c
    }
    static func key(_ date: Date) -> String {
        let c = calendar.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!)
    }
    static func week(containing date: Date, offset: Int) -> [Date] {
        let monday = calendar.dateInterval(of: .weekOfYear, for: date)!.start
        return (0..<7).map { calendar.date(byAdding: .day, value: offset * 7 + $0, to: monday)! }
    }
    private static let months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

    /// "Dec 17" in English, "12月17日" in Chinese.
    static func short(_ date: Date, english: Bool) -> String {
        let c = calendar.dateComponents([.month, .day], from: date)
        return english ? "\(months[c.month! - 1]) \(c.day!)" : "\(c.month!)月\(c.day!)日"
    }

    /// A week's span: "Dec 14 – 20", or "Dec 29 – Jan 4" when it crosses a month.
    static func span(_ first: Date, _ last: Date, english: Bool) -> String {
        let a = calendar.dateComponents([.month], from: first), b = calendar.dateComponents([.day], from: last)
        let end = a.month == calendar.component(.month, from: last)
            ? (english ? "\(b.day!)" : "\(b.day!)日") : short(last, english: english)
        return "\(short(first, english: english)) – \(end)"
    }
}

/// What one place (the desktop, or the notch) is showing and editing right now. Never saved.
final class CardState: ObservableObject {
    @Published var weekOffset = 0
    @Published var addingTodo = false
    @Published var addingHabit = false
    @Published var editing: UUID?
    @Published var celebration: Celebration?   // confetti playing on this card right now
    var isTyping: Bool { addingTodo || addingHabit || editing != nil }
}

final class Store: ObservableObject {
    static let colors = ["orange", "blue", "yellow", "green", "pink", "purple"]

    @Published private(set) var data: SavedData
    @Published private(set) var today: Date

    var openSettings: () -> Void = {}

    private let file: URL

    init(directory: URL, now: Date = Date()) {
        file = directory.appendingPathComponent("data.json")
        today = now
        data = SavedData(
            habits: [Habit(name: "Code", color: "orange"), Habit(name: "Sleep", color: "blue"),
                     Habit(name: "Exercise", color: "yellow"), Habit(name: "Reading", color: "green")],
            todos: [], english: false)
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        if let raw = try? Data(contentsOf: file) {
            if let saved = try? JSONDecoder().decode(SavedData.self, from: raw) {
                data = saved
            } else {
                // Keep an unreadable file rather than overwriting someone's history.
                let backup = directory.appendingPathComponent("data-unreadable-\(Int(now.timeIntervalSince1970)).json")
                try? FileManager.default.moveItem(at: file, to: backup)
            }
        }
        dropOldTodos()
    }

    func week(_ offset: Int) -> [Date] { Day.week(containing: today, offset: offset) }
    var todayKey: String { Day.key(today) }

    /// Open to-dos carry over to the next day. Ones finished on an earlier day are cleared.
    func refreshDay(_ now: Date = Date()) {
        guard Day.key(now) != todayKey else { return }
        today = now
        dropOldTodos()
    }

    private func dropOldTodos() {
        let key = todayKey
        guard data.todos.contains(where: { $0.doneOn != nil && $0.doneOn != key }) else { return }
        change { $0.todos.removeAll { $0.doneOn != nil && $0.doneOn != key } }
    }

    static let streakGoal = 3

    /// Ticks or unticks a day. Returns true when the tick leaves this day inside a run of
    /// `streakGoal` or more days in a row (day 3, 4, 5…), so the card can celebrate.
    @discardableResult
    func toggle(_ habit: UUID, on date: Date) -> Bool {
        let key = Day.key(date)
        guard key <= todayKey, let h = data.habits.first(where: { $0.id == habit }) else { return false }
        let ticking = !h.days.contains(key)
        change { d in
            guard let i = d.habits.firstIndex(where: { $0.id == habit }) else { return }
            if d.habits[i].days.remove(key) == nil { d.habits[i].days.insert(key) }
        }
        guard ticking else { return false }
        // Count the ticked days running straight back, and straight forward, from this one.
        func run(_ step: Int) -> Int {
            var n = 0, day = date
            while let next = Day.calendar.date(byAdding: .day, value: step, to: day), h.days.contains(Day.key(next)) {
                n += 1; day = next
            }
            return n
        }
        let before = run(-1), after = run(1)
        return before + 1 + after >= Self.streakGoal
    }

    func addHabit(_ name: String) {
        let color = Self.colors.first { c in !data.habits.contains { $0.color == c } }
            ?? Self.colors[data.habits.count % Self.colors.count]
        change { $0.habits.append(Habit(name: name, color: color)) }
    }

    func updateHabit(_ id: UUID, _ edit: (inout Habit) -> Void) {
        change { d in
            if let i = d.habits.firstIndex(where: { $0.id == id }) { edit(&d.habits[i]) }
        }
    }

    func moveHabit(_ id: UUID, by step: Int) {
        change { d in
            guard let i = d.habits.firstIndex(where: { $0.id == id }),
                  d.habits.indices.contains(i + step) else { return }
            d.habits.swapAt(i, i + step)
        }
    }

    func deleteHabit(_ id: UUID) { change { $0.habits.removeAll { $0.id == id } } }

    func addTodo(_ text: String) { change { $0.todos.append(Todo(text: text)) } }

    func updateTodo(_ id: UUID, _ edit: (inout Todo) -> Void) {
        change { d in
            if let i = d.todos.firstIndex(where: { $0.id == id }) { edit(&d.todos[i]) }
        }
    }

    func toggleTodo(_ id: UUID) {
        let key = todayKey
        updateTodo(id) { $0.doneOn = $0.doneOn == nil ? key : nil }
    }

    func deleteTodo(_ id: UUID) { change { $0.todos.removeAll { $0.id == id } } }

    var english: Bool {
        get { data.english }
        set { change { $0.english = newValue } }
    }
    var habitScale: Double {
        get { data.habitScale ?? 1 }
        set { change { $0.habitScale = newValue } }
    }
    var todoScale: Double {
        get { data.todoScale ?? 1 }
        set { change { $0.todoScale = newValue } }
    }

    var showDesktop: Bool {
        get { data.showDesktop ?? true }
        set { change { $0.showDesktop = newValue } }
    }
    var showNotch: Bool {
        get { data.showNotch ?? true }
        set { change { $0.showNotch = newValue } }
    }

    static let fontStyles = ["default", "rounded", "serif", "mono"]   // or "family:<name>"
    var fontStyle: String {
        get { data.fontStyle ?? "default" }
        set { change { $0.fontStyle = newValue } }
    }
    /// How far the orb's side colors drift from its main color. 1 is the original look.
    var shimmer: Double {
        get { data.shimmer ?? 1 }
        set { change { $0.shimmer = newValue } }
    }


    /// Habit history as a spreadsheet: one row per day, oldest first, from the first tick to today;
    /// one column per habit, 1 for done and 0 for not. Starts with a byte-order mark so Excel
    /// reads Chinese habit names correctly.
    func habitsCSV() -> String {
        func field(_ s: String) -> String {
            s.contains(where: { ",\"\n\r".contains($0) }) ? "\"" + s.replacingOccurrences(of: "\"", with: "\"\"") + "\"" : s
        }
        let habits = data.habits
        var lines = [(["Date"] + habits.map(\.name)).map(field).joined(separator: ",")]
        let first = habits.flatMap(\.days).filter { $0 <= todayKey }.min() ?? todayKey
        var day = today
        var rows: [String] = []
        while true {
            let key = Day.key(day)
            if key < first { break }
            rows.append(([key] + habits.map { $0.days.contains(key) ? "1" : "0" }).joined(separator: ","))
            day = Day.calendar.date(byAdding: .day, value: -1, to: day)!
        }
        lines += rows.reversed()
        return "\u{FEFF}" + lines.joined(separator: "\r\n") + "\r\n"
    }

    private func change(_ edit: (inout SavedData) -> Void) {
        edit(&data)
        do {
            let encoder = JSONEncoder()
            encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
            try encoder.encode(data).write(to: file, options: .atomic)
        } catch {
            NSLog("DeskCheckin could not save: \(error)")
        }
    }
}

/// A confetti burst from one habit's orb on one day.
struct Celebration: Equatable {
    let id = UUID()
    let habit: UUID
    let day: String
    let hue: Double
}
