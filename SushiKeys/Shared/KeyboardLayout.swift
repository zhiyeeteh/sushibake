import CoreGraphics

enum Layer { case letters, numbers }

enum KeyKind: Equatable {
    case char(String)
    case shift, delete, layer, globe, space, newline, charm, spacer
}

struct KeySpec {
    let id: String
    let kind: KeyKind
    let weight: CGFloat
}

enum KeyboardLayout {
    private static func chars(_ s: String) -> [KeySpec] {
        s.map { KeySpec(id: String($0), kind: .char(String($0)), weight: 1) }
    }

    static func rows(_ layer: Layer, hasGlobe: Bool) -> [[KeySpec]] {
        switch layer {
        case .letters:
            return [
                chars("qwertyuiop"),
                [KeySpec(id: "sp0", kind: .spacer, weight: 0.5)] + chars("asdfghjkl") + [KeySpec(id: "sp1", kind: .spacer, weight: 0.5)],
                [KeySpec(id: "shift", kind: .shift, weight: 1.5)] + chars("zxcvbnm") + [KeySpec(id: "delete", kind: .delete, weight: 1.5)],
                bottom(toggle: "123", hasGlobe: hasGlobe, charm: true),
            ]
        case .numbers:
            return [
                chars("1234567890"),
                chars("-/:;()$&@\""),
                [KeySpec(id: "sp0", kind: .spacer, weight: 1.5)] + chars(".,?!'") + [KeySpec(id: "delete", kind: .delete, weight: 1.5)],
                bottom(toggle: "ABC", hasGlobe: hasGlobe, charm: false),
            ]
        }
    }

    private static func bottom(toggle: String, hasGlobe: Bool, charm: Bool) -> [KeySpec] {
        var row = [KeySpec(id: "layer", kind: .layer, weight: 1.4)]
        if hasGlobe { row.append(KeySpec(id: "globe", kind: .globe, weight: 1)) }
        if charm { row.append(KeySpec(id: "charm", kind: .charm, weight: 1)) }
        row.append(KeySpec(id: "space", kind: .space, weight: 4))
        row.append(KeySpec(id: "newline", kind: .newline, weight: 1.8))
        return row
    }
}
