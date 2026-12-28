import SwiftUI

/// Everything that exists in the drawing code, so the app never keeps its own copy of the names.
final class Catalog {
    static let shared = Catalog()
    let everyday: [String], colourful: [String], clothes: [String], costumes: [String], patterns: [String], hues: [String: String], hueOrder: [String], tall: [String: CGFloat], house: House
    let toys: [String], rareToys: [String], toySizes: [String: CGFloat], toyTall: [String: CGFloat], toySeconds: [String: Double], foods: [String], foodSorts: [String: String], foodTall: [String: CGFloat], sips: [String], eatSeconds: Double, plushes: [String], lives: [String: Double], seats: [String: SIMD3<Double>], lapToys: [String], windows: [String: CGRect]
    private init() {
        let l = InkEngine.shared.lists(), funky = l["funky"] as? [String] ?? []
        colourful = funky; everyday = (l["cats"] as? [String] ?? []).filter { !funky.contains($0) }
        house = House(l["house"] as? [String: Any] ?? [:])
        clothes = l["clothes"] as? [String] ?? []; costumes = l["costumes"] as? [String] ?? []; patterns = l["patterns"] as? [String] ?? []
        hues = l["hues"] as? [String: String] ?? [:]; tall = (l["tall"] as? [String: Double] ?? [:]).mapValues { CGFloat($0) }
        toys = l["toys"] as? [String] ?? []; rareToys = l["rareToys"] as? [String] ?? []; toySizes = (l["toySizes"] as? [String: Double] ?? [:]).mapValues { CGFloat($0) }; toyTall = (l["toyTall"] as? [String: Double] ?? [:]).mapValues { CGFloat($0) }; toySeconds = l["toySeconds"] as? [String: Double] ?? [:]
        foods = l["foods"] as? [String] ?? []; foodSorts = l["foodSorts"] as? [String: String] ?? [:]; foodTall = (l["foodTall"] as? [String: Double] ?? [:]).mapValues { CGFloat($0) }; sips = l["sips"] as? [String] ?? []; eatSeconds = l["eatSeconds"] as? Double ?? 6.4
        plushes = l["plushes"] as? [String] ?? []; lives = l["lives"] as? [String: Double] ?? [:]; lapToys = l["lapToys"] as? [String] ?? []
        seats = (l["seats"] as? [String: [NSNumber]] ?? [:]).mapValues { SIMD3($0[0].doubleValue, $0[1].doubleValue, $0[2].doubleValue) }
        windows = (l["windows"] as? [String: [NSNumber]] ?? [:]).mapValues { CGRect(x: $0[0].doubleValue, y: $0[1].doubleValue, width: $0[2].doubleValue - $0[0].doubleValue, height: $0[3].doubleValue - $0[1].doubleValue) }
        hueOrder = ["White", "Cream", "Yellow", "Orange", "Coral", "Pink", "Magenta", "Lilac", "Purple", "Navy", "Blue", "Sky", "Mint", "Green", "Grey"].filter { l["hues"] != nil && (l["hues"] as! [String: String])[$0] != nil }
    }
}

/// The rooms, what can go in them, and where each kind of mess lies. All of it comes from house.js.
struct House {
    struct Thing: Hashable { let name: String, price: Int }
    struct Room { let name: String, price: Int, labels: [String], start: [String: String], things: [String: [Thing]] }
    struct Place { let room: String, at: CGPoint, fallback: CGPoint? }
    let rooms: [Room], spots: [String], places: [String: Place], views: [String: CGRect]
    init(_ d: [String: Any]) {
        spots = d["spots"] as? [String] ?? []
        rooms = (d["rooms"] as? [[String: Any]] ?? []).map { r in
            Room(name: r["name"] as! String, price: r["price"] as! Int, labels: r["labels"] as! [String], start: r["start"] as! [String: String],
                 things: (r["things"] as! [String: [[String: Any]]]).mapValues { $0.map { Thing(name: $0["name"] as! String, price: $0["price"] as! Int) } })
        }
        places = (d["places"] as? [String: [Any]] ?? [:]).mapValues { v in
            let n = v.dropFirst().map { CGFloat(($0 as! NSNumber).doubleValue) }
            return Place(room: v[0] as! String, at: CGPoint(x: n[0], y: n[1]), fallback: n.count > 3 ? CGPoint(x: n[2], y: n[3]) : nil)
        }
        views = (d["views"] as? [String: [NSNumber]] ?? [:]).mapValues { CGRect(x: $0[0].doubleValue, y: $0[1].doubleValue, width: $0[2].doubleValue, height: $0[3].doubleValue) }
    }
    func room(_ n: String) -> Room { rooms.first { $0.name == n } ?? rooms[0] }
}

