import SpriteKit
import SwiftUI

/// Opening a pack, all by hand: tear the packet (or pull the tab round the blind box and lift its lid), and what is inside jumps out into a pile.
struct PackView: View {
    var close: () -> Void
    @Environment(Store.self) private var store
    @Environment(\.accessibilityReduceMotion) private var calm
    enum Stage { case shut, lid, spill, done }
    @State private var stage = Stage.shut
    @State private var colour = "Purple"
    @State private var prizes: [Prize] = []
    // tearing, and carrying the closed pack about
    @State private var rip = Rip()
    @State private var mirrored = false
    @State private var holding = false
    @State private var carry = CGSize.zero
    @State private var swing: (at: CGSize, v: CGVector, time: Double)?
    @State private var arrived = false
    @State private var squash: CGFloat = 0
    // the lid
    @State private var lidUp: CGFloat = 0
    @State private var lidGone = false
    // the things inside: a few behind the window, and all of them once they are out
    @State private var inside = TumbleScene(size: CGSize(width: 200, height: 110))
    @State private var pile = TumbleScene(size: CGSize(width: 390, height: 600))
    @State private var small: [Piece] = []
    @State private var large: [Piece] = []
    @State private var objects: [Int: Piece] = [:]
    @State private var grabbed: TumbleScene.Loose?
    // the card of the prize that was tapped
    @State private var shown: Int?
    @State private var up = false
    @State private var seen: Set<Int> = []
    // the show around it
    @State private var bursts: [Burst] = []
    @State private var jitter = CGSize.zero
    @State private var wrapperGone = false
    @State private var squeeze = false
    @State private var area = CGSize.zero
    private var box: Bool { store.save.box }
    private static let over: CGFloat = 120   // the pile may fly this far above its own area, up behind the coins

    var body: some View {
        ZStack {
            Pen.blue.opacity(0.35).background(.white).ignoresSafeArea()
            Backdrop(tones: tones, on: rip.started).ignoresSafeArea().opacity(rip.started ? 1 : 0).accessibilityHidden(true)   // always there, so nothing has to be set up mid-tear
            VStack(spacing: 0) {
                HStack { Coins(amount: store.save.coins).animation(.snappy, value: store.save.coins); Spacer(); if stage == .shut && !rip.started || stage == .done { Button(stage == .done ? "Done" : "Close", action: close).buttonStyle(InkButton(fill: .white)) } }.frame(minHeight: 52).padding(16)
                if store.save.packs > 0 || rip.started || stage != .shut { stageArea } else { shop }
                footer.frame(minHeight: 128).padding(.horizontal, 16).padding(.bottom, 12).zIndex(2)
            }
        }
        .foregroundStyle(Pen.ink).onAppear { Motion.shared.start(); reset() }.onDisappear { Motion.shared.stop() }
        .task {
            for s in [inside, pile] { s.calm = calm }
            inside.onKnock = { k in Buzz.hit(.soft, k * 0.5) }
            pile.onKnock = { k in Buzz.hit(.light, k * 0.7) }
            for n in Piece.fillers { if let p = await Piece.filler(n, size: 0.46) { small.append(p) }; if let p = await Piece.filler(n, size: 0.68) { large.append(p) } }
            fill()
        }
    }
    /// The background takes on the colour of the pack once it starts to tear.
    private var tones: [Color] { switch colour { case "Green": return [Color(hex: "#256b4c"), Color(hex: "#2f7d5a"), Color(hex: "#3a8f69")]; case "Red": return [Color(hex: "#9c3322"), Color(hex: "#b03d2a"), Color(hex: "#c24a35")]; default: return [Color(hex: "#4a3b8c"), Color(hex: "#57469e"), Color(hex: "#6553b0")] } }
    private func reset() {
        colour = ["Purple", "Green", "Red"][store.save.opened % 3]; stage = .shut; prizes = []; rip = Rip(); mirrored = false; carry = .zero; swing = nil; lidUp = 0; lidGone = false; bursts = []; wrapperGone = false; squeeze = false
        shown = nil; up = false; seen = []; objects = [:]; grabbed = nil; pile.empty(); fill()
        arrived = false; withAnimation(calm ? nil : .spring(duration: 0.7, bounce: 0.42)) { arrived = true }
    }
    /// Puts loose shapes behind the window.
    private func fill() {
        inside.empty(); inside.turned = 0; guard !small.isEmpty else { return }
        for i in 0..<15 { inside.add(small[i % small.count], at: CGPoint(x: inside.size.width * .random(in: 0.12...0.88), y: inside.size.height * .random(in: 0.3...0.85)), angle: .random(in: -3...3)) }
    }

