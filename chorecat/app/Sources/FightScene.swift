import SpriteKit
import SwiftUI

/// The fifteen-second fight after a chore. Swipe slashes, tap rolls, swipe up jumps. It cannot be lost.
/// World units: x from 0 to 400 across the screen, floor at y = 0, up is positive.
@MainActor final class FightScene: SKScene {
    struct Tally { var coins = 0, kills = 0, dodges = 0, hurts = 0 }
    enum Hint { case slash, dodge, none }
    private let monster: String, cat: Any, fit: String
    var onTally: (Tally) -> Void = { _ in }, onHint: (Hint) -> Void = { _ in }, onDone: (Tally) -> Void = { _ in }
    private(set) var tally = Tally() { didSet { onTally(tally) } }
    var bot = false

    private let world = SKNode(), shaker = SKNode(), heroNode = SKSpriteNode(), heroShadow = SKShapeNode(ellipseOf: CGSize(width: 130, height: 15)), floorY = 0.36
    private var unit: CGFloat = 1, bitTextures: [String: SKTexture] = [:], built = false
    // Clock. Slow motion and hit-stop stretch it.
    private var last = 0.0, clock = 0.0, freeze = 0.0, slow = 0.0, shake = 0.0
    // Hero
    private enum Pose: String { case guardPose = "guard", slash, jump, roll, hurt, win }
    private var pose = Pose.guardPose, poseStart = 0.0, slashUp = false, lunge: CGFloat = 0, struck = true, slashAngle: CGFloat = 0, queued: (Pose, CGFloat, Double)?, heroBusy = false, heroDrawn = 0.0, heroX: CGFloat = 108, heroY: CGFloat = 0
    // Enemies
    @MainActor private final class Enemy {
        enum State { case enter, wait, windup, lunge, dizzy, dead }
        let node = SKNode(), sprite = SKSpriteNode(), bang = SKSpriteNode(), shadow: SKShapeNode, boss: Bool, size: CGFloat, home: CGFloat, low: Bool
        var hp: Int, state = State.enter, time = 0.0, wait: Double, resolved = false, dizzyNext = false, busy = false, drawn = 0.0, knock: CGFloat = 0, cutImage: CGImage?
        init(boss: Bool, hp: Int, low: Bool, wait: Double) {
            self.boss = boss; self.hp = hp; self.low = low; self.wait = wait; size = boss ? 1.2 : 0.74; home = boss ? 288 : 294
            shadow = SKShapeNode(ellipseOf: CGSize(width: 120, height: 14)); shadow.fillColor = .black; shadow.alpha = 0.12; shadow.lineWidth = 0
        }
        var mood: String { switch state { case .windup, .lunge: return "attack"; case .dizzy: return "dizzy"; default: return "idle" } }
    }
    private var enemy: Enemy?, line: [(boss: Bool, hp: Int)] = [], finished = false
    // Flying bits: cut halves, puffs, coins
    private struct Bit { let node: SKNode; var v: CGVector, spin: CGFloat, life: Double, bounce: Bool, fade: Double }
    private var bits: [Bit] = []
    // Touch
    private var from = CGPoint.zero, fromTime = 0.0, moved = false, lastAngle: CGFloat?, trail: [CGPoint] = [], trailNode = SKShapeNode()

    init(size: CGSize, monster: String, cat: Any, fit: String) {
        self.monster = monster; self.cat = cat; self.fit = fit
        super.init(size: size); scaleMode = .resizeFill; backgroundColor = .white
        line = [(false, 1), (false, 1), (false, 1), (true, 3)]
    }
    required init?(coder: NSCoder) { fatalError() }

