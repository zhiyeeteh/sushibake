import SwiftUI

/// The house from outside with its front taken off: every room at once, the mess in each, and the cat wherever it is.
/// It opens by pulling back from the room you were in, and tapping a room goes into it.
struct WholeHouse: View {
    var at: Int, messes: Set<String>, panel: CGFloat, full: Bool, edges: EdgeInsets
    var go: (Int) -> Void, close: () -> Void
    @Environment(Store.self) private var store
    @Environment(\.accessibilityReduceMotion) private var calm
    @State private var zoom: CGFloat = 0   // 0 is inside a room, 1 is the whole house
    @State private var shown = false
    @State private var into: Int?

    /// Where everything is, in points. Two rooms on each of three floors, and the attic under the roof.
    private struct Plan {
        let size: CGSize, bar: CGFloat, roof: [CGPoint], rooms: [String: CGRect], ground: CGFloat, unit: CGFloat
        static let floors = [["Bedroom", "Gym"], ["Laundry room", "Coffee corner"], ["Living room", "Kitchen"]]
        init(_ s: CGSize, top: CGFloat, bottom: CGFloat) {
            size = s; bar = s.width * 0.022; let x = 18 + bar, inner = s.width - 2 * x, w = (inner - bar) / 2, h = s.height - top - bottom - bar * 2.5, peak = h * 0.21, tall = (h - peak - bar * 3) / 3, y = top + bar * 1.5
            roof = [CGPoint(x: x, y: y + peak), CGPoint(x: s.width / 2, y: y), CGPoint(x: x + inner, y: y + peak)]; unit = w / 560; var r: [String: CGRect] = [:]
            for (i, f) in Plan.floors.enumerated() { for (j, n) in f.enumerated() { r[n] = CGRect(x: x + CGFloat(j) * (w + bar), y: y + peak + bar + CGFloat(i) * (tall + bar), width: w, height: tall) } }
            rooms = r; ground = y + peak + (bar + tall) * 3
        }
        var attic: CGRect { CGRect(x: roof[0].x, y: roof[1].y, width: roof[2].x - roof[0].x, height: roof[0].y - roof[1].y) }
        /// The part of the picture that fills the screen when you are in a room. For the attic it is as wide as any other room.
        func rect(_ n: String) -> CGRect { rooms[n] ?? CGRect(x: size.width / 2 - 280 * unit, y: attic.minY, width: 560 * unit, height: attic.height) }
        var js: [String: Any] { ["bar": Double(bar), "roof": roof.map { [Double($0.x), Double($0.y)] }, "rooms": Plan.floors.flatMap { $0 }.map { let r = rooms[$0]!; return [r.minX, r.minY, r.width, r.height].map { Double($0) } }, "pen": 0.55] }
    }

    var body: some View {
        GeometryReader { g in
            let p = Plan(g.size, top: edges.top + 64, bottom: max(24, edges.bottom + 14)), r = p.rect(store.house.stops[into ?? (outside ? store.house.outdoors.count : at)].name), (unit, floor) = HouseView.scale(CGSize(width: g.size.width, height: panel), full: full), big = unit / p.unit, low = floor - (p.rooms[store.house.stops[into ?? at].name] == nil ? 40 : 84), s = big + (1 - big) * zoom
            house(p).frame(width: g.size.width, height: g.size.height)
                .scaleEffect(s, anchor: .topLeading).offset(x: (g.size.width / 2 - r.midX * big) * (1 - zoom), y: (panel - low * unit - r.maxY * big) * (1 - zoom))
                .overlay(alignment: .top) {
                    HStack { Coins(amount: store.save.coins); Spacer(); if !outside { Button("Go outside") { leave(store.house.outdoors.count - 1) }.buttonStyle(InkButton(fill: Pen.yellow)) }; Button { leave(at) } label: { Image(systemName: "xmark").font(.body.weight(.black)).frame(width: 44, height: 44).background(.white, in: .circle).overlay(Circle().stroke(Pen.ink, lineWidth: Pen.line)).contentShape(.circle) }.buttonStyle(.plain).accessibilityLabel("Back to the \(store.house.stops[at].name.lowercased())") }
                        .padding(.horizontal, 16).padding(.top, max(16, edges.top)).opacity(zoom)
                }
        }
        .ignoresSafeArea().background(Pen.paper.opacity(shown ? 1 : 0)).opacity(shown ? 1 : 0)
        .simultaneousGesture(MagnifyGesture().onEnded { if $0.magnification > 1.2 { leave(at) } })
        .task {
            // Everything is drawn one after another, so when this last picture is ready the whole house is.
            try? await Task.sleep(for: .seconds(0.05)); _ = await InkEngine.shared.still(["kind": "bit", "name": "star", "n": UUID().uuidString], box: Box.bit, scale: 0.2); try? await Task.sleep(for: .seconds(0.05))
            if outside { zoom = 1; withAnimation(.easeOut(duration: 0.25)) { shown = true }; return }   // there is no room to pull back from
            shown = true; withAnimation(calm ? nil : .smooth(duration: 0.6)) { zoom = 1 }
        }
        .accessibilityAddTraits(.isModal).accessibilityAction(.escape) { leave(at) }
    }
    private var outside: Bool { store.house.isOutside(store.house.stops[at].name) }
    private func leave(_ i: Int) {
        guard into == nil, zoom == 1 else { return }
        Buzz.hit(.soft)
        if store.house.isOutside(store.house.stops[i].name) { go(i); withAnimation(.easeOut(duration: 0.25)) { shown = false } completion: { close() }; return }   // back out on the street
        into = i; go(i)
        withAnimation(calm ? nil : .smooth(duration: 0.55)) { zoom = 0 } completion: { withAnimation(.easeOut(duration: 0.15)) { shown = false } completion: { close() } }
    }

