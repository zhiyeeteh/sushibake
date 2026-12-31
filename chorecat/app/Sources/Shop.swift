import SwiftUI

/// The inside of a shop on the street. The cat walks about in here on its own, and goes where you tap. The door on the left goes back out.
struct ShopView: View {
    let shop: House.Shop
    var top: CGFloat
    var full: Bool
    @Binding var bought: Bought?
    /// Somebody tapped something that is for sale.
    var pick: (String) -> Void
    /// Opens the page where packs are bought.
    var packs: () -> Void
    /// Opens the claw machine in the arcade.
    var play: () -> Void
    var leave: () -> Void
    /// Something that is paid for, until the cat has it at home or has eaten it.
    struct Bought: Equatable { let id = UUID(); var item: String, home: Bool, asked = false, eating = false }

    @Environment(Store.self) private var store
    @Environment(\.accessibilityReduceMotion) private var calm
    @State private var life = CatLife()
    @State private var ring: HouseView.Ring?
    @State private var petted = 0.0
    @State private var face = "Happy"

    var body: some View {
        GeometryReader { g in
            let w = g.size.width, (u, bottom) = HouseView.scale(g.size, full: full), box = HouseView.page, one = 560 * u, left = (w - one) / 2, high = g.size.height - (bottom - box.minY) * u
            ZStack(alignment: .topLeading) {
                part("back", u).offset(x: left, y: high).frame(width: w, height: g.size.height, alignment: .topLeading)
                staff(Box.folk, front: false, u).offset(x: left, y: high + (Box.folk.minY - box.minY) * u).frame(width: w, height: g.size.height, alignment: .topLeading)
                part("front", u).offset(x: left, y: high).frame(width: w, height: g.size.height, alignment: .topLeading)
                cat.frame(width: one, height: Box.stroll.height * u).offset(x: left, y: high + (Box.stroll.minY - box.minY) * u).frame(width: w, height: g.size.height, alignment: .topLeading)
                staff(Box.folkNear, front: true, u).offset(x: left, y: high + (Box.folkNear.minY - box.minY) * u).frame(width: w, height: g.size.height, alignment: .topLeading)
                NameTag(life: life, unit: u, left: left, high: high)
                Color.clear.contentShape(.rect).onTapGesture(coordinateSpace: .local) { p in tap(CGPoint(x: (p.x - left) / u - 280, y: (p.y - high) / u + box.minY)) }.accessibilityHidden(true)
                if let ring { RingView().id(ring.id).position(x: left + (ring.at.x + 280) * u, y: high + (ring.at.y - box.minY) * u) }
                HStack(spacing: 8) { Coins(amount: store.save.coins).animation(.snappy, value: store.save.coins); Spacer(minLength: 0)
                    Button(action: leave) { Label("Leave", systemImage: "chevron.left").font(Pen.title(20, .headline)).padding(.horizontal, 16).frame(height: 42).background(.white, in: .capsule).overlay(Capsule().stroke(Pen.ink, lineWidth: Pen.line)).contentShape(.capsule) }.buttonStyle(.plain).accessibilityLabel("Leave the \(shop.name.lowercased())")
                }.padding(.horizontal, 16).padding(.top, max(16, top))
            }.frame(width: w, height: g.size.height, alignment: .topLeading)
        }
        .clipped().contentShape(.rect)
        .onAppear { life.stand(at: [-190, -24, 0.7]) }
        .onChange(of: bought?.id) { if let b = bought { bought?.asked = true; petted = 0; life.ask(CatLife.order(b.item, home: b.home, in: shop), now: HouseView.now()) } }
        .task {
            while !Task.isCancelled { try? await Task.sleep(for: .seconds(0.1)); guard !Task.isCancelled else { return }
                // The machine opens when the cat is standing at it.
                if let d = life.doing, d.kind == "door", life.there { life.ask([CatLife.lookRound(shop)], now: HouseView.now()); play() }
                // What is eaten here comes off the shelf when the cat starts on it, so leaving before that takes it home.
                guard let b = bought, b.asked else { continue }
                if !b.eating, let d = life.doing, d.kind == "eat", d.item == b.item, life.there { withAnimation(.snappy) { _ = store.eat(b.item); bought?.eating = true } }
                else if life.free { bought = nil } }
        }
    }
    private func part(_ p: String, _ u: CGFloat) -> some View { InkStill(spec: ["kind": "shop", "part": p, "name": shop.name, "night": HouseView.night, "weather": Weather.today.rawValue, "late": HouseView.sleepy, "day": HouseView.day], box: HouseView.page).frame(width: HouseView.page.width * u, height: HouseView.page.height * u).allowsHitTesting(false).accessibilityHidden(true) }
    /// Everybody else in the shop: the one behind the counter, or with `front` the customer, who is nearer than your cat.
    private func staff(_ b: CGRect, front: Bool, _ u: CGFloat) -> some View {
        let me = store.breed, mine = store.save.outfit, late = HouseView.sleepy, day = HouseView.day, life = life, name = shop.name, hello = store.save.hello
        return InkLive(box: b, fps: 10, sharp: 2 / 3) { _ in
            let now = HouseView.now(); var s: [String: Any] = ["kind": "staff", "name": name, "front": front, "me": me, "mine": mine, "late": late, "day": day, "hello": hello, "t": now.truncatingRemainder(dividingBy: 86400)]
            if life.there, let d = life.doing { if d.kind == "order", let i = d.item { s["serve"] = ["t": now - life.since, "item": i] as [String: Any]; s["fps"] = 15.0 }; if d.kind == "hello", (d.side < 0) == front { s["greet"] = now - life.since; s["from"] = [d.at.x, d.at.y, d.at.z]; s["fps"] = 15.0 } }
            return s
        }.frame(width: b.width * u, height: b.height * u).allowsHitTesting(false).accessibilityHidden(true)
    }
    private var cat: some View {
        let js = store.catJS, fit = store.save.outfit, life = life, calm = calm, shop = shop, petted = petted, face = face, claw = Catalog.shared.house.claw, hello = store.save.hello
        return InkLive(box: Box.stroll) { _ in
            life.enter(shop.name) { CatLife.browse(shop) }
            let now = HouseView.now(); var pic = life.picture(now: now, order: now - petted < 1.6 ? .init(spec: ["kind": "face", "name": face], since: petted) : nil, walking: false, left: false, calm: calm, chair: shop.seat)
            if pic["kind"] as? String == "play" { pic["at"] = [claw.x, claw.y, claw.z] }   // this picture has the machine in it, so it goes exactly over the one in the shop
            if let d = life.doing, d.kind == "hello", pic["name"] as? String == d.name { pic["kind"] = "hello"; pic["name"] = shop.name; pic["front"] = d.side < 0; pic["day"] = HouseView.day; pic["hello"] = hello }   // which way it faces depends on who it says hello to
            return pic.merging(["cat": js, "fit": fit]) { a, _ in a }
        }
        .allowsHitTesting(false).accessibilityElement().accessibilityLabel("\(store.catName) in the \(shop.name.lowercased())").accessibilityHint("Double tap to pet").accessibilityAction { pet() }
        .accessibilityActions {
            Button("Say hello to the shopkeeper") { ask(CatLife.hello(shop)) }
            if shop.seat != nil { Button("Sit down") { ask(CatLife.rest(shop)) } } else { Button("Play the claw machine") { ask([shop.game ? CatLife.machine(shop) : CatLife.clawMachine]) } }
        }
    }
    private func pet() { guard life.free else { return }; face = ["Happy", "In love", "Wink", "Blep", "Embarrassed"].randomElement()!; petted = HouseView.now(); Buzz.hit(.soft) }
    /// The cat finishes what it is ordering before it does anything else.
    private func ask(_ d: [CatLife.Doing]) { guard life.free, bought == nil, !d.isEmpty else { return }; Buzz.hit(.light); petted = 0; life.ask(d, now: HouseView.now()) }
    private func tap(_ p: CGPoint) {
        let s = life.spot; if abs(p.x - s.x) < 100 * s.z && p.y > s.y - 250 * s.z && p.y < s.y + 30 { pet(); return }
        ring = .init(at: p)
        switch shop.thing(at: p, late: HouseView.sleepy, day: HouseView.day) {
        case .door: leave()
        case .packs: Buzz.hit(.light); packs()
        case .food(let n): Buzz.hit(.light); pick(n)
        case .keeper: ask(CatLife.hello(shop))
        case .guest(let x): ask(CatLife.hello(shop, guest: x))
        case .claw: ask([shop.game ? CatLife.machine(shop) : CatLife.clawMachine])
        case .seat: ask(CatLife.rest(shop))
        case .wall: ask([CatLife.lookRound(shop)])
        case .floor: ask([CatLife.lie(shop)])
        }
    }
}

