import SwiftUI

/// The top of the home screen: the street and the rooms side by side. Swipe, and the cat walks through the doorway into the next one.
/// Rooms use the units of house.js: x from -280 to 280, the cat's feet at y = 0.
struct HouseView: View {
    @Binding var at: Int
    var top: CGFloat
    /// Furniture being tried on in the current room, before it is bought.
    var trying: [String: String]
    /// The mess on show. It lags behind the chores, so it can vanish while the player is watching.
    var messes: Set<String>
    var poof: Poof?
    /// While decorating, tapping a toy chooses it instead of playing with it.
    var decorating = false
    /// The list is hidden and the house has the whole screen.
    var full = false
    var foot: CGFloat = 0
    /// The phone is on its side and the street fills the screen. Then you look along it by dragging, and the cat goes where you tap.
    var wide = false
    /// What the cat is eating now.
    var meal: Meal?
    /// The shop the cat is in, if it is in one.
    @Binding var shop: House.Shop?
    /// What has just been bought there, and what is picked on the menu.
    @Binding var bought: ShopView.Bought?
    /// Somebody the app wants the cat to go and see, and whoever has just come to like it better.
    @Binding var callOn: String?
    @Binding var warm: Warm?
    var pick: (String) -> Void = { _ in }
    /// Opens the picture of the whole house.
    var zoomOut: () -> Void = {}
    var tapped: (Spot) -> Void
    enum Spot { case cat, piece(String) }
    struct Meal: Equatable { let id = UUID(); var food: String, since: Double }
    struct Poof: Equatable { let id = UUID(); var room: String; var at: CGPoint }

    @Environment(Store.self) private var store
    @Environment(\.accessibilityReduceMotion) private var calm
    @State private var drag: CGFloat = 0
    @State private var walk = Walk()
    @State private var petted = 0.0
    @State private var life = CatLife()
    @State private var eye: CGFloat = 0   // the middle of the picture, when the phone is on its side
    @State private var from: CGFloat?   // where a drag along the street began
    @State private var held = 0.0   // until when the street is still sliding
    @State private var petFace = "Happy"
    @State private var playing: (toy: String, since: Double, until: Double)?
    @State private var ring: Ring?   // where the last tap was
    struct Ring: Equatable { let id = UUID(); var at: CGPoint }
    private struct Walk { var until = 0.0, left = false }
    /// The neighbour that was just greeted.
    @State private var greeted: (cat: String, at: Double)?
    @State private var traffic = Traffic()
    /// Everywhere there is to go: the street first, then the rooms.
    private var rooms: [House.Room] { store.house.stops }
    private var outside: Bool { store.house.isOutside(rooms[at].name) }
    static func now() -> Double { Date.timeIntervalSinceReferenceDate }

    static var hour: Int {
        #if DEBUG
        if let h = UserDefaults.standard.string(forKey: "hour").flatMap({ Int($0) }) { return h }
        #endif
        return Calendar.current.component(.hour, from: Date())
    }
    /// Which day it is. The neighbours do and wear something else tomorrow. The night belongs to the day before, so nobody changes clothes at midnight.
    static var day: Int {
        #if DEBUG
        if let d = UserDefaults.standard.string(forKey: "day").flatMap({ Int($0) }) { return d }
        #endif
        return Calendar.current.dateComponents([.day], from: Date(timeIntervalSinceReferenceDate: 0), to: Date().addingTimeInterval(-6 * 3600)).day ?? 0
    }
    static var night: Bool { hour >= 20 || hour < 6 }
    static var sleepy: Bool { hour >= 22 || hour < 6 }

    /// All of a room that is ever on show. How much of it fits depends on the size of the view.
    static let page = CGRect(x: -280, y: -900, width: 560, height: 1250)
    /// Points for one unit of the drawing, and the lowest part of the floor on show. The whole width of a room always fits, up to the door frames. With the list hidden there is more wall above and more floor below.
    static func scale(_ s: CGSize, full: Bool) -> (unit: CGFloat, bottom: CGFloat) {
        guard full else { return (s.width / 560, 96) }
        let u = s.width / 536; return (u, 100 + max(0, s.height / u - 580) * 0.36)
    }
    /// How much of the street's height is on show when the phone is on its side, and the lowest part of it.
    static let wideHeight: CGFloat = 640, wideBottom: CGFloat = 135

