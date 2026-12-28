import CoreMotion
import SpriteKit
import SwiftUI

/// Which way things fall, from the phone's tilt sensor. A simulator has no sensor, so there they fall straight down.
@MainActor final class Motion {
    static let shared = Motion()
    private let sensor = CMMotionManager()
    private var users = 0
    func start() { users += 1; if users == 1, sensor.isDeviceMotionAvailable { sensor.deviceMotionUpdateInterval = 1 / 60; sensor.startDeviceMotionUpdates() } }
    func stop() { users = max(0, users - 1); if users == 0 { sensor.stopDeviceMotionUpdates() } }
    /// 1 is normal gravity. x points right and y points up on the screen. Moving the phone quickly pushes things the other way.
    var pull: CGVector {
        #if DEBUG
        if UserDefaults.standard.bool(forKey: "rock") { let a = 0.85 * sin(HouseView.now() * 1.5); return CGVector(dx: sin(a), dy: -cos(a)) }
        #endif
        guard let m = sensor.deviceMotion else { return CGVector(dx: 0, dy: -1) }
        let x = m.gravity.x, y = m.gravity.y, flat = max(0, 1 - hypot(x, y) / 0.5)   // lying flat on a table, things still settle at the bottom
        return CGVector(dx: x - m.userAcceleration.x * 2.5, dy: y - 0.5 * flat - m.userAcceleration.y * 2.5)
    }
}

/// A drawing cut out so it can knock into others: the picture, its size, and a simple outline round it.
struct Piece {
    let texture: SKTexture, size: CGSize, hull: [CGPoint]
    static let fillers = ["star", "yarn", "fish", "heart", "gem", "coin", "marble"]

    /// `size` is how many points one drawing unit takes up.
    static func make(_ spec: [String: Any], box: CGRect, size: CGFloat) async -> Piece? {
        guard let image = await InkEngine.shared.still(spec, box: box, scale: size * 3) else { return nil }
        return await Task.detached(priority: .userInitiated) { cut(image) }.value
    }
    static func filler(_ n: String, size: CGFloat) async -> Piece? { await make(["kind": "bit", "name": n], box: Box.bit, size: size) }

    /// Looks at a small copy of the picture to find where the drawing is. Thin whiskers are too faint in the copy to count.
    nonisolated static func cut(_ image: CGImage) -> Piece? {
        let k = 72.0 / Double(max(image.width, image.height)), w = max(1, Int(Double(image.width) * k)), h = max(1, Int(Double(image.height) * k))
        var px = [UInt8](repeating: 0, count: w * h)
        guard let c = CGContext(data: &px, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.alphaOnly.rawValue) else { return nil }
        c.interpolationQuality = .medium; c.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
        var pts: [CGPoint] = [], solid = CGRect.null
        for y in 0..<h { let row = (0..<w).filter { px[y * w + $0] > 8 }; if let a = row.first, let b = row.last { solid = solid.union(CGRect(x: a, y: y, width: b - a + 1, height: 1)) }
            let hard = (0..<w).filter { px[y * w + $0] > 150 }; if let a = hard.first, let b = hard.last { pts += [CGPoint(x: a, y: y), CGPoint(x: b + 1, y: y), CGPoint(x: a, y: y + 1), CGPoint(x: b + 1, y: y + 1)] } }
        guard pts.count > 4, let part = image.cropping(to: CGRect(x: solid.minX / k, y: solid.minY / k, width: solid.width / k, height: solid.height / k)) else { return nil }
        let mid = CGPoint(x: solid.midX, y: solid.midY), out = 1 / k / 3
        return Piece(texture: SKTexture(cgImage: part), size: CGSize(width: CGFloat(part.width) / 3, height: CGFloat(part.height) / 3), hull: round(pts).map { CGPoint(x: ($0.x - mid.x) * out, y: (mid.y - $0.y) * out) })
    }
    /// The smallest shape without dents that holds every point, simplified to eight corners. Runs anticlockwise once y points up.
    nonisolated private static func round(_ p: [CGPoint]) -> [CGPoint] {
        let s = p.sorted { ($0.x, $0.y) < ($1.x, $1.y) }; func turn(_ a: CGPoint, _ b: CGPoint, _ c: CGPoint) -> CGFloat { (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) }
        func half(_ q: [CGPoint]) -> [CGPoint] { var r: [CGPoint] = []; for x in q { while r.count > 1, turn(r[r.count - 2], r[r.count - 1], x) <= 0 { r.removeLast() }; r.append(x) }; return Array(r.dropLast()) }
        var h = half(s) + half(s.reversed())
        while h.count > 8 { let i = h.indices.min { abs(turn(h[($0 + h.count - 1) % h.count], h[$0], h[($0 + 1) % h.count])) < abs(turn(h[($1 + h.count - 1) % h.count], h[$1], h[($1 + 1) % h.count])) }!; h.remove(at: i) }
        return h.reversed()
    }
}