    // MARK: Where things are. The pack is 240 x 340 units, as in game.js.
    private struct Plan {
        let size: CGSize, box: Bool
        var u: CGFloat { min(size.width * 0.74 / 240, size.height * 0.8 / 340) }
        var mouth: CGFloat { box ? 118 : 50 }                                   // where the opening is, down from the top of the pack
        static let sack: CGFloat = 0.8                                           // once open, the pack stands on the floor, a little smaller
        func pack(_ s: Stage) -> CGPoint { CGPoint(x: size.width / 2, y: s == .spill || s == .done ? size.height - 162 * u * Plan.sack : size.height / 2) }
        func opening(_ s: Stage) -> CGPoint { let p = pack(s); return CGPoint(x: p.x + (box ? 2 * u : 0), y: p.y + (mouth - 170) * u * (s == .spill ? Plan.sack : 1)) }
        var card: CGSize { let h = min(size.height * 0.62, size.width * 0.76 / 0.74, 360); return CGSize(width: h * 0.74, height: h) }
        var show: CGPoint { CGPoint(x: size.width / 2, y: size.height * 0.46) }
    }

    private var stageArea: some View {
        GeometryReader { g in
            let p = Plan(size: g.size, box: box), at = p.pack(stage), k = stage == .spill || stage == .done ? Plan.sack : 1
            ZStack {
                Color.clear.onAppear { area = g.size }.onChange(of: g.size) { area = g.size }
                wrapper(p, at, k, g.size)
                .offset(jitter).modifier(Sway(size: stage == .shut && !rip.started && !holding && carry == .zero ? 1.6 : 0, phase: 0))
                .rotationEffect(.degrees(turn(carry) + (arrived ? 0 : 26))).offset(x: arrived ? carry.width * 0.6 : -160, y: arrived ? carry.height * 0.6 : 900)
                if !bursts.isEmpty { BurstCanvas(bursts: bursts).frame(width: g.size.width + 200, height: g.size.height + 400).position(x: g.size.width / 2, y: g.size.height / 2).zIndex(15).allowsHitTesting(false).accessibilityHidden(true) }
                if let i = shown { reveal(i, p).zIndex(20) }
                if stage == .done && shown == nil { spoken }
            }
            .contentShape(.rect).gesture(hands(p))
        }
        .zIndex(1)
        .accessibilityElement(children: stage == .done ? .contain : .ignore)
        .accessibilityLabel(stage == .shut || stage == .lid ? (box ? "Unopened blind box" : "Unopened packet") : "Open pack").accessibilityHint(stage == .shut || stage == .lid ? "Double tap to open" : "")
        .accessibilityAction { switch stage { case .shut: tearOff(); if box { liftLid() }; case .lid: liftLid(); default: break } }
    }
    private func wrapper(_ p: Plan, _ at: CGPoint, _ k: CGFloat, _ size: CGSize) -> some View {
        ZStack {
            Group { part("back", p).scaleEffect(k * (squeeze ? 0.84 : 1)).opacity(wrapperGone ? 0 : 1).position(at).zIndex(0) }
            // What has jumped out flies up behind the front of the pack.
            SpriteView(scene: pile, preferredFramesPerSecond: 60, options: [.allowsTransparency]).frame(width: size.width, height: size.height + Self.over).position(x: size.width / 2, y: (size.height - Self.over) / 2).allowsHitTesting(false).accessibilityHidden(true).zIndex(2)
            Group {
                part("body", p); window(p)
                if box { if !rip.torn { part("tab", p).opacity(rip.x > 0.02 ? 0 : 1).offset(x: rip.started || calm ? 0 : -3) }
                    part("lid", p).rotationEffect(.degrees(lidGone ? 24 : Double(lidUp) * 5), anchor: .bottomTrailing).offset(y: -lidUp * 110 * p.u + (lidGone ? -900 : 0)).opacity(stage == .done ? 0 : 1) }
            }
            .scaleEffect(x: 1 + squash * 0.02, y: 1 - squash * 0.02, anchor: .bottom).scaleEffect(k * (squeeze ? 0.84 : 1)).opacity(wrapperGone ? 0 : 1).position(at).zIndex(5)
            if !rip.started { part("strip", p).position(at).zIndex(5.5) }   // the canvas takes over once the tear begins
            TearCanvas(rip: rip, box: box, colour: colour, u: p.u).frame(width: 240 * p.u + 400, height: 340 * p.u + 700).scaleEffect(x: mirrored ? -1 : 1).position(at).zIndex(6).allowsHitTesting(false)
        }
    }
    private func turn(_ c: CGSize) -> Double { calm ? 0 : max(-28, min(28, c.width / 6)) }
    private func part(_ n: String, _ p: Plan) -> some View { InkStill(spec: ["kind": "pack", "wrap": box ? "box" : "packet", "part": n, "name": colour], box: Box.wrap).frame(width: Box.wrap.width * p.u, height: Box.wrap.height * p.u) }
    /// The clear window: loose shapes that fall and slide, with the shine of the plastic over them.
    private func window(_ p: Plan) -> some View {
        let w = Catalog.shared.windows[box ? "box" : "packet"] ?? .zero
        return ZStack(alignment: .topLeading) {
            Color.clear
            SpriteView(scene: inside, preferredFramesPerSecond: 60, options: [.allowsTransparency]).frame(width: w.width * p.u, height: w.height * p.u).clipShape(.rect(cornerRadius: 15 * p.u)).offset(x: (w.minX - Box.wrap.minX) * p.u, y: w.minY * p.u)
            part("glass", p)
        }
        .frame(width: Box.wrap.width * p.u, height: Box.wrap.height * p.u).allowsHitTesting(false).accessibilityHidden(true)
    }
    private func reveal(_ i: Int, _ p: Plan) -> some View {
        let rare = prizes[i].rarity == .rare, from = pile.pieces.first { $0.tag == i }.map { CGPoint(x: $0.position.x, y: p.size.height - $0.position.y) } ?? p.show
        return ZStack {
            Color.black.opacity(0.3).padding(-400).transition(.opacity).accessibilityHidden(true)
            Rays(colour: rare ? Pen.yellow : .white).frame(width: 760, height: 760).position(p.show).opacity(up ? 1 : 0).transition(.opacity)
            PrizeCard(prize: prizes[i], up: up, number: i).frame(width: p.card.width, height: p.card.height).modifier(Sway(size: 1.3, phase: 0)).position(p.show)
                .transition(calm ? .opacity : .modifier(active: Fly(k: 0, by: CGSize(width: from.x - p.show.x, height: from.y - p.show.y)), identity: Fly(k: 1, by: .zero)))
                .accessibilityAction { hide() }.accessibilityHint("Double tap to put it back")
        }
    }
    /// For VoiceOver, the pile is three buttons.
    private var spoken: some View {
        HStack(spacing: 0) { ForEach(prizes.indices, id: \.self) { i in Color.clear.contentShape(.rect).accessibilityElement().accessibilityLabel("\(prizes[i].name). \(prizes[i].what). \(prizes[i].rarity.rawValue)").accessibilityAddTraits(.isButton).accessibilityAction { show(i) } } }.allowsHitTesting(false)
    }

