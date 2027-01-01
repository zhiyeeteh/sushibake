import SpriteKit
import SwiftUI

extension Store {
    static let clawPrice = 10, patience = 3
    /// After three misses in a row the next go costs nothing.
    var clawFree: Bool { save.misses >= Self.patience }
    var won: Int { Catalog.shared.prizes.filter(save.plushes.contains).count }
    /// Pays for one go. It is only paid when the claw is dropped, so moving it about is free.
    func dropClaw() -> Bool {
        if clawFree { change { $0.misses = 0 }; return true }
        guard save.coins >= Self.clawPrice else { return false }; change { $0.coins -= Self.clawPrice }; return true
    }
    func clawMissed() { change { $0.misses += 1 } }
    /// The claw has a toy. A toy you already have pays the go back instead. Says whether it is new.
    @discardableResult func clawWon(_ n: String) -> Bool {
        let new = !save.plushes.contains(n); change { s in s.misses = 0; if new { s.plushes.insert(n) } else { s.coins += Self.clawPrice } }; return new
    }
    /// What is in the machine: everything you have not won yet, and then some you have, so that it is never empty.
    func machine(_ most: Int = 6) -> [String] {
        let all = Catalog.shared.prizes.shuffled(); return Array((all.filter { !save.plushes.contains($0) } + all.filter(save.plushes.contains)).prefix(most)).shuffled()
    }
    /// The one that goes in when another has come out.
    func restock(_ inside: [String]) -> String? { let rest = Catalog.shared.prizes.filter { !inside.contains($0) }.shuffled(); return rest.first { !save.plushes.contains($0) } ?? rest.first }
}

/// The glass box with the soft toys and the claw in it. It works in drawing units, `u` points each, with the floor of the machine at 0.
/// It is steered with a stick, like a real one: a motor carries the claw along for as long as the stick is pushed, and it swings on its cable when it starts, stops or is shaken about. The toys stand in two rows, and pushing the stick away from you takes the claw to the back one.
/// There is no luck in it. The claw goes straight down from where it is when you let it go, and what happens depends only on how far that is from the middle of the toy.
final class ClawScene: TumbleScene {
    enum Catch: Equatable { case hold, slip(Double), miss }
    enum Result: Equatable { case won, slipped, missed }
    /// Up to this far from the middle of a toy the claw holds it, and up to the second it lifts it but loses it on the way up.
    static let good = 12.0, close = 25.0, toy = 0.52
    /// How much higher the back row stands, and how much smaller things look there.
    static let deep = 40.0, far = 0.86
    fileprivate enum Step { case ready, down(CGFloat), shut(Double), up(CGFloat), across, open(Double) }
    private let u: CGFloat, glass: CGRect, pen: (wall: Double, high: Double, home: Double)
    private var names: [ObjectIdentifier: String] = [:], grips: [SKTexture] = []
    private let claw = SKSpriteNode(), cable = SKSpriteNode(color: UIColor(Pen.ink), size: .zero)
    private var step = Step.ready, now = 0.0, rail: Double, pace = 0.0, lean = 0.0, turning = 0.0, high: CGFloat, held: (node: Loose, off: CGPoint, tilt: CGFloat)?, plan = Catch.miss, falling: Loose?
    private let shade = SKShapeNode(ellipseOf: CGSize(width: 58, height: 13)), rear = SKNode()
    /// Which row the claw is going to, 0 for the front and 1 for the back, and how far along it is.
    private(set) var row = 0
    private var away = 0.0, driven = false
    /// How far the stick is pushed each way, from -1 to 1. y is away from you.
    var push = CGVector.zero { didSet { let was = Self.motor(oldValue.dx), v = Self.motor(push.dx); if v != 0 || Self.gate(push.dy) != 0 { driven = true }; if ready, (v == 0) != (was == 0) || v * was < 0 || Self.gate(push.dy) != Self.gate(oldValue.dy) { Buzz.hit(.rigid, 0.35) } } }
    /// The speed that goes with a push to the side. A little push is slow, for the last bit.
    static func motor(_ p: Double) -> Double { let k = min(1, abs(p)); return k < 0.18 ? 0 : (p < 0 ? -1 : 1) * (26 + 104 * (k - 0.18) / 0.82) }
    /// Away or towards you takes a firmer push, so that the claw does not change rows when you only want to go sideways.
    static func gate(_ p: Double) -> Double { abs(p) < 0.45 ? 0 : p < 0 ? -1 : 1 }
    private static let grip = CGRect(x: -56, y: -20, width: 112, height: 96), rest: CGFloat = 262
    /// Where the claw is going by itself. While the stick is pushed this is just where it is.
    var want: Double { didSet { want = min(max(want, reach.lowerBound), reach.upperBound) } }
    /// It takes hold of something, or of nothing. This comes first, and is when it is written down.
    var onGrab: ((String?) -> Void)?
    /// It is all over: the toy is out, or it is not.
    var onDone: ((Result, String?) -> Void)?
    var onRest: (() -> Void)?
    var reach: ClosedRange<Double> { pen.wall + 22...Double(glass.maxX) - 36 }
    var ready: Bool { if case .ready = step { return falling == nil }; return false }
    var inside: [String] { pieces.compactMap { names[ObjectIdentifier($0)] } }