/// A box of loose things that fall, bump and slide. Used small behind the pack's window, and large for everything that jumps out.
@MainActor class TumbleScene: SKScene, SKPhysicsContactDelegate {
    final class Loose: SKNode {
        let art: SKSpriteNode, tag: Int?, half: CGFloat, grow: Double; var born = 0.0
        init(_ p: Piece, tag: Int?, grow: Double) {
            art = SKSpriteNode(texture: p.texture, size: p.size); self.tag = tag; half = max(p.size.width, p.size.height) / 2; self.grow = grow; super.init(); addChild(art)
            let path = CGMutablePath(); path.addLines(between: p.hull); path.closeSubpath()
            let b = SKPhysicsBody(polygonFrom: path); b.restitution = 0.28; b.friction = 0.18; b.linearDamping = 0.15; b.angularDamping = 0.6; b.density = 1; b.usesPreciseCollisionDetection = true
            b.categoryBitMask = 2; b.collisionBitMask = grow > 0 ? 1 : 3; b.contactTestBitMask = 3; physicsBody = b; if grow > 0 { art.setScale(0.12) }
        }
        required init?(coder: NSCoder) { nil }
    }
    /// How far the pack is turned, clockwise, in radians. Things inside slide to the lower side.
    var turned: CGFloat = 0
    /// Called with a strength from 0 to 1 when things knock together.
    var onKnock: ((CGFloat) -> Void)?
    var calm = false
    /// The floor is open: everything drops out and is gone.
    private(set) var open = false
    private var lean: CGFloat = 0, clock = 0.0, lastKnock = 0.0, held: (node: Loose, to: CGPoint)?, knocks: CGFloat = 0
    var pieces: [Loose] { children.compactMap { $0 as? Loose } }

    override init(size: CGSize) { super.init(size: size); scaleMode = .resizeFill; backgroundColor = .clear; physicsWorld.contactDelegate = self; walls() }
    required init?(coder: NSCoder) { nil }
    override func didChangeSize(_ old: CGSize) { if size.width > 1 { walls() } }
    private func walls() { guard !open else { return }; let b = SKPhysicsBody(edgeLoopFrom: CGRect(origin: .zero, size: size)); b.friction = 0.18; b.restitution = 0.2; b.categoryBitMask = 1; physicsBody = b }