struct Paint: Codable, Hashable {
    var fur = "White", pattern = "Plain", a = "Grey", b = "Cream", eye = "Yellow", collar = "Orange"
    var js: [String: Any] {
        let h = Catalog.shared.hues; func c(_ n: String) -> String { h[n] ?? "#ffffff" }
        return ["fur": c(fur), "pattern": pattern, "a": c(a), "b": c(b), "eye": c(eye), "collar": c(collar)]
    }
}

enum Look: Codable, Hashable {
    case named(String), mine
    func js(_ paint: Paint) -> Any { switch self { case .named(let n): return n; case .mine: return paint.js } }
}

enum ChoreKind: String, Codable, CaseIterable, Identifiable {
    case laundry, dishes, clean, bins, errand
    var id: String { rawValue }
    var label: String { ["laundry": "Laundry", "dishes": "Dishes", "clean": "Cleaning", "bins": "Bins", "errand": "Errand"][rawValue]! }
    var monster: String { ["laundry": "Sock", "dishes": "Plate", "clean": "Dust", "bins": "Bag", "errand": "Letter"][rawValue]! }
}

struct Chore: Codable, Identifiable, Hashable {
    var id = UUID()
    var title: String
    var kind: ChoreKind
    var daily = true
    var doneOn: String?
    var paidOn: String?
}
struct Exercise: Codable, Identifiable, Hashable {
    var id = UUID()
    var title: String
    var doneOn: String?
}

enum Prize: Codable, Hashable, Identifiable {
    case cat(String), outfit(String), hue(String), pattern(String), toy(String), plush(String), food(String), coins(Int)
    var id: String { "\(self)" }
    var name: String { switch self { case .cat(let n), .outfit(let n), .hue(let n), .pattern(let n), .toy(let n), .plush(let n), .food(let n): return n; case .coins(let c): return "\(c) coins" } }
    var what: String {
        switch self {
        case .cat: return "Cat"
        case .outfit(let n): return Catalog.shared.clothes.contains(n) ? "Clothes" : "Costume"
        case .hue: return "Colour"
        case .pattern: return "Pattern"
        case .toy: return "Toy"
        case .plush: return "Soft toy"
        case .food(let n): return Catalog.shared.foodSorts[n] ?? "Food"
        case .coins: return "Coins"
        }
    }
    var rarity: Rarity {
        switch self {
        case .cat(let n): return Catalog.shared.colourful.contains(n) ? .rare : .uncommon
        case .outfit(let n): return Catalog.shared.clothes.contains(n) ? .common : .uncommon
        case .pattern, .plush: return .uncommon
        case .toy(let n): return Catalog.shared.rareToys.contains(n) ? .rare : .uncommon
        case .hue, .food, .coins: return .common
        }
    }
}
enum Rarity: String { case common = "Common", uncommon = "Uncommon", rare = "Rare" }
extension Rarity { var rank: Int { switch self { case .common: 0; case .uncommon: 1; case .rare: 2 } } }