    override func didMove(to view: SKView) {
        guard !built else { return }; built = true
        unit = size.width / 400; view.isMultipleTouchEnabled = false
        addChild(shaker); shaker.addChild(world); world.position = CGPoint(x: 0, y: size.height * floorY); world.setScale(unit)
        let up = size.height * (1 - floorY) / unit + 24, down = size.height * floorY / unit + 24, box = CGRect(x: -24, y: -up, width: 448, height: up + down)
        InkEngine.shared.render(["kind": "arena", "name": monster, "still": true], box: box, scale: unit * 2) { [weak self] img in
            guard let self, let img else { return }
            let bg = SKSpriteNode(texture: SKTexture(cgImage: img), size: box.size); bg.anchorPoint = CGPoint(x: 24 / 448, y: down / box.height); bg.zPosition = -10; world.addChild(bg)
        }
        for n in ["coin", "star", "puff", "bubble", "bang"] {
            InkEngine.shared.render(["kind": "bit", "name": n, "still": true], box: Box.bit, scale: 3) { [weak self] img in if let img { self?.bitTextures[n] = SKTexture(cgImage: img) } }
        }
        heroShadow.fillColor = .black; heroShadow.alpha = 0.12; heroShadow.lineWidth = 0; world.addChild(heroShadow)
        heroNode.size = CGSize(width: Box.hero.width * 0.7, height: Box.hero.height * 0.7); heroNode.anchorPoint = CGPoint(x: -Box.hero.minX / Box.hero.width, y: Box.hero.maxY / Box.hero.height); heroNode.zPosition = 5; world.addChild(heroNode)
        trailNode.strokeColor = .white; trailNode.lineWidth = 9; trailNode.lineCap = .round; trailNode.lineJoin = .round; trailNode.zPosition = 20; world.addChild(trailNode)
        drawHero(); run(.sequence([.wait(forDuration: 0.5), .run { [weak self] in self?.next() }]))
        onHint(.slash)
    }

    // MARK: Drawing
    private func drawHero() {
        guard !heroBusy else { return }; heroBusy = true; heroDrawn = last
        let spec: [String: Any] = ["kind": "hero", "pose": pose.rawValue, "k": Double(progress), "t": clock, "dir": slashUp ? "up" : "down", "cat": cat, "fit": fit]
        InkEngine.shared.render(spec, box: Box.hero, scale: 0.7 * unit * 3) { [weak self] img in
            guard let self else { return }; heroBusy = false; if let img { heroNode.texture = SKTexture(cgImage: img) }
        }
    }
    private func draw(_ e: Enemy) {
        guard !e.busy else { return }; e.busy = true; e.drawn = last
        InkEngine.shared.render(["kind": "monster", "name": monster, "mood": e.mood, "t": clock, "boss": e.boss], box: Box.monster, scale: e.size * unit * 3) { [weak e] img in
            guard let e else { return }; e.busy = false; if let img { e.sprite.texture = SKTexture(cgImage: img) }
        }
    }

    // MARK: The line of monsters
    private func next() {
        guard !line.isEmpty else { win(); return }
        let n = line.removeFirst(), e = Enemy(boss: n.boss, hp: n.hp, low: Bool.random(), wait: .random(in: 0.7...1.2)); enemy = e
        e.sprite.size = CGSize(width: 260 * e.size, height: 290 * e.size); e.sprite.anchorPoint = CGPoint(x: 0.5, y: 0.5); e.sprite.position.y = 125 * e.size   // feet sit 20 above the picture's edge
        e.node.position.x = 520; e.node.zPosition = n.boss ? 4 : 6; e.shadow.setScale(e.size); e.shadow.zPosition = -1; e.node.addChild(e.shadow); e.node.addChild(e.sprite)
        e.bang.texture = bitTextures["bang"]; e.bang.size = CGSize(width: 62, height: 62); e.bang.position.y = (n.boss ? 262 : 226) * e.size; e.bang.isHidden = true; e.bang.zPosition = 3; e.node.addChild(e.bang)
        world.addChild(e.node); draw(e)
        InkEngine.shared.render(["kind": "monster", "name": monster, "mood": "cut", "t": 1.0, "boss": e.boss, "still": true], box: Box.monster, scale: e.size * unit * 3) { [weak e] img in e?.cutImage = img }
    }
    private func set(_ e: Enemy, _ s: Enemy.State) { e.state = s; e.time = 0; e.resolved = false; e.bang.isHidden = s != .windup; draw(e) }

    private func win() {
        guard !finished else { return }; finished = true; if tally.hurts == 0 { tally.coins += 3 }
        start(.win); onHint(.none); Buzz.done()
        run(.sequence([.wait(forDuration: 1.3), .run { [weak self] in guard let self else { return }; onDone(tally) }]))
    }