    var body: some View {
        GeometryReader { g in
            let w = g.size.width, (u, bottom) = wide ? (g.size.height / Self.wideHeight, Self.wideBottom) : Self.scale(g.size, full: full), box = Self.page, one = 560 * u, ends = wide ? ends(w / u) : 0...0
            let left = (w - one) / 2 - min(max(eye, ends.lowerBound), ends.upperBound) * u, high = g.size.height - (bottom - box.minY) * u
            if let s = shop { ShopView(shop: s, top: top, full: full, bought: $bought, pick: pick, packs: { tapped(.piece("packs")) }, play: { tapped(.piece("claw")) }) { withAnimation(calm ? nil : .easeInOut(duration: 0.35)) { shop = nil } }.transition(.opacity) } else { ZStack(alignment: .topLeading) {
                HStack(spacing: 0) { ForEach(Array(rooms.enumerated()), id: \.element.name) { i, r in room(r, i == at, box, u, near: abs(i - at) <= 1).frame(width: one, height: box.height * u) } }
                    .offset(x: left - CGFloat(at) * one + drag, y: high).frame(width: w, height: g.size.height, alignment: .topLeading).allowsHitTesting(false)
                if wide { crowd(u, left, high, w, ends, front: false) }
                weather(far: true, u, left, high, g.size)
                cat.frame(width: one, height: 420 * u).offset(x: left + drag, y: high + (-390 - box.minY) * u).frame(width: w, height: g.size.height, alignment: .topLeading).allowsHitTesting(false)
                HStack(spacing: 0) { ForEach(rooms, id: \.name) { r in floor(r, box, u).frame(width: one, height: box.height * u) } }.offset(x: left - CGFloat(at) * one + drag, y: high).frame(width: w, height: g.size.height, alignment: .topLeading).allowsHitTesting(false)
                if wide { crowd(u, left, high, w, ends, front: true) }
                weather(far: false, u, left, high, g.size)
                if outside { NameTag(life: life, unit: u, left: left + drag, high: high, place: rooms[at].name) }
                Color.clear.contentShape(.rect).gesture(wide ? nil : swipe(w)).gesture(wide ? look(u, ends) : nil).simultaneousGesture(MagnifyGesture().onEnded { v in if !outside, v.magnification < 0.85 { withAnimation(.snappy) { drag = 0 }; zoomOut() } }).onTapGesture(coordinateSpace: .local) { p in tap(CGPoint(x: (p.x - left) / u - 280, y: (p.y - high) / u + box.minY)) }.accessibilityHidden(true)
                if let ring { RingView().id(ring.id).position(x: left + (ring.at.x + 280) * u, y: high + (ring.at.y - box.minY) * u) }
                if !wide { HStack(spacing: 8) { Coins(amount: store.save.coins).animation(.snappy, value: store.save.coins); Spacer(minLength: 0)
                    Button(action: zoomOut) { Image(systemName: "house.fill").font(.body.weight(.black)).frame(width: 42, height: 42).background(.white, in: .circle).overlay(Circle().stroke(Pen.ink, lineWidth: Pen.line)).contentShape(.circle) }.buttonStyle(.plain).accessibilityLabel("See the whole house")
                    switcher }.padding(.horizontal, 16).padding(.top, max(16, top)) }
                if let warm { WarmTag(warm: warm).id(warm.id).frame(maxWidth: .infinity).padding(.top, wide ? 16 : max(16, top) + 52).transition(.scale(scale: 0.7).combined(with: .opacity)).allowsHitTesting(false) }
                else if outside, !wide, store.save.purse > 0 {
                    HStack(spacing: 6) { Image(systemName: "heart.fill").foregroundStyle(Pen.red); Text("\(store.save.purse) to give") }.font(.subheadline.weight(.semibold)).monospacedDigit().padding(.horizontal, 12).frame(height: 34).background(.white, in: .capsule).overlay(Capsule().stroke(Pen.ink, lineWidth: Pen.line)).padding(.leading, 16).padding(.top, max(16, top) + 50).allowsHitTesting(false)
                        .accessibilityElement(children: .ignore).accessibilityLabel("\(store.save.purse) \(store.save.purse == 1 ? "heart" : "hearts") to give. Visit a neighbour to give one.")
                }
                if store.allDone && rooms[at].name == "Kitchen" {
                    Text("All done. \(store.catName) is making \(store.bakedToday.map { ("AEIOU".contains($0.prefix(1)) ? "an " : "a ") + $0.lowercased() } ?? "dinner").").multilineTextAlignment(.center).font(.subheadline.weight(.semibold)).padding(.horizontal, 14).padding(.vertical, 8).background(.white, in: .capsule).overlay(Capsule().stroke(Pen.ink, lineWidth: Pen.line)).frame(maxWidth: .infinity).padding(.top, max(16, top) + 52)
                }
                if !store.owns(room: rooms[at].name) { door.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom).padding(.bottom, full ? foot : 12) }
            }.transition(.opacity) }
        }
        // The pictures are taller than this view. Clipping hides the rest but it would still take taps meant for the buttons below, so the taps are cut off here too.
        .clipped().contentShape(.rect).onChange(of: wide) { turned() }
        // Back outside it has a look round first, so that it does not go straight in again.
        .onChange(of: shop) { if outside, let d = life.doing, d.kind == "door" { life.ask([.init(kind: "action", name: "Look around", at: d.at, long: 5)], now: Self.now()) } }
        .onChange(of: callOn) { call() }.task(id: at) { await greetings() }
        // The door of a shop opens when the cat is in front of it.
        .task(id: outside && shop == nil) {
            while !Task.isCancelled, outside, shop == nil { try? await Task.sleep(for: .seconds(0.1))
                if !Task.isCancelled, let d = life.doing, d.kind == "door", life.there, let s = store.house.shop(d.name) { Buzz.hit(.medium); withAnimation(calm ? nil : .easeInOut(duration: 0.35)) { shop = s } } }
        }
        #if DEBUG
        .task { // -meet Ragdoll, or walker0, walker1, skater, chat: starts it by itself, for looking at
            guard let who = UserDefaults.standard.string(forKey: "meet") else { return }; try? await Task.sleep(for: .seconds(2))
            let mid = store.house.middle(at), late = Self.sleepy; func bring(_ i: Int, _ x: Double) { for _ in 0..<4000 { if let a = traffic.x(i, Self.now(), late: late), abs(a - mid - x) < 9 { return }; traffic.lag[i] += 0.1 } }
            if who == "chat" { bring(0, 120); bring(1, -55); return }
            if let i = ["walker0", "walker1", "skater"].firstIndex(of: who) { bring(i, UserDefaults.standard.string(forKey: "meetX").flatMap(Double.init) ?? 150); if let x = traffic.x(i, Self.now(), late: late) { see(who, x: x - mid, in: at) } }
            else if let f = store.house.about(late: late).first(where: { $0.cat == who }) { see(who, x: f.at.x, in: at) }
        }
        #endif
    }

    // MARK: Rooms
    private func room(_ r: House.Room, _ here: Bool, _ box: CGRect, _ u: CGFloat, near: Bool) -> some View {
        let set = store.decor(r.name).merging(here ? trying : [:]) { $1 }
        return ZStack(alignment: .topLeading) {
            if store.house.isOutside(r.name) { street(r.name, box, u, near: near || wide) } else if wide { Color.clear } else { InkStill(spec: store.hung(["kind": "room", "name": r.name, "night": Self.night, "weather": Weather.today.rawValue, "set": set, "desk": store.onDesk(in: r.name, except: playing?.toy)]), box: box, detail: near ? 1 : 0.4)
                if near, r.name == Self.parlour, let who = store.visitor { guest(who, seat: set["left"], here, box, u) } }
            if !store.owns(room: r.name) { Color(red: 0.12, green: 0.13, blue: 0.3).opacity(0.72).transition(.opacity) }
        }
    }
    // MARK: Somebody visiting
    static let parlour = "Living room"
    /// The friend who has come round today, when the cat is in the room where they sit.
    private var company: String? { rooms[at].name == Self.parlour ? store.visitor : nil }
    static func seat(_ left: String?) -> SIMD3<Double> { CatLife.chair(room: parlour, seat: left) ?? [-190, -30, 0.72] }
    private func guest(_ who: String, seat left: String?, _ here: Bool, _ box: CGRect, _ u: CGFloat) -> some View {
        let b = Box.folk, p = Self.seat(left), me = store.breed, mine = store.save.outfit, day = Self.day, life = life, note = store.save.note?.who == who, hello = store.save.hello
        return InkLive(box: b, fps: here || drag != 0 ? 10 : 2, sharp: 2 / 3) { _ in
            let now = Self.now(); var s: [String: Any] = ["kind": "guest", "who": who, "me": me, "mine": mine, "day": day, "seat": [p.x, p.y, p.z], "note": note, "hello": hello, "t": now.truncatingRemainder(dividingBy: 86400)]
            if let m = life.meeting, m.who == "guest" { s["fps"] = 15.0; if let since = m.since { s["meet"] = ["who": "guest", "t": now - since] as [String: Any] } else { s["wait"] = ["who": "guest", "t": max(0, now - m.asked)] as [String: Any] } }
            return s
        }.frame(width: b.width * u, height: b.height * u).offset(x: (b.minX - box.minX) * u, y: (b.minY - box.minY) * u).allowsHitTesting(false).accessibilityHidden(true)
    }
    private func seeGuest() {
        guard life.meeting?.who != "guest", meal == nil else { return }
        Buzz.hit(.light); stopPlaying(); petted = 0; life.ask([CatLife.hello], now: Self.now())
    }
    /// Goes to whoever the app asks for, once the cat is in the right place.
    private func call() {
        guard let who = callOn else { return }; callOn = nil
        if who == company { seeGuest() } else if let f = around.first(where: { $0.cat == who && $0.place == rooms[at].name }) { see(who, x: f.at.x, in: at) }
    }
    /// The neighbours who are on the street now. A friend who is at your house is not.
    private var around: [House.Neighbour] { let away = store.visitor; return store.house.about(late: Self.sleepy).filter { $0.cat != away } }
    /// When the cat is with a neighbour and there is a heart to give, it gives it.
    private func greetings() async {
        var was: String?
        while !Task.isCancelled { try? await Task.sleep(for: .seconds(0.2)); guard !Task.isCancelled else { return }
            guard let m = life.meeting, m.since != nil else { was = nil; continue }
            guard m.who != was else { continue }; was = m.who
            if let who = m.who == "guest" ? company : m.who, store.greet(who) { Buzz.done(); warm = Warm(who: who, hearts: store.hearts(who), new: 1) } }
    }
    // MARK: The street
    /// One place on the street. It is drawn a little wider than it is, so it runs on into the next one without a gap. Places far away are left out until the cat comes nearer.
    @ViewBuilder private func street(_ n: String, _ box: CGRect, _ u: CGFloat, near: Bool) -> some View {
        if near { InkStill(spec: ["kind": "street", "name": n, "night": Self.night, "weather": Weather.today.rawValue], box: box.insetBy(dx: -3, dy: 0)).frame(width: (box.width + 6) * u, height: box.height * u).background(Self.sky).padding(.horizontal, -3 * u); if !wide { folk(n, box, u, front: false) } }
        else { Self.sky }
    }
    /// Rain, snow or leaves over the part of the picture that is outdoors, which ends at the front door.
    @ViewBuilder private func weather(far: Bool, _ u: CGFloat, _ left: CGFloat, _ high: CGFloat, _ size: CGSize) -> some View {
        let door = left - CGFloat(at) * 560 * u + drag + CGFloat(store.house.outdoors.count) * 560 * u
        // One stop past the door it is still there, so that it slides out of sight with the street.
        if at <= store.house.outdoors.count { WeatherView(kind: Weather.today, night: Self.night, far: far, unit: u, ground: high + (-44 - Self.page.minY) * u, door: door).frame(width: size.width, height: size.height) }
    }
    /// What shows until a place has been drawn.
    private static var sky: Color { Weather.today.sky(night: night) }
    /// The other cats there. The clock is the same everywhere, so somebody walking out of one place walks into the next.
    @ViewBuilder private func folk(_ n: String, _ box: CGRect, _ u: CGFloat, front: Bool) -> some View {
        let b = front ? Box.folkNear : Box.folk, me = store.breed, mine = store.save.outfit, here = rooms[at].name == n, moving = drag != 0, hi = greeted, late = Self.sleepy, day = Self.day, life = life, traffic = traffic, note = store.save.note?.who ?? "", away = store.visitor ?? "", hello = store.save.hello, weather = Weather.today.rawValue
        InkLive(box: b, fps: here || moving ? 10 : 2, sharp: 2 / 3) { _ in
            let now = Self.now(); var s: [String: Any] = ["kind": "folk", "name": n, "weather": weather, "front": front, "me": me, "mine": mine, "late": late, "day": day, "note": note, "away": away, "hello": hello, "t": now.truncatingRemainder(dividingBy: 86400)]
            s.merge(traffic.step(now, with: life.meeting, late: late)) { $1 }; if let hi, now - hi.at < 1.8 { s["greet"] = hi.cat }; return s
        }.frame(width: b.width * u, height: b.height * u).offset(x: (b.minX - box.minX) * u, y: (b.minY - box.minY) * u).allowsHitTesting(false).accessibilityHidden(true)
    }
    /// Which neighbour is at a point in a place, if one is.
    private func neighbour(at p: CGPoint, in place: String) -> House.Neighbour? {
        around.last { f in f.place == place && (f.clip?.contains(p) ?? (abs(p.x - f.at.x) < 100 * f.at.z && p.y > f.at.y - 220 * f.at.z && p.y < f.at.y + 20)) }
    }
    private func tapStreet(_ p: CGPoint) {
        if wide { tapWide(p); return }
        let here = rooms[at].name, mine = abs(p.x - life.spot.x) < 100 * life.spot.z && p.y > life.spot.y - 250 * life.spot.z && p.y < life.spot.y + 30
        if mine { petCat(); return }
        ring = Ring(at: p)
        if let o = other(at: p, in: at) { see(o.who, x: o.x, in: at); return }
        // The nearest thing is the smallest one that the point is in.
        visit(sight(at: p, in: here))
    }
    /// The cat at a point in a place: somebody going past, who is in front of the ones that live there, or one of those.
    private func other(at p: CGPoint, in i: Int) -> (who: String, x: Double)? {
        let off = store.house.middle(i)
        if let m = traffic.hit(CGPoint(x: p.x + off, y: p.y), now: Self.now(), late: Self.sleepy) { return (m.who, m.x - off) }
        return neighbour(at: p, in: rooms[i].name).map { ($0.cat, $0.at.x) }
    }
    /// The cat goes over to somebody, along the street if need be, and the two do something together. While it is eating it only says hello.
    private func see(_ who: String, x: Double, in i: Int) {
        guard life.meeting?.who != who else { return }
        greeted = (who, Self.now()); guard meal == nil else { Buzz.hit(.soft); return }
        let i = who == "skater" ? at : i, by = Double(i - at) * 560; var feet = life.feet; feet.x -= by
        let d = CatLife.meet(who, x: x, from: feet, late: Self.sleepy); guard !d.isEmpty else { return }
        Buzz.hit(.light); stopPlaying(); petted = 0
        if i == at { life.ask(d, now: Self.now()) } else { life.later = d; life.moved(by: -by); eye -= by; at = i }
    }
    private func sight(at p: CGPoint, in place: String) -> String? { store.house.sights(place, Weather.today).filter { $0.value.contains(p) }.min { $0.value.width * $0.value.height < $1.value.width * $1.value.height }?.key }
    private func visit(_ sight: String?) {
        if sight == "door" { go(store.house.outdoors.count); return }
        let d = CatLife.outside(sight, room: rooms[at].name, not: life.doing?.name, weather: Weather.today); guard !d.isEmpty, meal == nil else { return }
        Buzz.hit(.light); stopPlaying(); petted = 0; life.ask(d, now: Self.now())
    }
    // MARK: The whole street, with the phone on its side
    /// How far the middle of the picture can go from the middle of the cat's place, when this many units fit across the screen.
    private func ends(_ across: CGFloat) -> ClosedRange<CGFloat> { let a = CGFloat(at) * 560, lo = across / 2 - 280 - a; return lo...max(lo, CGFloat(store.house.outdoors.count) * 560 - 280 - across / 2 - a) }
    /// Every other cat on the street in one picture, so that nobody is cut in two between places. Only the ones that can be seen are drawn.
    private func crowd(_ u: CGFloat, _ left: CGFloat, _ high: CGFloat, _ w: CGFloat, _ ends: ClosedRange<CGFloat>, front: Bool) -> some View {
        let b = front ? Box.crowdNear : Box.crowd, me = store.breed, mine = store.save.outfit, hi = greeted, late = Self.sleepy, mid = store.house.middle(at) + min(max(eye, ends.lowerBound), ends.upperBound), half = w / 2 / u, gliding = held, west = store.house.west, day = Self.day, life = life, traffic = traffic, note = store.save.note?.who ?? "", away = store.visitor ?? "", hello = store.save.hello, weather = Weather.today.rawValue
        return InkLive(box: b, fps: 10, sharp: 2 / 3) { _ in
            let now = Self.now(), all = now < gliding; var s: [String: Any] = ["kind": "crowd", "weather": weather, "front": front, "me": me, "mine": mine, "late": late, "day": day, "note": note, "away": away, "hello": hello, "t": now.truncatingRemainder(dividingBy: 86400), "lo": all ? west : Double(mid - half), "hi": all ? west + Double(store.house.outdoors.count) * 560 : Double(mid + half)]
            s.merge(traffic.step(now, with: life.meeting, late: late)) { $1 }; if let hi, now - hi.at < 1.8 { s["greet"] = hi.cat }; return s
        }.frame(width: b.width * u, height: b.height * u).offset(x: left - CGFloat(at) * 560 * u, y: high + (b.minY - Self.page.minY) * u).frame(width: w, height: 1, alignment: .topLeading).allowsHitTesting(false).accessibilityHidden(true)
    }
    private func look(_ u: CGFloat, _ ends: ClosedRange<CGFloat>) -> some Gesture {
        func to(_ x: CGFloat) -> CGFloat { min(max((from ?? eye) - x / u, ends.lowerBound), ends.upperBound) }
        return DragGesture(minimumDistance: 10).onChanged { v in if from == nil { from = min(max(eye, ends.lowerBound), ends.upperBound) }; held = .infinity; eye = to(v.translation.width) }
            .onEnded { v in let end = to(v.predictedEndTranslation.width); from = nil; held = Self.now() + 0.7; withAnimation(calm ? nil : .easeOut(duration: 0.6)) { eye = end } }
    }
    /// The cat walks to whatever was tapped, however far along the street it is.
    private func tapWide(_ p: CGPoint) {
        if abs(p.x - life.spot.x) < 100 * life.spot.z && p.y > life.spot.y - 250 * life.spot.z && p.y < life.spot.y + 30 { petCat(); return }
        let i = min(max(at + Int((p.x / 560).rounded()), 0), store.house.outdoors.count - 1), by = CGFloat(i - at) * 560, q = CGPoint(x: p.x - by, y: p.y), there = rooms[i].name
        if let o = other(at: q, in: i) { ring = Ring(at: p); see(o.who, x: o.x, in: i); return }
        let s = sight(at: q, in: there); ring = Ring(at: s == "door" ? p : q)
        guard i != at, s != "door", meal == nil else { visit(s); return }
        life.later = CatLife.outside(s, room: there, not: nil); life.moved(by: -by); petted = 0; stopPlaying(); eye -= by; at = i
        Buzz.hit(.light)
    }
    /// Turned on its side, the picture starts at the cat. Turned back, it goes to the cat, or to the place you were looking at if the cat is out of sight.
    private func turned() {
        walk = Walk(); from = nil; drag = 0; held = 0; life.pace = wide ? 1.45 : 1
        if !wide { life.hurry(); if outside, abs(eye) > 600 { at = min(max(at + Int((eye / 560).rounded()), 0), store.house.outdoors.count - 1) } }
        eye = 0
    }
    // MARK: Toys
    /// Two places on the floor, one either side of the cat.
    private static let places = [CGPoint(x: 132, y: 50), CGPoint(x: -140, y: 54)]
    static func toyRect(_ n: String, _ i: Int, _ room: String) -> CGRect {
        if room == Store.study && n == "Laptop" { return CGRect(x: -52, y: -166, width: 104, height: 70) }
        if room == Store.study && n == "Journal" { return CGRect(x: -100, y: -126, width: 62, height: 48) }
        let k = Catalog.shared.toySizes[n] ?? 0.6, b = Box.toy, p = places[i]; return CGRect(x: p.x + b.minX * k, y: p.y + b.minY * k, width: b.width * k, height: b.height * k) }
    /// Where a tap counts as the toy: only as high as the toy really is, so it does not take taps meant for the furniture behind it.
    static func toyHit(_ n: String, _ i: Int, _ room: String) -> CGRect {
        let r = toyRect(n, i, room); if room == Store.study && Store.deskToys.contains(n) { return r }
        let k = Catalog.shared.toySizes[n] ?? 0.6, high = max(44, (Catalog.shared.toyTall[n] ?? 100) * k + 6), foot = places[i].y + 8; return CGRect(x: r.midX - 78 * k, y: foot - high, width: 156 * k, height: high)
    }
    @ViewBuilder private func toy(_ n: String, _ i: Int, _ room: String, _ box: CGRect, _ u: CGFloat) -> some View {
        if !n.isEmpty, !store.onDesk(in: room).contains(n) { let r = Self.toyRect(n, i, room), out = playing?.toy == n
            InkStill(spec: ["kind": "toy", "name": n], box: Box.toy).frame(width: r.width * u).scaleEffect(out ? 0.4 : 1, anchor: .bottom).opacity(out ? 0 : 1).offset(x: (r.minX - box.minX) * u, y: (r.minY - box.minY) * u)
                .transition(.scale(scale: 0.3, anchor: UnitPoint(x: (r.midX + 280) / 560, y: (r.maxY - box.minY) / box.height)).combined(with: .opacity)).id(n).accessibilityHidden(true)
        }
    }
    private func play(_ n: String) {
        let one = Catalog.shared.toySeconds[n] ?? 3, long = one * max(1, (9 / one).rounded()), end = Self.now() + long
        withAnimation(.snappy(duration: 0.25)) { playing = (n, Self.now(), end) }; Buzz.hit(.medium)
        Task { try? await Task.sleep(for: .seconds(long)); if playing?.until == end { stopPlaying() } }
    }
    private func stopPlaying() { if playing != nil { withAnimation(.snappy(duration: 0.3)) { playing = nil } } }
    /// What lies on the floor in front of the cat: toys, then mess.
    private func floor(_ r: House.Room, _ box: CGRect, _ u: CGFloat) -> some View {
        ZStack(alignment: .topLeading) {
            Color.clear
            ForEach(0..<2, id: \.self) { i in toy(store.toys(in: r.name)[i], i, r.name, box, u) }
            ForEach(messes.sorted().filter { store.spot(for: $0)?.room == r.name }, id: \.self) { m in
                let p = store.spot(for: m)!.at
                InkStill(spec: ["kind": "mess", "name": m], box: Box.mess).frame(width: Box.mess.width * u).offset(x: (p.x + Box.mess.minX - box.minX) * u, y: (p.y + Box.mess.minY - box.minY) * u)
                    .transition(.asymmetric(insertion: .opacity, removal: .scale(scale: 0.2, anchor: UnitPoint(x: (p.x + 280) / 560, y: (p.y - box.minY) / box.height)).combined(with: .opacity))).accessibilityHidden(true)
            }
            if !wide, store.house.isOutside(r.name), let i = rooms.firstIndex(where: { $0.name == r.name }), abs(i - at) <= 1 { folk(r.name, box, u, front: true) }
            if let poof, poof.room == r.name { PoofView().id(poof.id).frame(width: 1, height: 1).offset(x: (poof.at.x - box.minX) * u, y: (poof.at.y - 20 - box.minY) * u) }
        }
    }
    private var switcher: some View {
        HStack(spacing: 0) {
            Button { go(at - 1) } label: { Image(systemName: "chevron.left").font(.body.weight(.black)).frame(width: 34, height: 42).contentShape(.rect) }.disabled(at == 0).opacity(at == 0 ? 0.25 : 1).accessibilityLabel("Previous room")
            Text(rooms[at].name).font(Pen.title(20, .headline)).lineLimit(1).minimumScaleFactor(0.6).frame(maxWidth: 116)
            Button { go(at + 1) } label: { Image(systemName: "chevron.right").font(.body.weight(.black)).frame(width: 34, height: 42).contentShape(.rect) }.disabled(at == rooms.count - 1).opacity(at == rooms.count - 1 ? 0.25 : 1).accessibilityLabel("Next room")
        }
        .buttonStyle(.plain).background(.white, in: .capsule).overlay(Capsule().stroke(Pen.ink, lineWidth: Pen.line))
    }
    private var door: some View {
        let r = rooms[at], short = r.price - store.save.coins
        return Button { withAnimation(.easeOut(duration: 0.5)) { _ = store.buy(room: r.name) }; Buzz.spend() } label: { Text(short > 0 ? "\(short) more coins to open this room" : "Open this room for \(r.price) coins") }
            .buttonStyle(InkButton(fill: short > 0 ? .white : Pen.yellow)).allowsHitTesting(short <= 0)
    }

    // MARK: Walking
    private func swipe(_ w: CGFloat) -> some Gesture {
        DragGesture(minimumDistance: 10).onChanged { v in
            let x = v.translation.width; drag = (at == 0 && x > 0) || (at == rooms.count - 1 && x < 0) ? x / 4 : x   // the cat moves along with its room and carries on with what it is doing
        }.onEnded { v in
            let far = v.predictedEndTranslation.width; settle(min(max(at + (far < -w * 0.4 ? 1 : far > w * 0.4 ? -1 : 0), 0), rooms.count - 1), 0.55)
        }
    }
    private func go(_ i: Int) { guard rooms.indices.contains(i), i != at else { return }; settle(i, 0.85) }
    private func settle(_ to: Int, _ d: Double) {
        if to != at { Buzz.hit(.soft); stopPlaying() }
        if to != at { walk = Walk(until: Self.now() + (calm ? 0 : d * 0.9), left: to < at) }   // it only gets up to go to another room
        withAnimation(calm ? nil : .easeInOut(duration: d)) { at = to; drag = 0 }
    }
    private var cat: some View {
        let js = store.catJS, fit = store.save.outfit, dressed = fit == "None" ? "Auto" : fit, w = walk, here = rooms[at].name, open = store.owns(room: here), done = store.allDone, bed = store.owns(room: "Bedroom"), seat = store.decor(here)["left"], baked = store.bakedToday, plush = store.save.plush, hello = store.save.hello, guest = company, now = Self.now()
        let order: CatLife.Order? = now - petted < 1.6 ? .init(spec: ["kind": "face", "name": petFace], since: petted) : playing.map { .init(spec: ["kind": "play", "name": $0.toy], since: $0.since) } ?? meal.map { .init(spec: ["kind": "eat", "name": $0.food], since: $0.since, length: Catalog.shared.eatSeconds - 0.05) }
        let life = life, calm = calm, sleepy = Self.sleepy, chair = open && guest == nil ? CatLife.chair(room: here, seat: seat) : nil   // the seat is taken when there is a guest
        let things = store.onDesk(in: here, except: playing?.toy), wide = wide, weather = Weather.today, out = outside
        return InkLive(box: Box.stroll) { _ in
            life.enter("\(here)\(open)\(done)\(bed)\(sleepy)\(seat ?? "")\(baked ?? "")\(plush)\(guest ?? "")\(out ? weather.rawValue : "")") { CatLife.plan(room: here, seat: seat, open: open, sleepy: sleepy, bed: bed, baked: baked, done: done, plush: plush, guest: guest != nil, weather: weather) }
            let now = Self.now(); var pic = life.picture(now: now, order: order.flatMap { $0.spec["kind"] as? String == "face" && now - $0.since > 1.6 ? nil : $0 }, walking: now < w.until, left: w.left, calm: calm, chair: chair)
            if wide, let a = pic["at"] as? [Double] { pic["at"] = [0, a[1], a[2]]; pic["shift"] = a[0] }   // it can be far from its own place, so the picture goes along with it
            if out { pic["weather"] = weather.rawValue; if weather == .rain, !CatLife.sheltered(life.spot, in: here) { pic["umbrella"] = "#ef5160" } }
            if here == Store.study && life.up > 0.5 { pic["desk"] = things }   // behind the desk, so the desk is drawn in front of it
            if here == "Bedroom", pic["kind"] as? String == "sleep" { pic["bed"] = seat ?? "" }
            if pic["name"] as? String == "Make coffee" { pic["machine"] = seat ?? "" }
            if pic["kind"] as? String == "meet" { pic["hello"] = hello; if guest != nil { let p = Self.seat(seat); pic["seat"] = [p.x, p.y, p.z] } }
            return pic.merging(["cat": js, "fit": pic["kind"] as? String != "face" && pic["name"] as? String == life.doing?.name && life.doing?.dress == true ? dressed : fit]) { a, _ in a }
        }
        .accessibilityElement().accessibilityLabel("\(store.catName) \(["Café", "Shops", "Arcade", "Chocolate shop"].contains(here) ? "at" : here == "Picnic lawn" ? "on" : "in") the \(here.lowercased())\(outside ? ". " + Weather.today.words : "")").accessibilityHint("Double tap to pet").accessibilityAction { petCat() }
        .accessibilityActions { ForEach(store.toys(in: here).filter { !$0.isEmpty && open }, id: \.self) { n in Button("Play with the \(n.lowercased())") { play(n) } }
            if outside { ForEach(store.house.sights(here, Weather.today).keys.sorted(), id: \.self) { k in if let l = CatLife.sightNames[k] { Button(l) { visit(k) } } }
                ForEach(around.filter { $0.place == here }, id: \.cat) { f in Button("Go and see \(store.called(f.cat))") { see(f.cat, x: f.at.x, in: at) } } }
            else if open { if let g = company { Button("Go and see \(store.called(g))") { seeGuest() } }; ForEach(CatLife.Thing.allCases, id: \.self) { t in if let l = CatLife.label(t, room: here, set: store.decor(here)), t != .table || here == "Living room" { Button(l) { send(to: t) } } } } }
        // Left alone, the cat now and then picks up a toy, but only between two other things.
        .task(id: "\(at)\(decorating)") { life.finished = 0
            while !Task.isCancelled { try? await Task.sleep(for: .seconds(0.4))
                if !Task.isCancelled, life.finished >= 3, Self.now() - life.since < 0.8, !decorating, playing == nil, meal == nil, !Self.sleepy, !(store.allDone && rooms[at].name == "Kitchen"), store.owns(room: rooms[at].name), let n = store.toys(in: rooms[at].name).filter({ !$0.isEmpty }).randomElement() { life.finished = 0; play(n) } } }
        .onChange(of: at) { a, b in if !wide, Self.now() >= walk.until { walk = Walk(until: Self.now() + (calm ? 0 : 0.8), left: b < a) } }
        .onChange(of: meal) { _, m in if m != nil { stopPlaying(); petted = 0 } }
    }
    private func tap(_ p: CGPoint) {
        if outside { tapStreet(p); return }
        let here = rooms[at].name
        if store.owns(room: here), let i = [0, 1].first(where: { let n = store.toys(in: here)[$0]; return !n.isEmpty && n != playing?.toy && Self.toyHit(n, $0, here).contains(p) }) { if decorating { tapped(.piece("toys")) } else { play(store.toys(in: here)[i]) }; return }
        if abs(p.x - life.spot.x) < 100 * life.spot.z && p.y > life.spot.y - 250 * life.spot.z && p.y < life.spot.y + 30 { petCat(); tapped(.cat); return }
        if !decorating, company != nil { let s = Self.seat(store.decor(here)["left"]); if abs(p.x - s.x) < 104 * s.z, p.y > s.y - 240 * s.z, p.y < -14 { ring = Ring(at: p); seeGuest(); return } }
        if !decorating, store.owns(room: here) { ring = Ring(at: p); send(to: CatLife.thing(at: p, room: here)) }
        if p.y < 20 { tapped(.piece(p.x < 0 ? (p.y < -250 ? "art" : "left") : p.y < -250 ? "walls" : "right")) } else { tapped(.piece("rug")) }
    }
    /// Sends the cat to something in the room. Food comes first, so nothing happens while it is eating what you gave it.
    private func send(to t: CatLife.Thing) {
        if company != nil, [.left, .art, .chair].contains(t) { seeGuest(); return }
        var set = store.decor(rooms[at].name); if company != nil { set["left"] = nil }
        let here = rooms[at].name, d = CatLife.asked(t, room: here, set: set, plush: store.save.plush, not: life.doing?.name); guard !d.isEmpty, meal == nil else { return }
        Buzz.hit(.light); stopPlaying(); petted = 0; life.ask(d, now: Self.now())
    }
    private func petCat() { stopPlaying(); petFace = ["Happy", "In love", "Wink", "Blep", "Embarrassed"].randomElement()!; petted = Self.now(); Buzz.hit(.soft) }
}

