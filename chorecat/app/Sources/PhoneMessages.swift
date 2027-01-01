import SwiftUI
import UserNotifications

/// One message on the phone, and when it comes. The phone keeps these itself, so they also arrive when the app is closed.
struct Message: Equatable, Identifiable {
    enum About: String { case friends, chores }
    /// How many days are planned ahead. Without a look at the app for that long, the messages stop.
    static let days = 14
    /// `at` is in minutes after midnight.
    var about: About, day: String, at: Int, title: String, body: String
    var id: String { "\(about.rawValue) \(day)" }
    @MainActor var date: Date? { Store.date(day).flatMap { Calendar.current.date(bySettingHour: at / 60, minute: at % 60, second: 0, of: $0) } }
}

/// What hands the messages to the phone. The tests use a pretend one.
@MainActor protocol Post: AnyObject {
    var tapped: ((Message.About) -> Void)? { get set }
    /// Whether the phone lets the app send messages, or nil if it has never been asked.
    func allowed() async -> Bool?
    func ask() async -> Bool
    /// Replaces everything that was still to come.
    func send(_ m: [Message])
    /// Takes away the ones that have already been shown.
    func clear()
}

@MainActor final class ApplePost: NSObject, Post, UNUserNotificationCenterDelegate {
    private let center = UNUserNotificationCenter.current()
    var tapped: ((Message.About) -> Void)?
    /// This has to be in place before the app has finished starting, or the tap that started it gets lost.
    override init() { super.init(); center.delegate = self }
    func allowed() async -> Bool? { switch await center.notificationSettings().authorizationStatus { case .notDetermined: nil; case .denied: false; default: true } }
    func ask() async -> Bool { (try? await center.requestAuthorization(options: [.alert, .sound])) ?? false }
    func send(_ m: [Message]) {
        center.removeAllPendingNotificationRequests()
        for m in m {
            guard let d = m.date else { continue }
            let c = UNMutableNotificationContent(); c.title = m.title; c.body = m.body; c.sound = .default; c.userInfo = ["about": m.about.rawValue]; c.threadIdentifier = m.about.rawValue
            center.add(UNNotificationRequest(identifier: m.id, content: c, trigger: UNCalendarNotificationTrigger(dateMatching: Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: d), repeats: false)))
        }
    }
    func clear() { center.removeAllDeliveredNotifications() }
    /// The answer has to go back on the main thread, or iOS closes the app. The version of this that uses async answers from another one.
    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive r: UNNotificationResponse, withCompletionHandler done: @escaping () -> Void) {
        let a = (r.notification.request.content.userInfo["about"] as? String).flatMap(Message.About.init)
        DispatchQueue.main.async { MainActor.assumeIsolated { if let a { self.tapped?(a) } }; done() }
    }
}

extension Store {
    /// Everything the phone should show in the next two weeks, as things stand now. It is worked out again after every change.
    var messages: [Message] {
        guard save.started, let start = Store.date(today) else { return [] }
        let all = (0..<Message.days).compactMap { i in Calendar.current.date(byAdding: .day, value: i, to: start).map(Store.day) }.flatMap { d in [friendMessage(on: d), choreMessage(on: d)].compactMap { $0 } }
        return all.filter { $0.date.map { $0 > now() } ?? false }
    }
    func nextMessage(_ a: Message.About) -> Message? { messages.first { $0.about == a } }
    /// Comes on the day a neighbour has a new reminder. One that is still waiting comes by again after the same number of days.
    private func friendMessage(on day: String) -> Message? {
        guard save.friendMessage, let n = save.note ?? save.nextUp, let from = Store.date(nextNote ?? save.askedOn ?? today), let to = Store.date(day) else { return nil }
        let gap = Calendar.current.dateComponents([.day], from: from, to: to).day ?? -1; guard gap >= 0, gap % max(1, save.every) == 0 else { return nil }
        return Message(about: .friends, day: day, at: save.friendAt, title: "\(called(n.who)) has a thought", body: Friendship.ideas[n.idea % Friendship.ideas.count] + ".")
    }
    /// Only when something is left. On a later day the daily chores are open again, along with whatever was not done and what Reminders has for that day.
    private func choreMessage(on day: String) -> Message? {
        guard save.choreMessage else { return nil }; let now = day == today
        let n = now ? chores.filter { !isDone($0) }.count : save.chores.filter { $0.linked ? $0.doneOn == nil : $0.daily || $0.doneOn == nil }.count + coming.filter { $0.due <= day }.count
        let workout = now ? hasWorkout && !workoutDone : !save.exercises.isEmpty, some = "\(n) \(n == 1 ? "chore" : "chores")"; guard n > 0 || workout else { return nil }
        return Message(about: .chores, day: day, at: save.choreAt, title: n == 0 ? "Your workout is left today" : workout ? "\(some) and a workout left" : "\(some) left today", body: "\(catName) is ready when you are.")
    }
}

/// Which messages the phone shows, and when.
struct MessagesView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    @Environment(\.openURL) private var openURL
    @Environment(\.scenePhase) private var phase
    @State private var allowed: Bool?
    var body: some View {
        NavigationStack {
            Form {
                if allowed == false { Section { Button("Open Settings") { if let u = URL(string: UIApplication.openSettingsURLString) { openURL(u) } } } footer: { Text("Chorecat isn't allowed to send you messages. In Settings, tap Notifications and allow them.") } }
                part("Friend reminders", .friends, on: store.save.friendMessage, at: store.save.friendAt, says: "A neighbour reminds you to be kind to a friend. Choose how often under Friends.")
                part("Chores left today", .chores, on: store.save.choreMessage, at: store.save.choreAt, says: "Only comes when something is still left to do.")
            }
            .navigationTitle("Phone messages").navigationBarTitleDisplayMode(.inline).toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }
        .scrollContentBackground(.hidden).background(Pen.paper).presentationDetents([.fraction(0.72), .large]).presentationBackground(Pen.paper)
        .task(id: phase) { allowed = await store.post?.allowed() }
    }
    private func part(_ name: String, _ a: Message.About, on: Bool, at: Int, says: String) -> some View {
        let on = on && allowed != false
        return Section {
            Toggle(name, isOn: Binding { on } set: { v in Buzz.hit(.light); turn(a, v) }).tint(Pen.green).disabled(allowed == false)
            if on { DatePicker("Time", selection: Binding { Calendar.current.startOfDay(for: Date()).addingTimeInterval(Double(at) * 60) } set: { d in let c = Calendar.current.dateComponents([.hour, .minute], from: d); store.message(a, at: (c.hour ?? 0) * 60 + (c.minute ?? 0)) }, displayedComponents: .hourAndMinute) }
        } footer: { Text(on ? "\(says) \(next(a))" : says) }
    }
    private func next(_ a: Message.About) -> String {
        guard let d = store.nextMessage(a)?.date else { return "" }
        let c = Calendar.current, day = c.isDateInToday(d) ? "today" : c.isDateInTomorrow(d) ? "tomorrow" : "on \(d.formatted(.dateTime.weekday(.wide).day().month(.wide)))"
        return "The next one comes \(day) at \(d.formatted(date: .omitted, time: .shortened))."
    }
    /// The phone asks for permission the first time one is turned on.
    private func turn(_ a: Message.About, _ on: Bool) {
        Task {
            if on, allowed != true { let yes = await store.post?.ask() ?? false; allowed = await store.post?.allowed(); guard yes else { return } }
            withAnimation(.snappy) { store.message(a, on: on) }
        }
    }
}
