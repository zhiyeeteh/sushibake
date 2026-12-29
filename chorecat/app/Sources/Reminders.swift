import EventKit
import SwiftUI

/// One reminder from Apple's Reminders app, as much of it as a chore needs. Days are written like "2027-01-05".
struct Reminder: Hashable, Sendable { var id: String, title: String, due: String, repeats = false, done: String? = nil }
struct ReminderList: Identifiable, Hashable, Sendable { var id: String, name: String }

/// Where reminders come from. The tests use a pretend one.
@MainActor protocol ReminderBook: AnyObject {
    var allowed: Bool { get }
    var refused: Bool { get }
    func ask() async
    func lists() -> [ReminderList]
    /// Everything still open that has a date, up to and including that day.
    func open(in lists: Set<String>, by day: String) async -> [Reminder]
    /// Everything ticked off since the start of that day.
    func done(in lists: Set<String>, since day: String) async -> [Reminder]
    func tick(_ r: Reminder)
    func untick(_ r: Reminder, in lists: Set<String>) async
}

@MainActor final class AppleReminders: ReminderBook {
    private let store = EKEventStore()
    var allowed: Bool { EKEventStore.authorizationStatus(for: .reminder) == .fullAccess }
    var refused: Bool { [.denied, .restricted, .writeOnly].contains(EKEventStore.authorizationStatus(for: .reminder)) }
    func ask() async { _ = try? await store.requestFullAccessToReminders() }
    func lists() -> [ReminderList] { allowed ? store.calendars(for: .reminder).map { ReminderList(id: $0.calendarIdentifier, name: $0.title) }.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending } : [] }
    private func picked(_ l: Set<String>) -> [EKCalendar] { allowed ? store.calendars(for: .reminder).filter { l.contains($0.calendarIdentifier) } : [] }
    private func fetch(_ p: NSPredicate) async -> [Reminder] {
        await withCheckedContinuation { k in store.fetchReminders(matching: p) { @Sendable found in k.resume(returning: (found ?? []).compactMap(AppleReminders.read)) } }
    }
    nonisolated private static func day(_ d: Date) -> String { let c = Calendar.current.dateComponents([.year, .month, .day], from: d); return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!) }
    /// Nothing without a date, and nothing without a name.
    nonisolated private static func read(_ r: EKReminder) -> Reminder? {
        guard let c = r.dueDateComponents, let y = c.year, let m = c.month, let d = c.day, let t = r.title?.trimmingCharacters(in: .whitespacesAndNewlines), !t.isEmpty else { return nil }
        // One with a time can fall on another day here than where it was made. One without a time is that day everywhere.
        let due = c.hour != nil ? Calendar.current.date(from: c).map(day) : nil
        return Reminder(id: r.calendarItemIdentifier, title: t, due: due ?? String(format: "%04d-%02d-%02d", y, m, d), repeats: r.hasRecurrenceRules, done: r.isCompleted ? day(r.completionDate ?? Date()) : nil)
    }
    func open(in lists: Set<String>, by day: String) async -> [Reminder] {
        let l = picked(lists); guard !l.isEmpty else { return [] }   // no lists would mean every list to Apple
        // Asking Apple for "due by tonight" also brings what is due tomorrow without a time, so the day is checked here.
        return await fetch(store.predicateForIncompleteReminders(withDueDateStarting: nil, ending: nil, calendars: l)).filter { $0.due <= day }
    }
    func done(in lists: Set<String>, since day: String) async -> [Reminder] {
        let l = picked(lists); guard !l.isEmpty, let from = Store.date(day) else { return [] }
        return await fetch(store.predicateForCompletedReminders(withCompletionDateStarting: from, ending: nil, calendars: l))
    }
    func tick(_ r: Reminder) { guard allowed, let e = store.calendarItem(withIdentifier: r.id) as? EKReminder, !e.isCompleted, AppleReminders.read(e)?.due == r.due else { return }; e.isCompleted = true; try? store.save(e, commit: true) }
    /// Ticking a repeating reminder moves it to its next date and leaves a finished copy with a new id, so that copy is the one to open again.
    func untick(_ r: Reminder, in lists: Set<String>) async {
        guard allowed else { return }
        var id = r.id
        if (store.calendarItem(withIdentifier: id) as? EKReminder)?.isCompleted != true { guard let copy = await done(in: lists, since: Store.day(Date())).first(where: { $0.title == r.title && $0.due == r.due }) else { return }; id = copy.id }
        guard let e = store.calendarItem(withIdentifier: id) as? EKReminder else { return }; e.isCompleted = false; try? store.save(e, commit: true)
    }
}