    // MARK: Hero moves
    private var length: Double { switch pose { case .slash: return 0.32; case .jump: return 0.62; case .roll: return 0.5; case .hurt: return 0.4; default: return .infinity } }
    private var progress: CGFloat { length.isFinite ? CGFloat(min(1, (clock - poseStart) / length)) : 0 }
    private func start(_ p: Pose) { pose = p; poseStart = clock; heroBusy = false; drawHero() }
    private func act(_ p: Pose, angle: CGFloat = 0) {
        guard !finished else { return }
        let k = progress, free = pose == .guardPose || (pose == .slash && k > 0.45) || (pose != .hurt && k > 0.8) || (pose == .slash && p != .slash && struck)
        guard free else { queued = (p, angle, clock + 0.3); return }
        queued = nil
        switch p {
        case .slash:
            slashAngle = angle; slashUp = sin(angle) > 0.25; struck = false
            if let e = enemy, e.state != .dead, e.node.position.x < 400 { lunge = max(0, e.node.position.x - 108 - 70 * e.size - 52) } else { lunge = 34 }
            Buzz.hit(.light)
        case .roll: Buzz.hit(.soft)
        case .jump: Buzz.hit(.soft)
        default: break
        }
        start(p)
    }

    private func strike() {
        struck = true
        guard let e = enemy, e.state != .dead, e.node.position.x < 420, e.node.position.x > 60 else { return }
        let counter = e.state == .windup || e.state == .lunge, at = CGPoint(x: e.node.position.x, y: e.node.position.y + 95 * e.size)
        e.hp -= 1; flash(at, slashAngle, e.size); if counter { say("Counter!", at, UIColor(Pen.yellow)); tally.coins += 1 }
        if e.hp <= 0 { kill(e, at) } else {
            freeze = 0.07; shake = 0.7; Buzz.hit(.medium)
            puffs(at, 5); e.knock = 34; scar(e); set(e, .wait); e.wait = .random(in: 0.55...0.8)
            e.sprite.run(.sequence([.colorize(with: .white, colorBlendFactor: 0.9, duration: 0), .colorize(withColorBlendFactor: 0, duration: 0.16)]))
        }
    }
    private func kill(_ e: Enemy, _ at: CGPoint) {
        e.state = .dead; enemy = nil; tally.kills += 1; tally.coins += e.boss ? 4 : 1
        freeze = e.boss ? 0.16 : 0.09; slow = e.boss ? 0.55 : 0.12; shake = e.boss ? 1.6 : 1; Buzz.hit(.heavy)
        // Cut the picture in two along the line of the swipe, then throw the halves apart.
        if let img = e.cutImage {
            let n = CGVector(dx: -sin(slashAngle), dy: cos(slashAngle)), up = n.dy >= 0 ? 1.0 : -1.0
            for (i, half) in Self.halves(img, angle: slashAngle).enumerated() {
                let s: CGFloat = (i == 0 ? 1 : -1) * up, node = SKSpriteNode(texture: SKTexture(cgImage: half), size: e.sprite.size)
                node.position = CGPoint(x: e.node.position.x, y: e.node.position.y + 125 * e.size); node.zPosition = 8 + s; world.addChild(node)
                add(node, CGVector(dx: n.dx * up * s * 150 + 90, dy: s > 0 ? 330 : 60), spin: s > 0 ? -2.6 : 0.8, life: 1.3, bounce: false, fade: 0.35)
            }
        }
        e.node.removeFromParent(); puffs(at, e.boss ? 16 : 9)
        for _ in 0..<(e.boss ? 9 : 3) { if let t = bitTextures["coin"] { let c = SKSpriteNode(texture: t, size: CGSize(width: 34, height: 34)); c.position = at; c.zPosition = 12; world.addChild(c); add(c, CGVector(dx: .random(in: -150...170), dy: .random(in: 260...520)), spin: .random(in: -5...5), life: 1.1, bounce: true, fade: 0.2) } }
        run(.sequence([.wait(forDuration: e.boss ? 1.02 : 0.47), .run { [weak self] in self?.next() }]))
        onHint(.none)
    }
    /// Splits a picture along a line through the monster's middle. The first half is on the left of the line.
    static func halves(_ img: CGImage, angle: CGFloat) -> [CGImage] {
        let w = CGFloat(img.width), h = CGFloat(img.height), c = CGPoint(x: w / 2, y: h * (1 - (270 - 95) / 290)), far = w + h, d = CGVector(dx: cos(angle), dy: sin(angle))
        return [1.0, -1.0].compactMap { side in
            guard let ctx = CGContext(data: nil, width: img.width, height: img.height, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue) else { return nil }
            let a = CGPoint(x: c.x - d.dx * far, y: c.y - d.dy * far), b = CGPoint(x: c.x + d.dx * far, y: c.y + d.dy * far), n = CGVector(dx: -d.dy * far * side, dy: d.dx * far * side)
            ctx.addLines(between: [a, b, CGPoint(x: b.x + n.dx, y: b.y + n.dy), CGPoint(x: a.x + n.dx, y: a.y + n.dy)]); ctx.closePath(); ctx.clip()
            ctx.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
            ctx.setBlendMode(.sourceAtop); ctx.setStrokeColor(CGColor(srgbRed: 0.08, green: 0.08, blue: 0.08, alpha: 1)); ctx.setLineWidth(w * 0.021); ctx.move(to: a); ctx.addLine(to: b); ctx.strokePath()
            return ctx.makeImage()
        }
    }