    init(unit: CGFloat, still: Bool) {
        let h = Catalog.shared.house; u = unit; glass = h.glass; pen = h.pen; rail = 44; want = 44; high = Self.rest; swing = still ? 10 : 18
        super.init(size: CGSize(width: h.glass.width * unit, height: h.glass.height * unit)); calm = true   // tilting the phone does not help
        claw.size = CGSize(width: Self.grip.width * u, height: Self.grip.height * u); claw.anchorPoint = CGPoint(x: -Self.grip.minX / Self.grip.width, y: Self.grip.maxY / Self.grip.height); claw.zPosition = 6; cable.zPosition = 5; cable.anchorPoint = CGPoint(x: 0.5, y: 0); addChild(cable); addChild(claw)
        shade.fillColor = UIColor(Pen.ink).withAlphaComponent(0.2); shade.strokeColor = .clear; shade.zPosition = 0.5; addChild(shade)
    }
    required init?(coder: NSCoder) { nil }
    /// The claw never hangs quite still, so when you let it go matters as well as where. This is how far it goes to each side.
    private let swing: Double
    private func x(_ v: Double) -> CGFloat { (v - glass.minX) * u }
    /// The three sides, the floor up to the way out, and the little wall beside that.
    override func walls() {
        let w = size.width, h = size.height * 2, a = x(pen.wall), up = pen.high * u
        func edge(_ p: CGPoint, _ q: CGPoint) -> SKPhysicsBody { SKPhysicsBody(edgeFrom: p, to: q) }
        let b = SKPhysicsBody(bodies: [edge(CGPoint(x: 0, y: -200), CGPoint(x: 0, y: h)), edge(CGPoint(x: w, y: 0), CGPoint(x: w, y: h)), edge(CGPoint(x: a, y: 0), CGPoint(x: w, y: 0)), edge(CGPoint(x: a, y: 0), CGPoint(x: a, y: up + 400 * u))])   // nothing rolls over the wall by itself
        b.isDynamic = false; b.friction = 0.7; b.restitution = 0.05; b.categoryBitMask = 1; physicsBody = b
        // The back row has a floor of its own, higher up, and the two rows do not touch each other.
        let r = SKPhysicsBody(bodies: [edge(CGPoint(x: w, y: 0), CGPoint(x: w, y: h)), edge(CGPoint(x: a, y: Self.deep * u), CGPoint(x: w, y: Self.deep * u)), edge(CGPoint(x: a, y: 0), CGPoint(x: a, y: up + 400 * u))])
        r.isDynamic = false; r.friction = 0.7; r.restitution = 0.05; r.categoryBitMask = 4; rear.physicsBody = r; if rear.parent == nil { addChild(rear) }
    }
    func load() async {
        for k in 0...4 { if let i = await InkEngine.shared.still(["kind": "claw", "part": "grab", "open": Double(k) / 4], box: Self.grip, scale: u * 3) { grips.append(SKTexture(cgImage: i)) } }; grip(1)
    }
    private func grip(_ open: Double) { guard grips.count == 5 else { return }; let t = grips[Int((min(1, max(0, open)) * 4).rounded())]; if claw.texture !== t { claw.texture = t } }
    func put(_ n: String, at v: Double, from y: CGFloat, row: Int) async {
        guard let p = await Piece.make(["kind": "plush", "name": n], box: Box.plush, size: Self.toy * u * (row == 1 ? 0.92 : 1)) else { return }
        let l = add(p, at: CGPoint(x: x(v), y: y * u), angle: .random(in: -0.4...0.4), tag: row); l.zPosition = row == 1 ? 1 : 2; if row == 1 { l.art.color = UIColor(red: 0.36, green: 0.5, blue: 0.72, alpha: 1); l.art.colorBlendFactor = 0.16 }; names[ObjectIdentifier(l)] = n; soften(l)
    }
    private func soften(_ l: Loose) { guard let b = l.physicsBody else { return }; b.friction = 0.7; b.restitution = 0.06; b.angularDamping = 3; b.linearDamping = 0.4; let back = l.tag == 1; b.categoryBitMask = back ? 8 : 2; b.collisionBitMask = back ? 12 : 3; b.contactTestBitMask = back ? 12 : 3; b.isDynamic = true }
    /// The row with fewer toys in it.
    var room: Int { let l = pieces.filter { $0 !== falling }; return l.filter { $0.tag == 1 }.count < l.filter { $0.tag == 0 }.count ? 1 : 0 }

