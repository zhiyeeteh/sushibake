import SwiftUI

@MainActor enum Buzz {
    static func hit(_ s: UIImpactFeedbackGenerator.FeedbackStyle, _ power: CGFloat = 1) { UIImpactFeedbackGenerator(style: s).impactOccurred(intensity: power) }
    /// Two taps, light then heavy, for paying.
    static func spend() { hit(.rigid, 0.7); Task { try? await Task.sleep(for: .seconds(0.12)); hit(.heavy) } }
    static func done() { UINotificationFeedbackGenerator().notificationOccurred(.success) }
}

enum Pen {
    static let ink = Color(red: 0.082, green: 0.082, blue: 0.082), paper = Color(red: 0.957, green: 0.945, blue: 0.918), yellow = Color(red: 1, green: 0.847, blue: 0.29)
    static let red = Color(red: 0.937, green: 0.318, blue: 0.376), blue = Color(red: 0.353, green: 0.553, blue: 0.933), green = Color(red: 0.384, green: 0.722, blue: 0.447), purple = Color(red: 0.435, green: 0.361, blue: 0.753)
    /// Outline widths: ordinary, and round whatever is chosen.
    static let line: CGFloat = 1.6, chosen: CGFloat = 2.6
    static func title(_ size: CGFloat, _ style: Font.TextStyle = .title) -> Font { .custom("Futura-CondensedExtraBold", size: size, relativeTo: style) }
}
/// Buttons outlined like the drawings.
struct InkButton: ButtonStyle {
    var fill = Pen.yellow, text = Pen.ink, wide = false
    @Environment(\.isEnabled) private var on
    func makeBody(configuration c: Configuration) -> some View {
        c.label.font(Pen.title(21, .headline)).lineLimit(1).minimumScaleFactor(0.5).foregroundStyle(text).padding(.horizontal, wide ? 10 : 20).frame(maxWidth: wide ? .infinity : nil, minHeight: 52)
            .background(fill, in: .rect(cornerRadius: 14)).overlay(RoundedRectangle(cornerRadius: 14).stroke(Pen.ink, lineWidth: Pen.line))
            .opacity(on ? 1 : 0.4).scaleEffect(c.isPressed ? 0.96 : 1).animation(.snappy(duration: 0.15), value: c.isPressed)
    }
}
struct Coins: View {
    var amount: Int
    @State private var spent = 0
    @State private var times = 0
    @Environment(\.accessibilityReduceMotion) private var calm
    private struct Pose { var tilt = 0.0, size = 1.0, y = 0.0 }
    var body: some View {
        HStack(spacing: 5) {
            InkStill(spec: ["kind": "bit", "name": "coin"], box: Box.bit).frame(width: 30, height: 30)
            Text(amount, format: .number).font(Pen.title(22, .headline)).monospacedDigit().contentTransition(.numericText(value: Double(amount)))
        }
        .padding(.leading, 6).padding(.trailing, 13).frame(height: 42).background(.white, in: .capsule).overlay(Capsule().stroke(Pen.ink, lineWidth: Pen.line))
        .foregroundStyle(Pen.ink).accessibilityElement(children: .ignore).accessibilityLabel("\(amount) coins")
        // Paying: the purse jiggles, a few coins drop out, and the price falls away.
        .keyframeAnimator(initialValue: Pose(), trigger: calm ? 0 : times) { v, p in v.scaleEffect(p.size).rotationEffect(.degrees(p.tilt)).offset(y: p.y) } keyframes: { _ in
            KeyframeTrack(\.tilt) { for d in [-9.0, 8, -6.5, 5, -3, 1.5, 0] { CubicKeyframe(d, duration: 0.075) } }
            KeyframeTrack(\.size) { CubicKeyframe(0.88, duration: 0.07); SpringKeyframe(1.12, duration: 0.14, spring: .bouncy); SpringKeyframe(1, duration: 0.4, spring: .bouncy) }
            KeyframeTrack(\.y) { CubicKeyframe(3, duration: 0.07); CubicKeyframe(-5, duration: 0.12); SpringKeyframe(0, duration: 0.35, spring: .bouncy) }
        }
        .overlay(alignment: .topLeading) { if times > 0 { Paid(amount: spent, calm: calm).id(times).offset(x: 6, y: 34) } }
        .onChange(of: amount) { old, new in if new < old { spent = old - new; times += 1 } }
    }
}
private struct Paid: View {
    var amount: Int, calm: Bool
    @State private var born = Date.now
    @State private var over = false
    private let coins = (0..<5).map { i in (vx: Double.random(in: -30...80), vy: Double.random(in: -150 ... -60), spin: Double.random(in: -500...500), wait: Double(i) * 0.04) }
    var body: some View {
        TimelineView(.animation(paused: over)) { d in
            let t = d.date.timeIntervalSince(born)
            ZStack(alignment: .topLeading) {
                if !over {
                    if !calm { ForEach(coins.indices, id: \.self) { i in let c = coins[i], u = max(0, t - c.wait)
                        InkStill(spec: ["kind": "bit", "name": "coin"], box: Box.bit).frame(width: 24, height: 24).rotationEffect(.degrees(c.spin * u)).offset(x: 14 + c.vx * u, y: -14 + c.vy * u + 620 * u * u).opacity(t < c.wait ? 0 : min(1, max(0, (0.75 - u) * 5))) } }
                    Text("\u{2212}\(amount)").font(Pen.title(22, .headline)).foregroundStyle(Pen.red).padding(.horizontal, 9).padding(.vertical, 2).background(.white, in: .capsule).overlay(Capsule().stroke(Pen.ink, lineWidth: Pen.line)).fixedSize()
                        .scaleEffect(calm ? 1 : min(1, 0.5 + t * 6)).offset(x: 22, y: calm ? 14 : 8 + 26 * (1 - pow(1 - min(1, t / 0.5), 3))).opacity(min(1, max(0, (1.25 - t) * 4)))
                }
            }
        }
        .allowsHitTesting(false).accessibilityHidden(true)
        .task { try? await Task.sleep(for: .seconds(1.3)); over = true }
    }
}