    private func hurt(_ e: Enemy) {
        tally.hurts += 1; queued = nil; start(.hurt); shake = 1; freeze = 0.06; Buzz.hit(.rigid)
        puffs(CGPoint(x: heroX + 20, y: 70), 5); say("Ouch", CGPoint(x: heroX, y: 190), .white)
    }
    private func dodged(_ e: Enemy) {
        tally.dodges += 1; e.dizzyNext = true
        let perfect = clock - poseStart < 0.26
        if perfect { tally.coins += 2; slow = 0.4; Buzz.hit(.rigid, 0.7) }
        say(perfect ? "Perfect dodge!" : "Dodged", CGPoint(x: heroX + 40, y: 210), perfect ? UIColor(Pen.yellow) : .white)
    }

    // MARK: Effects
    private func add(_ n: SKNode, _ v: CGVector, spin: CGFloat, life: Double, bounce: Bool, fade: Double) { bits.append(Bit(node: n, v: v, spin: spin, life: life, bounce: bounce, fade: fade)) }
    private func puffs(_ at: CGPoint, _ n: Int) {
        for i in 0..<n { guard let t = bitTextures[i % 3 == 0 ? "star" : monster == "Plate" || monster == "Sock" ? "bubble" : "puff"] else { return }
            let s = CGFloat.random(in: 18...38), p = SKSpriteNode(texture: t, size: CGSize(width: s, height: s)), a = CGFloat.random(in: 0...(2 * .pi)), v = CGFloat.random(in: 120...360)
            p.position = at; p.zPosition = 11; world.addChild(p); add(p, CGVector(dx: cos(a) * v, dy: sin(a) * v + 120), spin: .random(in: -4...4), life: .random(in: 0.4...0.75), bounce: false, fade: 0.25) }
    }
    private func flash(_ at: CGPoint, _ angle: CGFloat, _ s: CGFloat) {
        let p = CGMutablePath(), l = 190 * max(1, s); p.move(to: CGPoint(x: -l, y: 0)); p.addQuadCurve(to: CGPoint(x: l, y: 0), control: CGPoint(x: 0, y: 13)); p.addQuadCurve(to: CGPoint(x: -l, y: 0), control: CGPoint(x: 0, y: -13))
        let n = SKShapeNode(path: p); n.fillColor = .white; n.strokeColor = UIColor(Pen.ink); n.lineWidth = 1.4; n.position = at; n.zRotation = angle; n.zPosition = 15; world.addChild(n)
        n.run(.sequence([.wait(forDuration: 0.07), .group([.scaleY(to: 0, duration: 0.13), .scaleX(to: 1.25, duration: 0.13)]), .removeFromParent()]))
    }
    private func scar(_ e: Enemy) {
        let p = CGMutablePath(); p.move(to: CGPoint(x: -46 * e.size, y: 0)); p.addLine(to: CGPoint(x: 46 * e.size, y: 0))
        let n = SKShapeNode(path: p); n.strokeColor = UIColor(Pen.ink); n.lineWidth = 3.2; n.lineCap = .round; n.zRotation = slashAngle; n.position = CGPoint(x: 0, y: -28 * e.size + .random(in: -14...14)); n.zPosition = 1; e.sprite.addChild(n)
    }
    private func say(_ s: String, _ at: CGPoint, _ c: UIColor) {
        // Outline first, then the letters on top, as one picture so they always line up.
        let font = UIFont(name: "Futura-CondensedExtraBold", size: 32) ?? .boldSystemFont(ofSize: 32), size = (s as NSString).size(withAttributes: [.font: font]), at0 = CGPoint(x: 8, y: 6)
        let img = UIGraphicsImageRenderer(size: CGSize(width: size.width + 16, height: size.height + 12)).image { r in
            r.cgContext.setLineJoin(.round)
            (s as NSString).draw(at: at0, withAttributes: [.font: font, .strokeColor: UIColor(Pen.ink), .strokeWidth: 18])
            (s as NSString).draw(at: at0, withAttributes: [.font: font, .foregroundColor: c])
        }
        let n = SKSpriteNode(texture: SKTexture(image: img), size: img.size)
        n.position = CGPoint(x: min(max(at.x, 96), 304), y: at.y + 40); n.zPosition = 30; n.setScale(0.4); world.addChild(n)
        n.run(.sequence([.scale(to: 1.12, duration: 0.09), .scale(to: 1, duration: 0.06), .wait(forDuration: 0.4), .group([.moveBy(x: 0, y: 26, duration: 0.2), .fadeOut(withDuration: 0.2)]), .removeFromParent()]))
    }