    @discardableResult func add(_ p: Piece, at: CGPoint, speed v: CGVector = .zero, spin: CGFloat = 0, angle: CGFloat = 0, grow: Double = 0, tag: Int? = nil) -> Loose {
        let n = Loose(p, tag: tag, grow: grow); n.position = at; n.zRotation = angle; n.zPosition = tag == nil ? 1 : 2; n.born = clock; addChild(n); n.physicsBody?.velocity = v; n.physicsBody?.angularVelocity = spin; return n
    }
    func dropAll() { letGo(); open = true; physicsBody = nil; kick(0, 60) }
    func shut() { empty(); open = false; walls() }
    func empty() { held = nil; pieces.forEach { $0.removeFromParent() } }
    func takeOne() { pieces.randomElement()?.removeFromParent() }
    /// The box itself was moved, so everything in it gets left behind a little.
    func kick(_ dx: CGFloat, _ dy: CGFloat) { for n in pieces { guard let b = n.physicsBody else { continue }; b.velocity = CGVector(dx: b.velocity.dx + dx * .random(in: 0.8...1.2), dy: b.velocity.dy + dy * .random(in: 0.8...1.2)); b.angularVelocity += dx / 90 * .random(in: -1...1) } }

    /// The piece under a finger. Prizes win over the small things.
    func piece(at p: CGPoint) -> Loose? {
        let near = pieces.filter { hypot($0.position.x - p.x, $0.position.y - p.y) < max(26, $0.half * ($0.tag == nil ? 1 : 0.9)) }
        return near.min { ($0.tag == nil ? 1 : 0, hypot($0.position.x - p.x, $0.position.y - p.y)) < ($1.tag == nil ? 1 : 0, hypot($1.position.x - p.x, $1.position.y - p.y)) }
    }
    func hold(_ n: Loose, _ p: CGPoint) { held = (n, p) }
    func letGo() { held = nil }

    override func update(_ now: TimeInterval) {
        let dt = min(0.05, clock == 0 ? 0 : now - clock); let first = clock == 0; clock = now
        let g = calm || open ? CGVector(dx: 0, dy: -1) : Motion.shared.pull; lean += (turned - lean) * min(1, dt * 14)
        physicsWorld.gravity = CGVector(dx: (g.dx * cos(lean) - g.dy * sin(lean)) * 12, dy: (g.dx * sin(lean) + g.dy * cos(lean)) * 12)
        for n in pieces {
            if first || n.born == 0 { n.born = now }
            if n.grow > 0, n.physicsBody?.collisionBitMask == 1 {   // jumping out: it grows on the way up, and only then can others touch it
                let k = min(1, (now - n.born) / n.grow); n.art.setScale(0.12 + 0.88 * (1 - pow(1 - k, 2))); if k >= 1 { n.physicsBody?.collisionBitMask = 3 }
            }
            if open { if n.position.y < -n.half { n.removeFromParent() }; continue }
            if !frame.insetBy(dx: -60, dy: -60).contains(n.position) || n.position.x.isNaN { n.position = CGPoint(x: size.width / 2, y: size.height * 0.7); n.physicsBody?.velocity = .zero }
        }
        if let h = held, h.node.parent != nil { let v = CGVector(dx: (h.to.x - h.node.position.x) * 14, dy: (h.to.y - h.node.position.y) * 14), s = max(1, hypot(v.dx, v.dy) / 1800); h.node.physicsBody?.velocity = CGVector(dx: v.dx / s, dy: v.dy / s) }
        if knocks > 0 { if now - lastKnock > 0.055 { lastKnock = now; onKnock?(min(1, knocks)) }; knocks = 0 }
    }
    /// Something touched a body that is part of the scene, not a loose piece. `k` is how hard.
    func touched(_ n: SKNode, at p: CGPoint, _ k: CGFloat) {}
    nonisolated func didBegin(_ c: SKPhysicsContact) {
        let hit = c.collisionImpulse, m = min(c.bodyA.isDynamic ? c.bodyA.mass : .infinity, c.bodyB.isDynamic ? c.bodyB.mass : .infinity)
        MainActor.assumeIsolated { let k = hit / max(0.0001, m) / 700; if k > 0.12 { knocks = max(knocks, k); for b in [c.bodyA, c.bodyB] { if let n = b.node, n !== self, !(n is Loose) { touched(n, at: c.contactPoint, k) } } } }
    }
}