extension House.Shop {
    enum Thing: Equatable { case door, packs, food(String), keeper, guest(Double), claw, seat, wall, floor }
    /// What is at a point in the shop, the nearest first.
    func thing(at p: CGPoint, late: Bool, day: Int) -> Thing {
        func on(_ c: SIMD3<Double>) -> Bool { abs(p.x - c.x) < 100 * c.z && p.y > c.y - 240 * c.z && p.y < c.y + 20 }
        if !late, !guests.isEmpty { let g = guests[((day % guests.count) + guests.count) % guests.count]; if on(g) { return .guest(g.x) } }
        if p.x < -168 && p.y > -262 && p.y < -14 { return .door }
        if let i = menu.first(where: { abs(p.x - $0.x) < 25 && p.y > $0.y - 62 && p.y < $0.y + 40 }) { return .food(i.name) }
        if on(keeperAt) && p.y < -130 { return .keeper }
        if let m = machine { if abs(p.x - m.x) < 172 * m.z && p.y > m.y - 580 * m.z && p.y < m.y + 14 { return .claw } }
        else if order == nil {
            if p.x > 68 && p.y > -366 && p.y < 6 { return .packs }
            if p.x > -110 && p.x < 12 && p.y > -182 && p.y < 22 { return .claw }
        } else if p.x < -40 && p.y > -124 && p.y < 26 { return .seat }
        return p.y < -48 ? .wall : .floor
    }
}

