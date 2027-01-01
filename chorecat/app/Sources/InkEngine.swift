import JavaScriptCore
import SwiftUI

/// Runs the cat drawing code (ink.js, marker.js, game.js) and turns its output into pictures.
/// All drawing happens on one background queue, because the JavaScript has shared state.
final class InkEngine: @unchecked Sendable {
    static let shared = InkEngine()
    private let queue = DispatchQueue(label: "ink", qos: .userInteractive)
    private var draw: JSValue!
    private var context: JSContext!
    private let cache = NSCache<NSString, CGImage>()

    private init() {
        cache.countLimit = 160; cache.totalCostLimit = 260_000_000
        queue.async { [self] in
            context = JSContext()
            context.exceptionHandler = { _, e in assertionFailure("Drawing code failed: \(e?.toString() ?? "?")") }
            context.evaluateScript("var window = this;")
            for file in ["ink", "marker", "house", "toys", "food", "life", "town", "shops", "game"] {
                let url = Bundle.main.url(forResource: file, withExtension: "js")!
                context.evaluateScript(try! String(contentsOf: url, encoding: .utf8))
            }
            draw = context.objectForKeyedSubscript("Game").objectForKeyedSubscript("draw")
        }
    }

    func lists() -> [String: Any] {
        queue.sync { context.evaluateScript("Game.lists()").toDictionary() as? [String: Any] ?? [:] }
    }

    #if DEBUG
    /// Asks the drawing code something, for the tests.
    func ask(_ js: String) -> Any? { queue.sync { context.evaluateScript(js).toObject() } }
    #endif

    /// Draws `spec` and calls back on the main thread.
    func render(_ spec: [String: Any], box: CGRect, scale: CGFloat, done: @escaping (CGImage?) -> Void) {
        queue.async {
            let image = self.make(spec, box: box, scale: scale)
            DispatchQueue.main.async { done(image) }
        }
    }

    /// A picture that never changes. Kept, so scrolling a grid does not redraw it.
    func still(_ spec: [String: Any], box: CGRect, scale: CGFloat) async -> CGImage? {
        var spec = spec; spec["still"] = true
        let data = (try? JSONSerialization.data(withJSONObject: spec, options: .sortedKeys)) ?? Data()
        let key = "\(String(decoding: data, as: UTF8.self))|\(box)|\(scale)"
        if let hit = cache.object(forKey: key as NSString) { return hit }
        return await withCheckedContinuation { c in
            queue.async {
                let image = self.make(spec, box: box, scale: scale)
                if let image { self.cache.setObject(image, forKey: key as NSString, cost: image.bytesPerRow * image.height) }
                c.resume(returning: image)
            }
        }
    }

    private func make(_ spec: [String: Any], box: CGRect, scale: CGFloat) -> CGImage? {
        autoreleasepool {
            guard let svg = draw.call(withArguments: [spec])?.toString() else { return nil }
            let w = Int((box.width * scale).rounded()), h = Int((box.height * scale).rounded())
            guard w > 0, h > 0, let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                                                    bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue) else { return nil }
            ctx.translateBy(x: 0, y: CGFloat(h)); ctx.scaleBy(x: scale, y: -scale); ctx.translateBy(x: -box.minX, y: -box.minY)
            InkPainter.paint(svg, in: ctx)
            return ctx.makeImage()
        }
    }
}

