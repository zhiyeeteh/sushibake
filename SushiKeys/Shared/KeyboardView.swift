import SwiftUI

struct KeyboardActions {
    var insert: (String) -> Void
    var delete: () -> Void
    var haptic: () -> Void = {}
    var nextKeyboard: (() -> Void)?
}

final class KeyboardModel: ObservableObject {
    @Published var skin: Skin
    @Published var layer: Layer = .letters
    @Published var shift = true
    private(set) var assets: SkinAssets

    init(skin: Skin) {
        self.skin = skin
        assets = SkinAssets(skin: skin)
    }

    func use(_ skin: Skin) {
        assets = SkinAssets(skin: skin)
        self.skin = skin
    }
}

private struct Particle: Identifiable {
    let id = UUID()
    let glyph: String
    let origin: CGPoint
    let dx: CGFloat
    let dy: CGFloat
}

struct KeyboardView: View {
    @ObservedObject var model: KeyboardModel
    let actions: KeyboardActions
    @State private var particles: [Particle] = []

    static let height: CGFloat = 272

    var body: some View {
        ZStack {
            background
            VStack(spacing: 0) {
                decorStrip.frame(height: 38)
                rows.padding(.bottom, 6)
            }
            ForEach(particles) { ParticleView(particle: $0) }
        }
        .coordinateSpace(name: "kb")
        .frame(height: Self.height)
        .clipped()
    }

    private var background: some View {
        Color(hex: model.skin.background)
            .overlay {
                if let name = model.skin.backgroundImage, let img = model.assets.image(name) {
                    Image(uiImage: img)
                        .resizable()
                        .scaledToFill()
                        .opacity(0.28)
                }
            }
            .clipped()
    }

    private var decorStrip: some View {
        HStack {
            ForEach(Array(model.skin.decor.enumerated()), id: \.offset) { _, item in
                Group {
                    if let img = model.assets.image(item) {
                        Image(uiImage: img).resizable().scaledToFill()
                            .frame(width: 26, height: 26)
                            .clipShape(RoundedRectangle(cornerRadius: 8))
                    } else {
                        Text(item).font(.system(size: 22))
                    }
                }
                .frame(maxWidth: .infinity)
            }
        }
        .padding(.horizontal, 8)
    }

    private var rows: some View {
        GeometryReader { geo in
            VStack(spacing: 8) {
                ForEach(Array(KeyboardLayout.rows(model.layer, hasGlobe: actions.nextKeyboard != nil).enumerated()), id: \.offset) { _, row in
                    let total = row.reduce(0) { $0 + $1.weight }
                    let unit = (geo.size.width - 8 - CGFloat(row.count - 1) * 6) / total
                    HStack(spacing: 6) {
                        ForEach(row, id: \.id) { spec in
                            if spec.kind == .spacer {
                                Color.clear.frame(width: unit * spec.weight)
                            } else {
                                KeyView(spec: spec, model: model, actions: actions, onBurst: burst)
                                    .frame(width: unit * spec.weight)
                            }
                        }
                    }
                }
            }
            .padding(.horizontal, 4)
        }
    }

    private func burst(_ glyph: String, at point: CGPoint) {
        let new = (0..<5).map { _ in
            Particle(glyph: glyph, origin: point, dx: .random(in: -40...40), dy: .random(in: -90 ... -50))
        }
        particles.append(contentsOf: new)
        let ids = Set(new.map(\.id))
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.1) {
            particles.removeAll { ids.contains($0.id) }
        }
    }
}

private struct ParticleView: View {
    let particle: Particle
    @State private var go = false

    var body: some View {
        Text(particle.glyph)
            .font(.system(size: 20))
            .scaleEffect(go ? 1.3 : 0.6)
            .opacity(go ? 0 : 1)
            .position(x: particle.origin.x + (go ? particle.dx : 0), y: particle.origin.y + (go ? particle.dy : 0))
            .allowsHitTesting(false)
            .onAppear { withAnimation(.easeOut(duration: 0.9)) { go = true } }
    }
}

private struct KeyView: View {
    let spec: KeySpec
    @ObservedObject var model: KeyboardModel
    let actions: KeyboardActions
    let onBurst: (String, CGPoint) -> Void

    @State private var pressed = false
    @State private var altsOpen = false
    @State private var altIndex = 0
    @State private var hold: Task<Void, Never>?

    private let altCell: CGFloat = 32

    private var style: KeyStyle { model.skin.keys[spec.id] ?? KeyStyle() }
    private var isLetters: Bool { model.layer == .letters }

    private var altGlyphs: [String] {
        guard case .char(let c) = spec.kind, !style.alternates.isEmpty else { return [] }
        return ([c] + style.alternates).map { isLetters && model.shift ? $0.uppercased() : $0 }
    }

    private var fillColor: Color {
        if let fill = style.fill { return Color(hex: fill) }
        switch spec.kind {
        case .char, .space, .charm: return Color(hex: model.skin.keyFill)
        case .newline: return Color(hex: model.skin.accent)
        case .shift: return model.shift ? Color(hex: model.skin.accent) : Color(hex: model.skin.accent2)
        default: return Color(hex: model.skin.accent2)
        }
    }