    private func house(_ p: Plan) -> some View {
        let page = CGRect(origin: .zero, size: p.size), cat = store.house.stops[at].name
        return ZStack(alignment: .topLeading) {
            InkStill(spec: ["kind": "garden", "w": Double(p.size.width), "h": Double(p.size.height), "y": Double(p.ground), "night": HouseView.night, "weather": Weather.today.rawValue, "pen": 0.55], box: page)
            InkStill(spec: p.js.merging(["kind": "outside", "part": "back", "weather": Weather.today.rawValue]) { a, _ in a }, box: page)
            attic(p, cat: cat == "Attic")
            ForEach(store.house.rooms.filter { p.rooms[$0.name] != nil }, id: \.name) { r in let q = p.rooms[r.name]!; room(r, q, p.unit, cat: cat == r.name).frame(width: q.width, height: q.height).clipped().offset(x: q.minX, y: q.minY) }
            InkStill(spec: p.js.merging(["kind": "outside", "part": "lines", "weather": Weather.today.rawValue]) { a, _ in a }, box: page).allowsHitTesting(false)
        }
    }
    private func room(_ r: House.Room, _ q: CGRect, _ u: CGFloat, cat: Bool) -> some View {
        let tall = q.height / u, box = CGRect(x: -280, y: 84 - tall, width: 560, height: tall)
        return ZStack(alignment: .topLeading) {
            InkStill(spec: store.hung(["kind": "room", "name": r.name, "night": HouseView.night, "weather": Weather.today.rawValue, "set": store.decor(r.name), "desk": store.onDesk(in: r.name), "mini": true, "pen": 1.7]), box: box)
            life(r, box, u, cat: cat)
            cover(r)
        }
        .contentShape(.rect).onTapGesture { leave(store.house.stops.firstIndex { $0.name == r.name }!) }.modifier(Spoken(text: words(r, cat)))
    }
    private func attic(_ p: Plan, cat: Bool) -> some View {
        let r = store.house.room("Attic"), a = p.attic, u = p.unit, w = a.width / u, h = a.height / u, box = CGRect(x: -w / 2, y: 40 - h, width: w, height: h)
        let tri = Path { q in q.addLines([CGPoint(x: 0, y: a.height), CGPoint(x: a.width / 2, y: 0), CGPoint(x: a.width, y: a.height)]); q.closeSubpath() }
        return ZStack(alignment: .topLeading) {
            InkStill(spec: ["kind": "loft", "night": HouseView.night, "weather": Weather.today.rawValue, "set": store.decor("Attic"), "desk": store.onDesk(in: "Attic"), "pen": 1.7, "roof": [[-w / 2, 40, 1], [0, 40 - h, 1], [w / 2, 40, 1]].map { $0.map { Double($0) } }], box: box)
            life(r, box, u, cat: cat).clipShape(tri)
            cover(r).clipShape(tri)
        }
        .frame(width: a.width, height: a.height).contentShape(tri).onTapGesture { leave(store.house.stops.firstIndex { $0.name == "Attic" }!) }.modifier(Spoken(text: words(r, cat))).offset(x: a.minX, y: a.minY)
    }
    /// The cat, its toys and any mess, at the size of the room.
    private func life(_ r: House.Room, _ box: CGRect, _ u: CGFloat, cat: Bool) -> some View {
        func put(_ spec: [String: Any], _ b: CGRect, _ at: CGRect) -> some View { InkStill(spec: spec, box: b).frame(width: at.width * u).offset(x: (at.minX - box.minX) * u, y: (at.minY - box.minY) * u) }
        return ZStack(alignment: .topLeading) {
            Color.clear
            if cat { let js = store.catJS, fit = store.save.outfit, dressed = fit == "None" ? "Auto" : fit, asleep = HouseView.sleepy && !store.allDone, desk = store.onDesk(in: r.name), plush = store.save.plush, chair = CatLife.chair(room: r.name, seat: store.decor(r.name)["left"]), baked = r.name == "Kitchen" && store.allDone ? store.bakedToday : nil, open = store.owns(room: r.name), bed = store.decor("Bedroom")["left"] ?? ""
                InkLive(box: Box.stroll, fps: 12) { t in
                    if asleep && open, r.name == "Bedroom", let b = Catalog.shared.seats["Bed"] { return ["kind": "sleep", "plush": plush, "bed": bed, "at": [b.x, b.y, b.z], "cat": js, "fit": dressed, "t": t] }
                    if asleep && open { return ["kind": "sleep", "plush": plush, "cat": js, "fit": dressed, "t": t] }
                    if let baked { return ["kind": "make", "name": baked, "cat": js, "fit": dressed, "t": t] }
                    if let chair, open { return ["kind": "life", "name": r.name == Store.study ? "Read" : "Relax", "chair": true, r.name == Store.study ? "desk" : "none": desk, "at": [chair.x, chair.y, chair.z], "cat": js, "fit": fit, "t": t] }
                    return ["kind": "action", "name": "Sit", "cat": js, "fit": fit, "t": t]
                }.frame(width: 560 * u, height: 420 * u).offset(x: (-280 - box.minX) * u, y: (-390 - box.minY) * u) }
            ForEach(0..<2, id: \.self) { i in let n = store.toys(in: r.name)[i]; if !n.isEmpty, !store.onDesk(in: r.name).contains(n) { put(["kind": "toy", "name": n, "pen": 1.4], Box.toy, HouseView.toyRect(n, i, r.name)) } }
            ForEach(messes.sorted().filter { store.spot(for: $0)?.room == r.name }, id: \.self) { m in put(["kind": "mess", "name": m, "pen": 1.7], Box.mess, Box.mess.offsetBy(dx: store.spot(for: m)!.at.x, dy: store.spot(for: m)!.at.y)) }
        }
        .allowsHitTesting(false).accessibilityHidden(true)
    }
    @ViewBuilder private func cover(_ r: House.Room) -> some View {
        if !store.owns(room: r.name) {
            ZStack { Color(red: 0.12, green: 0.13, blue: 0.3).opacity(0.72)
                Text("\(r.name)\n\(r.price) coins").font(Pen.title(18, .headline)).monospacedDigit().multilineTextAlignment(.center).foregroundStyle(.white).minimumScaleFactor(0.6).padding(6).frame(maxHeight: .infinity, alignment: r.name == "Attic" ? .bottom : .center).padding(.bottom, r.name == "Attic" ? 12 : 0) }
        }
    }
    private func words(_ r: House.Room, _ cat: Bool) -> String {
        guard store.owns(room: r.name) else { return "\(r.name), locked, \(r.price) coins" }
        return r.name + (cat ? ", \(store.catName) is here" : "") + (messes.contains { store.spot(for: $0)?.room == r.name } ? ", needs tidying" : "")
    }
    private struct Spoken: ViewModifier { let text: String; func body(content: Content) -> some View { content.accessibilityElement(children: .ignore).accessibilityLabel(text).accessibilityAddTraits(.isButton) } }
}
