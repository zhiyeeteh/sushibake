import SwiftUI

/// What the cat does when it is left alone. It keeps a short plan for the room it is in, walks to where each thing happens, does it, and goes on to the next.
final class CatLife {
    struct Doing: Equatable {
        var kind = "life"
        var name: String
        var at = SIMD3<Double>(0, 0, 1)
        var long: Double
        var sits = false, dress = false
        /// On a chair, the way a person sits. `at` is then the seat.
        var chair = false
        /// Which side the other cat is on, when it is with somebody: 1 for the right, -1 for the left.
        var side = 1.0
        /// Whether that is late at night, when some of them do something else.
        var late = false
        /// What it asks for at a counter.
        var item: String? = nil
    }
    /// What the app has asked for, which comes before the cat's own plans.
    struct Order { var spec: [String: Any]; var since: Double; var length: Double? }

    private(set) var spot = SIMD3<Double>(0, 0, 1)
    /// How high the top of its ears is above that, which is less when it lies down.
    private(set) var tall = 240.0
    private(set) var doing: Doing?
    /// How many things it has finished since it last picked up a toy, and when it began this one.
    private(set) var since = 0.0
    var finished = 0
    /// Where its feet are on the floor, the chair it is on or getting on to, and how far up it is: 0 on the floor, 1 on the seat.
    private var base = SIMD3<Double>(0, 0, 1), seat = SIMD3<Double>(0, 0, 1)
    private(set) var up = 0.0
    private var plan: [Doing] = [], place = "", last = 0.0, arrived = 0.0, following = false
    private static var opened = false

    /// The chair in a room, if it has one worth the name. In the living room it depends on the furniture.
    static func chair(room: String, seat: String?) -> SIMD3<Double>? { Catalog.shared.seats[room == "Living room" ? seat ?? "" : room] }