extension ChoreKind {
    /// The icon that fits what was typed. The first line with a matching word wins, so the more particular words come first.
    static func guess(_ title: String) -> ChoreKind {
        let words = title.lowercased().split { !$0.isLetter && $0 != "-" }.map(String.init), all = Set(words), text = " " + words.joined(separator: " ") + " "
        func has(_ w: String) -> Bool { w.split(separator: "|").contains { $0.contains(" ") ? text.contains(" \($0) ") : all.contains(String($0)) } }
        switch words.first { case "call"?, "phone"?, "ring"?: return .calls; case "email"?, "reply"?: return .emails; case "water"?: return .plants; case "book"?: return .appointments; case "cook"?, "bake"?: return .cooking; default: break }
        if has("dish|dishes|dishwasher|plates") { return .dishes }
        if has("laundry|clothes|bedsheets|sheets|towels|iron|ironing|fold|washing") { return .laundry }
        if has("subscription|subscriptions|unsubscribe|netflix|spotify|disney|youtube|icloud|membership|trial") { return .subscriptions }
        if has("appointment|appointments|doctor|dentist|gp|vet|haircut|meeting|reservation|checkup|check-up|physio|interview|optician") { return .appointments }
        if has("bill|bills|pay|invoice|rent|tax|taxes|electricity|mortgage|insurance|loan|fines|refund|budget|credit card") { return .bills }
        if has("email|emails|e-mail|inbox|gmail") { return .emails }
        if has("cancel") { return .subscriptions }
        if has("bin|bins|trash|rubbish|garbage|recycling") { return .bins }
        if has("plant|plants|watering|garden|flowers|weeds|repot|lawn") { return .plants }
        if has("parcel|package|post|letter|gift|present|return|collect|pick up|drop off|pickup|bank|library|pharmacy|errand|errands") { return .errand }
        if has("groceries|grocery|supermarket|milk|eggs|bread|fruit|vegetables|veg|buy|shopping") { return .groceries }
        if has("cook|cooking|bake|dinner|lunch|breakfast|meal|meals|recipe") { return .cooking }
        if has("fix|repair|repairs|replace|bulb|lightbulb|leak|leaking|tap|drill|assemble|screw|paint") { return .repairs }
        if has("clean|cleaning|sweep|vacuum|hoover|mop|dust|tidy|wipe|scrub|declutter|wash|bathroom|toilet|floor|bed|litter") { return .clean }
        if has("study|studying|homework|assignment|essay|read|report|project|exam|revise|revision|slides|presentation|class|lecture|thesis|notes|work|book|books|coursework") { return .study }
        if has("phone|call") { return .calls }
        return .other
    }
}

/// Picks which lists of Apple's Reminders app show up as chores.
struct RemindersView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    @Environment(\.openURL) private var openURL
    @Environment(\.scenePhase) private var phase
    @State private var lists: [ReminderList] = []
    @State private var allowed = false
    @State private var refused = false
    var body: some View {
        NavigationStack {
            Form {
                if allowed {
                    Section { ForEach(lists) { l in Toggle(l.name, isOn: Binding { store.save.lists.contains(l.id) } set: { on in Buzz.hit(.light); store.use(list: l.id, on) }).tint(Pen.green) } } header: { Text("Lists to show") } footer: { Text(lists.isEmpty ? "There are no lists in Reminders yet." : "Anything due today or overdue shows up as a chore. Ticking it in either app ticks it in both.") }
                } else if refused {
                    Section { Button("Open Settings") { if let u = URL(string: UIApplication.openSettingsURLString) { openURL(u) } } } footer: { Text("Chorecat isn't allowed to see your reminders. In Settings, tap Reminders and choose Full Access.") }
                } else {
                    Section { Button("Connect Reminders") { Task { await store.book?.ask(); look() } } } footer: { Text("Reminders that are due today can show up here as chores. iPhone will ask if Chorecat may see your reminders. You then choose which lists it shows, and nothing leaves your phone.") }
                }
            }
            .navigationTitle("Apple Reminders").navigationBarTitleDisplayMode(.inline).toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }
        .scrollContentBackground(.hidden).background(Pen.paper).presentationDetents([.medium, .large]).presentationBackground(Pen.paper)
        .onAppear(perform: look).onChange(of: phase) { look() }
    }
    private func look() { allowed = store.book?.allowed ?? false; refused = store.book?.refused ?? false; lists = store.book?.lists() ?? [] }
}