    var body: some View {
        GeometryReader { geo in
            ZStack {
                RoundedRectangle(cornerRadius: 9).fill(fillColor)
                keyImage
                label
            }
            .shadow(color: .black.opacity(0.18), radius: 0, x: 0, y: 1)
            .scaleEffect(pressed ? 0.93 : 1)
            .overlay(alignment: .top) { popup(width: geo.size.width, height: geo.size.height) }
            .contentShape(Rectangle())
            .gesture(
                DragGesture(minimumDistance: 0)
                    .onChanged { drag in
                        down()
                        if altsOpen { updateAlt(x: drag.location.x, width: geo.size.width) }
                    }
                    .onEnded { _ in
                        let frame = geo.frame(in: .named("kb"))
                        up(center: CGPoint(x: frame.midX, y: frame.minY))
                    }
            )
        }
        .frame(height: 46)
        .zIndex(pressed ? 1 : 0)
    }

    @ViewBuilder private var keyImage: some View {
        if let name = style.image, let img = model.assets.image(name) {
            if style.fitImage {
                Image(uiImage: img).resizable().scaledToFit().padding(3)
            } else {
                Image(uiImage: img).resizable().scaledToFill()
                    .clipShape(RoundedRectangle(cornerRadius: 9))
                    .opacity(0.85)
            }
        }
    }

    @ViewBuilder private var label: some View {
        let color = Color(hex: style.text ?? model.skin.keyText)
        switch spec.kind {
        case .char(let c):
            Text(isLetters && model.shift ? c.uppercased() : c)
                .font(.system(size: 22, weight: .medium, design: .rounded)).foregroundColor(color)
                .shadow(color: .white.opacity(style.image == nil ? 0 : 0.9), radius: 2)
        case .shift: Image(systemName: model.shift ? "shift.fill" : "shift").foregroundColor(color)
        case .delete: Image(systemName: "delete.left").foregroundColor(color)
        case .layer: Text(isLetters ? "123" : "ABC").font(.system(size: 15, weight: .semibold, design: .rounded)).foregroundColor(color)
        case .globe: Image(systemName: "globe").foregroundColor(color)
        case .newline: Image(systemName: "return").foregroundColor(color)
        case .space, .charm, .spacer: EmptyView()
        }
    }

    @ViewBuilder private func popup(width: CGFloat, height: CGFloat) -> some View {
        if altsOpen {
            HStack(spacing: 0) {
                ForEach(Array(altGlyphs.enumerated()), id: \.offset) { i, g in
                    Text(g)
                        .font(.system(size: 22, weight: .medium, design: .rounded))
                        .frame(width: altCell, height: 44)
                        .background(i == altIndex ? Color(hex: model.skin.accent) : Color.clear)
                        .clipShape(RoundedRectangle(cornerRadius: 8))
                }
            }
            .padding(4)
            .background(RoundedRectangle(cornerRadius: 12).fill(Color(hex: model.skin.keyFill)).shadow(radius: 3))
            .foregroundColor(Color(hex: model.skin.keyText))
            .fixedSize()
            .offset(y: -(height + 12))
        } else if pressed, case .char(let c) = spec.kind {
            Text(isLetters && model.shift ? c.uppercased() : c)
                .font(.system(size: 30, weight: .medium, design: .rounded))
                .foregroundColor(Color(hex: model.skin.keyText))
                .frame(width: width + 14, height: height + 8)
                .background(RoundedRectangle(cornerRadius: 10).fill(Color(hex: model.skin.keyFill)).shadow(radius: 2))
                .offset(y: -(height + 6))
        }
    }

    private func updateAlt(x: CGFloat, width: CGFloat) {
        let left = width / 2 - CGFloat(altGlyphs.count) * altCell / 2
        altIndex = max(0, min(altGlyphs.count - 1, Int(floor((x - left) / altCell))))
    }

    private func down() {
        guard !pressed else { return }
        pressed = true
        actions.haptic()
        switch spec.kind {
        case .delete:
            actions.delete()
            hold = Task {
                try? await Task.sleep(nanoseconds: 400_000_000)
                while !Task.isCancelled {
                    actions.delete()
                    try? await Task.sleep(nanoseconds: 70_000_000)
                }
            }
        case .char where !altGlyphs.isEmpty:
            hold = Task {
                try? await Task.sleep(nanoseconds: 350_000_000)
                if !Task.isCancelled { altIndex = 0; altsOpen = true }
            }
        default: break
        }
    }

    private func up(center: CGPoint) {
        hold?.cancel()
        hold = nil
        defer { pressed = false; altsOpen = false }
        if altsOpen {
            actions.insert(altGlyphs[altIndex])
            if isLetters { model.shift = false }
            return
        }
        fire(center: center)
    }

    private func fire(center: CGPoint) {
        switch spec.kind {
        case .char(let c):
            if let phrase = style.phrase {
                actions.insert(phrase)
            } else {
                actions.insert(isLetters && model.shift ? c.uppercased() : c)
                if isLetters { model.shift = false }
            }
        case .charm: actions.insert(style.phrase ?? "~ ")
        case .shift: model.shift.toggle()
        case .layer: model.layer = isLetters ? .numbers : .letters
        case .globe: actions.nextKeyboard?()
        case .space: actions.insert(" ")
        case .newline: actions.insert("\n")
        case .delete, .spacer: return
        }
        if let glyph = style.burst { onBurst(glyph, center) }
    }
}