    /// The kind of thing that goes on in each room. The first room of the day starts with something different from last time.
    static func plan(room: String, seat: String?, open: Bool, sleepy: Bool, bed: Bool, baked: String?, done: Bool, plush: String, guest: Bool = false, weather: Weather = .sun) -> [Doing] {
        if weather == .rain || weather == .snow, let s = Catalog.shared.house.outdoors.first(where: { $0.name == room }) {
            let dry = plan(room: s.name, seat: seat, open: open, sleepy: sleepy, bed: bed, baked: baked, done: done, plush: plush, guest: guest)
            // On wet ground it does not lie down or read, and it looks for a puddle. In the snow by the front door it keeps clear of the snow cat.
            if weather == .rain { return dry.filter { $0.chair || !["Loaf", "Belly up", "Read"].contains($0.name) || sheltered($0.at, in: room) } + outside("puddle", room: room, not: nil) }
            return room == "Front yard" ? dry.map { var d = $0; d.at.x = max(d.at.x + 52, 58); return d } + outside("snowcat", room: room, not: nil) : dry
        }
        let sit = Doing(kind: "action", name: "Sit", long: 12, sits: true), look = Doing(kind: "action", name: "Look around", long: 6), sleep = Doing(kind: "sleep", name: plush, long: 24, dress: true), tucked = inBed(plush, 24)
        func life(_ n: String, _ times: Double, _ x: Double = 0, _ y: Double = 0, _ k: Double = 1, sits: Bool = false) -> Doing { Doing(name: n, at: [x, y, k], long: (Catalog.shared.lives[n] ?? 6) * times, sits: sits) }
        let chair = chair(room: room, seat: seat)
        func up(_ n: String, _ times: Double) -> Doing { chair.map { Doing(name: n, at: $0, long: (Catalog.shared.lives[n] ?? 6) * times, sits: true, chair: true) } ?? life(n, times, sits: true) }
        let loaf = life("Loaf", 1, -8, 8, 0.86, sits: true), belly = life("Belly up", 1, -8, 6, 0.86, sits: true)
        guard open else { return [look, sit] }
        func act(_ n: String, _ long: Double, _ x: Double, _ y: Double = 8, sits: Bool = false) -> Doing { Doing(kind: "action", name: n, at: [x, y, 0.8], long: long, sits: sits) }
        switch room {
        case "Front yard": return [act("Look around", 8, 12), act("Sit", 12, 16, 2, sits: true), life("Loaf", 1, 10, 6, 0.72, sits: true), life("Look out", 1.5, -92, 4, 0.76)]
        case "Café": return [up("Sip coffee", 3), up("Relax", 1), Doing(kind: "eat", name: "Strawberry shortcake", at: chair ?? [0, 0, 1], long: Catalog.shared.eatSeconds, sits: true, chair: true), act("Look around", 6, 96)]
        case "Arcade": return [act("Look around", 6, 30), life("Look out", 1.5, 79, -14, 0.72), act("Sit", 12, 24, 2, sits: true), life("Loaf", 1, 20, 6, 0.72, sits: true)]
        case "Chocolate shop": return [act("Look around", 6, 66), life("Look out", 1.5, -150, -14, 0.72), life("Look out", 1, 100, 0, 0.74), act("Sit", 12, 60, 2, sits: true), life("Loaf", 1, 62, 6, 0.72, sits: true)]
        case "Shops": return [act("Look around", 6, 92), life("Look out", 1.5, 188, 4, 0.76), act("Sit", 12, 92, 2, sits: true)]   // clear of the cart and whoever is waiting at it
        case "Woods": return [log("Read", 2), log("Relax", 1), act("Look around", 6, 20), life("Look out", 1.5, 0, -10, 0.72)]
        case "Picnic lawn": return [picnic(["Egg tart", "Onigiri", "Strawberry milk"].randomElement()!), life("Read", 2, 168, 8, 0.72, sits: true), life("Loaf", 1, 168, 10, 0.7, sits: true), act("Look around", 6, 30), life("Dance", 2, 32, 10, 0.72)]
        case "Park": return [act("Sit", 12, -20, 2, sits: true), life("Read", 2, 10, 2, 0.8, sits: true), life("Loaf", 1, 0, 6, 0.72, sits: true), life("Belly up", 1, 0, 6, 0.72, sits: true), act("Look around", 6, 30)]
        case "Kitchen" where done: return (baked.map { [Doing(kind: "make", name: $0, long: 9.6, dress: true)] } ?? []) + [Doing(kind: "action", name: "Cook a fish", long: 9, dress: true), Doing(kind: "action", name: "Eat noodles", long: 9, dress: true)]
        case "Bedroom": return sleepy ? [tucked] : [tucked, up("Read", 2), up("Relax", 1), belly, look]
        case _ where sleepy && !bed && room == "Living room": return [sleep]
        case "Living room" where guest:   // somebody else has the seat, so it keeps to the right of that
            return [life("Relax", 1, 34, 2, 0.88, sits: true), life("Read", 2, 34, 2, 0.88, sits: true), life("Look out", 2, 62, -22, 0.9), life("Push a cup", 1), life("Loaf", 1, 30, 8, 0.8, sits: true), Doing(kind: "action", name: "Sit", at: [36, 2, 0.88], long: 12, sits: true), hello]
        case "Living room":
            let read = chair == nil ? life("Read", 2, -174, -22, 0.8, sits: true) : up("Read", 2)
            return [up("Relax", 1), up("Sip coffee", 2), read, life("Look out", 2, 52, -22, 0.92), life("Water the plant", 2, -34, 4), life("Push a cup", 1), sit, loaf, belly]
        case "Coffee corner": return [life("Pour a coffee", 2, -30), makeCoffee, up("Sip coffee", 2), up("Relax", 1), loaf]
        case "Attic": return [life("Water the plant", 2, -20, 4), up("Read", 2), up("Relax", 1), loaf, belly]
        case "Laundry room": return [Doing(kind: "action", name: "Carry laundry", long: 6), sit, loaf, look]
        case "Gym": return [Doing(kind: "action", name: "Lift weights", long: 7.2, dress: true), Doing(kind: "action", name: "Skip rope", long: 7.2, dress: true), sit, belly]
        default: return [sit, up("Relax", 1), look, up("Sip coffee", 2), loaf]
        }
    }

