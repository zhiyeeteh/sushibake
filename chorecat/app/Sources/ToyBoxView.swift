import SpriteKit
import SwiftUI

/// The pile with the cat standing in it. Things land on the cat, and it lets you know.
final class ToyBoxScene: TumbleScene {
    static let most = 60, scale: CGFloat = 0.64
    private let cat = SKSpriteNode(), js: Any, fit: String
    private var busy = false, drawn = 0.0, now = 0.0, mood: (face: String, until: Double)?
    /// Where the finger is. The cat watches it.
    var finger: CGPoint?
    var onBonk: (() -> Void)?

    init(cat js: Any, fit: String) {
        self.js = js; self.fit = fit; super.init(size: CGSize(width: 390, height: 640))
        let k = Self.scale, b = Box.cat; cat.name = "cat"; cat.size = CGSize(width: b.width * k, height: b.height * k); cat.anchorPoint = CGPoint(x: -b.minX / b.width, y: b.maxY / b.height); cat.zPosition = 0.5
        func part(_ p: [(CGFloat, CGFloat)]) -> SKPhysicsBody { let q = CGMutablePath(); q.addLines(between: p.map { CGPoint(x: $0.0 * k, y: $0.1 * k) }); q.closeSubpath(); return SKPhysicsBody(polygonFrom: q) }
        // The body, then an ear on each side, so small things can sit between them.
        let body = SKPhysicsBody(bodies: [part([(-84, 0), (84, 0), (100, 60), (102, 120), (94, 178), (-94, 178), (-102, 120), (-100, 60)]), part([(-94, 176), (-48, 176), (-95, 214)]), part([(48, 176), (94, 176), (95, 214)])])
        body.isDynamic = false; body.restitution = 0.45; body.friction = 0.2; body.categoryBitMask = 1; cat.physicsBody = body; addChild(cat)
    }
    required init?(coder: NSCoder) { nil }
    override func didChangeSize(_ old: CGSize) { super.didChangeSize(old); cat.position = CGPoint(x: size.width / 2, y: 3) }
    var catArea: CGRect { let k = Self.scale; return CGRect(x: cat.position.x - 100 * k, y: 0, width: 200 * k, height: 200 * k) }
    func feel(_ face: String, _ seconds: Double = 1.3) { mood = (face, now + seconds) }

    /// Drops the oldest small thing when the box is full, so there is always room for one more.
    func makeRoom() {
        let all = pieces; guard all.count >= Self.most, let old = all.filter({ $0.tag == nil && $0.physicsBody != nil }).min(by: { $0.born < $1.born }) else { return }
        old.removeFromParent()
    }
    override func touched(_ n: SKNode, at p: CGPoint, _ k: CGFloat) {
        guard n === cat, k > 0.3, p.y > 150 * Self.scale, mood == nil else { return }
        feel(["Shocked", "Shocked", "Dizzy", "Crying", "Laughing", "Angry"].randomElement()!); onBonk?()
        cat.run(.sequence([.scaleY(to: 0.86, duration: 0.06), .scaleY(to: 1.05, duration: 0.09), .scaleY(to: 1, duration: 0.12)]))
    }
    override func update(_ t: TimeInterval) {
        super.update(t); now = t; if let m = mood, t > m.until { mood = nil }
        guard !busy, t - drawn > 1 / 15 else { return }; busy = true; drawn = t
        var s: [String: Any] = ["kind": "stand", "cat": js, "fit": fit, "t": calm ? 0.6 : t.truncatingRemainder(dividingBy: 3600)]
        if let m = mood { s["kind"] = "face"; s["name"] = m.face }
        else if let f = finger { func k(_ x: CGFloat) -> Double { Double(max(-1, min(1, x))) }; s["aim"] = [k((f.x - cat.position.x) / 150), k((f.y - 80) / 200)] }
        InkEngine.shared.render(s, box: Box.cat, scale: Self.scale * 3) { [weak self] img in guard let self else { return }; busy = false; if let img { cat.texture = SKTexture(cgImage: img) } }
    }
}

