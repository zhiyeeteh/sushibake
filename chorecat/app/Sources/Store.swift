import SwiftUI

/// Everything that exists in the drawing code, so the app never keeps its own copy of the names.
final class Catalog {
    static let shared = Catalog()
    /// Things only the player's cat can have, and where each one goes: "face", "ear" or "back".
    let extras: [String], extraSlots: [String: String]
    let everyday: [String], colourful: [String], patterns: [String], hues: [String: String], hueOrder: [String], house: House
    /// Clothes come in pieces, one for each part of the cat. `slots` are the parts, from the head down, and `slot` says where a piece goes. A set is a whole outfit made of pieces, and a costume is one that is more for fun.
    struct Outfit { let name: String, pieces: [String], costume: Bool }
    let slots: [String], wardrobe: [String: [String]], slot: [String: String], sets: [Outfit], costumes: Set<String>, hats: [String: CGFloat]
    let toys: [String], rareToys: [String], toySizes: [String: CGFloat], toyTall: [String: CGFloat], toySeconds: [String: Double], foods: [String], foodSorts: [String: String], foodTall: [String: CGFloat], sips: [String], eatSeconds: Double, plushes: [String], prizes: [String], lives: [String: Double], seats: [String: SIMD3<Double>], lapToys: [String], windows: [String: CGRect]
    private init() {
        let l = InkEngine.shared.lists(), funky = l["funky"] as? [String] ?? []
        extras = l["extras"] as? [String] ?? []; extraSlots = l["extraSlots"] as? [String: String] ?? [:]
        colourful = funky; everyday = (l["cats"] as? [String] ?? []).filter { !funky.contains($0) }
        house = House(l["house"] as? [String: Any] ?? [:], town: l["town"] as? [String: Any] ?? [:], shops: l["shops"] as? [String: Any] ?? [:])
        let parts = (l["pieces"] as? [[String: Any]] ?? []).map { ($0["slot"] as! String, $0["names"] as! [String]) }
        slots = parts.map(\.0); wardrobe = Dictionary(uniqueKeysWithValues: parts); slot = Dictionary(uniqueKeysWithValues: parts.flatMap { p in p.1.map { ($0, p.0) } })
        sets = (l["sets"] as? [[String: Any]] ?? []).map { Outfit(name: $0["name"] as! String, pieces: $0["pieces"] as! [String], costume: $0["costume"] as! Bool) }
        costumes = Set(sets.filter(\.costume).flatMap(\.pieces)); hats = (l["tall"] as? [String: Double] ?? [:]).mapValues { CGFloat($0) }
        patterns = l["patterns"] as? [String] ?? []
        hues = l["hues"] as? [String: String] ?? [:];
        toys = l["toys"] as? [String] ?? []; rareToys = l["rareToys"] as? [String] ?? []; toySizes = (l["toySizes"] as? [String: Double] ?? [:]).mapValues { CGFloat($0) }; toyTall = (l["toyTall"] as? [String: Double] ?? [:]).mapValues { CGFloat($0) }; toySeconds = l["toySeconds"] as? [String: Double] ?? [:]
        foods = l["foods"] as? [String] ?? []; foodSorts = l["foodSorts"] as? [String: String] ?? [:]; foodTall = (l["foodTall"] as? [String: Double] ?? [:]).mapValues { CGFloat($0) }; sips = l["sips"] as? [String] ?? []; eatSeconds = l["eatSeconds"] as? Double ?? 6.4
        plushes = l["plushes"] as? [String] ?? []; prizes = l["prizes"] as? [String] ?? []; lives = l["lives"] as? [String: Double] ?? [:]; lapToys = l["lapToys"] as? [String] ?? []
        seats = (l["seats"] as? [String: [NSNumber]] ?? [:]).mapValues { SIMD3($0[0].doubleValue, $0[1].doubleValue, $0[2].doubleValue) }
        windows = (l["windows"] as? [String: [NSNumber]] ?? [:]).mapValues { CGRect(x: $0[0].doubleValue, y: $0[1].doubleValue, width: $0[2].doubleValue - $0[0].doubleValue, height: $0[3].doubleValue - $0[1].doubleValue) }
        hueOrder = ["White", "Cream", "Yellow", "Orange", "Coral", "Pink", "Magenta", "Lilac", "Purple", "Navy", "Blue", "Sky", "Mint", "Green", "Grey"].filter { l["hues"] != nil && (l["hues"] as! [String: String])[$0] != nil }
    }
    /// What a cat has on is one word for the drawing code: "None", the name of a set, or pieces with a + before each, like "+Hoodie+Jeans".
    func pieces(of outfit: String) -> [String] { outfit.hasPrefix("+") ? outfit.split(separator: "+").map(String.init) : sets.first { $0.name == outfit }?.pieces ?? [] }
    func outfit(_ pieces: [String]) -> String { let on = slots.compactMap { s in pieces.last { slot[$0] == s } }; return on.isEmpty ? "None" : on.map { "+" + $0 }.joined() }
    /// How far up the hat goes.
    func tall(_ outfit: String) -> CGFloat { pieces(of: outfit).compactMap { hats[$0] }.min() ?? 0 }
}