    // MARK: Hands. One drag does whatever the pack needs next.
    private func hands(_ p: Plan) -> some Gesture {
        func scene(_ q: CGPoint) -> CGPoint { CGPoint(x: q.x, y: p.size.height - q.y) }
        return DragGesture(minimumDistance: 0).onChanged { v in
            switch stage {
            case .shut: tearing(v, p)
            case .lid: lidUp = max(0, min(1.2, -v.translation.height / (110 * p.u))); if lidUp > 0.75 { liftLid() }
            case .spill: break
            case .done:
                guard shown == nil else { return }
                if grabbed == nil { grabbed = pile.piece(at: scene(v.startLocation)) }
                if let n = grabbed, hypot(v.translation.width, v.translation.height) > 10 { pile.hold(n, scene(v.location)) }
            }
        }.onEnded { v in
            let tapped = hypot(v.translation.width, v.translation.height) < 10
            holding = false; if carry != .zero { putDown() }; withAnimation(.spring(duration: 0.5, bounce: 0.5)) { squash = 0; jitter = .zero }
            if stage == .lid { if tapped { liftLid() } else if !lidGone { withAnimation(.spring(duration: 0.4, bounce: 0.5)) { lidUp = 0 } } }
            if stage == .done {
                pile.letGo(); defer { grabbed = nil }
                guard tapped else { return }
                if shown != nil { hide() } else if let n = grabbed { if let i = n.tag { show(i) } else { more(from: n.position) } }
            }
        }
    }
    /// Carrying the closed pack about. It hangs from the finger, so it leans, and what is inside gets thrown the other way.
    private func carrying(_ to: CGSize) {
        let now = HouseView.now(), last = swing ?? (at: .zero, v: .zero, time: now - 1 / 60), dt = max(1 / 120, now - last.time), k = 0.6
        let v = CGVector(dx: (to.width - last.at.width) * k / dt, dy: (to.height - last.at.height) * k / dt)
        if !calm { inside.kick(-(v.dx - last.v.dx) * 0.45, (v.dy - last.v.dy) * 0.45); inside.turned = turn(to) * .pi / 180 }
        swing = (to, v, now); withAnimation(.interactiveSpring) { carry = to }
    }
    private func putDown() {
        if !calm { inside.kick(carry.width * 2.2, -carry.height * 2.2); inside.turned = 0 }
        swing = nil; withAnimation(.spring(duration: 0.5, bounce: 0.5)) { carry = .zero }
    }
    /// The rip follows the finger along the seam. It starts from either end of a packet, or from the tab on a box, and never closes up again.
    private func tearing(_ v: DragGesture.Value, _ p: Plan) {
        let left = p.size.width / 2 - 120 * p.u, topY = p.size.height / 2 - 170 * p.u, seam: CGFloat = box ? 118 : 40
        func along(_ pt: CGPoint) -> CGFloat { (pt.x - left) / (240 * p.u) }
        let y0 = (v.startLocation.y - topY) / p.u, y = (v.location.y - topY) / p.u
        if !holding {
            guard abs(y0 - seam) < (box ? 44 : 56) else { carrying(v.translation); return }
            var s = along(v.startLocation); if !rip.started && !box && s > 0.6 { mirrored = true }; if mirrored { s = 1 - s }
            guard s < rip.x + 0.34 else { carrying(v.translation); return }
            holding = true; Buzz.hit(.light)
        }
        let x = min(1, mirrored ? 1 - along(v.location) : along(v.location))
        rip.lift = max(-0.2, min(1, (seam - y) / 90)); guard x > rip.x else { return }
        if !rip.started { withAnimation(.easeInOut(duration: 0.7)) { rip.started = true } }
        let before = Int(rip.x * 26); rip.x = x; squash = 1
        if Int(x * 26) != before { rip.crumble(box: box, seam: box ? 118 : 52); Buzz.hit(.rigid, 0.4 + x * 0.6)
            // The closer it is to coming off, the harder the pack trembles, and what is inside with it.
            if !calm { let k = 1 + x * 4; withAnimation(.linear(duration: 0.05)) { jitter = CGSize(width: .random(in: -k...k), height: .random(in: -k...k)) }; inside.kick(.random(in: -30...30) * k, 26 * k) } }
        if x > 0.93 { tearOff() }
    }
    private func tearOff() {
        guard stage == .shut, !rip.torn else { return }
        prizes = store.openPack(); guard !prizes.isEmpty else { return }
        Task { for (i, q) in prizes.enumerated() { let o = store.object(q); objects[i] = await Piece.make(o.spec, box: o.box, size: o.size * min(1, area.width / 390)) } }   // drawn now, so they are ready to jump
        withAnimation(.easeInOut(duration: 0.7)) { rip.started = true }; rip.x = 1; rip.tornAt = HouseView.now(); for _ in 0..<5 { rip.crumble(box: box, seam: box ? 118 : 52) }
        Buzz.hit(.heavy); holding = false; withAnimation(.spring(duration: 0.4, bounce: 0.6)) { squash = 0; carry = .zero; jitter = .zero }
        pop(at: Plan(size: area, box: box).opening(.shut), 26, [.white, tones[2]])
        if box { stage = .lid } else { open() }
    }
    private func liftLid() {
        guard stage == .lid, !lidGone else { return }
        Buzz.hit(.heavy); withAnimation(calm ? nil : .easeIn(duration: 0.4)) { lidGone = true }; open()
    }