    // MARK: Every frame
    override func update(_ now: TimeInterval) {
        let raw = last == 0 ? 0 : min(now - last, 0.05); last = now
        var speed = 1.0; if freeze > 0 { freeze -= raw; speed = 0.02 } else if slow > 0 { slow -= raw; speed = 0.3 }
        let dt = raw * speed; clock += dt
        // hero
        let k = progress; if length.isFinite && k >= 1 { start(.guardPose) }
        if pose == .slash && !struck && k >= 0.22 { strike() }
        if let q = queued { if clock > q.2 { queued = nil } else { act(q.0, angle: q.1) } }
        func ease(_ x: CGFloat) -> CGFloat { let c = min(max(x, 0), 1); return c * c * (3 - 2 * c) }
        var x: CGFloat = 108; heroY = 0
        switch pose {
        case .slash: x += lunge * (k < 0.22 ? ease(k / 0.22) : k < 0.6 ? 1 : 1 - ease((k - 0.6) / 0.4))
        case .jump: heroY = sin(k * .pi) * 128
        case .roll: x += sin(k * .pi) * 40
        case .hurt: x -= sin(k * .pi) * 34
        default: break
        }
        heroX = x; heroNode.position = CGPoint(x: x, y: heroY); heroShadow.position = CGPoint(x: x, y: 0); heroShadow.setScale(1 - heroY / 300)
        if last - heroDrawn > 1.0 / (pose == .guardPose || pose == .win ? 15 : 24) { drawHero() }
        if let e = enemy { step(e, dt) }
        #if DEBUG
        if bot, let e = enemy, pose == .guardPose { if e.state == .lunge && e.node.position.x < 230 { act(Bool.random() ? .roll : .jump) } else if e.state == .wait && e.time > 0.35 && tally.dodges + tally.hurts > 0 { act(.slash, angle: .random(in: -1.2...0.6)) } }
        #endif
        // bits
        for i in bits.indices.reversed() {
            bits[i].life -= dt; if bits[i].life <= 0 { bits[i].node.removeFromParent(); bits.remove(at: i); continue }
            var b = bits[i]; b.v.dy -= 1150 * dt; b.node.position.x += b.v.dx * dt; b.node.position.y += b.v.dy * dt; b.node.zRotation += b.spin * dt
            if b.bounce && b.node.position.y < 14 && b.v.dy < 0 { b.node.position.y = 14; b.v.dy *= -0.45; b.v.dx *= 0.6 }
            if b.life < b.fade { b.node.alpha = b.life / b.fade }; bits[i] = b
        }
        // shake
        shake = max(0, shake - raw * 4.5); let s = UIAccessibility.isReduceMotionEnabled ? 0 : shake * 9 * unit
        shaker.position = s > 0 ? CGPoint(x: .random(in: -s...s), y: .random(in: -s...s)) : .zero
    }
    private func step(_ e: Enemy, _ dt: Double) {
        e.time += dt; e.knock *= pow(0.002, dt); var y: CGFloat = 0, sx: CGFloat = 1, sy: CGFloat = 1, turn: CGFloat = 0
        switch e.state {
        case .enter:
            e.node.position.x = max(e.home, e.node.position.x - 430 * dt); y = abs(sin(e.time * 11)) * 26
            if e.node.position.x <= e.home { set(e, e.dizzyNext ? .dizzy : .wait); e.dizzyNext = false }
        case .wait: e.node.position.x = e.home + e.knock; sy = 1 + 0.03 * sin(e.time * 8); if e.time > e.wait { set(e, .windup); onHint(.dodge) }
        case .windup:
            let k = min(1, e.time / 0.62); e.node.position.x = e.home + 26 * k + (UIAccessibility.isReduceMotionEnabled ? 0 : .random(in: -2...2)); sy = 1 - 0.2 * k; sx = 1 + 0.14 * k
            e.bang.setScale(1 + 0.18 * sin(e.time * 26)); if k >= 1 { set(e, .lunge) }
        case .lunge:
            let k = e.time / 0.62; e.node.position.x = e.home + 26 - (e.home + 150) * CGFloat(k * k * 0.45 + k * 0.55); y = e.low ? abs(sin(k * 9)) * 16 : sin(min(1, k) * .pi) * 58; turn = e.low ? CGFloat(k) * 9 : 0.25; sx = 0.92; sy = 1.1
            if !e.resolved, e.node.position.x < heroX + 62 * e.size + 26 { e.resolved = true
                if pose == .roll || heroY > 36 { dodged(e) } else if pose != .slash { hurt(e) } }
            if e.node.position.x < -110 { e.node.position.x = 520; e.sprite.zRotation = 0; set(e, .enter); onHint(.slash); e.wait = .random(in: 0.7...1.1) }
        case .dizzy: e.node.position.x = e.home; turn = 0.1 * sin(e.time * 6); if e.time > 1.3 { set(e, .wait) }
        case .dead: return
        }
        e.node.position.y = y; e.shadow.position.y = -y; e.sprite.xScale = sx; e.sprite.yScale = sy; e.sprite.position.y = 125 * e.size * sy; e.sprite.zRotation = turn
        if last - e.drawn > 0.1 { draw(e) }
    }