/// The rooms, what can go in them, and where each kind of mess lies. All of it comes from house.js.
struct House {
    struct Thing: Hashable { let name: String, price: Int }
    struct Room { let name: String, price: Int, labels: [String], start: [String: String], things: [String: [Thing]] }
    struct Place { let room: String, at: CGPoint, fallback: CGPoint? }
    /// Someone who lives on the street. `at` is where they stand or sit, and how big they are there. `clip` is the window they are behind. `late` is for the ones that are about from ten at night until six.
    struct Neighbour { let place: String, cat: String, at: SIMD3<Double>, clip: CGRect?, late: Bool }
    /// What happens when the cat goes over to somebody: where it goes, how long it takes, how far from somebody walking past it stops, when it shows a speech bubble, and when it lies down.
    struct Meet { let at: SIMD3<Double>, chair: Bool, long: Double, gap: Double, says: [ClosedRange<Double>], low: Double }
    let meets: [String: Meet], nightMeets: [String: Meet], traffic: Traffic.Rules
    let rooms: [Room], spots: [String], places: [String: Place], views: [String: CGRect]
    /// The street outside, from the park to the front yard. It is open to everyone. `sights` are the things to tap in each place, nearest first.
    let outdoors: [Room], sights: [String: [String: CGRect]], neighbours: [Neighbour]
    /// The puddles there are when it rains, and what somebody has made when it snows.
    let wet: [String: [String: CGRect]], white: [String: [String: CGRect]]
    func sights(_ place: String, _ w: Weather) -> [String: CGRect] { (sights[place] ?? [:]).merging((w == .rain ? wet : w == .snow ? white : [:])[place] ?? [:]) { $1 } }
    func meet(_ who: String, late: Bool) -> Meet? { late ? nightMeets[who] ?? meets[who] : meets[who] }
    /// Who is there, by day or late at night.
    func about(late: Bool) -> [Neighbour] { neighbours.filter { $0.late == late } }
    /// The left end of the street, counted the way the drawing counts, and where the middle of each place is.
    let west: Double
    /// What everybody on the street is called, by the name the drawings use.
    let called: [String: String]
    /// The ways there are to say hello.
    let hellos: [String]
    func middle(_ i: Int) -> Double { west + 280 + Double(i) * 560 }
    /// The shops on the street that the cat can go into. `sight` is what to tap on the street, `door` is where the door is there. `order` is where it stands at the counter and `seat` where it sits down to eat, inside. In the arcade `machine` is the big claw machine, and `play` is where the cat stands at it.
    struct Shop: Equatable { struct Item: Equatable { let name: String, price: Int, x: Double, y: Double }; let name: String, place: String, sight: String, door: SIMD3<Double>, order: SIMD3<Double>?, seat: SIMD3<Double>?, game: Bool, machine: SIMD3<Double>?, play: SIMD3<Double>?, keeper: String, keeperAt: SIMD3<Double>, guests: [SIMD3<Double>], menu: [Item] }
    let shops: [Shop], orderLong: Double, orderHome: Double, claw: SIMD3<Double>
    /// The big claw machine: what you see into, how far right the way out for prizes goes, how high the wall beside it is, and where the claw lets go.
    let glass: CGRect, pen: (wall: Double, high: Double, home: Double)
    func shop(_ n: String) -> Shop? { shops.first { $0.name == n } }
    /// Everywhere the cat can go, from left to right: along the street, in at the front door, and through the house.
    var stops: [Room] { outdoors + rooms }
    func isOutside(_ n: String) -> Bool { outdoors.contains { $0.name == n } }
    init(_ d: [String: Any], town: [String: Any], shops inside: [String: Any]) {
        func three(_ v: Any?) -> SIMD3<Double>? { guard let n = (v as? [NSNumber])?.map(\.doubleValue), n.count == 3 else { return nil }; return SIMD3(n[0], n[1], n[2]) }
        called = town["called"] as? [String: String] ?? [:]; hellos = town["hellos"] as? [String] ?? ["Wave"]
        west = (town["west"] as? NSNumber)?.doubleValue ?? -280; orderLong = (inside["long"] as? NSNumber)?.doubleValue ?? 5; orderHome = (inside["home"] as? NSNumber)?.doubleValue ?? 6; claw = three(inside["claw"]) ?? [0, 0, 1]
        let g = (inside["glass"] as? [NSNumber] ?? [0, 0, 1, 1]).map(\.doubleValue), pit = inside["pen"] as? [String: NSNumber] ?? [:]; glass = CGRect(x: g[0], y: g[1], width: g[2], height: g[3]); pen = (pit["wall"]?.doubleValue ?? 0, pit["high"]?.doubleValue ?? 0, pit["home"]?.doubleValue ?? 0)
        shops = (inside["shops"] as? [[String: Any]] ?? []).map { s in
            Shop(name: s["name"] as! String, place: s["place"] as! String, sight: s["sight"] as! String, door: three(s["door"])!, order: three(s["order"]), seat: three(s["seat"]), game: s["game"] as? Bool ?? false, machine: three(s["machine"]), play: three(s["play"]), keeper: s["keeper"] as! String, keeperAt: three(s["keeperAt"])!, guests: (s["guests"] as? [Any] ?? []).compactMap(three),
                 menu: (s["menu"] as? [[String: Any]] ?? []).map { .init(name: $0["name"] as! String, price: ($0["price"] as! NSNumber).intValue, x: ($0["x"] as! NSNumber).doubleValue, y: ($0["y"] as! NSNumber).doubleValue) })
        }
        func rect(_ n: [NSNumber]) -> CGRect { CGRect(x: n[0].doubleValue, y: n[1].doubleValue, width: n[2].doubleValue, height: n[3].doubleValue) }
        outdoors = (town["places"] as? [String] ?? []).map { Room(name: $0, price: 0, labels: [], start: [:], things: [:]) }
        func areas(_ k: String) -> [String: [String: CGRect]] { (town[k] as? [String: [String: [NSNumber]]] ?? [:]).mapValues { $0.mapValues(rect) } }
        sights = areas("sights"); wet = areas("wet"); white = areas("white")
        neighbours = (town["folk"] as? [[String: Any]] ?? []).map { f in
            let a = (f["at"] as! [NSNumber]).map(\.doubleValue), c = (f["clip"] as? [NSNumber] ?? []).map(\.doubleValue)
            return Neighbour(place: f["place"] as! String, cat: f["cat"] as! String, at: SIMD3(a[0], a[1], a[2]), clip: c.count == 4 ? CGRect(x: c[0], y: c[1], width: c[2] - c[0], height: c[3] - c[1]) : nil, late: f["late"] as? Bool ?? false)
        }
        func meetings(_ late: Bool) -> [String: Meet] { Dictionary(uniqueKeysWithValues: (town["meets"] as? [[String: Any]] ?? []).filter { ($0["late"] as? Bool ?? false) == late }.map { m in
            func n(_ k: String) -> Double { (m[k] as? NSNumber)?.doubleValue ?? 0 }; let a = (m["at"] as! [NSNumber]).map(\.doubleValue)
            return (m["who"] as! String, Meet(at: SIMD3(a[0], a[1], a[2]), chair: m["chair"] as? Bool ?? false, long: n("long"), gap: n("gap"), says: (m["says"] as? [[NSNumber]] ?? []).map { $0[0].doubleValue...$0[1].doubleValue }, low: n("low")))
        }) }
        meets = meetings(false); nightMeets = meetings(true)
        traffic = Traffic.Rules(town["street"] as? [String: Any] ?? [:], west: west)
        spots = d["spots"] as? [String] ?? []
        rooms = (d["rooms"] as? [[String: Any]] ?? []).map { r in
            Room(name: r["name"] as! String, price: r["price"] as! Int, labels: r["labels"] as! [String], start: r["start"] as! [String: String],
                 things: (r["things"] as! [String: [[String: Any]]]).mapValues { $0.map { Thing(name: $0["name"] as! String, price: $0["price"] as! Int) } })
        }
        places = (d["places"] as? [String: [Any]] ?? [:]).mapValues { v in
            let n = v.dropFirst().map { CGFloat(($0 as! NSNumber).doubleValue) }
            return Place(room: v[0] as! String, at: CGPoint(x: n[0], y: n[1]), fallback: n.count > 3 ? CGPoint(x: n[2], y: n[3]) : nil)
        }
        views = (d["views"] as? [String: [NSNumber]] ?? [:]).mapValues(rect)
    }
    func room(_ n: String) -> Room { stops.first { $0.name == n } ?? rooms[0] }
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
    case laundry, dishes, clean, bins, groceries, cooking, plants, repairs, bills, subscriptions, emails, calls, appointments, study, errand, other
    var id: String { rawValue }
    var label: String { ["laundry": "Laundry", "dishes": "Dishes", "clean": "Cleaning", "bins": "Bins", "errand": "Errand", "groceries": "Groceries", "cooking": "Cooking", "plants": "Plants", "repairs": "Repairs", "bills": "Bills", "subscriptions": "Subscriptions", "emails": "Emails", "calls": "Phone calls", "appointments": "Appointments", "study": "Work or study", "other": "Anything else"][rawValue]! }
    var monster: String { ["laundry": "Sock", "dishes": "Plate", "clean": "Dust", "bins": "Bag", "errand": "Letter", "groceries": "Groceries", "cooking": "Pan", "plants": "Watering can", "repairs": "Toolbox", "bills": "Bill", "subscriptions": "Calendar", "emails": "Mail", "calls": "Phone", "appointments": "Clock", "study": "Books", "other": "Note"][rawValue]! }
    /// Whether a new one starts out as an everyday chore.
    var daily: Bool { [.laundry, .dishes, .clean, .bins, .cooking, .plants].contains(self) }
    /// What it leaves lying in the house until it is done. Some kinds share one, so a long list does not fill every room.
    var mess: String {
        switch self {
        case .laundry, .dishes, .clean, .bins, .errand, .groceries, .plants, .repairs: rawValue
        case .cooking: "dishes"
        case .bills, .subscriptions, .emails, .calls, .appointments, .study, .other: "papers"
        }
    }
}