    /// What the claw gets hold of when it comes down at `x`. Each toy is where its middle is, how high its top is, and how wide it is to each side. Something lying over the one you want is in the way.
    static func aim(_ x: Double, _ toys: [(x: Double, top: Double, half: Double)]) -> (which: Int, how: Catch)? {
        let under = toys.indices.filter { abs(toys[$0].x - x) < toys[$0].half }; guard let top = under.map({ toys[$0].top }).max() else { return nil }
        let i = under.filter { toys[$0].top > top - 24 }.min { abs(toys[$0].x - x) < abs(toys[$1].x - x) }!, d = abs(toys[i].x - x)
        return (i, d <= good ? .hold : d <= close ? .slip((d - good) / (close - good)) : .miss)
    }
    private func look() -> (node: Loose, how: Catch, top: CGFloat)? {
        let all = pieces.filter { $0 !== falling && $0.tag == row }, f = all.map { ($0, $0.calculateAccumulatedFrame()) }
        guard let a = Self.aim(Double(claw.position.x / u), f.map { (Double($0.1.midX / u), Double($0.1.maxY / u), Double($0.1.width / u) / 2) }) else { return nil }
        return (all[a.which], a.how, f[a.which].1.maxY)
    }
    /// The toys from left to right, in both rows, for VoiceOver.
    func next(_ d: Double) -> String? {
        let l = pieces.compactMap { p in names[ObjectIdentifier(p)].map { (Double(p.position.x / u) + glass.minX, $0, p.tag ?? 0) } }.sorted { $0.0 < $1.0 }
        guard ready, let t = d > 0 ? l.first(where: { $0.0 > want + 4 }) : l.last(where: { $0.0 < want - 4 }) else { return nil }; driven = false; want = t.0; row = t.2; return t.1
    }
    func drop() { guard ready else { return }; step = .down(claw.position.x); plan = .miss }