struct Save: Codable {
    var started = false
    var coins = 0, packs = 0, opened = 0, sinceRare = 0, fights = 0
    var chores = [Chore(title: "Do a load of laundry", kind: .laundry), Chore(title: "Wash the dishes", kind: .dishes), Chore(title: "Sweep the floor", kind: .clean), Chore(title: "Take the bins out", kind: .bins)]
    var exercises = [Exercise(title: "10 squats"), Exercise(title: "10 push-ups"), Exercise(title: "30 second plank")]
    var workoutPaidOn: String?, lastActive: String?
    var look = Look.named("Marmalade"), paint = Paint(), outfit = "None"
    var cats: Set<String> = [], outfits: Set<String> = [], hues: Set<String> = ["White", "Cream", "Grey", "Orange", "Yellow"], patterns: Set<String> = ["Plain"]
    var rooms: Set<String> = [], things: Set<String> = [], decor: [String: [String: String]] = [:], box = false
    /// Toys found, and which ones stand in which room. A room holds two; "" is an empty place.
    var toys: Set<String> = [], floors: [String: [String]] = [:]
    /// Food waiting to be eaten, by name. Soft toys found, and the one the cat sleeps with.
    var food: [String: Int] = [:], plushes: Set<String> = ["Fish"], plush = "Fish"
    /// What the cat made on the last day everything was done.
    var baked: String?, bakedOn: String?

    /// Reads a saved game. Anything the file does not mention yet, because it is from an older version, keeps its starting value.
    static func read(_ d: Data) -> Save? {
        guard let old = try? JSONSerialization.jsonObject(with: d) as? [String: Any], let fresh = try? JSONEncoder().encode(Save()), let base = try? JSONSerialization.jsonObject(with: fresh) as? [String: Any],
              let both = try? JSONSerialization.data(withJSONObject: base.merging(old) { $1 }) else { return nil }
        return try? JSONDecoder().decode(Save.self, from: both)
    }
}

/// What ticking something off earned, before the fight adds to it.
struct Battle: Identifiable { let id = UUID(); var title: String, monster: String, coins: Int, comeback: Int, pack: Bool, food: String? = nil }

@MainActor @Observable final class Store {
    static let packPrice = 40
    private(set) var save: Save
    private(set) var today: String
    private let file: URL, now: () -> Date

