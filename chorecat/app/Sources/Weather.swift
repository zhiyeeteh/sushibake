import SwiftUI

/// What it is like outside. The game makes it up: every day has its own, from six in the morning until six the next, and it never asks where you are.
enum Weather: String, CaseIterable {
    case sun, wind, rain, snow

    static var today: Weather {
        #if DEBUG
        if let w = UserDefaults.standard.string(forKey: "weather").flatMap(Weather.init) { return w }
        #endif
        return on(day: HouseView.day, month: Calendar.current.component(.month, from: Date().addingTimeInterval(-6 * 3600)))
    }
    /// Eight days at a time are shuffled, so nothing stays away for long. It only snows from December to February.
    static func on(day: Int, month: Int) -> Weather {
        let bag: [Weather] = [12, 1, 2].contains(month) ? [.snow, .snow, .snow, .sun, .sun, .sun, .wind, .rain] : [.sun, .sun, .sun, .sun, .rain, .rain, .wind, .wind]
        let week = Int((Double(day) / 8).rounded(.down)); var order = Array(0..<8), seed = UInt64(bitPattern: Int64(week)) &* 0x9E37_79B9_7F4A_7C15 &+ 0x1234_5678_9ABC
        func roll(_ n: Int) -> Int { seed ^= seed << 13; seed ^= seed >> 7; seed ^= seed << 17; return Int(seed % UInt64(n)) }
        for i in (1..<8).reversed() { order.swapAt(i, roll(i + 1)) }
        return bag[order[day - week * 8]]
    }
    /// The colour of the sky, for where nothing has been drawn yet.
    func sky(night: Bool) -> Color {
        func c(_ v: Int) -> Color { Color(red: Double(v >> 16) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255) }
        switch self { case .rain: return c(night ? 0x333E69 : 0xB3C3CF); case .snow: return c(night ? 0x55619A : 0xD0DDE7); default: return c(night ? 0x3D4A86 : 0xBFE6F7) }
    }
    /// For VoiceOver.
    var words: String { switch self { case .sun: "It is a clear day."; case .wind: "It is windy."; case .rain: "It is raining."; case .snow: "It is snowing." } }
}

/// What comes down, or blows past, in front of the street. `far` is the layer behind the cat, which is smaller and slower.
/// Everything has its place on the street, in the units of the drawings, counted from the front door (`door`) and from the pavement (`ground`). The size of the view only decides how much of it you see, so nothing jumps when the list is put away or you swipe.
struct WeatherView: View, Animatable {
    let kind: Weather, night: Bool, far: Bool
    var unit: CGFloat, ground: CGFloat, door: CGFloat
    /// These three glide along with the street when it moves or grows.
    var animatableData: AnimatablePair<CGFloat, AnimatablePair<CGFloat, CGFloat>> {
        get { .init(unit, .init(ground, door)) }
        set { unit = newValue.first; ground = newValue.second.first; door = newValue.second.second }
    }
    @Environment(\.accessibilityReduceMotion) private var calm
    /// After this many units along the street the same weather comes again. It is wider than any view. It runs from high in the sky to below the road.
    static let along = 1600.0, sky = -890.0, tall = 1280.0
    /// Round and round over a width, so that what leaves on one side comes in on the other.
    static func wrap(_ x: Double, _ m: Double) -> Double { x - (x / m).rounded(.down) * m }
    /// Where a place on the street is in the view.
    static func spot(_ x: Double, _ y: Double, unit: Double, ground: Double, door: Double) -> CGPoint { CGPoint(x: (wrap(x + door / unit + 200, along) - 200) * unit, y: ground + y * unit) }
    /// -still YES holds everything in the air, to see whether it keeps its place.
    #if DEBUG
    static let still = UserDefaults.standard.bool(forKey: "still")
    #else
    static let still = false
    #endif
    /// A number from 0 to 1 that looks picked by chance, but is always the same for the same n.
    static func chance(_ n: Int) -> Double { let v = abs(sin(Double(n) * 12.9898 + 4.1) * 43758.5453); return v - v.rounded(.down) }