    /// Whether there is something over it when it rains: the parasols on the lawn and at the café.
    static func sheltered(_ p: SIMD3<Double>, in place: String) -> Bool {
        switch place { case "Picnic lawn": return abs(p.x + 130) < 105 || abs(p.x - 160) < 88; case "Café": return p.x < -40; default: return false }
    }
    /// Over to the friend in the living room, for a chat.
    static var hello: Doing { meet("guest", x: -168, from: [0, 0, 1]).first ?? Doing(kind: "action", name: "Look around", long: 6) }
    /// On the fallen tree in the woods, and on the free blanket on the lawn.
    static func log(_ n: String, _ times: Double) -> Doing { Doing(name: n, at: [70, -40, 0.72], long: (Catalog.shared.lives[n] ?? 6) * times, sits: true, chair: true) }
    static func picnic(_ food: String) -> Doing { Doing(kind: "eat", name: food, at: [168, 8, 0.72], long: Catalog.shared.eatSeconds, sits: true) }
    /// Under the covers. The bed is got on to the way a chair is.
    static func inBed(_ plush: String, _ long: Double) -> Doing { Doing(kind: "sleep", name: plush, at: Catalog.shared.seats["Bed"] ?? [0, 0, 1], long: long, dress: true, chair: true) }
    /// At the end of the coffee bar, about to go behind it.
    static var makeCoffee: Doing { Doing(name: "Make coffee", at: Catalog.shared.seats["Coffee machine"] ?? [0, 0, 1], long: Catalog.shared.lives["Make coffee"] ?? 8) }