    init(file: URL = .documentsDirectory.appending(path: "save.json"), now: @escaping () -> Date = Date.init) {
        self.file = file; self.now = now; today = Store.day(now())
        let args = UserDefaults.standard
        if !args.bool(forKey: "fresh"), let d = try? Data(contentsOf: file), let s = Save.read(d) { save = s } else { save = Save() }
        #if DEBUG
        if args.bool(forKey: "demo") { save.started = true; save.cats.insert("Marmalade") }
        if args.integer(forKey: "coins") > 0 { save.coins = args.integer(forKey: "coins") }
        if args.integer(forKey: "packs") > 0 { save.packs = args.integer(forKey: "packs") }
        if args.bool(forKey: "alldone") { for i in save.chores.indices { save.chores[i].doneOn = today }; for i in save.exercises.indices { save.exercises[i].doneOn = today } }
        if args.bool(forKey: "all") { save.cats = Set(Catalog.shared.everyday + Catalog.shared.colourful); save.outfits = Set(Catalog.shared.clothes + Catalog.shared.costumes); save.hues = Set(Catalog.shared.hues.keys); save.patterns = Set(Catalog.shared.patterns); save.rooms = Set(Catalog.shared.house.rooms.map(\.name)); for t in Catalog.shared.toys { save.toys.insert(t); standIn(&save, t) }; save.plushes = Set(Catalog.shared.plushes); for f in Catalog.shared.foods { save.food[f] = 2 } }
        if let t = args.string(forKey: "toy"), Catalog.shared.toys.contains(t) { save.toys.insert(t); standIn(&save, t) }
        if args.bool(forKey: "alldone") { bake(&save) }
        if let p = args.string(forKey: "plush") { save.plushes.insert(p); save.plush = p }
        #endif
    }
    private func write() { if let d = try? JSONEncoder().encode(save) { try? d.write(to: file, options: .atomic) } }
    private func change(_ f: (inout Save) -> Void) { f(&save); write() }
    static func day(_ d: Date) -> String { let c = Calendar.current.dateComponents([.year, .month, .day], from: d); return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!) }
    func refreshDay() { let d = Store.day(now()); if d != today { today = d } }

    // The cat
    var catJS: Any { save.look.js(save.paint) }
    var catName: String { if case .named(let n) = save.look { return n }; return "Your cat" }
    func start(with cat: String) { change { $0.started = true; $0.cats.insert(cat); $0.look = .named(cat) } }
    func wear(_ o: String) { change { $0.outfit = o } }
    func choose(_ l: Look) { change { $0.look = l } }
    func paint(_ p: Paint) { change { $0.paint = p; $0.look = .mine } }

    // Chores. A one-off chore leaves the list the day after it is done.
    var chores: [Chore] { save.chores.filter { $0.daily || $0.doneOn == nil || $0.doneOn == today } }
    func isDone(_ c: Chore) -> Bool { c.doneOn == today }
    var workoutDone: Bool { !save.exercises.isEmpty && save.exercises.allSatisfy { $0.doneOn == today } }
    var workoutCount: Int { save.exercises.filter { $0.doneOn == today }.count }
    var hasWorkout: Bool { !save.exercises.isEmpty }
    var doneCount: Int { chores.filter(isDone).count + (workoutDone ? 1 : 0) }
    var totalCount: Int { chores.count + (hasWorkout ? 1 : 0) }
    var allDone: Bool { totalCount > 0 && doneCount == totalCount }

    func saveChore(_ c: Chore) { change { s in if let i = s.chores.firstIndex(where: { $0.id == c.id }) { s.chores[i] = c } else { s.chores.append(c) } } }
    func deleteChore(_ c: Chore) { change { $0.chores.removeAll { $0.id == c.id } } }
    func untick(_ c: Chore) { change { s in if let i = s.chores.firstIndex(where: { $0.id == c.id }) { s.chores[i].doneOn = nil } } }

    /// Ticks a chore off. Coins are paid here, so leaving the fight early never loses them. Each chore pays once a day.
    func finish(_ c: Chore) -> Battle? {
        guard let i = save.chores.firstIndex(where: { $0.id == c.id }), save.chores[i].doneOn != today else { return nil }
        let paid = save.chores[i].paidOn == today; var b: Battle?
        change { s in
            s.chores[i].doneOn = today; guard !paid else { return }
            s.chores[i].paidOn = today
            let back = comeback(&s), first = s.fights == 0 && s.opened == 0 && s.packs == 0
            s.coins += 10 + back; if first { s.packs += 1 }
            b = Battle(title: c.title, monster: c.kind.monster, coins: 10, comeback: back, pack: first, food: serve(&s))
        }
        bakeIfDone()
        return b
    }
    /// Two or more days away earns a small bonus. Nothing is ever taken away.
    private func comeback(_ s: inout Save) -> Int {
        defer { s.lastActive = today }
        guard let l = s.lastActive, let d = Store.date(l), let t = Store.date(today) else { return 0 }
        return (Calendar.current.dateComponents([.day], from: d, to: t).day ?? 0) >= 2 ? 10 : 0
    }
    static func date(_ s: String) -> Date? { let p = s.split(separator: "-").compactMap { Int($0) }; return p.count == 3 ? Calendar.current.date(from: DateComponents(year: p[0], month: p[1], day: p[2])) : nil }

    // Workout
    func tick(_ e: Exercise) { change { s in if let i = s.exercises.firstIndex(where: { $0.id == e.id }) { s.exercises[i].doneOn = s.exercises[i].doneOn == today ? nil : today } } }
    func addExercise(_ t: String) { change { $0.exercises.append(Exercise(title: t)) } }
    func deleteExercises(_ i: IndexSet) { change { $0.exercises.remove(atOffsets: i) } }
    func finishWorkout() -> Battle? {
        guard workoutDone, save.workoutPaidOn != today else { return nil }
        var b: Battle?
        change { s in s.workoutPaidOn = today; let back = comeback(&s); s.coins += 10 + back; s.packs += 1; b = Battle(title: "Baseline workout", monster: "Kettlebell", coins: 10, comeback: back, pack: true, food: serve(&s)) }
        bakeIfDone()
        return b
    }
    func earnFromFight(_ coins: Int) { change { $0.coins += coins; $0.fights += 1 } }

    // Food. Every chore brings something to eat, and a finished day gets a cake or a pastry. The cat is never hungry; there is no harm in leaving it.
    /// Adds one thing to eat, something there is none of if possible.
    @discardableResult private func serve(_ s: inout Save) -> String? {
        let all = Catalog.shared.foods, new = all.filter { s.food[$0, default: 0] == 0 }; guard let f = (new.isEmpty ? all : new).randomElement() else { return nil }
        s.food[f, default: 0] += 1; return f
    }
    private func bakeIfDone() { if allDone && save.bakedOn != today { change { bake(&$0) } } }
    private func bake(_ s: inout Save) {
        let c = Catalog.shared; guard let f = c.foods.filter({ ["Cake", "Pastry"].contains(c.foodSorts[$0]) && $0 != s.baked }).randomElement() else { return }
        s.food[f, default: 0] += 1; s.baked = f; s.bakedOn = today
    }
    var bakedToday: String? { save.bakedOn == today ? save.baked : nil }
    var larder: [(name: String, count: Int)] { Catalog.shared.foods.compactMap { let n = save.food[$0, default: 0]; return n > 0 ? ($0, n) : nil } }
    @discardableResult func eat(_ f: String) -> Bool { guard save.food[f, default: 0] > 0 else { return false }; change { $0.food[f]! -= 1 }; return true }
    func cuddle(_ p: String) { guard save.plushes.contains(p) else { return }; change { $0.plush = p } }

    // The house
    var house: House { Catalog.shared.house }
    func owns(room: String) -> Bool { house.room(room).price == 0 || save.rooms.contains(room) }
    func owns(_ t: House.Thing) -> Bool { t.price == 0 || save.things.contains(t.name) }
    func decor(_ room: String) -> [String: String] { house.room(room).start.merging(save.decor[room] ?? [:]) { $1 } }
    @discardableResult func buy(room: String) -> Bool {
        let p = house.room(room).price; guard !owns(room: room), save.coins >= p else { return false }
        change { $0.coins -= p; $0.rooms.insert(room) }; return true
    }
    @discardableResult func buy(_ t: House.Thing) -> Bool { guard !owns(t), save.coins >= t.price else { return false }; change { $0.coins -= t.price; $0.things.insert(t.name) }; return true }
    func place(_ t: House.Thing, in room: String, spot: String) { guard owns(t) else { return }; change { $0.decor[room, default: [:]][spot] = t.name } }

    // Toys
    /// The room with the desk, and the toys that live on it there instead of on the floor.
    static let study = "Attic", deskToys = ["Laptop", "Journal"]
    func onDesk(in room: String, except playing: String? = nil) -> [String] { room == Store.study ? toys(in: room).filter { Store.deskToys.contains($0) && $0 != playing } : [] }
    func toys(in room: String) -> [String] { save.floors[room] ?? ["", ""] }
    /// Puts a toy down in a room, or picks it up again if it is already there. A full room swaps out its first toy.
    func toggle(toy: String, in room: String) {
        guard save.toys.contains(toy), owns(room: room) else { return }
        change { s in
            let here = s.floors[room]?.firstIndex(of: toy)
            for (r, f) in s.floors { s.floors[r] = f.map { $0 == toy ? "" : $0 } }
            guard here == nil else { return }
            var f = s.floors[room] ?? ["", ""]; f[f.firstIndex(of: "") ?? 0] = toy; s.floors[room] = f
        }
    }
    /// A new toy goes to the first open room with a free place. Toys used sitting down try the rooms with a chair first.
    private func standIn(_ s: inout Save, _ toy: String) {
        let c = Catalog.shared, all = c.house.rooms
        if Store.deskToys.contains(toy) {   // on the desk, even if something else has to move
            var f = s.floors[Store.study] ?? ["", ""]
            if let i = f.firstIndex(of: "") ?? f.firstIndex(where: { !Store.deskToys.contains($0) }) { let was = f[i]; f[i] = toy; s.floors[Store.study] = f; if !was.isEmpty { standIn(&s, was) }; return }
        }
        let chairs = c.lapToys.contains(toy) ? all.filter { $0.name == "Living room" || c.seats[$0.name] != nil } : []
        for r in chairs + all where r.price == 0 || s.rooms.contains(r.name) { var f = s.floors[r.name] ?? ["", ""]; if let i = f.firstIndex(of: "") { f[i] = toy; s.floors[r.name] = f; return } }
    }

    /// Chores that are still open leave their mess in the house. It is the same mess every day, however many days were missed.
    var messes: Set<String> {
        var m = Set(chores.filter { !isDone($0) }.map(\.kind.rawValue)); if hasWorkout && !workoutDone { m.insert("workout") }
        return m.filter { spot(for: $0) != nil }
    }
    /// The room and position of a mess. If its own room is still locked it lies in the living room, or nowhere.
    func spot(for mess: String) -> (room: String, at: CGPoint)? {
        guard let p = house.places[mess] else { return nil }
        if owns(room: p.room) { return (p.room, p.at) }
        return p.fallback.map { (house.rooms[0].name, $0) }
    }

    // Packs
    func wrap(inBox b: Bool) { change { $0.box = b } }
    func buyPack() { guard save.coins >= Store.packPrice else { return }; change { $0.coins -= Store.packPrice; $0.packs += 1 } }
    var missing: [Prize] {
        let c = Catalog.shared
        return c.clothes.filter { !save.outfits.contains($0) }.map(Prize.outfit) + c.costumes.filter { !save.outfits.contains($0) }.map(Prize.outfit)
            + c.hueOrder.filter { !save.hues.contains($0) }.map(Prize.hue) + c.patterns.filter { !save.patterns.contains($0) }.map(Prize.pattern) + c.toys.filter { !save.toys.contains($0) }.map(Prize.toy) + c.plushes.filter { !save.plushes.contains($0) }.map(Prize.plush)
            + (c.everyday + c.colourful).filter { !save.cats.contains($0) }.map(Prize.cat)
    }
    /// Something to eat, which may repeat, and three prizes: something to wear, then a colour, pattern or toy, then anything. Never a repeat while something is missing.
    /// The very first pack always has a toy. Rare cats and toys come up in 1 pack in 4, and always by the fifth pack without one.
    func openPack() -> [Prize] {
        guard save.packs > 0 else { return [] }
        var left = missing.shuffled(), got: [Prize] = []
        func take(_ ok: (Prize) -> Bool) { if let i = left.firstIndex(where: ok) { got.append(left.remove(at: i)) } else if !left.isEmpty { got.append(left.removeFirst()) } else { got.append(.coins(10)) } }
        take { if case .outfit = $0 { return true }; return false }
        let first = save.opened == 0
        take { switch $0 { case .toy: return $0.rarity != .rare; case .hue, .pattern, .plush: return !first; default: return false } }
        let rare = save.sinceRare >= 4 || Int.random(in: 0..<4) == 0
        take { ($0.rarity == .rare) == rare }
        if let f = Catalog.shared.foods.randomElement() { got.append(.food(f)) }
        let hadRare = got.contains { $0.rarity == .rare }
        change { s in
            s.packs -= 1; s.opened += 1; s.sinceRare = hadRare ? 0 : s.sinceRare + 1
            for p in got { switch p { case .cat(let n): s.cats.insert(n); case .outfit(let n): s.outfits.insert(n); case .hue(let n): s.hues.insert(n); case .pattern(let n): s.patterns.insert(n); case .toy(let n): s.toys.insert(n); standIn(&s, n); case .plush(let n): s.plushes.insert(n); s.plush = n; case .food(let n): s.food[n, default: 0] += 1; case .coins(let c): s.coins += c } }
        }
        return got
    }
    /// A mix of what has been found, for the toy box: some of every sort, then whatever else fits. Different each time.
    func toyBox(_ most: Int) -> [Prize] {
        let sorts: [[Prize]] = [save.toys.map(Prize.toy), save.cats.map(Prize.cat), save.outfits.filter { $0 != "None" }.map(Prize.outfit), save.hues.map(Prize.hue) + save.patterns.filter { $0 != "Plain" }.map(Prize.pattern), larder.map { Prize.food($0.name) } + save.plushes.map(Prize.plush)].map { $0.shuffled() }
        let share = [4, 2, 2, 1, 3], first = zip(sorts, share).flatMap { $0.prefix($1) }, rest = zip(sorts, share).flatMap { $0.dropFirst($1) }.shuffled()
        return (first + rest).prefix(most).shuffled()
    }
    /// A prize as a thing that can fall out of a pack, and how many points one drawing unit takes up: a figure of the cat, a tin of paint, or the toy itself.
    func object(_ p: Prize) -> (spec: [String: Any], box: CGRect, size: CGFloat) {
        switch p {
        case .cat(let n): return (["kind": "figure", "cat": n, "fit": "None"], Box.figure("None"), 0.56)
        case .outfit(let n): return (["kind": "figure", "cat": catJS, "fit": n], Box.figure(n), min(0.56, 170 / Box.figure(n).height))   // very tall costumes shrink a little
        case .hue(let n): return (["kind": "tin", "cat": Paint(fur: n, pattern: "Plain").js], Box.tin, 0.8)
        case .pattern: return (["kind": "tin", "cat": picture(p).spec["cat"]!], Box.tin, 0.8)
        case .toy(let n): return (["kind": "toy", "name": n], Box.toy, 0.9)
        case .plush(let n): return (["kind": "plush", "name": n], Box.plush, 1.1)
        case .food(let n): return (["kind": "food", "name": n], Box.food, 0.92)
        case .coins: return (["kind": "bit", "name": "coin"], Box.bit, 1.5)
        }
    }
    /// How a prize is pictured on its card: on a cat, unless it is a toy.
    func picture(_ p: Prize) -> (spec: [String: Any], box: CGRect) {
        func spec(_ cat: Any, _ fit: String) -> [String: Any] { ["kind": "stand", "t": 1.0, "cat": cat, "fit": fit, "aim": [0.25, 0.0]] }
        switch p {
        case .cat(let n): return (spec(n, "None"), Box.portrait("None"))
        case .outfit(let n): return (spec(catJS, n), Box.portrait(n))
        case .hue(let n): return (spec(Paint(fur: n, pattern: "Plain", collar: n == "Orange" ? "Blue" : "Orange").js, "None"), Box.portrait("None"))
        case .pattern(let n): return (spec(Paint(fur: "Cream", pattern: n, a: "Blue", b: "Coral", collar: "Yellow").js, "None"), Box.portrait("None"))
        case .toy(let n): return (["kind": "toy", "name": n], Box.toy.offsetBy(dx: 0, dy: (166 - (Catalog.shared.toyTall[n] ?? 166)) / 2))
        case .plush(let n): return (["kind": "plush", "name": n], Box.plush)
        case .food(let n): return (["kind": "food", "name": n], Box.food.offsetBy(dx: 0, dy: (132 - (Catalog.shared.foodTall[n] ?? 132)) / 2))
        case .coins: return (["kind": "bit", "name": "coin"], Box.bit)
        }
    }
}