    var body: some View {
        if kind != .sun {
            TimelineView(.animation(minimumInterval: 1 / 30, paused: calm || door <= 0)) { t in
                // Drawn together with the street and not a moment later, or it would trail behind when you swipe.
                Canvas { c, size in guard door > 0, unit > 0 else { return }; c.clip(to: Path(CGRect(x: 0, y: 0, width: min(size.width, door), height: size.height))); draw(&c, size, calm || Self.still ? 1000 : t.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 86400)) }
            }.allowsHitTesting(false).accessibilityHidden(true)
        }
    }
    private func draw(_ c: inout GraphicsContext, _ size: CGSize, _ t: Double) {
        let u = Double(unit), f = far ? 0.75 : 1, z = u * f, r = Self.chance, all = CGRect(origin: .zero, size: size).insetBy(dx: -40 * u, dy: -40 * u)
        func spot(_ x: Double, _ y: Double) -> CGPoint { Self.spot(x, y, unit: u, ground: Double(ground), door: Double(door)) }
        /// How far down something is that falls at this speed, and how many times it has come down already.
        func fall(_ i: Int, _ v: Double) -> (y: Double, trip: Int) { let go = t * v * f + r(i) * Self.tall * 40, y = Self.wrap(go, Self.tall); return (Self.sky + y, Int((go - y) / Self.tall + 0.5)) }
        switch kind {
        case .sun: break
        case .rain:
            let col = night ? Color(red: 0.62, green: 0.7, blue: 0.92) : .white; var drops = Path()
            for i in 0..<(far ? 500 : 136) {
                let (y, trip) = fall(i, 640 + 200 * r(i + 500)), p = spot(r(i + 31 + trip % 97) * Self.along - y * 0.24, y), long = (20 + 10 * r(i + 900)) * z
                if all.contains(p) { drops.move(to: CGPoint(x: p.x, y: p.y - long)); drops.addLine(to: CGPoint(x: p.x - long * 0.24, y: p.y)) }
            }
            c.stroke(drops, with: .color(col.opacity(far ? 0.6 : 0.75)), style: StrokeStyle(lineWidth: max(1, 2.3 * z), lineCap: .round))
            // Little rings where it hits the ground.
            guard far else { return }; for i in 0..<150 {
                let go = t * (1.3 + r(i + 60)) + r(i) * 9, k = go.truncatingRemainder(dividingBy: 1), trip = Int(go), p = spot(r(i * 7 + trip % 89) * Self.along, r(i * 5 + trip % 83) * 360), q = (4 + 13 * k) * z
                if all.contains(p) { c.stroke(Path(ellipseIn: CGRect(x: p.x - q, y: p.y - q * 0.3, width: q * 2, height: q * 0.6)), with: .color(col.opacity(0.8 * (1 - k))), lineWidth: 1.5 * z) }
            }
        case .snow:
            for i in 0..<(far ? 500 : 156) {
                let (y, trip) = fall(i, 46 + 40 * r(i + 500)), p = spot(r(i + 31 + trip % 97) * Self.along + sin(t * (0.6 + r(i + 7)) + Double(i)) * 16 * f, y); guard all.contains(p) else { continue }
                let q = (3 + 4.2 * r(i + 77)) * z, dot = Path(ellipseIn: CGRect(x: p.x - q, y: p.y - q, width: q * 2, height: q * 2))
                c.fill(dot, with: .color(.white)); if !far && q > 4.6 * z { c.stroke(dot, with: .color(Pen.ink.opacity(0.55)), lineWidth: 1.1 * z) }
            }
        case .wind:
            let leaves: [Color] = [Color(red: 0.97, green: 0.63, blue: 0.29), Color(red: 0.89, green: 0.33, blue: 0.23), Color(red: 1, green: 0.85, blue: 0.29), Color(red: 0.49, green: 0.77, blue: 0.5)]
            // Gusts: a long line that ends in a curl. It fades in, blows on for a bit and fades out.
            if far { for i in 0..<7 {
                let go = t / 3.4 + Double(i) / 7, k = go.truncatingRemainder(dividingBy: 1), trip = Int(go) * 7 + i, p = spot(r(trip % 103) * Self.along + k * 760, -70 - 430 * r(trip % 101)), x = p.x, y = p.y; var g = Path()
                g.move(to: CGPoint(x: x - 190 * z, y: y + 6 * z)); g.addCurve(to: CGPoint(x: x, y: y), control1: CGPoint(x: x - 130 * z, y: y - 14 * z), control2: CGPoint(x: x - 60 * z, y: y + 16 * z))
                g.addCurve(to: CGPoint(x: x + 14 * z, y: y - 34 * z), control1: CGPoint(x: x + 38 * z, y: y - 4 * z), control2: CGPoint(x: x + 40 * z, y: y - 34 * z)); g.addCurve(to: CGPoint(x: x + 8 * z, y: y - 14 * z), control1: CGPoint(x: x - 4 * z, y: y - 34 * z), control2: CGPoint(x: x - 6 * z, y: y - 16 * z))
                c.stroke(g, with: .color(.white.opacity((night ? 0.45 : 0.9) * sin(k * .pi))), style: StrokeStyle(lineWidth: 3.2 * z, lineCap: .round))
            } }
            for i in 0..<(far ? 15 : 16) {
                let n = far ? i : i + 40, p = spot(r(n) * Self.along + t * (150 + 90 * r(n + 200)) * f, 110 - 600 * r(n * 3 + 1) + sin(t * 2.1 + Double(i) * 2) * 26 * f), q = 11 * z; guard all.contains(p) else { continue }
                var l = Path(); l.move(to: CGPoint(x: -q * 1.3, y: 0)); l.addQuadCurve(to: CGPoint(x: q * 1.3, y: 0), control: CGPoint(x: 0, y: -q * 1.5)); l.addQuadCurve(to: CGPoint(x: -q * 1.3, y: 0), control: CGPoint(x: 0, y: q * 1.5))
                var vein = Path(); vein.move(to: CGPoint(x: -q * 1.9, y: 0)); vein.addLine(to: CGPoint(x: q * 0.6, y: 0))
                let turn = CGAffineTransform(translationX: p.x, y: p.y).rotated(by: t * (1.6 + r(i + 9)) + Double(i)).scaledBy(x: 1, y: 0.45 + 0.55 * abs(cos(t * 1.9 + Double(i))))
                c.fill(l.applying(turn), with: .color(leaves[i % leaves.count])); c.stroke(l.applying(turn), with: .color(Pen.ink), lineWidth: 1.7 * z); c.stroke(vein.applying(turn), with: .color(Pen.ink), lineWidth: 1.3 * z)
            }
        }
    }
}