/// A ring that spreads out from a tap, to show the house heard it.
struct RingView: View {
    @State private var out = false
    var body: some View { Circle().stroke(Pen.ink, lineWidth: 2).background(Circle().stroke(.white, lineWidth: 6)).frame(width: 46, height: 46).scaleEffect(out ? 1.15 : 0.3).opacity(out ? 0 : 1).onAppear { withAnimation(.easeOut(duration: 0.45)) { out = true } }.allowsHitTesting(false).accessibilityHidden(true) }
}

/// A little burst where a mess used to be.
private struct PoofView: View {
    @State private var out = false
    var body: some View {
        ZStack { ForEach(0..<9, id: \.self) { i in
            let a = Double(i) / 9 * 2 * .pi, r = i % 2 == 0 ? 62.0 : 44.0
            InkStill(spec: ["kind": "bit", "name": i % 3 == 0 ? "star" : "puff"], box: Box.bit).frame(width: i % 3 == 0 ? 26 : 38).fixedSize().offset(x: out ? cos(a) * r : 0, y: out ? sin(a) * r * 0.8 : 0).scaleEffect(out ? 1 : 0.3).opacity(out ? 0 : 1)
        } }
        .onAppear { withAnimation(.easeOut(duration: 0.7)) { out = true } }.allowsHitTesting(false).accessibilityHidden(true)
    }
}

