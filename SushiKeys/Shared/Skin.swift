import SwiftUI

enum Quirk: Codable, Equatable {
    case phrase(String)
    case alternates([String])
    case burst(String)
}

struct KeyStyle: Codable, Equatable {
    var fill: String?
    var text: String?
    var image: String?
    var fitImage = false
    var quirks: [Quirk] = []

    var phrase: String? {
        for case .phrase(let p) in quirks { return p }
        return nil
    }
    var alternates: [String] {
        for case .alternates(let a) in quirks { return a }
        return []
    }
    var burst: String? {
        for case .burst(let b) in quirks { return b }
        return nil
    }
}

struct Skin: Codable, Identifiable, Equatable {
    var id: UUID
    var name: String
    var background: String
    var backgroundImage: String?
    var keyFill: String
    var keyText: String
    var accent: String
    var accent2: String
    var decor: [String]
    var keys: [String: KeyStyle]

    static let sushi = Skin(
        id: UUID(uuidString: "00000000-0000-0000-0000-000000000001")!,
        name: "Sushi",
        background: "#FFE6B0",
        backgroundImage: nil,
        keyFill: "#FFFFFF",
        keyText: "#7A5A3A",
        accent: "#F6B6C8",
        accent2: "#BFE3F7",
        decor: ["🍣", "🍒", "🍓", "🍙", "🍥"],
        keys: [
            "e": KeyStyle(quirks: [.alternates(["è", "é", "ê", "ë"])]),
            "a": KeyStyle(quirks: [.alternates(["à", "á", "â", "ä"])]),
            "s": KeyStyle(fill: "#FFD9E4", quirks: [.burst("🍣")]),
            "t": KeyStyle(fill: "#D9F0DC", quirks: [.burst("🍓")]),
            "charm": KeyStyle(fill: "#FFFFFF", quirks: [.phrase("hehe~ "), .burst("🍒")]),
        ]
    )
}

extension UIColor {
    convenience init(hex: String) {
        var value: UInt64 = 0
        Scanner(string: hex.trimmingCharacters(in: CharacterSet(charactersIn: "#"))).scanHexInt64(&value)
        self.init(
            red: CGFloat((value >> 16) & 255) / 255,
            green: CGFloat((value >> 8) & 255) / 255,
            blue: CGFloat(value & 255) / 255,
            alpha: 1
        )
    }

    var hexString: String {
        var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        getRed(&r, green: &g, blue: &b, alpha: &a)
        return String(format: "#%02X%02X%02X", Int(r * 255 + 0.5), Int(g * 255 + 0.5), Int(b * 255 + 0.5))
    }
}

extension Color {
    init(hex: String) { self.init(uiColor: UIColor(hex: hex)) }
}