    override func update(_ t: TimeInterval) {
        let dt = min(0.04, now == 0 ? 0 : t - now); now = t
        if let f = falling, f.position.y < -f.half * 1.2 { let n = names.removeValue(forKey: ObjectIdentifier(f)); f.removeFromParent(); falling = nil; onDone?(.won, n) }
        super.update(t); guard dt > 0 else { return }
        var at = claw.position.x
        switch step {
        case .ready, .across:
            var goal = want, home = false; if case .across = step { goal = pen.home; home = true; row = 0 }
            let was = pace, motor = home ? 0 : Self.motor(push.dx), hand = driven && !home
            pace += ((hand ? motor : min(max((goal - rail) * 7, -230), 230)) - pace) * min(1, dt * 12); rail += pace * dt
            if hand {   // it stops hard at the end of the rail, and when the stick is let go it stays where it is
                let to = min(max(rail, reach.lowerBound), reach.upperBound); if to != rail { if abs(pace) > 60 { Buzz.hit(.medium, 0.6) }; rail = to; pace = 0 }
                want = rail; let g = Self.gate(push.dy); if g != 0 { away = min(1, max(0, away + g * 2.4 * dt)); row = away > 0.5 ? 1 : 0 } else if motor == 0, abs(pace) < 1 { driven = false }
            }
            // It hangs from a cable, so it swings when it is pushed about, and calms down again.
            turning += (-24 * lean - 1.7 * turning - (pace - was) / dt / 90) * dt; lean = min(max(lean + turning * dt, -0.4), 0.4)
            let free = held == nil ? swing * sin(t * 2 * .pi / 2.1) : 0
            at = min(max(x(rail + 90 * sin(lean) + free), 34 * u), size.width - 34 * u); high += (Self.rest - high) * min(1, dt * 10); if held == nil { grip(1) }
            if case .across = step, abs(goal - rail) < 2, abs(lean) < 0.05 { step = .open(t) }
        case .down(let x0):
            at = x0; lean = 0; turning = 0; pace = 0; rail = Double(x0 / u) + glass.minX
            let to = look().map { $0.top / u + 32 } ?? 74; high = max(to, high - 210 * dt)
            if high <= to + 0.5 {
                step = .shut(t); Buzz.hit(.medium)
                if let l = look(), l.how != .miss {
                    plan = l.how; l.node.physicsBody?.isDynamic = false; l.node.physicsBody?.categoryBitMask = 0; l.node.physicsBody?.collisionBitMask = 0; l.node.zPosition = row == 1 ? 1.5 : 4
                    held = (l.node, CGPoint(x: l.node.position.x - x0, y: l.node.position.y - high * u), l.node.zRotation)
                }
                onGrab?(plan == .hold ? held.flatMap { names[ObjectIdentifier($0.node)] } : nil)
            }
        case .shut(let s): grip(1 - (t - s) / 0.24 * (held == nil ? 1 : 0.55)); if t - s > 0.36 { step = .up(high) }
        case .up(let from):
            high = min(Self.rest, high + 105 * dt)
            if case .slip(let d) = plan, let h = held, (high - from) / max(1, Self.rest - from) > 0.72 - 0.5 * d { letGo(h.node); Buzz.hit(.light) ; grip(0.7) }
            if high >= Self.rest { if held != nil { step = .across } else { let r: Result = plan == .miss ? .missed : .slipped; step = .ready; onDone?(r, nil) } }
        case .open(let s): grip(0.45 + (t - s) / 0.2); if t - s > 0.12, let h = held { letGo(h.node); h.node.physicsBody?.collisionBitMask = 0; falling = h.node }; if t - s > 0.5 { step = .ready; want = 44 }
        }
        if !(ready && Self.gate(push.dy) != 0) { away += (Double(row) - away) * min(1, dt * 9) }
        let size1 = 1 - (1 - Self.far) * away; claw.setScale(size1); claw.zPosition = away > 0.5 ? 1.6 : 6; cable.zPosition = claw.zPosition - 0.1
        shade.position = CGPoint(x: at, y: (6 + Self.deep * away) * u); shade.setScale(size1 * u)
        claw.position = CGPoint(x: at, y: high * u); claw.zRotation = lean * 0.8
        let top = size.height - 14 * u, foot = CGPoint(x: at, y: high * u + 12 * u * size1), head = CGPoint(x: step.moving ? x(rail) : at, y: top), long = hypot(head.x - foot.x, head.y - foot.y)
        cable.size = CGSize(width: 2.6 * u, height: long); cable.position = foot; cable.zRotation = -atan2(head.x - foot.x, head.y - foot.y)
        if let h = held { let k = min(1, dt * 6); held!.off.x += (0 - h.off.x) * k; held!.tilt += (h.tilt * 0.4 - h.tilt) * k * 0.3; h.node.position = CGPoint(x: at + held!.off.x, y: high * u + held!.off.y); h.node.zRotation = held!.tilt + lean * 0.8; if away < 0.5 { h.node.zPosition = 4 } }
    }
    private func letGo(_ n: Loose) { held = nil; soften(n); n.zPosition = n.tag == 1 && away > 0.5 ? 1 : 2; n.physicsBody?.velocity = .zero; n.physicsBody?.angularVelocity = .random(in: -1...1) }
}
private extension ClawScene.Step { var moving: Bool { switch self { case .ready, .across: return true; default: return false } } }