    // MARK: Everything jumps out
    private func open() {
        withAnimation(calm ? nil : .spring(duration: 0.55, bounce: 0.35).delay(0.15)) { stage = .spill }
        Task {
            try? await Task.sleep(for: .seconds(calm ? 0.1 : 0.75)); while objects.count < prizes.count { try? await Task.sleep(for: .seconds(0.02)) }
            let order = prizes.indices.sorted { prizes[$0].rarity.rank < prizes[$1].rarity.rank }   // the best one last
            for i in order {
                for _ in 0..<5 { toss(nil); try? await Task.sleep(for: .seconds(calm ? 0 : 0.075)) }
                try? await Task.sleep(for: .seconds(calm ? 0 : 0.12)); toss(i); try? await Task.sleep(for: .seconds(calm ? 0 : 0.34))
            }
            await finish()
        }
    }
    private func toss(_ i: Int?) {
        let p = Plan(size: area, box: box), m = p.opening(.spill), rare = i.map { prizes[$0].rarity == .rare } ?? false
        guard let piece = i.map({ objects[$0] }) ?? large.randomElement() else { return }
        let from = CGPoint(x: m.x + .random(in: -40...40) * p.u, y: area.height - m.y - 20), order = CGFloat(i ?? 0) - CGFloat(prizes.count - 1) / 2
        if calm { pile.add(piece, at: CGPoint(x: i == nil ? area.width * .random(in: 0.1...0.9) : area.width / 2 + order * area.width * 0.22, y: area.height * (i == nil ? 0.6 : 0.3)), tag: i); return }
        pile.add(piece, at: from, speed: CGVector(dx: i == nil ? .random(in: -330...330) : order * 165 + .random(in: -30...30), dy: .random(in: 640...860)), spin: .random(in: -7...7), angle: .random(in: -0.6...0.6), grow: i == nil ? 0.32 : 0.42, tag: i)
        inside.takeOne(); inside.kick(.random(in: -60...60), 160)
        Buzz.hit(i == nil ? .light : .heavy); if i != nil { pop(at: m, rare ? 60 : 12, rare ? [Pen.yellow, .white, Pen.yellow] : [.white]) }
        squash = i == nil ? 2 : 5; withAnimation(.spring(duration: 0.3, bounce: 0.6)) { squash = 0 }
    }
    /// The empty wrapper shakes, crumples and bursts into scraps, and the pile is left where it stood.
    private func finish() async {
        guard stage == .spill, !squeeze else { return }
        withAnimation(.easeIn(duration: 0.3)) { squeeze = true }
        for i in 0..<7 where !calm { withAnimation(.linear(duration: 0.04)) { jitter = CGSize(width: i % 2 == 0 ? 5 : -5, height: .random(in: -3...3)) }; if i % 2 == 0 { Buzz.hit(.rigid, 0.5 + CGFloat(i) * 0.07) }; try? await Task.sleep(for: .seconds(0.045)) }
        let p = Plan(size: area, box: box), at = p.pack(.spill)
        jitter = .zero; wrapperGone = true; pop(at: CGPoint(x: at.x, y: at.y - 40 * p.u), 80, [.white, .white, tones[2], Pen.yellow]); Buzz.hit(.heavy); inside.empty(); if !calm { pile.kick(0, 170) }
        withAnimation(.snappy) { stage = .done }
    }
    /// Tapping one of the small things makes a few more jump out of it.
    private func more(from at: CGPoint) {
        Buzz.hit(.medium)
        guard !calm else { return }
        for _ in 0..<(pile.pieces.count < 58 ? .random(in: 3...4) : 0) { if let q = large.randomElement() { pile.add(q, at: at, speed: CGVector(dx: .random(in: -260...260), dy: .random(in: 480...760)), spin: .random(in: -8...8), angle: .random(in: -1...1), grow: 0.34) } }
        if pile.pieces.count >= 58 { pile.kick(0, 260) }
    }
    private func show(_ i: Int) {
        guard shown == nil, prizes.indices.contains(i) else { return }
        let rare = prizes[i].rarity == .rare; up = false; Buzz.hit(.medium); withAnimation(.spring(duration: 0.45, bounce: 0.3)) { shown = i }
        Task {
            try? await Task.sleep(for: .seconds(0.3)); guard shown == i else { return }
            withAnimation(.spring(duration: 0.5, bounce: 0.3)) { up = true; _ = seen.insert(i) }
            try? await Task.sleep(for: .seconds(0.2)); guard shown == i else { return }
            if rare { Buzz.done() }; pop(at: Plan(size: area, box: box).show, rare ? 60 : 14, rare ? [Pen.yellow, .white, Pen.yellow] : [.white])
        }
    }
    private func hide() { Buzz.hit(.light); withAnimation(.spring(duration: 0.35, bounce: 0.15)) { shown = nil } }
    private func pop(at p: CGPoint, _ n: Int, _ colours: [Color]) { guard !calm else { return }; bursts.removeAll { HouseView.now() - $0.born > 1.4 }; bursts.append(Burst(at: p, count: n, colours: colours)) }

