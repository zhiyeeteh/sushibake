import SwiftUI

/// The top of the home screen: five rooms side by side. Swipe, and the cat walks through the doorway into the next one.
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
    /// What the cat is eating now.
    var meal: Meal?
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
    @State private var eye: CGFloat = 0   // the middle of the picture, when the room is wider than the screen
    @State private var from: CGFloat?   // where a swipe across the room began
    @State private var held = 0.0   // until when to leave the picture there
    @State private var petFace = "Happy"
    @State private var playing: (toy: String, since: Double, until: Double)?
    @State private var ring: Ring?   // where the last tap was
    private struct Ring: Equatable { let id = UUID(); var at: CGPoint }
    private struct Walk { var until = 0.0, left = false }
    private var rooms: [House.Room] { store.house.rooms }
    static func now() -> Double { Date.timeIntervalSinceReferenceDate }

    static var hour: Int {
        #if DEBUG
        if let h = UserDefaults.standard.string(forKey: "hour").flatMap({ Int($0) }) { return h }
        #endif
        return Calendar.current.component(.hour, from: Date())
    }
    static var night: Bool { hour >= 20 || hour < 6 }
    static var sleepy: Bool { hour >= 22 || hour < 6 }

    /// All of a room that is ever on show. How much of it fits depends on the size of the view.
    static let page = CGRect(x: -280, y: -770, width: 560, height: 980)
    /// Points for one unit of the drawing, and the lowest part of the floor on show. With the list hidden the room is bigger than the screen is wide, and the picture follows the cat.
    static func scale(_ s: CGSize, full: Bool) -> (unit: CGFloat, bottom: CGFloat) { full ? (max(s.width / 560 * 1.5, s.height / 830), 200) : (s.width / 560, 96) }

    var body: some View {
        GeometryReader { g in
            let w = g.size.width, (u, bottom) = Self.scale(g.size, full: full), box = Self.page, wide = 560 * u, reach = max(0, 280 - w / 2 / u)
            let left = (w - wide) / 2 - min(max(eye, -reach), reach) * u, high = g.size.height - (bottom - box.minY) * u
            ZStack(alignment: .topLeading) {
                HStack(spacing: 0) { ForEach(Array(rooms.enumerated()), id: \.element.name) { i, r in room(r, i == at, box, u, near: abs(i - at) <= 1).frame(width: wide, height: box.height * u) } }
                    .offset(x: left - CGFloat(at) * wide + drag, y: high).frame(width: w, height: g.size.height, alignment: .topLeading).allowsHitTesting(false)
                cat.frame(width: wide, height: 420 * u).offset(x: left, y: high + (-390 - box.minY) * u).frame(width: w, height: g.size.height, alignment: .topLeading).allowsHitTesting(false)
                HStack(spacing: 0) { ForEach(rooms, id: \.name) { r in floor(r, box, u).frame(width: wide, height: box.height * u) } }.offset(x: left - CGFloat(at) * wide + drag, y: high).frame(width: w, height: g.size.height, alignment: .topLeading).allowsHitTesting(false)
                Color.clear.contentShape(.rect).gesture(swipe(w, u, reach)).simultaneousGesture(MagnifyGesture().onEnded { v in if v.magnification < 0.85 { withAnimation(.snappy) { drag = 0 }; zoomOut() } }).onTapGesture(coordinateSpace: .local) { p in tap(CGPoint(x: (p.x - left) / u - 280, y: (p.y - high) / u + box.minY)) }.accessibilityHidden(true)
                if let ring { RingView().id(ring.id).position(x: left + (ring.at.x + 280) * u, y: high + (ring.at.y - box.minY) * u) }
                HStack(spacing: 8) { Coins(amount: store.save.coins).animation(.snappy, value: store.save.coins); Spacer(minLength: 0)
                    Button(action: zoomOut) { Image(systemName: "house.fill").font(.body.weight(.black)).frame(width: 42, height: 42).background(.white, in: .circle).overlay(Circle().stroke(Pen.ink, lineWidth: Pen.line)).contentShape(.circle) }.buttonStyle(.plain).accessibilityLabel("See the whole house")
                    switcher }.padding(.horizontal, 16).padding(.top, max(16, top))
                if store.allDone && rooms[at].name == "Kitchen" {
                    Text("All done. \(store.catName) is making \(store.bakedToday.map { ("AEIOU".contains($0.prefix(1)) ? "an " : "a ") + $0.lowercased() } ?? "dinner").").multilineTextAlignment(.center).font(.subheadline.weight(.semibold)).padding(.horizontal, 14).padding(.vertical, 8).background(.white, in: .capsule).overlay(Capsule().stroke(Pen.ink, lineWidth: Pen.line)).frame(maxWidth: .infinity).padding(.top, max(16, top) + 52)
                }
                if !store.owns(room: rooms[at].name) { door.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom).padding(.bottom, full ? foot : 12) }
            }
        }
        // The pictures are taller than this view. Clipping hides the rest but it would still take taps meant for the buttons below, so the taps are cut off here too.
        .clipped().contentShape(.rect)
    }

    // MARK: Rooms
    private func room(_ r: House.Room, _ here: Bool, _ box: CGRect, _ u: CGFloat, near: Bool) -> some View {
        let set = store.decor(r.name).merging(here ? trying : [:]) { $1 }
        return ZStack(alignment: .topLeading) {
            InkStill(spec: ["kind": "room", "name": r.name, "night": Self.night, "set": set, "desk": store.onDesk(in: r.name, except: playing?.toy)], box: box, detail: near ? 1 : 0.4)
            if !store.owns(room: r.name) { Color(red: 0.12, green: 0.13, blue: 0.3).opacity(0.72).transition(.opacity) }
        }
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
        held = 0; withAnimation(.snappy(duration: 0.25)) { playing = (n, Self.now(), end) }; Buzz.hit(.medium)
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
    /// With the list hidden the room is wider than the screen, so a swipe first looks across it. A swipe that starts at the end of the room goes to the next one.
    private func swipe(_ w: CGFloat, _ u: CGFloat, _ reach: CGFloat) -> some Gesture {
        func pan(_ x: CGFloat) -> CGFloat { min(max((from ?? eye) - x / u, -reach), reach) }
        func looking(_ x: CGFloat) -> Bool { let e = from ?? eye; return (x < 0 ? reach - e : reach + e) > 20 }
        return DragGesture(minimumDistance: 10).onChanged { v in
            if from == nil { from = min(max(eye, -reach), reach) }
            let to = pan(v.translation.width), x = v.translation.width - (from! - to) * u
            eye = to; held = .infinity
            let edge = looking(v.translation.width) || (at == 0 && x > 0) || (at == rooms.count - 1 && x < 0), next = edge ? x / 4 : x
            if abs(next - drag) > 0.5 { walk = Walk(until: Self.now() + 0.25, left: next > drag); drag = next }
        }.onEnded { v in
            let far = v.predictedEndTranslation.width, step = looking(v.translation.width) ? 0 : far < -w * 0.4 ? 1 : far > w * 0.4 ? -1 : 0, to = min(max(at + step, 0), rooms.count - 1), end = pan(far)
            from = nil; held = to == at && reach > 0 ? Self.now() + 5 : 0
            if to == at && drag == 0 { withAnimation(calm ? nil : .smooth(duration: 0.4)) { eye = end } } else { settle(to, 0.55) }
        }
    }
    private func go(_ i: Int) { guard rooms.indices.contains(i), i != at else { return }; settle(i, 0.85) }
    private func settle(_ to: Int, _ d: Double) {
        if to != at { Buzz.hit(.soft); stopPlaying() }
        let left = to == at ? drag < 0 : to < at; walk = Walk(until: Self.now() + (calm ? 0 : d * 0.9), left: left)
        withAnimation(calm ? nil : .easeInOut(duration: d)) { at = to; drag = 0 }
    }
    private var cat: some View {
        let js = store.catJS, fit = store.save.outfit, dressed = fit == "None" ? "Auto" : fit, w = walk, here = rooms[at].name, open = store.owns(room: here), done = store.allDone, bed = store.owns(room: "Bedroom"), seat = store.decor(here)["left"], baked = store.bakedToday, plush = store.save.plush, now = Self.now()
        let order: CatLife.Order? = now - petted < 1.6 ? .init(spec: ["kind": "face", "name": petFace], since: petted) : playing.map { .init(spec: ["kind": "play", "name": $0.toy], since: $0.since) } ?? meal.map { .init(spec: ["kind": "eat", "name": $0.food], since: $0.since, length: Catalog.shared.eatSeconds - 0.05) }
        let life = life, calm = calm, sleepy = Self.sleepy, chair = open ? CatLife.chair(room: here, seat: seat) : nil
        let things = store.onDesk(in: here, except: playing?.toy)
        return InkLive(box: Box.stroll) { _ in
            life.enter("\(here)\(open)\(done)\(bed)\(sleepy)\(seat ?? "")\(baked ?? "")\(plush)") { CatLife.plan(room: here, seat: seat, open: open, sleepy: sleepy, bed: bed, baked: baked, done: done, plush: plush) }
            let now = Self.now(); var pic = life.picture(now: now, order: order.flatMap { $0.spec["kind"] as? String == "face" && now - $0.since > 1.6 ? nil : $0 }, walking: now < w.until, left: w.left, calm: calm, chair: chair)
            if here == Store.study && life.up > 0.5 { pic["desk"] = things }   // behind the desk, so the desk is drawn in front of it
            if here == "Bedroom", pic["kind"] as? String == "sleep" { pic["bed"] = seat ?? "" }
            if pic["name"] as? String == "Make coffee" { pic["machine"] = seat ?? "" }
            return pic.merging(["cat": js, "fit": pic["kind"] as? String != "face" && pic["name"] as? String == life.doing?.name && life.doing?.dress == true ? dressed : fit]) { a, _ in a }
        }
        .accessibilityElement().accessibilityLabel("\(store.catName) in the \(here.lowercased())").accessibilityHint("Double tap to pet").accessibilityAction { petCat() }
        .accessibilityActions { ForEach(store.toys(in: here).filter { !$0.isEmpty && open }, id: \.self) { n in Button("Play with the \(n.lowercased())") { play(n) } }
            if open { ForEach(CatLife.Thing.allCases, id: \.self) { t in if let l = CatLife.label(t, room: here, set: store.decor(here)), t != .table || here == "Living room" { Button(l) { send(to: t) } } } } }
        // Left alone, the cat now and then picks up a toy, but only between two other things.
        .task(id: "\(at)\(decorating)") { life.finished = 0
            while !Task.isCancelled { try? await Task.sleep(for: .seconds(0.4))
                if !Task.isCancelled, life.finished >= 3, Self.now() - life.since < 0.8, !decorating, playing == nil, meal == nil, !Self.sleepy, !(store.allDone && rooms[at].name == "Kitchen"), store.owns(room: rooms[at].name), let n = store.toys(in: rooms[at].name).filter({ !$0.isEmpty }).randomElement() { life.finished = 0; play(n) } } }
        // Keeps the cat in the middle as it moves about.
        .task(id: full) { while full && !Task.isCancelled { let x = CGFloat(life.heading); if abs(x - eye) > 4, Self.now() > held { withAnimation(calm ? nil : .smooth(duration: 1)) { eye = x } }; try? await Task.sleep(for: .seconds(0.15)) }; if !full { eye = 0 } }
        .onChange(of: at) { a, b in if Self.now() >= walk.until { walk = Walk(until: Self.now() + (calm ? 0 : 0.8), left: b < a) } }
        .onChange(of: meal) { _, m in if m != nil { stopPlaying(); petted = 0 } }
    }
    private func tap(_ p: CGPoint) {
        let here = rooms[at].name
        if store.owns(room: here), let i = [0, 1].first(where: { let n = store.toys(in: here)[$0]; return !n.isEmpty && n != playing?.toy && Self.toyHit(n, $0, here).contains(p) }) { if decorating { tapped(.piece("toys")) } else { play(store.toys(in: here)[i]) }; return }
        if abs(p.x - life.spot.x) < 100 * life.spot.z && p.y > life.spot.y - 250 * life.spot.z && p.y < life.spot.y + 30 { petCat(); tapped(.cat); return }
        if !decorating, store.owns(room: here) { ring = Ring(at: p); send(to: CatLife.thing(at: p, room: here)) }
        if p.y < 20 { tapped(.piece(p.x < 0 ? (p.y < -250 ? "art" : "left") : p.y < -250 ? "walls" : "right")) } else { tapped(.piece("rug")) }
    }
    /// Sends the cat to something in the room. Food comes first, so nothing happens while it is eating what you gave it.
    private func send(to t: CatLife.Thing) {
        let here = rooms[at].name, d = CatLife.asked(t, room: here, set: store.decor(here), plush: store.save.plush, not: life.doing?.name); guard !d.isEmpty, meal == nil else { return }
        Buzz.hit(.light); stopPlaying(); petted = 0; held = 0; life.ask(d, now: Self.now())
    }
    private func petCat() { stopPlaying(); petFace = ["Happy", "In love", "Wink", "Blep", "Embarrassed"].randomElement()!; petted = Self.now(); Buzz.hit(.soft) }
}

/// A ring that spreads out from a tap, to show the house heard it.
private struct RingView: View {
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
        let now = store.decor(room.name), pick = trying[spot] ?? now[spot] ?? "", all = room.things[spot] ?? [], chosen = all.first { $0.name == pick }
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
                                    InkStill(spec: ["kind": "thing", "room": room.name, "spot": spot, "name": t.name], box: store.house.views[spot]!).frame(height: 78).frame(maxWidth: .infinity).padding(.top, 8)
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
                Text("\(store.catName) sleeps with one of these. More come out of packs.").font(.subheadline.weight(.medium))
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 3), spacing: 10) {
                    ForEach(Catalog.shared.plushes, id: \.self) { n in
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
