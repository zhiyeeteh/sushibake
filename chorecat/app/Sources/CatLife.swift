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
    }
    /// What the app has asked for, which comes before the cat's own plans.
    struct Order { var spec: [String: Any]; var since: Double; var length: Double? }

    private(set) var spot = SIMD3<Double>(0, 0, 1)
    private(set) var doing: Doing?
    /// How many things it has finished since it last picked up a toy, and when it began this one.
    private(set) var since = 0.0
    var finished = 0
    /// Where its feet are on the floor, the chair it is on or getting on to, and how far up it is: 0 on the floor, 1 on the seat.
    private var base = SIMD3<Double>(0, 0, 1), seat = SIMD3<Double>(0, 0, 1)
    private(set) var up = 0.0
    /// The part of the room it is in or heading for, so the picture can follow it.
    private(set) var heading = 0.0
    private var plan: [Doing] = [], place = "", last = 0.0, arrived = 0.0, following = false
    private static var opened = false

    /// The chair in a room, if it has one worth the name. In the living room it depends on the furniture.
    static func chair(room: String, seat: String?) -> SIMD3<Double>? { Catalog.shared.seats[room == "Living room" ? seat ?? "" : room] }

    /// The kind of thing that goes on in each room. The first room of the day starts with something different from last time.
    static func plan(room: String, seat: String?, open: Bool, sleepy: Bool, bed: Bool, baked: String?, done: Bool, plush: String) -> [Doing] {
        let sit = Doing(kind: "action", name: "Sit", long: 12, sits: true), look = Doing(kind: "action", name: "Look around", long: 6), sleep = Doing(kind: "sleep", name: plush, long: 24, dress: true), tucked = inBed(plush, 24)
        func life(_ n: String, _ times: Double, _ x: Double = 0, _ y: Double = 0, _ k: Double = 1, sits: Bool = false) -> Doing { Doing(name: n, at: [x, y, k], long: (Catalog.shared.lives[n] ?? 6) * times, sits: sits) }
        let chair = chair(room: room, seat: seat)
        func up(_ n: String, _ times: Double) -> Doing { chair.map { Doing(name: n, at: $0, long: (Catalog.shared.lives[n] ?? 6) * times, sits: true, chair: true) } ?? life(n, times, sits: true) }
        let loaf = life("Loaf", 1, -8, 8, 0.86, sits: true), belly = life("Belly up", 1, -8, 6, 0.86, sits: true)
        guard open else { return [look, sit] }
        switch room {
        case "Kitchen" where done: return (baked.map { [Doing(kind: "make", name: $0, long: 9.6, dress: true)] } ?? []) + [Doing(kind: "action", name: "Cook a fish", long: 9, dress: true), Doing(kind: "action", name: "Eat noodles", long: 9, dress: true)]
        case "Bedroom": return sleepy ? [tucked] : [tucked, up("Read", 2), up("Relax", 1), belly, look]
        case _ where sleepy && !bed && room == "Living room": return [sleep]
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
    private var wish: [Doing] = [], askedAt = -10.0
    /// Drops what it is doing and does this instead, then goes back to its own plans.
    func ask(_ d: [Doing], now: Double) { guard let f = d.first else { return }; wish = Array(d.dropFirst()); askedAt = now; finished = 0; doing = f; since = now }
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
        plan = p; doing = nil; if !CatLife.opened, let f = p.first { spot = f.at; base = SIMD3(f.at.x, f.chair ? 2 : f.at.y, f.at.z); seat = f.at; up = f.chair ? 1 : 0; heading = f.at.x }; CatLife.opened = true
    }

    /// One picture of the cat. `order` interrupts: being petted, playing with a toy, or having something to eat.
    /// `chair` is the room's chair, for eating and for toys that are used sitting down.
    func picture(now: Double, order: Order?, walking: Bool, left: Bool, calm: Bool, chair: SIMD3<Double>? = nil) -> [String: Any] {
        let gap = min(0.2, max(0, now - last)); last = now
        if doing == nil || (order == nil && !walking && now - since > doing!.long && arrived > 0) { next(now) }
        let kind = order?.spec["kind"] as? String, petted = kind == "face"
        if !petted {
            let lap = kind == "eat" || kind == "play" && Catalog.shared.lapToys.contains(order!.spec["name"] as? String ?? ""), asked = kind != nil, onto: SIMD3<Double>? = asked ? (lap ? chair : nil) : doing!.chair ? doing!.at : nil
            let to = onto.map { SIMD3($0.x, 2, $0.z) } ?? (asked ? SIMD3(0, 0, 1) : doing!.at); heading = to.x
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
            if step == "Walk" { arrived = 0; return ["kind": "action", "name": "Walk", "t": clock * 1.7, "flip": walking ? left : to.x < base.x, "at": at] }
            if step == "Hop" { arrived = 0; return ["kind": "face", "name": "Bored", "sit": true, "chair": true, "t": clock, "at": at] }
            if arrived == 0 { arrived = now; if order == nil { since = now } }
        }
        var s: [String: Any]
        if let order { s = order.spec; var t = now - max(order.since, petted ? 0 : arrived); if let l = order.length { t = min(t, l) }; s["t"] = t; if petted { s["sit"] = doing!.sits || up > 0 } }
        else { s = ["kind": doing!.kind, "name": doing!.name, "t": now - since]; if doing!.kind == "sleep" { s["plush"] = doing!.name } }
        s["chair"] = up > 0; s["at"] = [spot.x, spot.y, spot.z]; return s
    }
    private func walk(_ to: SIMD3<Double>, _ gap: Double) { let d = to - base, far = (d.x * d.x + d.y * d.y).squareRoot(), step = 210 * gap; if far <= step { base = to } else { base += d * (step / far) } }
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