extension CatLife {
    /// Where it stands to look at the counter. In the arcade that is to the right, so that it never hides the machine.
    private static func counter(_ s: House.Shop) -> SIMD3<Double> { s.order ?? (s.game ? [112, 10, 0.66] : [40, 12, 0.7]) }
    private static func here(_ n: String, _ times: Double, _ at: SIMD3<Double>, sits: Bool = false, chair: Bool = false) -> Doing { Doing(name: n, at: at, long: (Catalog.shared.lives[n] ?? 6) * times, sits: sits, chair: chair) }
    /// What it does in a shop when nobody asks it for anything.
    static func browse(_ s: House.Shop) -> [Doing] {
        let look = Doing(kind: "action", name: "Look around", at: [-120, 6, 0.7], long: 6)
        if let at = s.play { return [look, here("Look out", 1, at), here("Look out", 1, counter(s))] }
        guard let seat = s.seat else { return [look, here("Look out", 1, counter(s)), clawMachine] }
        return [look, here("Look out", 1, counter(s)), here("Relax", 1, seat, sits: true, chair: true)]
    }
    static func rest(_ s: House.Shop) -> [Doing] { s.seat.map { [here("Relax", 1, $0, sits: true, chair: true), here("Read", 1, $0, sits: true, chair: true)] } ?? [] }
    static func lookRound(_ s: House.Shop) -> Doing { here("Look out", 1, s.play ?? (s.order == nil ? [-86, 2, 0.7] : [-60, -20, 0.7])) }
    static func lie(_ s: House.Shop) -> Doing { here("Loaf", 1, [s.game ? 112 : -20, 14, 0.66], sits: true) }
    /// Up to the big machine in the arcade. The app opens it when the cat gets there.
    static func machine(_ s: House.Shop) -> Doing { Doing(kind: "door", name: "Claw machine", at: s.play ?? counter(s), long: 3) }
    static var clawMachine: Doing { let c = Catalog.shared.house.claw; return Doing(kind: "play", name: "Claw machine", at: [c.x - 58.8 * c.z, c.y, c.z * 0.8], long: (Catalog.shared.toySeconds["Claw machine"] ?? 5) * 2) }
    /// A wave at the one behind the counter, or at the customer when `guest` says where that one is.
    static func hello(_ s: House.Shop, guest x: Double? = nil) -> [Doing] {
        let at: SIMD3<Double> = x.map { [$0 < 0 ? (s.game ? -110 : -40) : (s.game ? 112 : 40), 14, 0.7] } ?? counter(s)
        return [Doing(kind: "hello", name: "Wave", at: at, long: Catalog.shared.lives["Wave"] ?? 2.4, side: x == nil ? 1 : -1)]
    }
    /// Going to the counter for something. It is either eaten at the table or taken home.
    static func order(_ item: String, home: Bool, in s: House.Shop) -> [Doing] {
        guard let at = s.order, let seat = s.seat else { return [] }; let h = Catalog.shared.house
        let get = Doing(kind: "order", name: s.name, at: at, long: home ? h.orderHome : h.orderLong, item: item)
        return home ? [get] : [get, Doing(kind: "eat", name: item, at: seat, long: Catalog.shared.eatSeconds, sits: true, chair: true, item: item)]
    }
}