/// Takes the place of the list while decorating. Tapping something tries it on in the room above; buying makes it stay.
struct DecoratePanel: View {
    let room: House.Room
    @Binding var spot: String
    @Binding var trying: [String: String]
    var close: () -> Void
    @Environment(Store.self) private var store
    var body: some View {
        let now = store.decor(room.name), pick = trying[spot] ?? now[spot] ?? "", all = (room.things[spot] ?? []) + (spot == "art" && room.name != "Attic" ? store.photoThings : []), chosen = all.first { $0.name == pick }
        VStack(spacing: 0) {
            HStack { Text("Decorate").font(Pen.title(30)); Spacer(); Button("Done", action: close).buttonStyle(InkButton(fill: .white)) }.padding(.horizontal, 16).padding(.top, 12)
            if store.owns(room: room.name) {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) { ForEach((room.name == "Bedroom" ? ["toys", "plush"] : ["toys"]) + store.house.spots, id: \.self) { s in
                        let on = spot == s
                        Button(s == "toys" ? "Toys" : s == "plush" ? "Soft toys" : room.labels[store.house.spots.firstIndex(of: s)!]) { spot = s; Buzz.hit(.light) }.font(.body.weight(.semibold)).padding(.horizontal, 16).frame(height: 44).background(on ? Pen.ink : .white, in: .capsule).foregroundStyle(on ? .white : Pen.ink).buttonStyle(.plain).accessibilityAddTraits(on ? .isSelected : [])
                    } }.padding(.horizontal, 16)
                }.padding(.vertical, 10)
                if spot == "toys" { toys } else if spot == "plush" { plushes } else { ScrollView {
                    LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 3), spacing: 10) {
                        ForEach(all, id: \.self) { t in
                            Button { choose(t) } label: {
                                VStack(spacing: 2) {
                                    InkStill(spec: spot == "art" ? store.photo(named: t.name).map { ["kind": "photo", "photo": $0] } ?? ["kind": "thing", "room": room.name, "spot": spot, "name": t.name] : ["kind": "thing", "room": room.name, "spot": spot, "name": t.name], box: store.house.views[spot]!).frame(height: 78).frame(maxWidth: .infinity).padding(.top, 8)
                                    Text(t.name).font(.footnote.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.7)
                                    Text(store.owns(t) ? "Yours" : "\(t.price) coins").font(.footnote).monospacedDigit().foregroundStyle(Pen.ink.opacity(0.7)).padding(.bottom, 8)
                                }.padding(.horizontal, 4).background(.white, in: .rect(cornerRadius: 14)).overlay(RoundedRectangle(cornerRadius: 14).stroke(Pen.ink, lineWidth: pick == t.name ? Pen.chosen : 0)).contentShape(.rect)
                            }.buttonStyle(.plain).accessibilityAddTraits(pick == t.name ? .isSelected : [])
                        }
                    }.padding(.horizontal, 16).padding(.vertical, 4).padding(.bottom, 12)
                } }
                if let chosen, !store.owns(chosen) {
                    let short = chosen.price - store.save.coins
                    Button(short > 0 ? "\(short) more coins for this" : "Buy for \(chosen.price) coins") {
                        guard store.buy(chosen) else { return }
                        store.place(chosen, in: room.name, spot: spot); trying[spot] = nil; Buzz.spend()
                    }.buttonStyle(InkButton(wide: true)).disabled(short > 0).padding(.horizontal, 16).padding(.vertical, 8)
                }
            } else { Spacer(); Text("Open this room first, then you can decorate it.").font(.body).multilineTextAlignment(.center).padding(30); Spacer() }
        }
    }
    /// Toys only come out of packs. Two fit in a room.
    private var toys: some View {
        let here = store.toys(in: room.name), all = Catalog.shared.toys
        return ScrollView {
            VStack(alignment: .leading, spacing: 10) {
                Text("\(store.save.toys.count) of \(all.count) found. They come out of packs, and two fit in a room.").font(.subheadline.weight(.medium))
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 3), spacing: 10) {
                    ForEach(all.sorted { store.save.toys.contains($0) && !store.save.toys.contains($1) }, id: \.self) { n in
                        let has = store.save.toys.contains(n), on = here.contains(n), other = store.save.floors.first { $0.value.contains(n) }?.key
                        Button { withAnimation(.bouncy(duration: 0.35)) { store.toggle(toy: n, in: room.name) }; Buzz.hit(.light) } label: {
                            VStack(spacing: 2) {
                                InkStill(spec: ["kind": "toy", "name": n], box: Box.toy).colorMultiply(has ? .white : .black).opacity(has ? 1 : 0.16).frame(height: 78).frame(maxWidth: .infinity).padding(.top, 8)
                                Text(has ? n : "Not found yet").font(.footnote.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.7)
                                Text(!has ? " " : on ? "Here" : other ?? "Put away").font(.footnote).foregroundStyle(Pen.ink.opacity(0.7)).lineLimit(1).minimumScaleFactor(0.7).padding(.bottom, 8)
                            }.padding(.horizontal, 4).background(.white, in: .rect(cornerRadius: 14)).overlay(RoundedRectangle(cornerRadius: 14).stroke(Pen.ink, lineWidth: on ? Pen.chosen : 0)).contentShape(.rect)
                        }.buttonStyle(.plain).disabled(!has).accessibilityAddTraits(on ? .isSelected : [])
                    }
                }
            }.padding(.horizontal, 16).padding(.vertical, 4).padding(.bottom, 12)
        }
    }
    /// The cat hugs one of these when it sleeps.
    private var plushes: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 10) {
                Text("\(store.catName) sleeps with one of these. More come out of packs, out of the claw machine in the arcade, and from best friends.").font(.subheadline.weight(.medium))
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 3), spacing: 10) {
                    ForEach(store.littles + Catalog.shared.plushes + Catalog.shared.prizes, id: \.self) { n in
                        let has = store.save.plushes.contains(n), on = store.save.plush == n
                        Button { store.cuddle(n); Buzz.hit(.light) } label: {
                            VStack(spacing: 2) {
                                InkStill(spec: ["kind": "plush", "name": n], box: Box.plush).colorMultiply(has ? .white : .black).opacity(has ? 1 : 0.16).frame(height: 84).frame(maxWidth: .infinity).padding(.top, 8)
                                Text(has ? n : "Not found yet").font(.footnote.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.7).padding(.bottom, 8)
                            }.padding(.horizontal, 4).background(.white, in: .rect(cornerRadius: 14)).overlay(RoundedRectangle(cornerRadius: 14).stroke(Pen.ink, lineWidth: on ? Pen.chosen : 0)).contentShape(.rect)
                        }.buttonStyle(.plain).disabled(!has).accessibilityAddTraits(on ? .isSelected : [])
                    }
                }
            }.padding(.horizontal, 16).padding(.vertical, 4).padding(.bottom, 12)
        }
    }
    private func choose(_ t: House.Thing) {
        Buzz.hit(.light)
        if store.owns(t) { store.place(t, in: room.name, spot: spot); trying[spot] = nil } else { trying[spot] = t.name }
    }
}