    // MARK: Touch
    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
        guard let t = touches.first else { return }
        from = t.location(in: world); fromTime = t.timestamp; moved = false; lastAngle = nil; trail = [from]; trailNode.removeAllActions(); trailNode.alpha = 0.95; trailNode.path = nil
    }
    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) {
        guard let t = touches.first else { return }
        for c in event?.coalescedTouches(for: t) ?? [t] { trail.append(c.location(in: world)) }
        if trail.count > 14 { trail.removeFirst(trail.count - 14) }
        let p = CGMutablePath(); p.addLines(between: trail); trailNode.path = p
        let at = t.location(in: world), dx = at.x - from.x, dy = at.y - from.y, d = hypot(dx, dy), angle = atan2(dy, dx)
        if t.timestamp - fromTime > 0.35 && d < 40 { from = at; fromTime = t.timestamp; return }   // a slow drag is not a slash
        guard d > 44 else { return }
        if let l = lastAngle, abs(atan2(sin(angle - l), cos(angle - l))) < 1 { from = at; fromTime = t.timestamp; return }   // same stroke, still going
        let onEnemy = enemy.map { abs(at.x - $0.node.position.x) < 95 * $0.size + 20 || abs(from.x - $0.node.position.x) < 95 * $0.size } ?? false
        if lastAngle == nil && angle > 1.0 && angle < 2.14 && !onEnemy { act(.jump) } else { act(.slash, angle: angle) }
        moved = true; lastAngle = angle; from = at; fromTime = t.timestamp
    }
    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) {
        if !moved, let t = touches.first, hypot(t.location(in: world).x - from.x, t.location(in: world).y - from.y) < 24 { act(.roll) }
        trailNode.run(.fadeOut(withDuration: 0.12))
    }
    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) { trailNode.run(.fadeOut(withDuration: 0.12)) }
}