    // MARK: Words and buttons
    private var shop: some View {
        VStack(spacing: 14) {
            Spacer(minLength: 0)
            InkStill(spec: ["kind": "pack", "wrap": box ? "box" : "packet", "part": "whole", "name": colour], box: Box.wrap).frame(maxWidth: 230)
            Text("Three prizes in every pack, and something to eat").font(Pen.title(26)).multilineTextAlignment(.center).minimumScaleFactor(0.6)
            Text(store.missing.isEmpty ? "You have collected everything. Packs now hold coins and food." : "\(store.missing.count) cats, clothes, toys, colours and patterns left to find.").font(.body).multilineTextAlignment(.center).minimumScaleFactor(0.6).padding(.horizontal, 30)
            Spacer(minLength: 0)
        }
    }
    private var wrapPicker: some View {
        Picker("Wrapping", selection: Binding(get: { box }, set: { store.wrap(inBox: $0); Buzz.hit(.light) })) { Text("Packet").tag(false); Text("Blind box").tag(true) }.pickerStyle(.segmented).frame(maxWidth: 260)
    }
    private func hint(_ s: String, _ icon: String) -> some View {
        Label(s, systemImage: icon).font(.title3.weight(.semibold)).multilineTextAlignment(.center).padding(.horizontal, 18).padding(.vertical, 11).background(.white, in: .capsule).overlay(Capsule().stroke(Pen.ink, lineWidth: Pen.line)).allowsHitTesting(false)
    }
    @ViewBuilder private var footer: some View {
        switch stage {
        case .shut where store.save.packs == 0 && !rip.started:
            VStack(spacing: 10) {
                wrapPicker
                Button("Buy for \(Store.packPrice) coins") { store.buyPack(); Buzz.spend(); reset() }.buttonStyle(InkButton(wide: true)).disabled(store.save.coins < Store.packPrice)
                if store.save.coins < Store.packPrice { Text("\(Store.packPrice - store.save.coins) more coins to go. Finishing your workout also wins a pack.").font(.subheadline).multilineTextAlignment(.center) }
            }
        case .shut:
            VStack(spacing: 12) {
                hint(box ? "Pull the tab across" : "Tear it open along the top", "hand.draw.fill")
                if !rip.started { wrapPicker; if store.save.packs > 1 { Text("\(store.save.packs) packs to open").font(.subheadline) } }
            }
        case .lid: hint("Lift the lid off", "arrow.up")
        case .spill: Color.clear.frame(height: 1)
        case .done:
            VStack(spacing: 12) {
                hint(shown != nil ? "Tap to put it back" : seen.count == prizes.count ? "They are all yours" : seen.isEmpty ? "Tap a prize to see what it is" : "\(prizes.count - seen.count) more to look at", shown != nil || seen.count < prizes.count ? "hand.tap.fill" : "checkmark")
                if store.save.packs > 0 { Button("Open the next one") { reset() }.buttonStyle(InkButton(wide: true)) }
                else { Button("Back to the house", action: close).buttonStyle(InkButton(wide: true)) }
            }
        }
    }
}