/// Paints the small part of SVG that ink.js writes: path, circle, clipPath and g.
enum InkPainter {
    static func paint(_ svg: String, in ctx: CGContext) {
        var clips: [Int: CGPath] = [:]
        var pendingClip: Int?
        var layers: [Bool] = []
        var svg = svg; svg.makeContiguousUTF8()
        let s = svg.utf8; var i = s.startIndex
        let q = UInt8(ascii: "\""), lt = UInt8(ascii: "<"), gt = UInt8(ascii: ">"), eq = UInt8(ascii: "="), sp = UInt8(ascii: " "), slash = UInt8(ascii: "/")
        while let open = s[i...].firstIndex(of: lt) {
            i = s.index(after: open)
            if s[i] == slash {
                let end = s[i...].firstIndex(of: gt)!
                if s[s.index(after: i)] == UInt8(ascii: "g") { if layers.popLast() == true { ctx.endTransparencyLayer() }; ctx.restoreGState() } else { pendingClip = nil }
                i = s.index(after: end); continue
            }
            let nameEnd = s[i...].firstIndex { $0 == sp || $0 == gt || $0 == slash }!
            let kind = s[i], isClip = kind == UInt8(ascii: "c") && s[s.index(after: i)] == UInt8(ascii: "l")
            var d: Substring.UTF8View?, fill: Substring.UTF8View?, transform: Substring.UTF8View?, clip: Substring.UTF8View?, id: Substring.UTF8View?
            var opacity: CGFloat = 1, evenOdd = false, cx: CGFloat = 0, cy: CGFloat = 0, r: CGFloat = 0
            i = nameEnd
            while s[i] != gt {
                if s[i] == sp || s[i] == slash { i = s.index(after: i); continue }
                let e = s[i...].firstIndex(of: eq)!, name = s[i..<e], v0 = s.index(e, offsetBy: 2), v1 = s[v0...].firstIndex(of: q)!, value = s[v0..<v1]
                switch name.count {
                case 1: if name.first == UInt8(ascii: "d") { d = value } else { r = number(value) }
                case 2: if name.first == UInt8(ascii: "i") { id = value } else if name.last == UInt8(ascii: "x") { cx = number(value) } else { cy = number(value) }
                case 4: fill = value
                case 7: opacity = number(value)
                case 9: if name.first == UInt8(ascii: "t") { transform = value } else if name.first == UInt8(ascii: "f") || name.last == UInt8(ascii: "e") { evenOdd = true } else { clip = value }
                default: break
                }
                i = s.index(after: v1)
            }
            i = s.index(after: i)
            if isClip { pendingClip = id.map { Int(number($0)) }; continue }
            switch kind {
            case UInt8(ascii: "p"):
                guard let d else { continue }
                let p = path(d)
                if let c = pendingClip { clips[c] = p; continue }
                ctx.setFillColor(color(fill, opacity)); ctx.addPath(p); ctx.fillPath(using: evenOdd ? .evenOdd : .winding)
            case UInt8(ascii: "c"):
                ctx.setFillColor(color(fill, opacity)); ctx.fillEllipse(in: CGRect(x: cx - r, y: cy - r, width: r * 2, height: r * 2))
            default:   // g
                ctx.saveGState(); var layer = false
                if let clip, let p = clips[Int(number(clip))] { ctx.addPath(p); ctx.clip() }
                if let transform { apply(transform, to: ctx) }
                if opacity < 1 { ctx.setAlpha(opacity); ctx.beginTransparencyLayer(auxiliaryInfo: nil); layer = true }
                layers.append(layer)
            }
        }
    }