    // MARK: Being asked
    /// The things in a room that can be tapped.
    enum Thing: String, CaseIterable { case left, right, art, window, chair, table, rug }
    /// What is at a point in a room. The window is behind everything else, and the rug is any of the floor.
    static func thing(at p: CGPoint, room: String) -> Thing {
        let tall: [String: Double] = ["Living room": 235, "Kitchen": 205, "Coffee corner": 180, "Laundry room": 135, "Bedroom": 225, "Gym": 130, "Attic": 185]
        if room == "Living room" && p.x > 100 && p.y > -56 && p.y < 22 { return .table }
        if p.y > -14 { return .rug }
        if room == "Bedroom" && p.x < 90 && p.y > -132 { return .left }   // the bed reaches past the middle of the room
        if p.x < -98 { return p.y < -254 ? .art : .left }
        if p.x < -60 && room == "Living room" && p.y > -210 { return .left }
        if p.x > 102 && p.y > -(tall[room] ?? 200) { return .right }
        if abs(p.x) < 98 && p.y > (room == Store.study ? -300 : -215) && room != "Bedroom" && chair(room: room, seat: nil) != nil { return .chair }
        return p.y < -130 ? .window : .rug
    }
    /// What the cat does about it: one thing, or a few in a row. Empty when there is nothing to do, or when the app opens a page instead.
    static func asked(_ t: Thing, room: String, set: [String: String], plush: String, not now: String?) -> [Doing] {
        let c = Catalog.shared, chair = chair(room: room, seat: set["left"]), piece = set[t.rawValue] ?? ""
        func life(_ n: String, _ times: Double, _ x: Double = 0, _ y: Double = 0, _ k: Double = 1, sits: Bool = false) -> Doing { Doing(name: n, at: [x, y, k], long: (c.lives[n] ?? 6) * times, sits: sits) }
        func up(_ n: String, _ times: Double) -> Doing { chair.map { Doing(name: n, at: $0, long: (c.lives[n] ?? 6) * times, sits: true, chair: true) } ?? life(n, times, sits: true) }
        func act(_ n: String, _ long: Double, _ x: Double = 0, _ k: Double = 0.94, dress: Bool = false) -> Doing { Doing(kind: "action", name: n, at: [x, 0, k], long: long, dress: dress) }
        func have(_ food: String) -> Doing { Doing(kind: "eat", name: food, at: chair ?? [0, 0, 1], long: c.eatSeconds, sits: true, chair: chair != nil) }
        let lie = [life("Loaf", 1, -8, 8, 0.86, sits: true), life("Belly up", 1, -8, 6, 0.86, sits: true), Doing(kind: "action", name: "Sit", long: 12, sits: true)].filter { $0.name != now }
        let water = life("Water the plant", 1, -20, 4), look = life("Look out", 1, -150, 4, 0.9)   // with its back to us, at what is on the wall
        // On the chair where the window is high up, so it can see out.
        let out = ["Kitchen", "Coffee corner", "Bedroom", "Attic"].contains(room) ? up("Look out", 1.5) : life("Look out", 1.5, 60, -22, 0.94)
        switch (room, t) {
        case (_, .window): return [out]
        case (_, .rug): return lie.randomElement().map { [$0] } ?? []
        case (_, .table): return [life("Push a cup", 1)]
        case ("Living room", .left): return [chair == nil ? life("Relax", 1, -174, -22, 0.8, sits: true) : up("Relax", 1)]
        case ("Living room", .right): return piece == "Floor lamp" ? [up("Read", 2)] : piece == "Cat tree" ? [Doing(kind: "action", name: "Sit", at: [96, 6, 0.86], long: 8, sits: true)] : [water]
        case ("Living room", .art): return piece == "Bookshelf" ? [life("Look out", 0.5, -150, 4, 0.9), up("Read", 2)] : [look]
        case ("Kitchen", .left): return [life("Reach left", 1, -28, 0, 0.9), have("Milk")]
        case ("Kitchen", .right), ("Kitchen", .art): return [Doing(name: "Fry a fish", at: [12, 0, 0.88], long: 7.2, dress: true)]
        case ("Coffee corner", .left): return [makeCoffee, up("Sip coffee", 2)]
        case ("Coffee corner", .right): return [life("Reach right", 1, 66, 0, 0.9), have(piece == "Pastry case" ? "Croissant" : piece == "Ice cream cart" ? "Strawberry milk" : "Strawberry shortcake")]
        case ("Laundry room", .left): return [life("Reach left", 1, -28, 0, 0.9), act("Carry laundry", 5, -10)]
        case ("Laundry room", .right): return [act("Carry laundry", 5, -10)]
        case ("Bedroom", .left): return [inBed(plush, 14.4)]
        case ("Bedroom", .chair): return [up("Read", 2)]
        case ("Bedroom", .right), ("Gym", .left): return []
        case ("Gym", .right): return [act("Skip rope", 7.2, dress: true)]
        case ("Gym", .art): return [act("Lift weights", 7.2, -90, dress: true)]
        case (Store.study, .chair): return [up("Read", 2)]
        case ("Attic", _): return [water]
        case (_, .chair): return [up("Relax", 1)]
        default: return [look]
        }
    }
    /// What the cat does about something on the street. Empty for the ones that open a page or a door instead.
    static func outside(_ sight: String?, room: String, not now: String?, weather: Weather = .sun) -> [Doing] {
        let c = Catalog.shared, seat = c.seats["Café"] ?? [0, 0, 1]
        // Up to the door, facing it. The app opens it when the cat gets there.
        if let s = c.house.shops.first(where: { $0.place == room && $0.sight == sight }) { return [Doing(kind: "door", name: s.name, at: s.door, long: 3)] }
        func life(_ n: String, _ times: Double, _ x: Double, _ y: Double = 4, _ k: Double = 0.76, sits: Bool = false) -> Doing { Doing(name: n, at: [x, y, k], long: (c.lives[n] ?? 6) * times, sits: sits) }
        func up(_ n: String, _ times: Double) -> Doing { Doing(name: n, at: seat, long: (c.lives[n] ?? 6) * times, sits: true, chair: true) }
        func have(_ food: String, _ at: SIMD3<Double>, chair: Bool) -> Doing { Doing(kind: "eat", name: food, at: at, long: c.eatSeconds, sits: true, chair: chair) }
        switch sight {
        case "door": return []
        case "puddle": return c.house.wet[room]?["puddle"].map { [life("Splash", 3, $0.midX, 14, 0.74)] } ?? []
        case "snowcat": return [life("Look out", 0.7, 36, 6), life("Laugh", 1.5, 36, 6)]
        case nil where weather == .rain: return outside("puddle", room: room, not: nil).first.map { [$0] } ?? [Doing(kind: "action", name: "Sit", at: [16, 2, 0.8], long: 12, sits: true)]
        case "postbox": return [life("Reach left", 1, -160, 10)]
        case "table": return [up("Sip coffee", 2), have("Strawberry shortcake", seat, chair: true)]
        case "sweets": return [life("Look out", 0.7, 150, -8, 0.72), life("Laugh", 1.5, 120, 4, 0.72)]
        case "fountain": return [life("Look out", 0.7, 100, 0, 0.74), life("Laugh", 1.5, 74, 6, 0.74)]
        case "neighbours": return [life("Look out", 1, 150)]
        case "letterbox": return [life("Reach left", 1, -34, 6)]
        case "bins": return [life("Reach right", 1, 6, 6)]
        case "washing": return [life("Look out", 1, -110)]
        case "log": return [log("Read", 2)]
        case "stream": return [life("Look out", 1, -94, 2, 0.72)]
        case "mushrooms": return [life("Look out", 0.7, -150, 14, 0.7), life("Laugh", 1.5, -150, 14, 0.7)]
        case "owl": return [life("Look out", 1, -150, -6, 0.72)]
        case "pines": return [life("Look out", 1, 40, -8, 0.72)]
        case "picnic": return ["Onigiri", "Strawberry shortcake", "Egg tart", "Strawberry milk"].shuffled().prefix(2).map(picnic)
        case "blossom": return [life("Look out", 1, -170, -8, 0.7)]
        case "flags": return [life("Dance", 3, 32, 10, 0.72)]
        case "pond": return [life("Fish", 2, -88, 10, 0.6, sits: true)]
        case "bench": return [life("Look out", 0.7, 60), life("Read", 2, 10, 2, 0.8, sits: true)]
        case "tree": return [life("Look out", 1, -150, -6)]
        case "apples": return [life("Look out", 0.7, 34, -6), have("Milk", [10, 2, 0.76], chair: false)]
        default: let x = room == "Shops" ? 92.0 : room == "Chocolate shop" ? 60 : 10; return [life("Loaf", 1, x, 6, 0.72, sits: true), life("Belly up", 1, x, 6, 0.72, sits: true), Doing(kind: "action", name: "Sit", at: [x + 6, 2, 0.8], long: 12, sits: true)].filter { $0.name != now && (room == "Park" || weather == .snow || $0.name != "Belly up") }.randomElement().map { [$0] } ?? []
        }
    }
    /// The things on the street in words, for VoiceOver.
    static let sightNames = ["puddle": "Jump in the puddle", "snowcat": "Look at the snow cat", "pond": "Try to catch a fish", "bench": "Go to the bench", "tree": "Look at the kite", "apples": "Go to the apple tree", "postbox": "Go to the post box", "packs": "Go into the pack shop", "bakery": "Go into the bakery", "arcade": "Go into the arcade", "chocolate": "Go into the chocolate shop", "fountain": "Look at the fountain", "sweets": "Look at the sweets machine", "log": "Sit on the fallen tree", "stream": "Look at the stream", "mushrooms": "Look at the mushrooms", "owl": "Look at the owl", "pines": "Look at the trees", "picnic": "Have a picnic", "blossom": "Look at the blossom", "flags": "Dance under the flags", "table": "Sit at the café table", "neighbours": "Visit next door", "cafe": "Go into the café", "door": "Go inside", "letterbox": "Check the letterbox", "bins": "Go to the bins", "washing": "Look at the washing"]
    /// How a tap on something is put into words, for VoiceOver.
    static func label(_ t: Thing, room: String, set: [String: String]) -> String? {
        switch (room, t) {
        case (_, .window): return "Look out of the window"
        case (_, .rug): return "Lie on the floor"
        case (_, .table): return "Go to the coffee table"
        case (_, .chair): return chair(room: room, seat: set["left"]) == nil || room == "Living room" ? nil : room == "Bedroom" ? "Sit on the bed" : "Sit on the chair"
        case ("Bedroom", .right), ("Gym", .left): return nil
        default: return set[t.rawValue].map { "Go to the \($0.lowercased())" }
        }
    }
    /// Whether it has nothing left to do that it was asked to.
    var free: Bool { wish.isEmpty && !finishing }
    private var finishing: Bool { guard let d = doing else { return false }; return ["order", "door"].contains(d.kind) || d.item != nil }
    private var wish: [Doing] = [], askedAt = -10.0
    /// Drops what it is doing and does this instead, then goes back to its own plans.
    func ask(_ d: [Doing], now: Double) { guard let f = d.first else { return }; wish = Array(d.dropFirst()); askedAt = now; finished = 0; doing = f; since = now; arrived = 0 }
    /// The cat it is with or on its way to. `since` is when the two got together, or nothing while the other one waits.
    var meeting: (who: String, side: Double, asked: Double, since: Double?)? {
        if let d = later.first { return d.kind == "meet" ? (d.name, d.side, last, nil) : nil }
        guard let d = doing, d.kind == "meet" else { return nil }; return (d.name, d.side, askedAt, arrived > 0 ? since : nil)
    }
    /// Whether it is showing a speech bubble, which goes where its name is.
    var speaking: Bool { guard let m = meeting, let s = m.since, let says = Catalog.shared.house.meet(m.who, late: doing?.late ?? false)?.says else { return false }; return says.contains { $0.contains(last - s) } }
    /// Where its feet are on the ground.
    var feet: SIMD3<Double> { base }
    /// Going over to another cat on the street, which is at `x` in the same place. It stops on the side it comes from, unless that is out of the picture.
    static func meet(_ who: String, x: Double, from feet: SIMD3<Double>, late: Bool = false) -> [Doing] {
        guard let m = Catalog.shared.house.meet(who, late: late) else { return [] }
        var at = m.at, side = x >= feet.x ? 1.0 : -1
        if who == "skater" { at = SIMD3(min(max(feet.x, -190), 190), max(feet.y, 2), feet.z) }
        else if m.gap > 0 { at.x = x - side * m.gap; if abs(at.x) > 190 { side = -side; at.x = x - side * m.gap } } else { side = who == "guest" ? -1 : 1 }
        return [Doing(kind: "meet", name: who, at: at, long: m.long, sits: m.chair, chair: m.chair, side: side, late: late)]
    }
    /// Something to do as soon as it is in the next place, and how much quicker than usual it walks there.
    var later: [Doing] = [], pace = 1.0
    /// The street has the same cat on it everywhere, but places count from their own middle. Going to another place, this keeps the cat where it is until it has walked over.
    func moved(by dx: Double) { base.x += dx; seat.x += dx; spot.x += dx }
    /// Puts it somewhere at once, for when it comes in through a door.
    func stand(at p: SIMD3<Double>) { base = p; spot = p; up = 0; doing = nil }
    /// Straight to where it was going.
    func hurry() { if abs(base.x) > 190 { base.x = 190 * (base.x < 0 ? -1 : 1); up = 0; spot = base } }
    /// Whether it has got to where it does this.
    var there: Bool { arrived > 0 }