/// How far the strip has been torn, and the scraps that fall off as it goes. Lengths are in pack units.
struct Rip {
    struct Scrap { let at: CGPoint, v: CGVector, spin: Double, size: CGFloat, born: Double, tone: Int }
    var started = false, x: CGFloat = 0, lift: CGFloat = 0, tornAt: Double?, scraps: [Scrap] = []
    var torn: Bool { tornAt != nil }
    mutating func crumble(box: Bool, seam: CGFloat) {
        let now = HouseView.now(); scraps.removeAll { now - $0.born > 0.9 }
        for _ in 0..<2 { scraps.append(Scrap(at: CGPoint(x: x * 240, y: seam + .random(in: -6...6)), v: CGVector(dx: .random(in: -110...70), dy: .random(in: -210 ... -40)), spin: .random(in: -9...9), size: .random(in: 3...7), born: now, tone: .random(in: 0...2))) }
    }
}

/// Draws the strip: still flat ahead of the finger, curling up behind it, with its plain inside showing once it folds over.
private struct TearCanvas: View {
    var rip: Rip, box: Bool, colour: String, u: CGFloat
    @State private var outside: CGImage?
    @State private var inside: CGImage?
    @Environment(\.displayScale) private var ds
    var body: some View {
        TimelineView(.animation(paused: !rip.started)) { _ in
            Canvas { ctx, size in
                guard rip.started, let outside, let inside else { return }
                let now = HouseView.now(); ctx.translateBy(x: size.width / 2 - 120 * u, y: size.height / 2 - 170 * u); ctx.scaleBy(x: u, y: u)
                draw(&ctx, Image(decorative: outside, scale: 1), Image(decorative: inside, scale: 1), now)
                for s in rip.scraps { let t = now - s.born; guard t < 0.9 else { continue }
                    var c = ctx; c.translateBy(x: s.at.x + s.v.dx * t, y: s.at.y + s.v.dy * t + 520 * t * t); c.rotate(by: .radians(s.spin * t)); c.opacity = min(1, (0.9 - t) * 4)
                    let r = CGRect(x: -s.size / 2, y: -s.size / 2, width: s.size, height: s.size * 0.8); c.fill(Path(r), with: .color([.white, Pen.yellow, Pen.purple][s.tone])); c.stroke(Path(r), with: .color(Pen.ink), lineWidth: 0.9) }
            }
        }
        .task(id: "\(box)\(colour)\(u)") {
            func get(_ part: String) async -> CGImage? { await InkEngine.shared.still(["kind": "pack", "wrap": box ? "box" : "packet", "part": part, "name": colour], box: Box.wrap, scale: u * ds) }
            outside = await get("strip"); inside = await get("curl")
        }
    }
    private func draw(_ ctx: inout GraphicsContext, _ out: Image, _ back: Image, _ now: Double) {
        let full = Box.wrap, band: ClosedRange<CGFloat> = box ? 84...138 : 4...60, x0: CGFloat = box ? 10 : 6, x1: CGFloat = 234, cut = x0 + (x1 - x0) * min(1, max(0, rip.x))
        if let t0 = rip.tornAt { // the whole strip flies away
            let t = now - t0; guard t < 1.1 else { return }
            ctx.translateBy(x: 190 + 240 * t, y: -520 * t + 900 * t * t); ctx.rotate(by: .radians(5 * t)); ctx.translateBy(x: -190, y: 0); ctx.opacity = min(1, (1.1 - t) * 3)
        }
        let edge = rip.torn ? x1 : cut
        if edge < x1 { var c = ctx; c.clip(to: Path(CGRect(x: edge, y: band.lowerBound, width: 260 - edge, height: band.upperBound - band.lowerBound))); c.draw(out, in: full) }
        guard edge > x0 + 1 else { return }
        // Behind the finger the strip bends a little more with every short piece, so it rolls up like a ribbon.
        let n = max(1, Int((edge - x0) / 7)), d = (edge - x0) / CGFloat(n), pivot = band.lowerBound + 8
        var p = CGPoint(x: edge, y: pivot), a = 0.0, pieces: [(CGPoint, Double, CGFloat)] = []
        for i in 0..<n { a += Double(0.115 + rip.lift * 0.05) * Double(1 - CGFloat(i) / CGFloat(n) * 0.45) + 0.012 * sin(now * 9 + Double(i) * 0.5); pieces.append((p, a, edge - CGFloat(i) * d)); p.x -= d * cos(a); p.y -= d * sin(a) }
        for (at, a, x) in pieces.reversed() {
            var c = ctx; c.translateBy(x: at.x, y: at.y); c.rotate(by: .radians(a)); c.translateBy(x: -x, y: -pivot)
            c.clip(to: Path(CGRect(x: x - d - 2.5, y: band.lowerBound, width: d + 5, height: band.upperBound - band.lowerBound))); c.draw(cos(a) < 0 ? back : out, in: full)
        }
    }
}