/// The stick with the red ball on top. `lean` is how far it is pushed, from -1 to 1 each way, with y going down the screen.
private struct Stick: View, Animatable {
    var lean: CGSize
    var animatableData: CGSize.AnimatableData { get { lean.animatableData } set { lean.animatableData = newValue } }
    static let reach = 46.0, size = CGSize(width: 168, height: 168)
    var body: some View {
        let foot = CGPoint(x: Self.size.width / 2, y: 122), ball = CGPoint(x: foot.x + lean.width * 44, y: foot.y - 72 + lean.height * 30), dx = ball.x - foot.x, dy = foot.y - 8 - ball.y
        ZStack {
            part("plate", CGRect(x: -66, y: -40, width: 132, height: 88)).frame(width: 132, height: 88).position(x: foot.x, y: foot.y + 4)
            part("rod", CGRect(x: -10, y: -62, width: 20, height: 64)).frame(width: 24, height: hypot(dx, dy)).rotationEffect(.radians(atan2(dx, dy)), anchor: .bottom).position(x: foot.x, y: foot.y - 8 - hypot(dx, dy) / 2)
            part("ball", CGRect(x: -36, y: -36, width: 72, height: 72)).frame(width: 78, height: 78).position(ball)
        }.frame(width: Self.size.width, height: Self.size.height)
    }
    private func part(_ n: String, _ b: CGRect) -> some View { InkPart(spec: ["kind": "claw", "part": n], box: b) }
}
/// A still drawing that may be stretched.
private struct InkPart: View {
    var spec: [String: Any], box: CGRect
    @State private var image: CGImage?
    var body: some View { ZStack { if let image { Image(decorative: image, scale: 4).resizable() } else { Color.clear } }.task { image = await InkEngine.shared.still(spec, box: box, scale: 4) } }
}
/// The round button that drops the claw. It goes down when you press it.
private struct DropButton: ButtonStyle {
    @Environment(\.isEnabled) private var on
    func makeBody(configuration c: Configuration) -> some View {
        ZStack {
            Circle().fill(Color(red: 0.294, green: 0.29, blue: 0.341)).overlay(Circle().stroke(Pen.ink, lineWidth: Pen.line)).frame(width: 96, height: 96).offset(y: 5)
            Circle().fill(on ? Color(red: 0.373, green: 0.761, blue: 0.494) : Color(red: 0.72, green: 0.76, blue: 0.73)).overlay(Circle().stroke(Pen.ink, lineWidth: Pen.line)).frame(width: 84, height: 84)
                .overlay { c.label.font(Pen.title(24, .headline)).minimumScaleFactor(0.5).lineLimit(1).padding(.horizontal, 8).foregroundStyle(Pen.ink) }.offset(y: c.isPressed ? 4 : -3)
        }.frame(width: 100, height: 108).contentShape(.rect).animation(.snappy(duration: 0.1), value: c.isPressed)
    }
}

/// The claw machine in the arcade, filling the screen. Hold the stick and push it about to move the claw, and press the button to drop it.
struct ClawView: View {
    var close: () -> Void
    @Environment(Store.self) private var store
    @Environment(\.accessibilityReduceMotion) private var calm
    @State private var scene: ClawScene?
    /// Where the stick is while a finger is on it. It goes back to the middle by itself, even if the touch is broken off.
    @GestureState(resetTransaction: Transaction(animation: .spring(duration: 0.32, bounce: 0.55))) private var lean = CGSize.zero
    @State private var busy = false
    @State private var prize: (name: String, new: Bool)?
    @State private var fresh = true            // whether the toy the claw has just taken is a new one
    @State private var words = ""
    @State private var face: (name: String, since: Double)?