/// Just for fun: everything you have found, loose in one box with the cat. Nothing here costs or pays anything.
struct ToyBoxView: View {
    var close: () -> Void
    @Environment(Store.self) private var store
    @Environment(\.accessibilityReduceMotion) private var calm
    @State private var scene: ToyBoxScene?
    @State private var small: [Piece] = []
    @State private var grabbed: TumbleScene.Loose?
    @State private var touch: CGPoint?          // where the finger is, in the scene
    @State private var pouring: Task<Void, Never>?
    @State private var poured = false
    @State private var filling: Task<Void, Never>?
    @State private var bare = false             // the box has been emptied
    @State private var falling = false
    @State private var touchedOnce = false

    var body: some View {
        VStack(spacing: 0) {
            ZStack(alignment: .top) {
                // The living room's wallpaper, a little faded so the toys stand out.
                GeometryReader { g in
                    let w = max(g.size.width, g.size.height * Box.wall.width / Box.wall.height)
                    InkStill(spec: ["kind": "wall", "name": store.decor("Living room")["walls"] ?? ""], box: Box.wall).frame(width: w, height: w * Box.wall.height / Box.wall.width).opacity(0.6).frame(width: g.size.width, height: g.size.height, alignment: .bottom)
                }.background(.white).clipped().ignoresSafeArea(edges: .top).accessibilityHidden(true)
                if let scene {
                    GeometryReader { g in
                        SpriteView(scene: scene, preferredFramesPerSecond: 60, options: [.allowsTransparency]).allowsHitTesting(false)
                        Color.clear.contentShape(.rect).gesture(hands(scene, g.size.height))
                            .accessibilityElement().accessibilityLabel("Toy box. \(store.catName) is standing in the middle of your things.").accessibilityHint("Double tap to throw some more in").accessibilityAction { puff(scene, CGPoint(x: g.size.width / 2, y: g.size.height * 0.6)) }
                    }.ignoresSafeArea(edges: .top)
                }
                HStack { Text("Toy box").font(Pen.title(34, .largeTitle)); Spacer(); Button("Done", action: close).buttonStyle(InkButton(fill: .white)) }.padding(.horizontal, 16).padding(.top, 8)
                if !touchedOnce && !bare || bare && !falling {
                    Text(bare ? "All gone. Tap anywhere to start again." : "Tap to pop, hold to pour, drag to throw.").font(.body.weight(.semibold)).multilineTextAlignment(.center).padding(.horizontal, 16).padding(.vertical, 9).background(.white, in: .capsule).overlay(Capsule().stroke(Pen.ink, lineWidth: Pen.line)).padding(.top, 78).padding(.horizontal, 16).transition(.opacity).allowsHitTesting(false)
                }
            }
            // The floor is two flaps. They swing down to let everything out.
            HStack(spacing: 0) { flap(.leading); flap(.trailing) }.frame(height: Pen.line).zIndex(1).accessibilityHidden(true)
            HStack(spacing: 8) {
                Button(bare ? "Fill it up" : "Clear") { if bare { fill() } else { clear() } }.buttonStyle(InkButton(fill: bare ? Pen.yellow : .white, wide: true)).disabled(falling)
            }.padding(16).background(Pen.paper)
        }
        .foregroundStyle(Pen.ink).background(Pen.paper)
        .onAppear { Motion.shared.start() }
        .onDisappear { Motion.shared.stop(); pouring?.cancel(); filling?.cancel() }
        .task {
            guard scene == nil else { return }
            let s = ToyBoxScene(cat: store.catJS, fit: store.save.outfit); s.calm = calm
            s.onKnock = { k in Buzz.hit(.light, k * 0.6) }
            s.onBonk = { Buzz.hit(.medium) }
            scene = s
            for n in Piece.fillers where n != "coin" { if let p = await Piece.filler(n, size: 0.68) { small.append(p) } }
            fill()
        }
    }
    private func flap(_ side: UnitPoint) -> some View { Rectangle().fill(Pen.ink).rotationEffect(.degrees(falling ? (side == .leading ? 24 : -24) : 0), anchor: side) }