    /// Sets the plan when the room, or anything else about it, changes. `key` says when that is.
    func enter(_ key: String, _ next: () -> [Doing]) {
        guard key != place else { return }
        place = key; wish = []; var p = next()
        if p.count > 2 {
            let was = CatLife.opened ? nil : UserDefaults.standard.string(forKey: "openedWith"); repeat { p.shuffle() } while p[0].name == was
            if !CatLife.opened { UserDefaults.standard.set(p[0].name, forKey: "openedWith") }
        }
        #if DEBUG
        if let d = UserDefaults.standard.string(forKey: "doing"), let i = p.firstIndex(where: { $0.name == d }) { p = [p[i]] }
        #endif
        plan = p; doing = nil; if !CatLife.opened, let f = p.first { spot = f.at; base = SIMD3(f.at.x, f.chair ? 2 : f.at.y, f.at.z); seat = f.at; up = f.chair ? 1 : 0 }; CatLife.opened = true
        if !later.isEmpty { let d = later; later = []; ask(d, now: last) }
    }

    /// One picture of the cat. `order` interrupts: being petted, playing with a toy, or having something to eat.
    /// `chair` is the room's chair, for eating and for toys that are used sitting down.
    func picture(now: Double, order: Order?, walking: Bool, left: Bool, calm: Bool, chair: SIMD3<Double>? = nil) -> [String: Any] {
        let gap = min(0.2, max(0, now - last)); last = now; tall = 240
        if doing == nil || (order == nil && !walking && now - since > doing!.long && arrived > 0) { next(now) }
        let kind = order?.spec["kind"] as? String, petted = kind == "face"
        if !petted {
            let lap = kind == "eat" || kind == "play" && Catalog.shared.lapToys.contains(order!.spec["name"] as? String ?? ""), asked = kind != nil, onto: SIMD3<Double>? = asked ? (lap ? chair : nil) : doing!.chair ? doing!.at : nil
            let to = onto.map { SIMD3($0.x, 2, $0.z) } ?? (asked ? SIMD3(0, 0, 1) : doing!.at)
            if asked, doing!.kind == "meet" { next(now) }   // nobody is kept waiting while it eats
            if asked { following = true } else if following { following = false; if doing!.kind != "sleep", now - askedAt > 0.8 { next(now); return picture(now: now, order: nil, walking: walking, left: left, calm: calm, chair: chair) } }
            // Down off one chair, across the floor, and up on to the next.
            var step = ""
            if calm { base = to; seat = onto ?? seat; up = onto == nil ? 0 : 1 }
            else if walking { up = 0; walk(to, gap); step = "Walk" }
            else if up > 0 && (onto == nil || seat != onto!) { up = max(0, up - gap / 0.32); step = "Hop" }
            else if base != to { walk(to, gap); step = "Walk" }
            else if let onto, up < 1 { seat = onto; up = min(1, up + gap / 0.32); step = up < 1 ? "Hop" : "" }
            spot = up > 0 ? base + (seat - base) * up - SIMD3(0, sin(up * .pi) * 34, 0) : base
            let at = [spot.x, spot.y, spot.z], clock = now.truncatingRemainder(dividingBy: 60)
            if step == "Walk" { arrived = 0; return ["kind": "action", "name": "Walk", "t": clock * 1.7 * pace, "flip": walking ? left : to.x < base.x, "at": at] }
            if step == "Hop" { arrived = 0; return ["kind": "face", "name": "Bored", "sit": true, "chair": true, "t": clock, "at": at] }
            if arrived == 0 { arrived = now; if order == nil { since = now } }
        }
        var s: [String: Any]
        if let order { s = order.spec; var t = now - max(order.since, petted ? 0 : arrived); if let l = order.length { t = min(t, l) }; s["t"] = t; if petted { s["sit"] = doing!.sits || up > 0 } }
        else { s = ["kind": doing!.kind, "name": doing!.name, "t": now - since]; if doing!.kind == "sleep" { s["plush"] = doing!.name }; if doing!.kind == "door" { s["kind"] = "life"; s["name"] = "Look out" }; if doing!.kind == "hello" { s["kind"] = "life" }; if let i = doing!.item { s["item"] = i }; if doing!.kind == "meet" { s["side"] = doing!.side; s["late"] = doing!.late; if let l = Catalog.shared.house.meet(doing!.name, late: doing!.late)?.low, l > 0, now - since > l { tall = 165 } } }
        if order == nil, ["Loaf", "Belly up"].contains(doing!.name) { tall = doing!.name == "Loaf" ? 200 : 165 }
        s["chair"] = up > 0; s["at"] = [spot.x, spot.y, spot.z]; return s
    }
    private func walk(_ to: SIMD3<Double>, _ gap: Double) { let d = to - base, far = (d.x * d.x + d.y * d.y).squareRoot(), step = 210 * pace * gap; if far <= step { base = to } else { base += d * (step / far) } }
    private func next(_ now: Double) {
        if !wish.isEmpty { doing = wish.removeFirst(); since = now; finished += 1; return }
        if doing != nil { finished += 1; plan.append(plan.removeFirst()) }
        doing = plan.first ?? Doing(kind: "action", name: "Look around", long: 6); since = now
    }
}