    private var glass: CGRect { Catalog.shared.house.glass }
    var body: some View {
        GeometryReader { g in
            // The bottom of the screen is the part of the machine you stand at, so the drawing of it is covered from -142 down.
            let w = g.size.width, foot = 226.0, u = min(w / 384, (g.size.height - 56 - foot) / 442), low = g.size.height - foot + 142 * u, mid = w / 2
            ZStack(alignment: .topLeading) {
                layer("room", CGRect(x: -300, y: -900, width: 600, height: 1100), u, mid, low)
                layer("back", glass.insetBy(dx: -6, dy: -6), u, mid, low)
                if let scene { SpriteView(scene: scene, preferredFramesPerSecond: 60, options: [.allowsTransparency]).frame(width: glass.width * u, height: glass.height * u).position(x: mid, y: low + glass.midY * u).allowsHitTesting(false).accessibilityHidden(true) }
                layer("front", CGRect(x: -190, y: -584, width: 380, height: 592), u, mid, low)
                Color.clear.frame(height: g.size.height - foot)
                    .accessibilityElement().accessibilityLabel("Claw machine").accessibilityHint("Swipe up or down to move the claw to the next toy").accessibilityAdjustableAction { d in if let n = scene?.next(d == .increment ? 1 : -1) { UIAccessibility.post(notification: .announcement, argument: "Over the \(n.lowercased()), \(scene?.row == 1 ? "back" : "front") row") } }
                HStack { Coins(amount: store.save.coins).animation(.snappy, value: store.save.coins); Spacer(); Button("Done", action: close).buttonStyle(InkButton(fill: .white)) }.padding(.horizontal, 16).padding(.top, 6)
                controls(w).frame(width: w, height: foot).position(x: mid, y: g.size.height - foot / 2)
                if let prize { won(prize).transition(.opacity) }
            }
            .task { await start(u) }
            .onChange(of: lean) { _, l in scene?.push = CGVector(dx: l.width, dy: -l.height); if l != .zero, !busy, !words.isEmpty { words = "" } }
        }
        .foregroundStyle(Pen.ink).background(alignment: .top) { Color(red: 0.357, green: 0.42, blue: 0.71).ignoresSafeArea() }.background(Pen.paper.ignoresSafeArea())
    }
    private func layer(_ part: String, _ b: CGRect, _ u: CGFloat, _ mid: CGFloat, _ low: CGFloat) -> some View {
        InkStill(spec: ["kind": "claw", "part": part, "bare": true], box: b).frame(width: b.width * u, height: b.height * u).position(x: mid + b.midX * u, y: low + b.midY * u).allowsHitTesting(false).accessibilityHidden(true)
    }
    private var cat: some View {
        let js = store.catJS, fit = store.save.outfit, face = face, scene = scene
        return InkLive(box: Box.cat) { _ in
            let now = HouseView.now(); var s: [String: Any] = ["kind": "stand", "cat": js, "fit": fit, "t": now.truncatingRemainder(dividingBy: 3600)]
            if let f = face, now - f.since < 2.2 { s["kind"] = "face"; s["name"] = f.name; s["t"] = now - f.since }
            else { s["aim"] = [min(1, max(-1, ((scene?.want ?? 0) - 112) / 130)), -1] }
            return s
        }
    }
    private func controls(_ w: CGFloat) -> some View {
        let short = Store.clawPrice - store.save.coins, free = store.clawFree, size = w < 390 ? 0.29 : 0.42
        return VStack(spacing: 8) {
            Text(!words.isEmpty ? words : free ? "Three misses, so this go is free." : short > 0 ? "\(short) more \(short == 1 ? "coin" : "coins") for a go. Every chore pays 10." : "Push the stick to steer, up for the back row.")
                .font(.subheadline.weight(.medium)).multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.8).frame(maxWidth: .infinity, minHeight: 38)
            HStack(alignment: .bottom, spacing: 0) {
                Stick(lean: lean).contentShape(.rect).gesture(steer).accessibilityHidden(true)
                VStack(spacing: 3) {
                    Button("Drop", action: drop).buttonStyle(DropButton()).disabled(busy || scene == nil || (short > 0 && !free)).accessibilityLabel(free ? "Drop the claw for free" : "Drop the claw, \(Store.clawPrice) coins")
                    Text(free ? "Free go" : "\(Store.clawPrice) coins").font(.subheadline.weight(.semibold)).accessibilityHidden(true)
                }.padding(.bottom, 6)
                cat.frame(width: Box.cat.width * size, height: Box.cat.height * size).frame(width: max(46, w - 306), height: 168, alignment: .bottom).offset(x: 6, y: 4).allowsHitTesting(false).accessibilityHidden(true)
            }.frame(maxWidth: .infinity)
        }.padding(.horizontal, 12).padding(.top, 8).frame(maxHeight: .infinity, alignment: .top).background(alignment: .top) { Pen.yellow.overlay(alignment: .top) { Rectangle().fill(Pen.ink).frame(height: Pen.line) }.ignoresSafeArea(edges: .bottom) }
    }
    private func won(_ p: (name: String, new: Bool)) -> some View {
        ZStack {
            Color.black.opacity(0.45).ignoresSafeArea()
            VStack(spacing: 10) {
                Text(p.new ? "You won the \(p.name.lowercased())!" : "Another \(p.name.lowercased())").font(Pen.title(32, .largeTitle)).multilineTextAlignment(.center).minimumScaleFactor(0.6).accessibilityAddTraits(.isHeader)
                InkStill(spec: ["kind": "plush", "name": p.name], box: CGRect(x: -76, y: -118, width: 152, height: 128)).frame(width: 220, height: 185)
                Text(p.new ? "\(store.won) of \(Catalog.shared.prizes.count) toys won." : "You already have this one, so you get your \(Store.clawPrice) coins back.").font(.body).multilineTextAlignment(.center)
                if p.new { Button("Sleep with it tonight") { store.cuddle(p.name); hide() }.buttonStyle(InkButton(wide: true)) }
                Button(p.new ? "Put it away for now" : "Carry on") { hide() }.buttonStyle(InkButton(fill: p.new ? .white : Pen.yellow, wide: true))
            }.padding(20).frame(maxWidth: 340).background(Pen.paper, in: .rect(cornerRadius: 22)).overlay(RoundedRectangle(cornerRadius: 22).stroke(Pen.ink, lineWidth: Pen.line)).padding(24)
        }.accessibilityAddTraits(.isModal)
    }
    private func hide() { Buzz.hit(.light); withAnimation(.easeOut(duration: 0.2)) { prize = nil } }

    /// The ball follows the finger any way it goes, round and round too, as far as the stick will lean.
    private var steer: some Gesture {
        DragGesture(minimumDistance: 0).updating($lean) { v, lean, t in let d = v.translation, k = max(Stick.reach, hypot(d.width, d.height)); lean = CGSize(width: d.width / k, height: d.height / k); t.animation = nil }
    }
    private func start(_ u: CGFloat) async {
        guard scene == nil else { return }
        let s = ClawScene(unit: u, still: calm); await s.load()
        s.onKnock = { k in if k > 0.4 { Buzz.hit(.soft, k * 0.5) } }
        s.onGrab = { n in if let n { fresh = store.clawWon(n) } else { store.clawMissed() } }
        s.onDone = { r, n in
            busy = false; let now = HouseView.now()
            switch r {
            case .won: guard let n else { return }; face = (fresh ? "In love" : "Happy", now); Buzz.done(); words = ""; withAnimation(calm ? nil : .spring(duration: 0.35)) { prize = (n, fresh) }; if let more = store.restock(s.inside) { Task { await s.put(more, at: .random(in: 0...80), from: 400, row: s.room) } }
            case .slipped: face = ("Crying", now); words = "So close. It slipped out."
            case .missed: face = ("Bored", now); words = "It came up empty."
            }
            if r != .won { if store.clawFree { words += " The next go is free." }; UIAccessibility.post(notification: .announcement, argument: words) }
        }
        scene = s
        for (i, n) in store.machine().enumerated() { await s.put(n, at: [-22, 40, 102, 6, 70, 118][i % 6], from: i < 3 ? 50 : 100, row: i / 3 % 2) }
    }
    private func drop() {
        guard let scene, scene.ready, !busy, store.dropClaw() else { return }
        busy = true; words = ""; Buzz.spend(); scene.drop()
    }
}