    typealias Bytes = Substring.UTF8View
    private static func numbers(_ b: Bytes, _ use: (CGFloat) -> Void) {
        var value = 0.0, frac = 0.0, neg = false, on = false
        func flush() { if on { use(CGFloat(neg ? -value : value)) }; value = 0; frac = 0; neg = false; on = false }
        for c in b {
            switch c {
            case 48...57: on = true; if frac == 0 { value = value * 10 + Double(c - 48) } else { value += Double(c - 48) * frac; frac /= 10 }
            case 46: frac = 0.1
            case 45: flush(); neg = true
            default: flush()
            }
        }
        flush()
    }
    private static func number(_ b: Bytes) -> CGFloat { var n: CGFloat = 0; numbers(b) { n = $0 }; return n }
    private static func path(_ d: Bytes) -> CGPath {
        let p = CGMutablePath(); var pts: [CGPoint] = []; pts.reserveCapacity(128)
        for sub in d.split(separator: UInt8(ascii: "M")) {
            pts.removeAll(keepingCapacity: true); var x: CGFloat?
            numbers(sub) { if let a = x { pts.append(CGPoint(x: a, y: $0)); x = nil } else { x = $0 } }
            if pts.count > 1 { p.addLines(between: pts); p.closeSubpath() }
        }
        return p
    }
    private static func color(_ b: Bytes?, _ opacity: CGFloat) -> CGColor {
        var v: UInt32 = 0, n = 0
        for c in b ?? "#000000"[...].utf8 where c != 35 { v = v << 4 | UInt32(c >= 97 ? c - 87 : c >= 65 ? c - 55 : c - 48); n += 1 }
        if n == 3 { v = (v & 0xF00) * 0x1100 | (v & 0xF0) * 0x110 | (v & 0xF) * 0x11 }
        let a = n == 8 ? CGFloat(v & 255) / 255 : 1; if n == 8 { v >>= 8 }
        return CGColor(srgbRed: CGFloat(v >> 16 & 255) / 255, green: CGFloat(v >> 8 & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: a * opacity)
    }
    private static func apply(_ t: Bytes, to ctx: CGContext) {
        for part in t.split(separator: UInt8(ascii: ")")) {
            guard let o = part.firstIndex(of: UInt8(ascii: "(")) else { continue }
            var n: [CGFloat] = []; numbers(part[part.index(after: o)...]) { n.append($0) }
            switch part.first(where: { $0 != 32 }) {
            case UInt8(ascii: "t"): ctx.translateBy(x: n[0], y: n.count > 1 ? n[1] : 0)
            case UInt8(ascii: "s"): ctx.scaleBy(x: n[0], y: n.count > 1 ? n[1] : n[0])
            default:
                let c = n.count > 2 ? CGPoint(x: n[1], y: n[2]) : .zero
                ctx.translateBy(x: c.x, y: c.y); ctx.rotate(by: n[0] * .pi / 180); ctx.translateBy(x: -c.x, y: -c.y)
            }
        }
    }
}

// MARK: - Showing drawings in SwiftUI

/// A drawing that moves. `make` gets the seconds since it appeared. If what it gives has a `shift`, the picture is moved along by that many units.
struct InkLive: UIViewRepresentable {
    var box: CGRect
    var fps = 15.0
    /// Below 1 for things in the distance, which are drawn with fewer dots.
    var sharp: CGFloat = 1
    var make: (Double) -> [String: Any]
    func makeUIView(context: Context) -> LiveView { let v = LiveView(); v.isUserInteractionEnabled = false; update(v); return v }
    func updateUIView(_ v: LiveView, context: Context) { update(v) }
    private func update(_ v: LiveView) { v.box = box; v.fps = fps; v.sharp = sharp; v.make = make }