/// The food there is, on a shelf. Tapping something gives it to the cat.
struct Larder: View {
    var busy: Bool, eat: (String) -> Void
    @Environment(Store.self) private var store
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text("To eat").font(Pen.title(24)).padding(.bottom, 2)
            if store.larder.isEmpty { Text("Finish a chore to get something to eat.").font(.body).padding(.vertical, 14) } else {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(alignment: .bottom, spacing: 4) {
                        ForEach(store.larder, id: \.name) { f in
                            Button { eat(f.name) } label: {
                                InkStill(spec: ["kind": "food", "name": f.name], box: Box.food).frame(width: 74)
                                    .overlay(alignment: .topTrailing) { if f.count > 1 { Text("\(f.count)").font(.footnote.weight(.bold)).monospacedDigit().frame(minWidth: 22, minHeight: 22).background(Pen.yellow, in: .circle).overlay(Circle().stroke(Pen.ink, lineWidth: Pen.line)) } }.contentShape(.rect)
                            }.buttonStyle(.plain).accessibilityLabel("\(f.name), \(f.count)").accessibilityHint("Gives it to \(store.catName)").transition(.scale(scale: 0.4, anchor: .bottom).combined(with: .opacity))
                        }
                    }.padding(.horizontal, 10)
                }.disabled(busy)
                // The board it all stands on.
                RoundedRectangle(cornerRadius: 3).fill(Color(red: 0.79, green: 0.545, blue: 0.32)).overlay(RoundedRectangle(cornerRadius: 3).stroke(Pen.ink, lineWidth: Pen.line)).frame(height: 11).padding(.top, -4).accessibilityHidden(true)
            }
        }
    }
}