struct Chore: Codable, Identifiable, Hashable {
    var id = UUID()
    var title: String
    var kind: ChoreKind
    var daily = true
    var doneOn: String?
    var paidOn: String?
    /// Only for one that comes from Apple Reminders: which one it is, the day it was due, and if it repeats there.
    var reminder: String?, due: String?, repeats: Bool?
    /// Ticked off in Reminders, and its fight is still to come.
    var waiting: Bool?
    var linked: Bool { reminder != nil }
    /// A repeating reminder gets a new id for the copy that was ticked off, so the name and the date count as well.
    func matches(_ r: Reminder) -> Bool { linked && due == r.due && (reminder == r.id || title == r.title) }
}
struct Exercise: Codable, Identifiable, Hashable {
    var id = UUID()
    var title: String
    var doneOn: String?
}

enum Prize: Codable, Hashable, Identifiable {
    case cat(String), piece(String), extra(String), hue(String), pattern(String), toy(String), plush(String), food(String), coins(Int)
    var id: String { "\(self)" }
    var name: String { switch self { case .cat(let n), .piece(let n), .extra(let n), .hue(let n), .pattern(let n), .toy(let n), .plush(let n), .food(let n): return n; case .coins(let c): return "\(c) coins" } }
    var what: String {
        switch self {
        case .cat: return "Cat"
        case .piece(let n): return Catalog.shared.slot[n] ?? "Clothes"
        case .extra: return "Accessory"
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
        case .piece(let n): return Catalog.shared.costumes.contains(n) ? .uncommon : .common
        case .pattern, .plush, .extra: return .uncommon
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
    var cats: Set<String> = [], pieces: Set<String> = [], hues: Set<String> = ["White", "Cream", "Grey", "Orange", "Yellow"], patterns: Set<String> = ["Plain"]
    var rooms: Set<String> = [], things: Set<String> = [], decor: [String: [String: String]] = [:], box = false
    /// Toys found, and which ones stand in which room. A room holds two; "" is an empty place.
    var toys: Set<String> = [], floors: [String: [String]] = [:]
    /// Food waiting to be eaten, by name. Soft toys found, and the one the cat sleeps with.
    var food: [String: Int] = [:], plushes: Set<String> = ["Fish"], plush = "Fish"
    /// How many times in a row the claw in the arcade came up with nothing.
    var misses = 0
    /// What the cat made on the last day everything was done.
    var baked: String?, bakedOn: String?
    /// What the player calls the cat, whichever cat it is. Accessories found, and the ones it has on.
    var name = "", extras: Set<String> = ["Round glasses", "Flower", "Bow"], wearing: [String] = []
    /// The lists of Apple Reminders that show up as chores, and the icons the player picked for reminders, by name.
    var lists: Set<String> = [], icons: [String: ChoreKind] = [:]
    /// The neighbours: how many hearts each has, the last day each got one, the hearts still to give and the day the last came in.
    var hearts: [String: Int] = [:], seenOn: [String: String] = [:], purse = 0, earnedOn: String?
    /// The reminder there is now, the last one, the day that was done, and how many days apart they come. Then what has not been opened yet, and the photos.
    var note: Note?, lastNote: Note?, kindOn: String?, every = 3, gifts: [Gift] = [], photos: [String: Photo] = [:]
    /// Who has the reminder after this one, picked early so a message on the phone can say it, and the day the one there is now came.
    var nextUp: Note?, askedOn: String?
    /// How the cat says hello.
    var hello = "Wave"
    /// The messages on the phone: whether each kind comes, and at how many minutes after midnight.
    var friendMessage = false, friendAt = 10 * 60, choreMessage = false, choreAt = 19 * 60

    /// Whether workouts from Apple Health count, the last day one did, and what it was.
    var health = false, healthOn: String?, healthNote: String?

    /// Reads a saved game. Anything the file does not mention yet, because it is from an older version, keeps its starting value.
    static func read(_ d: Data) -> Save? {
        guard var old = try? JSONSerialization.jsonObject(with: d) as? [String: Any], let fresh = try? JSONEncoder().encode(Save()), let base = try? JSONSerialization.jsonObject(with: fresh) as? [String: Any] else { return nil }
        // Outfits used to be found whole. Whoever had one gets every piece of it, and keeps on what the cat was wearing.
        if old["pieces"] == nil, let had = old["outfits"] as? [String] { let c = Catalog.shared; old["pieces"] = Array(Set(had.flatMap(c.pieces(of:)))); old["outfit"] = c.outfit(c.pieces(of: old["outfit"] as? String ?? "None")) }
        guard let both = try? JSONSerialization.data(withJSONObject: base.merging(old) { $1 }) else { return nil }
        return try? JSONDecoder().decode(Save.self, from: both)
    }
}

/// What ticking something off earned, before the fight adds to it.
struct Battle: Identifiable { let id = UUID(); var title: String, monster: String, coins: Int, comeback: Int, pack: Bool, food: String? = nil }

@MainActor @Observable final class Store {
    static let packPrice = 40
    private(set) var save: Save
    private(set) var today: String
    private let file: URL
    let now: () -> Date
    @ObservationIgnored let book: ReminderBook?
    @ObservationIgnored let post: Post?
    @ObservationIgnored let gym: WorkoutBook?
    @ObservationIgnored private var sent: [Message]?
    /// What Apple Reminders has for the days after today.
    private(set) var coming: [Reminder] = []
    /// The message on the phone that was just tapped, until the app has gone there.
    var knock: Message.About?
    @ObservationIgnored private var edits = 0   // counts ticks, so an answer from Reminders that is older than a tick is thrown away

    init(file: URL = .documentsDirectory.appending(path: "save.json"), book: ReminderBook? = nil, post: Post? = nil, gym: WorkoutBook? = nil, now: @escaping () -> Date = Date.init) {
        self.file = file; self.now = now; self.book = book; self.post = post; self.gym = gym; today = Store.day(now())
        let args = UserDefaults.standard
        if !args.bool(forKey: "fresh"), let d = try? Data(contentsOf: file), let s = Save.read(d) { save = s } else { save = Save() }
        #if DEBUG
        if args.bool(forKey: "demo") { save.started = true; save.cats.insert("Marmalade") }
        if args.integer(forKey: "coins") > 0 { save.coins = args.integer(forKey: "coins") }
        if args.integer(forKey: "packs") > 0 { save.packs = args.integer(forKey: "packs") }
        if args.bool(forKey: "alldone") { for i in save.chores.indices { save.chores[i].doneOn = today }; for i in save.exercises.indices { save.exercises[i].doneOn = today } }
        if let x = args.string(forKey: "wearing") { save.wearing = x.split(separator: ",").map(String.init); save.extras.formUnion(save.wearing) }
        if let f = args.string(forKey: "fit") { save.pieces.formUnion(f.split(separator: ",").map(String.init)); save.outfit = Catalog.shared.outfit(f.split(separator: ",").map(String.init)) }
        if let n = args.string(forKey: "name") { save.name = n }
        if args.bool(forKey: "all") { save.extras = Set(Catalog.shared.extras); save.cats = Set(Catalog.shared.everyday + Catalog.shared.colourful); save.pieces = Set(Catalog.shared.slot.keys); save.hues = Set(Catalog.shared.hues.keys); save.patterns = Set(Catalog.shared.patterns); save.rooms = Set(Catalog.shared.house.rooms.map(\.name)); for t in Catalog.shared.toys { save.toys.insert(t); standIn(&save, t) }; save.plushes = Set(Catalog.shared.plushes + Catalog.shared.prizes); for f in Catalog.shared.foods { save.food[f] = 2 } }
        if let t = args.string(forKey: "toy"), Catalog.shared.toys.contains(t) { save.toys.insert(t); standIn(&save, t) }
        if args.bool(forKey: "alldone") { bake(&save) }
        if let h = args.string(forKey: "hearts") { for (i, n) in h.split(separator: ",").compactMap({ Int($0) }).enumerated() where i < residents.count { warm(&save, residents[i].cat, n) }; if !args.bool(forKey: "gifts") { save.gifts.forEach(opened) } }
        if args.integer(forKey: "purse") > 0 { save.purse = args.integer(forKey: "purse") }
        if let h = args.string(forKey: "hello") { save.hello = h }
        if let w = args.string(forKey: "note") { save.note = Note(who: w, idea: 1) }
        if let p = args.string(forKey: "plush") { save.plushes.insert(p); save.plush = p }
        #endif
        post?.tapped = { [weak self] in self?.refreshDay(); self?.knock = $0 }
        askAround(); send()
    }
    private func write() { if let d = try? JSONEncoder().encode(save) { try? d.write(to: file, options: .atomic) } }
    func change(_ f: (inout Save) -> Void) { f(&save); write(); send() }
    /// Gives the phone the new messages, if anything about them changed.
    private func send() { guard let post else { return }; let m = messages; if m != sent { sent = m; post.send(m) } }
    func message(_ a: Message.About, on: Bool) { change { if a == .friends { $0.friendMessage = on } else { $0.choreMessage = on } } }
    func message(_ a: Message.About, at t: Int) { change { if a == .friends { $0.friendAt = t } else { $0.choreAt = t } } }
    static func day(_ d: Date) -> String { let c = Calendar.current.dateComponents([.year, .month, .day], from: d); return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!) }
    func refreshDay() { let d = Store.day(now()); if d != today { today = d }; askAround(); sent = nil; send() }

    // The cat
    /// The player's cat for the drawing code, with its accessories. The neighbours are only ever a name, so they never have any.
    var catJS: Any { dressed(in: save.wearing) }
    func dressed(in extras: [String]) -> Any {
        let cat = save.look.js(save.paint); if extras.isEmpty { return cat }
        var c = cat as? [String: Any] ?? ["name": cat]; c["extras"] = extras; return c
    }
    var catName: String { save.name.isEmpty ? breed : save.name }
    /// Which cat it is, apart from what it is called.
    var breed: String { Store.breed(save.look) }
    private static func breed(_ l: Look) -> String { if case .named(let n) = l { return n }; return "Your cat" }
    func start(with cat: String) { change { $0.started = true; $0.cats.insert(cat); $0.look = .named(cat) }; askAround() }
    /// The pieces the cat has on, from the head down.
    var on: [String] { Catalog.shared.pieces(of: save.outfit) }
    /// Puts a piece on in place of whatever was there, or takes it off.
    func wear(_ n: String) { guard save.pieces.contains(n) else { return }; let on = on; dress(on.contains(n) ? on.filter { $0 != n } : on + [n]) }
    func bare(_ slot: String) { dress(on.filter { Catalog.shared.slot[$0] != slot }) }
    /// Changes into exactly these pieces.
    func dress(_ l: [String]) { change { $0.outfit = Catalog.shared.outfit(l) } }
    func call(_ name: String) { change { $0.name = String(name.trimmingCharacters(in: .whitespacesAndNewlines).prefix(16)) } }
    /// Puts an accessory on or takes it off. One at a time on the face, by the ear and on the back.
    func toggle(_ x: String) {
        guard save.extras.contains(x) else { return }; let slot = Catalog.shared.extraSlots
        change { s in if s.wearing.contains(x) { s.wearing.removeAll { $0 == x } } else { s.wearing.removeAll { slot[$0] == slot[x] }; s.wearing.append(x) } }
    }
    func choose(_ l: Look) { change { $0.look = l } }
    func paint(_ p: Paint) { change { $0.paint = p; $0.look = .mine } }

    // Chores. A one-off chore leaves the list the day after it is done.
    var chores: [Chore] { save.chores.filter { $0.daily || $0.doneOn == nil || $0.doneOn == today } }
    func isDone(_ c: Chore) -> Bool { c.doneOn == today }
    var workoutDone: Bool { fromHealth || !save.exercises.isEmpty && save.exercises.allSatisfy { $0.doneOn == today } }
    var workoutCount: Int { save.exercises.filter { $0.doneOn == today }.count }
    var hasWorkout: Bool { fromHealth || !save.exercises.isEmpty }
    var doneCount: Int { chores.filter(isDone).count + (workoutDone ? 1 : 0) }
    var totalCount: Int { chores.count + (hasWorkout ? 1 : 0) }
    var allDone: Bool { totalCount > 0 && doneCount == totalCount }

    func saveChore(_ c: Chore) { change { s in if c.linked { s.icons[c.title.lowercased()] = c.kind }; if let i = s.chores.firstIndex(where: { $0.id == c.id }) { s.chores[i] = c } else { s.chores.append(c) } } }
    func deleteChore(_ c: Chore) { change { $0.chores.removeAll { $0.id == c.id } } }
    func untick(_ c: Chore) {
        change { s in if let i = s.chores.firstIndex(where: { $0.id == c.id }) { s.chores[i].doneOn = nil; s.chores[i].waiting = nil } }
        if let r = reminder(c), let book { edits += 1; let l = save.lists; Task { await book.untick(r, in: l); edits += 1; await sync() } }
    }
    private func reminder(_ c: Chore) -> Reminder? { c.reminder.map { Reminder(id: $0, title: c.title, due: c.due ?? today) } }

    // Apple Reminders
    func use(list: String, _ on: Bool) { change { if on { $0.lists.insert(list) } else { $0.lists.remove(list) } }; Task { await sync() } }
    /// Brings the chores in line with Reminders.
    func sync() async {
        guard let book, !save.lists.isEmpty || save.chores.contains(where: \.linked) else { coming = []; send(); return }
        for _ in 0..<4 {
            let mark = edits, l = save.lists, day = today
            // Two weeks back, so something ticked in Reminders last night still gets its fight today.
            func off(_ n: Int) -> String { Store.date(day).flatMap { Calendar.current.date(byAdding: .day, value: n, to: $0) }.map(Store.day) ?? day }
            let from = off(-14), open = await book.open(in: l, by: off(Message.days)), done = await book.done(in: l, since: from)
            if mark == edits && l == save.lists && day == today { coming = open.filter { $0.due > day }; merge(open: open.filter { $0.due <= day }, done: done); send(); return }
        }
    }
    func merge(open: [Reminder], done: [Reminder]) {
        var s = save
        func kind(_ t: String) -> ChoreKind { s.icons[t.lowercased()] ?? .guess(t) }
        s.chores.removeAll { $0.linked && $0.doneOn != nil && $0.doneOn != today }
        s.chores = s.chores.compactMap { c in
            guard c.linked else { return c }; var c = c
            if let r = open.first(where: { $0.id == c.reminder && $0.due == c.due }) ?? open.first(where: { r in c.matches(r) && !s.chores.contains { $0.reminder == r.id && $0.due == r.due } }) {
                if c.title != r.title { c.title = r.title; c.kind = kind(r.title) }
                c.reminder = r.id; c.repeats = r.repeats; c.doneOn = nil; c.waiting = nil; return c   // open there means open here
            }
            if c.doneOn == today { return c }
            if done.contains(where: c.matches) { c.doneOn = today; c.waiting = c.paidOn == today ? nil : true; return c }
            return nil   // deleted, moved to another day, or its list is no longer shown
        }
        for r in open.sorted(by: { ($0.due, $0.title) < ($1.due, $1.title) }) where !s.chores.contains(where: { $0.reminder == r.id && $0.due == r.due }) {
            s.chores.append(Chore(title: r.title, kind: kind(r.title), daily: false, reminder: r.id, due: r.due, repeats: r.repeats))
        }
        for r in done where r.done == today && r.due <= today && !s.chores.contains(where: { $0.matches(r) }) {
            s.chores.append(Chore(title: r.title, kind: kind(r.title), daily: false, doneOn: today, reminder: r.id, due: r.due, repeats: r.repeats, waiting: true))
        }
        if s.chores != save.chores { change { $0 = s }; bakeIfDone() }
    }

    /// Ticks a chore off. Coins are paid here, so leaving the fight early never loses them. Each chore pays once a day.
    func finish(_ c: Chore) -> Battle? {
        guard let i = save.chores.firstIndex(where: { $0.id == c.id }), save.chores[i].doneOn != today || save.chores[i].waiting == true else { return nil }
        let paid = save.chores[i].paidOn == today; var b: Battle?
        if save.chores[i].doneOn != today, let r = reminder(save.chores[i]) { edits += 1; book?.tick(r) }
        change { s in
            s.chores[i].doneOn = today; s.chores[i].waiting = nil; guard !paid else { return }
            s.chores[i].paidOn = today; earnHeart(&s)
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
        var b: Battle?; let title = fromHealth ? save.healthNote ?? "Workout" : "Baseline workout"   // before the change, which nothing else may read the save during
        change { s in s.workoutPaidOn = today; earnHeart(&s); let back = comeback(&s); s.coins += 10 + back; s.packs += 1; b = Battle(title: title, monster: "Kettlebell", coins: 10, comeback: back, pack: true, food: serve(&s)) }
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
    func bakeIfDone() { if allDone && save.bakedOn != today { change { bake(&$0) } } }
    private func bake(_ s: inout Save) {
        let c = Catalog.shared; guard let f = c.foods.filter({ ["Cake", "Pastry"].contains(c.foodSorts[$0]) && $0 != s.baked }).randomElement() else { return }
        s.food[f, default: 0] += 1; s.baked = f; s.bakedOn = today
    }
    var bakedToday: String? { save.bakedOn == today ? save.baked : nil }
    var larder: [(name: String, count: Int)] { Catalog.shared.foods.compactMap { let n = save.food[$0, default: 0]; return n > 0 ? ($0, n) : nil } }
    @discardableResult func eat(_ f: String) -> Bool { guard save.food[f, default: 0] > 0 else { return false }; change { $0.food[f]! -= 1 }; return true }
    /// Buys something at a counter. It goes on the shelf, and comes off it again when the cat eats it.
    @discardableResult func order(_ i: House.Shop.Item) -> Bool {
        guard save.coins >= i.price else { return false }
        change { $0.coins -= i.price; $0.food[i.name, default: 0] += 1 }; return true
    }
    func cuddle(_ p: String) { guard save.plushes.contains(p) else { return }; change { $0.plush = p } }

    // Friends
    /// The first thing done each day brings a heart to give to a neighbour. It keeps until it is given.
    private func earnHeart(_ s: inout Save) { if s.earnedOn != today, residents.contains(where: { s.hearts[$0.cat, default: 0] < Friendship.full }) { s.purse += 1; s.earnedOn = today } }
    /// Fills in hearts, and wraps up whatever those bring.
    private func warm(_ s: inout Save, _ who: String, _ n: Int) {
        let was = s.hearts[who, default: 0], now = min(Friendship.full, was + n); s.hearts[who] = now; s.seenOn[who] = today
        for (at, kind) in [(Friendship.photo, Gift.Kind.photo), (Friendship.visits, .visits), (Friendship.toy, .toy)] where was < at && now >= at {
            s.gifts.append(Gift(who: who, kind: kind)); if kind == .photo { s.photos[who] = Photo(look: s.look, paint: s.paint, outfit: s.outfit, wearing: s.wearing, breed: Store.breed(s.look)) }
        }
    }
    /// Gives a neighbour a heart, once a day each. Says whether there was one to give.
    @discardableResult func greet(_ who: String) -> Bool {
        guard save.purse > 0, residents.contains(where: { $0.cat == who }), hearts(who) < Friendship.full, save.seenOn[who] != today else { return false }
        change { $0.purse -= 1; warm(&$0, who, 1) }; askAround(); return true
    }
    /// The day the next reminder comes, once the last one is done.
    var nextNote: String? { save.kindOn.flatMap(Store.date).flatMap { Calendar.current.date(byAdding: .day, value: save.every, to: $0) }.map(Store.day) }
    /// Has a neighbour hold up a reminder when it is time for one. It stays until it is done.
    private func askAround() {
        guard save.started else { return }; if save.note != nil { if save.askedOn == nil { change { $0.askedOn = today } }; return }
        let others = residents.map(\.cat).filter { $0 != save.lastNote?.who }, open = others.filter { hearts($0) < Friendship.full }
        let pool = open.isEmpty ? others : open
        if !pool.contains(where: { $0 == save.nextUp?.who }) { guard let who = pool.randomElement() else { return }; let i = idea(not: save.lastNote?.idea); change { $0.nextUp = Note(who: who, idea: i) } }
        if (nextNote ?? today) <= today { change { $0.note = $0.nextUp; $0.nextUp = nil; $0.askedOn = today } }
    }
    private func idea(not old: Int?) -> Int { Friendship.ideas.indices.filter { $0 != old }.randomElement() ?? 0 }
    func anotherIdea() { guard let n = save.note else { return }; let i = idea(not: n.idea); change { $0.note?.idea = i } }
    func remind(every days: Int) { change { $0.every = days }; askAround() }
    /// The kind thing is done. Whoever asked for it likes your cat better.
    func finishNote() -> Warm? {
        guard let n = save.note else { return nil }; let was = hearts(n.who)
        change { warm(&$0, n.who, Friendship.kind); $0.lastNote = n; $0.note = nil; $0.kindOn = today }; askAround()
        return Warm(who: n.who, hearts: hearts(n.who), new: hearts(n.who) - was)
    }
    func sayHello(with n: String) { if house.hellos.contains(n) { change { $0.hello = n } } }
    func opened(_ g: Gift) { change { s in s.gifts.removeAll { $0.id == g.id }; if g.kind == .toy { s.plushes.insert(toyName(g.who)) } } }
    func hang(_ who: String) { change { $0.decor["Living room", default: [:]]["art"] = photoName(who) } }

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
        var m = Set(chores.filter { !isDone($0) }.map(\.kind.mess)); if hasWorkout && !workoutDone { m.insert("workout") }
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
        func left(_ all: [String], _ found: Set<String>, _ make: (String) -> Prize) -> [Prize] { all.filter { !found.contains($0) }.map(make) }
        var l = left(c.slots.flatMap { c.wardrobe[$0] ?? [] }, save.pieces, Prize.piece)
        l += left(c.extras, save.extras, Prize.extra); l += left(c.hueOrder, save.hues, Prize.hue); l += left(c.patterns, save.patterns, Prize.pattern)
        l += left(c.toys, save.toys, Prize.toy); l += left(c.plushes, save.plushes, Prize.plush); l += left(c.everyday + c.colourful, save.cats, Prize.cat); return l
    }
    /// Something to eat, which may repeat, and three prizes: something to wear, then a colour, pattern or toy, then anything. Never a repeat while something is missing.
    /// The very first pack always has a toy. Rare cats and toys come up in 1 pack in 4, and always by the fifth pack without one.
    func openPack() -> [Prize] {
        guard save.packs > 0 else { return [] }
        var left = missing.shuffled(), got: [Prize] = []
        func take(_ ok: (Prize) -> Bool) { if let i = left.firstIndex(where: ok) { got.append(left.remove(at: i)) } else if !left.isEmpty { got.append(left.removeFirst()) } else { got.append(.coins(10)) } }
        take { if case .piece = $0 { return true }; return false }
        let first = save.opened == 0
        take { switch $0 { case .toy: return $0.rarity != .rare; case .hue, .pattern, .plush, .extra: return !first; default: return false } }
        let rare = save.sinceRare >= 4 || Int.random(in: 0..<4) == 0
        take { ($0.rarity == .rare) == rare }
        if let f = Catalog.shared.foods.randomElement() { got.append(.food(f)) }
        let hadRare = got.contains { $0.rarity == .rare }
        change { s in
            s.packs -= 1; s.opened += 1; s.sinceRare = hadRare ? 0 : s.sinceRare + 1
            for p in got { switch p { case .cat(let n): s.cats.insert(n); case .piece(let n): s.pieces.insert(n); case .extra(let n): s.extras.insert(n); case .hue(let n): s.hues.insert(n); case .pattern(let n): s.patterns.insert(n); case .toy(let n): s.toys.insert(n); standIn(&s, n); case .plush(let n): s.plushes.insert(n); s.plush = n; case .food(let n): s.food[n, default: 0] += 1; case .coins(let c): s.coins += c } }
        }
        return got
    }
    /// A mix of what has been found, for the toy box: some of every sort, then whatever else fits. Different each time.
    func toyBox(_ most: Int) -> [Prize] {
        let sorts: [[Prize]] = [save.toys.map(Prize.toy), save.cats.map(Prize.cat), save.pieces.map(Prize.piece) + save.extras.map(Prize.extra), save.hues.map(Prize.hue) + save.patterns.filter { $0 != "Plain" }.map(Prize.pattern), larder.map { Prize.food($0.name) } + save.plushes.map(Prize.plush)].map { $0.shuffled() }
        let share = [4, 2, 2, 1, 3], first = zip(sorts, share).flatMap { $0.prefix($1) }, rest = zip(sorts, share).flatMap { $0.dropFirst($1) }.shuffled()
        return (first + rest).prefix(most).shuffled()
    }
    /// A prize as a thing that can fall out of a pack, and how many points one drawing unit takes up: a figure of the cat, a tin of paint, or the toy itself.
    func object(_ p: Prize) -> (spec: [String: Any], box: CGRect, size: CGFloat) {
        switch p {
        case .cat(let n): return (["kind": "figure", "cat": n, "fit": "None"], Box.figure("None"), 0.56)
        case .piece(let n): return (["kind": "figure", "cat": catJS, "fit": "+" + n], Box.figure("+" + n), min(0.56, 170 / Box.figure("+" + n).height))   // very tall costumes shrink a little
        case .extra(let n): return (["kind": "figure", "cat": dressed(in: [n]), "fit": "None"], Box.figure("None"), 0.56)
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
        case .piece(let n): return (spec(catJS, "+" + n), Box.piece(n))
        case .extra(let n): return (spec(dressed(in: [n]), "None"), Box.portrait("None"))
        case .hue(let n): return (spec(Paint(fur: n, pattern: "Plain", collar: n == "Orange" ? "Blue" : "Orange").js, "None"), Box.portrait("None"))
        case .pattern(let n): return (spec(Paint(fur: "Cream", pattern: n, a: "Blue", b: "Coral", collar: "Yellow").js, "None"), Box.portrait("None"))
        case .toy(let n): return (["kind": "toy", "name": n], Box.toy.offsetBy(dx: 0, dy: (166 - (Catalog.shared.toyTall[n] ?? 166)) / 2))
        case .plush(let n): return (["kind": "plush", "name": n], Box.plush)
        case .food(let n): return (["kind": "food", "name": n], Box.food.offsetBy(dx: 0, dy: (132 - (Catalog.shared.foodTall[n] ?? 132)) / 2))
        case .coins: return (["kind": "bit", "name": "coin"], Box.bit)
        }
    }
}