    final class LiveView: UIView {
        var box = CGRect.zero, fps = 15.0, sharp: CGFloat = 1, make: (Double) -> [String: Any] = { _ in [:] }
        private let picture = CALayer()
        private var link: CADisplayLink?, start = CACurrentMediaTime(), last = 0.0, busy = false, faster: Double?
        override func layoutSubviews() { super.layoutSubviews(); if picture.superlayer == nil { layer.addSublayer(picture) }; place(picture.contents, shift) }
        private var shift = 0.0
        private func place(_ image: Any?, _ by: Double) {
            shift = by; CATransaction.begin(); CATransaction.setDisableActions(true)
            picture.contents = image; picture.frame = bounds.offsetBy(dx: box.width > 0 ? by * bounds.width / box.width : 0, dy: 0); CATransaction.commit()
        }
        override func didMoveToWindow() {
            link?.invalidate(); link = nil
            guard window != nil else { return }
            link = CADisplayLink(target: self, selector: #selector(tick)); link?.preferredFrameRateRange = .init(minimum: 15, maximum: 30); link?.add(to: .main, forMode: .common)
        }
        @objc private func tick() {
            let now = CACurrentMediaTime(); guard !busy, now - last >= 1 / (faster ?? fps) - 0.004, bounds.width > 0 else { return }
            busy = true; last = now
            var spec = make(now - start); if UIAccessibility.isReduceMotionEnabled { spec["t"] = 0.6; spec["still"] = true }
            let by = spec["shift"] as? Double ?? 0; faster = spec["fps"] as? Double   // a picture can ask for more of itself for a while
            InkEngine.shared.render(spec, box: box, scale: bounds.width * (window?.screen.scale ?? 3) * sharp / box.width) { [weak self] image in
                self?.place(image, by); self?.busy = false
            }
        }
    }
}

/// A drawing that stays the same.
struct InkStill: View {
    var spec: [String: Any]
    var box: CGRect
    /// Below 1 for pictures that are off screen, which can wait to be sharp.
    var detail: CGFloat = 1
    @State private var image: CGImage?
    @Environment(\.displayScale) private var displayScale
    var body: some View {
        GeometryReader { g in
            ZStack { if let image { Image(decorative: image, scale: displayScale).resizable() } }
                .task(id: "\(spec.sorted { $0.key < $1.key })|\(g.size.width)|\(detail)") {
                    guard g.size.width > 0 else { return }
                    image = await InkEngine.shared.still(spec, box: box, scale: g.size.width * displayScale * detail / box.width)
                }
        }
        .aspectRatio(box.width / box.height, contentMode: .fit)
    }
}

enum Box {
    static let cat = CGRect(x: -206, y: -390, width: 412, height: 412)
    static let hero = CGRect(x: -230, y: -330, width: 520, height: 360)
    static let monster = CGRect(x: -130, y: -270, width: 260, height: 290)
    static let mess = CGRect(x: -102, y: -92, width: 204, height: 124)
    /// The pack with a little room round it, because the box's tab sticks out.
    static let wrap = CGRect(x: -10, y: 0, width: 260, height: 340)
    static let bit = CGRect(x: -34, y: -34, width: 68, height: 68)
    /// A stretch of wallpaper by itself.
    static let wall = CGRect(x: -190, y: -760, width: 380, height: 712)
    static let toy = CGRect(x: -95, y: -172, width: 190, height: 184)
    static let food = CGRect(x: -72, y: -140, width: 144, height: 148)
    static let plush = CGRect(x: -72, y: -146, width: 144, height: 156)
    /// The whole width of a room, so the cat can be anywhere in it.
    static let stroll = CGRect(x: -280, y: -390, width: 560, height: 420)
    /// The other cats outside: the ones further off than yours, and the ones nearer.
    static let folk = CGRect(x: -280, y: -330, width: 560, height: 390), folkNear = CGRect(x: -280, y: -230, width: 560, height: 570)
    /// The same for the whole street at once, from the woods to the front door.
    static let crowd = CGRect(x: -1400, y: -330, width: 4480, height: 390), crowdNear = CGRect(x: -1400, y: -230, width: 4480, height: 370)
    static let tin = CGRect(x: -80, y: -156, width: 160, height: 166)
    /// A cat on its stand. Tall hats need more room.
    static func figure(_ outfit: String) -> CGRect { let top = min(-262, Catalog.shared.tall(outfit) - 38); return CGRect(x: -160, y: top, width: 320, height: 26 - top) }
    /// Close crop for cards and grids. Tall hats need more room.
    static func portrait(_ outfit: String) -> CGRect {
        let top = min(-262, Catalog.shared.tall(outfit) - 4) - (Catalog.shared.pieces(of: outfit).contains("Chef hat") ? 34 : 0), h = 22 - top
        return CGRect(x: -h * 0.6, y: top, width: h * 1.22, height: h)
    }
    /// The same shape of picture, closer in on the bottom half or the feet, for a piece of clothing that is worn there.
    static func piece(_ n: String) -> CGRect {
        switch Catalog.shared.slot[n] { case "Bottoms": CGRect(x: -92, y: -128, width: 183, height: 150); case "Shoes": CGRect(x: -61, y: -80, width: 122, height: 100); default: portrait("+" + n) }
    }
}