/// Paper scraps flying out of a point. They shoot out, slow down, and shrink away.
struct Burst: Identifiable {
    struct Bit { let angle, speed, spin, size: Double, colour: Color }
    let id = UUID(), at: CGPoint, born = HouseView.now(), bits: [Bit]
    init(at: CGPoint, count: Int, colours: [Color]) {
        self.at = at; let k = count > 40 ? 1.0 : 0.6
        bits = (0..<count).map { _ in Bit(angle: .random(in: 0...(2 * .pi)), speed: .random(in: 40...250) * k, spin: .random(in: -6...6), size: .random(in: 7...22) * (0.5 + k / 2), colour: colours.randomElement()!) }
    }
}
private struct BurstCanvas: View {
    var bursts: [Burst]
    var body: some View {
        TimelineView(.animation) { d in
            Canvas { ctx, size in
                let now = d.date.timeIntervalSinceReferenceDate; ctx.translateBy(x: 100, y: 200)
                for b in bursts { let t = now - b.born; guard t >= 0, t < 1.3 else { continue }
                    let out = 1 - pow(1 - min(1, t / 0.75), 3), shrink = t < 0.35 ? 1 : max(0, 1 - (t - 0.35) / 0.95)
                    for q in b.bits { var c = ctx; c.translateBy(x: b.at.x + cos(q.angle) * q.speed * out, y: b.at.y + sin(q.angle) * q.speed * out + 90 * t * t); c.rotate(by: .radians(q.angle + q.spin * t))
                        let s = q.size * shrink, r = Path(CGRect(x: -s / 2, y: -s / 2, width: s, height: s)); c.fill(r, with: .color(q.colour)); c.stroke(r, with: .color(Pen.ink), lineWidth: min(1.2, s / 8)) } }
            }
        }
    }
}

/// The background while a pack is open: slow waves in the pack's colour, with specks floating up through them.
private struct Backdrop: View {
    var tones: [Color], on: Bool
    @Environment(\.accessibilityReduceMotion) private var calm
    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 30, paused: calm || !on)) { d in
            Canvas { c, s in
                let t = d.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 3600); c.fill(Path(CGRect(origin: .zero, size: s)), with: .color(tones[0]))
                for i in 0..<7 {
                    let y0 = s.height * (Double(i) + 0.3) / 7, thick = 34 + 16 * sin(t * 0.4 + Double(i) * 2); var top: [CGPoint] = [], low: [CGPoint] = []
                    for k in 0...24 { let x = s.width * Double(k) / 24, y = y0 + sin(x / 70 + t * 0.55 + Double(i) * 1.7) * 26 + sin(x / 31 - t * 0.4 + Double(i)) * 9, w = thick * (0.45 + 0.55 * sin(x / 90 + Double(i) * 2.1 + t * 0.3)); top.append(CGPoint(x: x, y: y - w)); low.insert(CGPoint(x: x, y: y + w), at: 0) }
                    var p = Path(); p.addLines(top + low); p.closeSubpath(); c.fill(p, with: .color(tones[1 + i % 2]))
                }
                for i in 0..<26 { let a = Double(i) * 137.5, x = (a * 3.1).truncatingRemainder(dividingBy: s.width) + sin(t + a) * 8, y = s.height - (t * (14 + Double(i % 5) * 6) + a * 7).truncatingRemainder(dividingBy: s.height + 20), z = 3 + Double(i % 3) * 1.6
                    c.fill(Path(CGRect(x: x, y: y, width: z, height: z)), with: .color((i % 3 == 0 ? Pen.yellow : .white).opacity(0.75))) }
            }
        }
    }
}

