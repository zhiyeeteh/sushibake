import HealthKit
import SwiftUI

/// One workout from Apple's Health app: what it was, in plain words, and how long it took.
struct Moved: Equatable, Sendable { var name: String, minutes: Double }

/// Where workouts come from. The tests use a pretend one.
@MainActor protocol WorkoutBook: AnyObject {
    var available: Bool { get }
    /// Shows Apple's question, if it has not been answered yet. Apple never says what the answer was, only whether it could be asked.
    func ask() async -> Bool
    /// Every workout that ended after that moment.
    func workouts(since: Date) async -> [Moved]
}

@MainActor final class AppleHealth: WorkoutBook {
    private let store = HKHealthStore()
    var available: Bool { HKHealthStore.isHealthDataAvailable() }
    func ask() async -> Bool { do { try await store.requestAuthorization(toShare: [], read: [HKObjectType.workoutType()]); return true } catch { return false } }
    func workouts(since day: Date) async -> [Moved] {
        let q = HKSampleQueryDescriptor(predicates: [.workout(HKQuery.predicateForSamples(withStart: day, end: nil))], sortDescriptors: [SortDescriptor(\.endDate)])
        return ((try? await q.result(for: store)) ?? []).filter { $0.endDate >= day }.map { Moved(name: AppleHealth.name($0.workoutActivityType), minutes: $0.duration / 60) }
    }
    static func name(_ t: HKWorkoutActivityType) -> String {
        switch t {
        case .running: "run"; case .walking: "walk"; case .cycling: "bike ride"; case .swimming: "swim"; case .hiking: "hike"; case .yoga: "yoga"; case .pilates: "Pilates"; case .rowing: "row"
        case .cardioDance, .socialDance, .barre: "dance"; case .traditionalStrengthTraining, .functionalStrengthTraining, .coreTraining: "strength workout"; default: "workout"
        }
    }
}

extension Store {
    /// This much in one day counts as the workout. Shorter ones are added up.
    static let enough = 10.0
    var fromHealth: Bool { save.healthOn == today }
    /// It is done, and its fight is still to come.
    var workoutWaiting: Bool { workoutDone && save.workoutPaidOn != today }
    var workoutNote: String {
        let what = fromHealth ? save.healthNote : nil
        if workoutWaiting { return what.map { "\($0), from Health. Tap to fight." } ?? "All done. Tap to fight." }
        if workoutDone { return what.map { "Done, with \($0)" } ?? "Done" }
        return "\(workoutCount) of \(save.exercises.count) done. Wins a pack."
    }
    /// Asks Apple, and starts or stops looking.
    func useHealth(_ on: Bool) async {
        guard on else { change { $0.health = false }; return }
        guard let gym, gym.available, await gym.ask() else { return }
        change { $0.health = true }; await syncHealth()
    }
    /// Looks for today's workouts. Once the day's workout has been paid for there is nothing more to find.
    func syncHealth() async {
        let day = today; guard save.health, let gym, !fromHealth, save.workoutPaidOn != day, let from = Store.date(day) else { return }
        let all = await gym.workouts(since: from), long = all.reduce(0) { $0 + $1.minutes }
        guard long >= Self.enough, day == today, save.health, !fromHealth, save.workoutPaidOn != day else { return }
        let names = Set(all.map(\.name)); change { $0.healthOn = day; $0.healthNote = "\(Int(long)) min \(names.count == 1 ? names.first! : "workout")" }; bakeIfDone()
    }
}

/// The switch for it, at the bottom of the workout page.
struct HealthSwitch: View {
    @Environment(Store.self) private var store
    @State private var asking = false
    @State private var failed = false
    var body: some View {
        if store.gym?.available == true {
            Section {
                Toggle("Count workouts from Apple Health", isOn: Binding { store.save.health || asking } set: { on in Buzz.hit(.light); asking = on; failed = false; Task { await store.useHealth(on); failed = on && !store.save.health; asking = false } }).tint(Pen.green)
            } footer: {
                Text(failed ? "Health couldn't be opened, so this is still off." : store.save.health ? "\(Int(Store.enough)) minutes or more in a day ticks your workout off, once a day. If nothing shows up, open Settings, then Privacy & Security, Health and Chorecat, and turn on Workouts." : "A workout logged on your iPhone or Apple Watch can tick this off for you, for the same coins and pack. iPhone will ask first. Chorecat only reads workouts, and nothing leaves your phone.")
            }
        }
    }
}

#if DEBUG
/// `-health 32:run,5:walk` pretends that these are today's workouts.
@MainActor final class PretendHealth: WorkoutBook {
    let all: [Moved], available = true
    init?(_ s: String?) { guard let s else { return nil }; all = s.split(separator: ",").compactMap { let p = $0.split(separator: ":"); return p.count == 2 ? Double(p[0]).map { Moved(name: String(p[1]), minutes: $0) } : nil } }
    func ask() async -> Bool { true }
    func workouts(since: Date) async -> [Moved] { all }
}
#endif