    // MARK: Filling and emptying
    /// Rains in a mix of what has been found, with small things in between. More than twelve big things would bury the cat.
    private func fill() {
        guard let scene else { return }
        withAnimation(.easeOut(duration: 0.2)) { bare = false }; filling?.cancel()
        let mix = store.toyBox(12), dress = small
        filling = Task {
            for (i, p) in mix.enumerated() {
                let o = store.object(p); guard let piece = await Piece.make(o.spec, box: o.box, size: o.size * 0.66), !Task.isCancelled else { continue }
                rain(scene, piece, tag: i)
                for _ in 0..<2 { if let q = dress.randomElement() { rain(scene, q, tag: nil) } }
                try? await Task.sleep(for: .seconds(calm ? 0 : 0.11)); if Task.isCancelled { return }
            }
        }
    }
    private func rain(_ s: ToyBoxScene, _ p: Piece, tag: Int?) {
        s.makeRoom(); s.add(p, at: CGPoint(x: s.size.width * .random(in: 0.12...0.88), y: s.size.height - 60), speed: CGVector(dx: .random(in: -80...80), dy: -120), spin: calm ? 0 : .random(in: -4...4), angle: .random(in: -1...1), tag: tag)
    }
    private func clear() {
        guard let scene, !falling else { return }
        filling?.cancel(); grabbed = nil; Buzz.hit(.heavy); scene.feel("Shocked", 1.4)
        withAnimation(.easeIn(duration: 0.12)) { falling = true; bare = true; touchedOnce = true }; scene.dropAll()
        Task { try? await Task.sleep(for: .seconds(1.25)); scene.shut(); withAnimation(calm ? nil : .spring(duration: 0.35, bounce: 0.4)) { falling = false } }
    }

    // MARK: Hands
    private func hands(_ s: ToyBoxScene, _ h: CGFloat) -> some Gesture {
        DragGesture(minimumDistance: 0).onChanged { v in
            guard !falling else { return }
            let p = CGPoint(x: v.location.x, y: h - v.location.y), fresh = touch == nil, moved = hypot(v.translation.width, v.translation.height) > 10; touch = p; s.finger = p
            if fresh { grabbed = s.piece(at: p); poured = false; if grabbed == nil && !s.catArea.contains(p) { startPouring(s) } }
            if let n = grabbed, moved { s.hold(n, p) }
        }.onEnded { v in
            pouring?.cancel(); pouring = nil; s.letGo(); s.finger = nil
            defer { grabbed = nil; touch = nil }
            guard !falling, let p = touch else { return }
            withAnimation(.easeOut(duration: 0.25)) { touchedOnce = true }
            guard hypot(v.translation.width, v.translation.height) < 10, !poured else { return }
            if let n = grabbed { if n.tag != nil { n.physicsBody?.velocity = CGVector(dx: .random(in: -120...120), dy: 520); n.physicsBody?.angularVelocity = .random(in: -9...9) }; puff(s, n.position) }
            else if s.catArea.contains(p) { s.feel(["Happy", "In love", "Blep", "Wink"].randomElement()!, 1.6); Buzz.hit(.soft) }
            else { puff(s, p) }
        }
    }
    /// A tap: three or four small things jump out of that spot.
    private func puff(_ s: ToyBoxScene, _ p: CGPoint) {
        guard !falling else { return }
        if bare { withAnimation(.easeOut(duration: 0.2)) { bare = false } }
        Buzz.hit(.medium); for _ in 0..<Int.random(in: 3...4) { toss(s, p, up: 420...720) }
    }
    /// Holding a finger down on an empty spot lets a stream of small things out, wherever the finger goes.
    private func startPouring(_ s: ToyBoxScene) {
        pouring = Task {
            try? await Task.sleep(for: .seconds(0.28)); guard !Task.isCancelled else { return }
            poured = true; if bare { withAnimation(.easeOut(duration: 0.2)) { bare = false } }; var n = 0
            while !Task.isCancelled, !falling, let p = touch { toss(s, p, up: 60...300); if n % 2 == 0 { Buzz.hit(.light, 0.6) }; n += 1; try? await Task.sleep(for: .seconds(0.075)) }
        }
    }
    private func toss(_ s: ToyBoxScene, _ p: CGPoint, up: ClosedRange<CGFloat>) {
        guard let q = small.randomElement() else { return }; s.makeRoom()
        let at = CGPoint(x: min(max(p.x, 24), s.size.width - 24), y: min(max(p.y, 24), s.size.height - 24))
        if calm { s.add(q, at: at) } else { s.add(q, at: at, speed: CGVector(dx: .random(in: -240...240), dy: .random(in: up)), spin: .random(in: -8...8), angle: .random(in: -1...1), grow: 0.3) }
    }
}