struct FightView: View {
    let battle: Battle
    var close: () -> Void
    @Environment(Store.self) private var store
    @State private var scene: FightScene?
    @State private var tally = FightScene.Tally()
    @State private var hint = FightScene.Hint.none
    @State private var result: FightScene.Tally?
    var body: some View {
        GeometryReader { g in
            ZStack {
                Color.white
                if let scene { SpriteView(scene: scene, preferredFramesPerSecond: 60) }
                VStack {
                    HStack { Coins(amount: battle.coins + battle.comeback + tally.coins).animation(.snappy, value: tally.coins); Spacer()
                        if result == nil { Button("Skip") { finish(tally) }.buttonStyle(InkButton(fill: .white)) } }.frame(minHeight: 52)
                    Spacer()
                    if let result { ResultCard(battle: battle, tally: result, close: close).transition(.move(edge: .bottom)) }
                    else { hints.padding(.bottom, 26) }
                }
                .padding(.horizontal, 16).padding(.top, g.safeAreaInsets.top + 6).padding(.bottom, g.safeAreaInsets.bottom + 8)
            }
            .ignoresSafeArea()
            .onAppear { if scene == nil { build(CGSize(width: g.size.width, height: g.size.height + g.safeAreaInsets.top + g.safeAreaInsets.bottom)) } }
        }
    }
    private var hints: some View {
        VStack(spacing: 4) {
            Text(hint == .dodge ? "Tap to roll out of the way" : "Swipe to slash").font(Pen.title(28)).foregroundStyle(hint == .dodge ? Pen.red : Pen.ink)
            Text(hint == .dodge ? "or swipe up to jump" : "right through the monster").font(.body.weight(.medium)).multilineTextAlignment(.center)
        }
        .padding(.horizontal, 22).padding(.vertical, 12).background(.white, in: .rect(cornerRadius: 16)).overlay(RoundedRectangle(cornerRadius: 16).stroke(Pen.ink, lineWidth: Pen.line))
        .opacity(hint == .none || store.save.fights >= 3 ? 0 : 1).animation(.easeOut(duration: 0.15), value: hint)
        .allowsHitTesting(false)
    }
    private func build(_ size: CGSize) {
        let s = FightScene(size: size, monster: battle.monster, cat: store.catJS, fit: store.save.outfit)
        s.onTally = { tally = $0 }; s.onHint = { hint = $0 }; s.onDone = { finish($0) }
        #if DEBUG
        s.bot = UserDefaults.standard.bool(forKey: "bot")
        #endif
        scene = s
    }
    private func finish(_ t: FightScene.Tally) {
        guard result == nil else { return }
        scene?.onDone = { _ in }; store.earnFromFight(t.coins); withAnimation(.spring(duration: 0.4, bounce: 0.25)) { result = t }
    }
}

private struct ResultCard: View {
    let battle: Battle, tally: FightScene.Tally, close: () -> Void
    @Environment(Store.self) private var store
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(battle.title).font(Pen.title(30)).fixedSize(horizontal: false, vertical: true)
            row("Chore done", battle.coins)
            if battle.comeback > 0 { row("Welcome back", battle.comeback) }
            if tally.coins > 0 { row(tally.hurts == 0 && tally.kills > 3 ? "Fight, not hit once" : "Fight", tally.coins) }
            if let f = battle.food { HStack { Text(f).font(.body); Spacer(); InkStill(spec: ["kind": "food", "name": f], box: store.picture(.food(f)).box).frame(width: 52, height: 40) }.accessibilityElement(children: .combine) }
            if battle.pack { HStack { Text("And a pack to open").font(.body.weight(.semibold)); Spacer(); InkStill(spec: ["kind": "pack", "wrap": store.save.box ? "box" : "packet", "part": "whole", "name": "Purple"], box: Box.wrap).frame(width: 40) } }
            Button("Collect", action: close).buttonStyle(InkButton(wide: true)).padding(.top, 4)
        }
        .foregroundStyle(Pen.ink).padding(20).background(.white, in: .rect(cornerRadius: 20)).overlay(RoundedRectangle(cornerRadius: 20).stroke(Pen.ink, lineWidth: Pen.line))
    }
    private func row(_ l: String, _ c: Int) -> some View { HStack { Text(l).font(.body); Spacer(); Text("+\(c)").font(Pen.title(22, .headline)).monospacedDigit() } }
}