/// The cat's name over its head. It follows the cat, so it looks at where the cat is as often as the cat is drawn.
struct NameTag: View {
    let life: CatLife, unit: CGFloat, left: CGFloat, high: CGFloat
    /// Where on the street it is, when it is out there.
    var place: String? = nil
    @Environment(Store.self) private var store
    var body: some View {
        let hat = -Catalog.shared.tall(store.save.outfit)
        TimelineView(.animation(minimumInterval: 1 / 20)) { _ in
            let s = life.spot, top = Weather.today == .rain && place.map({ !CatLife.sheltered(s, in: $0) }) == true ? 334 : life.tall < 240 ? life.tall : max(life.tall, hat)   // above the umbrella
            Text(store.catName).font(.footnote.weight(.bold)).lineLimit(1).fixedSize().padding(.horizontal, 10).padding(.vertical, 4).background(.white, in: .capsule).overlay(Capsule().stroke(Pen.ink, lineWidth: Pen.line))
                .position(x: left + (s.x + 280) * unit, y: high + (s.y - (top + 6) * s.z - HouseView.page.minY) * unit - 12).opacity(life.speaking ? 0 : 1)
        }.allowsHitTesting(false).accessibilityHidden(true)
    }
}

/// Takes the place of the list while the cat is in a shop: what there is to buy.
struct ShopPanel: View {
    let shop: House.Shop
    @Binding var pick: String
    @Binding var bought: ShopView.Bought?
    var packs: () -> Void
    var play: () -> Void
    @Environment(Store.self) private var store
    var body: some View {
        let chosen = shop.menu.first { $0.name == pick } ?? shop.menu.first
        VStack(alignment: .leading, spacing: 0) {
            Text(shop.name).font(Pen.title(30)).accessibilityAddTraits(.isHeader).padding(.horizontal, 16).padding(.top, 20).padding(.bottom, 8)
            if let chosen {
                ScrollView {
                    LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 3), spacing: 10) {
                        ForEach(shop.menu, id: \.name) { i in
                            Button { pick = i.name; Buzz.hit(.light) } label: {
                                VStack(spacing: 2) {
                                    InkStill(spec: ["kind": "food", "name": i.name], box: Box.food).frame(height: 56).frame(maxWidth: .infinity).padding(.top, 8)
                                    ZStack { Text(" ").font(.footnote.weight(.semibold)); Text(i.name).font(.footnote.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.7) }   // the same height however long the name is
                                    Text("\(i.price) coins").font(.footnote).monospacedDigit().foregroundStyle(Pen.ink.opacity(0.7)).padding(.bottom, 8)
                                }.padding(.horizontal, 4).background(.white, in: .rect(cornerRadius: 14)).overlay(RoundedRectangle(cornerRadius: 14).stroke(Pen.ink, lineWidth: chosen == i ? Pen.chosen : 0)).contentShape(.rect)
                            }.buttonStyle(.plain).accessibilityAddTraits(chosen == i ? .isSelected : [])
                        }
                    }.padding(.horizontal, 16).padding(.vertical, 4)
                }.disabled(bought != nil)
                let short = chosen.price - store.save.coins, sip = sipping(chosen.name)
                VStack(spacing: 8) {
                    if let b = bought { Text("\(store.catName) is \(!b.eating ? "getting" : sipping(b.item) ? "drinking" : "eating") the \(b.item.lowercased()).").font(.subheadline.weight(.medium)) }
                    else if short > 0 { Text("\(short) more \(short == 1 ? "coin" : "coins") for the \(chosen.name.lowercased()).").font(.subheadline.weight(.medium)).monospacedDigit() }
                    else { Text("\(chosen.name), \(chosen.price) coins").font(.subheadline.weight(.medium)).monospacedDigit() }
                    HStack(spacing: 8) {
                        Button(sip ? "Drink here" : "Eat here") { buy(chosen, home: false) }.buttonStyle(InkButton(wide: true))
                        Button("Take home") { buy(chosen, home: true) }.buttonStyle(InkButton(fill: .white, wide: true))
                    }.disabled(short > 0 || bought != nil)
                }.padding(.horizontal, 16).padding(.vertical, 8)
            } else if shop.game { arcade } else {
                ScrollView {
                    VStack(alignment: .leading, spacing: 12) {
                        Text("There are three prizes in every pack, and something to eat. They can be cats, clothes, toys, colours or patterns.").font(.body)
                        Button(store.save.packs > 0 ? "Open your packs (\(store.save.packs))" : "Look at the packs", action: packs).buttonStyle(InkButton(wide: true))
                        Text("Tap the little claw machine and \(store.catName) will play it just for fun. The big one with prizes in it is in the arcade.").font(.subheadline).foregroundStyle(Pen.ink.opacity(0.7))
                    }.padding(.horizontal, 16).padding(.vertical, 4)
                }
            }
        }.frame(maxHeight: .infinity, alignment: .top)
    }
    /// What can be won, and how it works.
    private var arcade: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                Text(store.clawFree ? "Your next go is free." : "A go costs \(Store.clawPrice) coins. After three misses in a row, the next one is free.").font(.body)
                Button("Play the claw machine", action: play).buttonStyle(InkButton(wide: true))
                Text("\(store.won) of \(Catalog.shared.prizes.count) toys won. You can only get these here.").font(.subheadline.weight(.medium)).monospacedDigit().padding(.top, 4)
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 4), spacing: 10) {
                    ForEach(Catalog.shared.prizes, id: \.self) { n in
                        let has = store.save.plushes.contains(n)
                        VStack(spacing: 2) {
                            InkStill(spec: ["kind": "plush", "name": n], box: Box.plush).colorMultiply(has ? .white : .black).opacity(has ? 1 : 0.16).frame(height: 62).frame(maxWidth: .infinity).padding(.top, 6)
                            Text(has ? n : "?").font(.footnote.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.7).padding(.bottom, 6)
                        }.background(.white, in: .rect(cornerRadius: 14)).accessibilityElement().accessibilityLabel(has ? n : "Not won yet")
                    }
                }
            }.padding(.horizontal, 16).padding(.vertical, 4)
        }
    }
    private func sipping(_ n: String) -> Bool { Catalog.shared.sips.contains(n) }
    private func buy(_ i: House.Shop.Item, home: Bool) { guard bought == nil, store.order(i) else { return }; Buzz.spend(); bought = .init(item: i.name, home: home) }
}