/// A gentle rock, so things waiting to be touched feel alive.
private struct Sway: ViewModifier {
    var size: Double, phase: Double
    @State private var on = false
    @Environment(\.accessibilityReduceMotion) private var calm
    func body(content: Content) -> some View {
        content.rotationEffect(.degrees(calm ? 0 : on ? size : -size)).offset(y: calm ? 0 : on ? -size * 2 : size * 2)
            .animation(size > 0 ? .easeInOut(duration: 1.7).repeatForever(autoreverses: true).delay(phase) : .easeOut(duration: 0.15), value: on).onAppear { on = true }
            .onChange(of: size > 0) { _, moving in on = moving ? !on : on }
    }
}

/// A card on its way out of the pile: small, tilted and where the prize lies at first, full size in the middle at the end.
private struct Fly: ViewModifier {
    var k: CGFloat, by: CGSize
    func body(content: Content) -> some View { content.scaleEffect(0.14 + 0.86 * k).rotationEffect(.degrees(Double(1 - k) * -40)).offset(by).opacity(k < 0.5 ? 0.4 + k : 1) }
}

/// Slowly turning light behind a card.
private struct Rays: View {
    var colour: Color
    var body: some View {
        TimelineView(.animation) { t in
            Canvas { c, s in
                let m = CGPoint(x: s.width / 2, y: s.height / 2), turn = t.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 60) * 2 * .pi / 60 * 3
                for i in 0..<14 { let a = Double(i) / 14 * 2 * .pi + turn; var p = Path(); p.move(to: m); for q in [a, a + 0.2] { p.addLine(to: CGPoint(x: m.x + cos(q) * s.width / 2, y: m.y + sin(q) * s.width / 2)) }; p.closeSubpath()
                    c.fill(p, with: .radialGradient(Gradient(colors: [colour.opacity(0.95), colour.opacity(0)]), center: m, startRadius: 40, endRadius: s.width / 2)) }
            }
        }
        .allowsHitTesting(false).accessibilityHidden(true)
    }
}

struct PrizeCard: View {
    let prize: Prize, up: Bool, number: Int
    @Environment(Store.self) private var store
    @State private var shine = false
    var body: some View {
        Color.clear.modifier(Turn(angle: up ? 180 : 0, front: front, back: back)).scaleEffect(up && prize.rarity == .rare ? 1.05 : 1)
        .accessibilityElement(children: .ignore).accessibilityLabel(up ? "\(prize.name). \(prize.what). \(prize.rarity.rawValue)" : "Card \(number + 1), face down").accessibilityAddTraits(.isButton)
    }
    private var back: some View {
        RoundedRectangle(cornerRadius: 16).fill(Color(red: 0.97, green: 0.65, blue: 0.76)).overlay { InkStill(spec: ["kind": "bit", "name": "coin"], box: Box.bit).padding(44) }.overlay(RoundedRectangle(cornerRadius: 16).stroke(Pen.ink, lineWidth: Pen.line))
    }
    private var fill: Color { switch prize.rarity { case .common: return Pen.paper; case .uncommon: return Color(red: 0.75, green: 0.9, blue: 0.97); case .rare: return Pen.yellow } }
    private var front: some View {
        let pic = store.picture(prize)
        return VStack(spacing: 2) {
            InkStill(spec: pic.spec, box: pic.box).padding(prize.what == "Coins" ? 30 : 4).frame(maxHeight: .infinity)
            Text(prize.name).font(Pen.title(22, .headline)).lineLimit(1).minimumScaleFactor(0.6)
            Text(prize.rarity == .common ? prize.what : "\(prize.rarity.rawValue) \(prize.what.lowercased())").font(.footnote.weight(.medium)).padding(.bottom, 10)
        }
        .padding(.horizontal, 8).frame(maxWidth: .infinity, maxHeight: .infinity).background(fill)
        .overlay { if prize.rarity == .rare { LinearGradient(colors: [.clear, .white.opacity(0.75), .clear], startPoint: .leading, endPoint: .trailing).frame(width: 60).rotationEffect(.degrees(20)).scaleEffect(y: 2).offset(x: shine ? 190 : -190).animation(.easeInOut(duration: 1.1).delay(0.5).repeatForever(autoreverses: false), value: shine) } }
        .clipShape(.rect(cornerRadius: 16)).overlay(RoundedRectangle(cornerRadius: 16).stroke(Pen.ink, lineWidth: Pen.line)).onAppear { shine = true }
    }
}

/// Turns a card over. The side on show swaps exactly when the card is edge-on, so it is never see-through.
private struct Turn<F: View, B: View>: ViewModifier, Animatable {
    var angle: Double
    let front: F, back: B
    var animatableData: Double { get { angle } set { angle = newValue } }
    func body(content: Content) -> some View {
        content.overlay { if angle > 90 { front.rotation3DEffect(.degrees(180), axis: (0, 1, 0)) } else { back } }.rotation3DEffect(.degrees(angle), axis: (0, 1, 0), perspective: 0.4)
    }
}
