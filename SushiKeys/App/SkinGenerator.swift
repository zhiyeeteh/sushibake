import UIKit
import Vision

struct GeneratedSkin {
    var skin: Skin
    var images: [String: Data]
}

private struct SplitMix64: RandomNumberGenerator {
    var state: UInt64
    mutating func next() -> UInt64 {
        state &+= 0x9E3779B97F4A7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58476D1CE4E5B9
        z = (z ^ (z >> 27)) &* 0x94D049BB133111EB
        return z ^ (z >> 31)
    }
}

enum SkinGenerator {
    private static let burstGlyphs = ["✨", "♡", "🍓", "🌸", "⭐️", "🍣", "🫧"]
    private static let phrases = ["hehe~ ", "uwu ", "mochi! ", "yay~ ", "☆ "]
    private static let accents: [String: [String]] = [
        "e": ["è", "é", "ê", "ë"], "a": ["à", "á", "â", "ä"], "i": ["ì", "í", "î", "ï"],
        "o": ["ò", "ó", "ô", "ö"], "u": ["ù", "ú", "û", "ü"], "c": ["ç"], "n": ["ñ"], "s": ["ß"],
    ]

    static func make(from source: UIImage, name: String) -> GeneratedSkin? {
        guard let cg = flattened(source, maxSide: 800).cgImage else { return nil }
        let (hue1, hue2, seed) = palette(from: cg)
        let subject = squareCrop(of: cg, around: subjectRect(in: cg))

        var images: [String: Data] = [:]
        images["bg"] = jpeg(UIImage(cgImage: cg), maxSide: 640)
        images["main"] = jpeg(UIImage(cgImage: subject), maxSide: 256)
        let side = CGFloat(subject.width) * 0.55
        let span = CGFloat(subject.width) - side
        let corners = [CGPoint(x: 0, y: 0), CGPoint(x: span, y: 0), CGPoint(x: 0, y: span), CGPoint(x: span, y: span)]
        for (i, c) in corners.enumerated() {
            if let tile = subject.cropping(to: CGRect(x: c.x, y: c.y, width: side, height: side)) {
                images["tile\(i)"] = jpeg(UIImage(cgImage: tile), maxSide: 128)
            }
        }

        var rng = SplitMix64(state: seed)
        var keys: [String: KeyStyle] = [:]
        for (letter, alts) in accents { keys[letter] = KeyStyle(quirks: [.alternates(alts)]) }

        let letters = Array("qwertyuiopasdfghjklzxcvbnm").map(String.init).shuffled(using: &rng)
        for (i, letter) in letters.prefix(4).enumerated() {
            keys[letter, default: KeyStyle()].image = "tile\(i)"
        }
        for letter in letters.dropFirst(4).prefix(3) {
            let glyph = burstGlyphs.randomElement(using: &rng)!
            keys[letter, default: KeyStyle()].quirks.append(.burst(glyph))
        }
        keys["space"] = KeyStyle(image: "main", fitImage: true)
        keys["charm"] = KeyStyle(
            image: "main", fitImage: true,
            quirks: [.phrase(phrases.randomElement(using: &rng)!), .burst(burstGlyphs.randomElement(using: &rng)!)]
        )

        let skin = Skin(
            id: UUID(), name: name,
            background: UIColor(hue: hue1, saturation: 0.22, brightness: 1, alpha: 1).hexString,
            backgroundImage: "bg",
            keyFill: UIColor(hue: hue1, saturation: 0.05, brightness: 1, alpha: 1).hexString,
            keyText: UIColor(hue: hue1, saturation: 0.65, brightness: 0.38, alpha: 1).hexString,
            accent: UIColor(hue: hue1, saturation: 0.5, brightness: 0.98, alpha: 1).hexString,
            accent2: UIColor(hue: hue2, saturation: 0.4, brightness: 0.98, alpha: 1).hexString,
            decor: ["tile0", "tile1", "main", "tile2", "tile3"],
            keys: keys
        )
        return GeneratedSkin(skin: skin, images: images)
    }

    private static func flattened(_ image: UIImage, maxSide: CGFloat) -> UIImage {
        let scale = min(1, maxSide / max(image.size.width, image.size.height))
        let size = CGSize(width: image.size.width * scale, height: image.size.height * scale)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        return UIGraphicsImageRenderer(size: size, format: format).image { _ in image.draw(in: CGRect(origin: .zero, size: size)) }
    }

    private static func jpeg(_ image: UIImage, maxSide: CGFloat) -> Data? {
        flattened(image, maxSide: maxSide).jpegData(compressionQuality: 0.8)
    }

    private static func palette(from cg: CGImage) -> (hue1: CGFloat, hue2: CGFloat, seed: UInt64) {
        let n = 48
        var px = [UInt8](repeating: 0, count: n * n * 4)
        let ctx = CGContext(data: &px, width: n, height: n, bitsPerComponent: 8, bytesPerRow: n * 4,
                            space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
        ctx.draw(cg, in: CGRect(x: 0, y: 0, width: n, height: n))

        var weight = [CGFloat](repeating: 0, count: 12)
        var hueSum = [CGFloat](repeating: 0, count: 12)
        for i in stride(from: 0, to: px.count, by: 4) {
            var h: CGFloat = 0, s: CGFloat = 0, v: CGFloat = 0, a: CGFloat = 0
            UIColor(red: CGFloat(px[i]) / 255, green: CGFloat(px[i + 1]) / 255, blue: CGFloat(px[i + 2]) / 255, alpha: 1)
                .getHue(&h, saturation: &s, brightness: &v, alpha: &a)
            guard s > 0.15, v > 0.2 else { continue }
            let bin = min(11, Int(h * 12))
            weight[bin] += s * (0.3 + v)
            hueSum[bin] += h * s * (0.3 + v)
        }
        let seed = px.reduce(UInt64(1469598103934665603)) { ($0 ^ UInt64($1)) &* 1099511628211 }
        guard let best = weight.indices.max(by: { weight[$0] < weight[$1] }), weight[best] > 0 else {
            return (0.95, 0.55, seed)
        }
        let second = weight.indices
            .filter { min(abs($0 - best), 12 - abs($0 - best)) >= 2 }
            .max(by: { weight[$0] < weight[$1] })
        let hue1 = hueSum[best] / weight[best]
        let hue2 = second.flatMap { weight[$0] > 0 ? hueSum[$0] / weight[$0] : nil } ?? fmod(hue1 + 0.5, 1)
        return (hue1, hue2, seed)
    }

    private static func subjectRect(in cg: CGImage) -> CGRect {
        let w = CGFloat(cg.width), h = CGFloat(cg.height)
        let request = VNGenerateAttentionBasedSaliencyImageRequest()
        try? VNImageRequestHandler(cgImage: cg).perform([request])
        guard let box = request.results?.first?.salientObjects?.first?.boundingBox else {
            return CGRect(x: w / 4, y: h / 4, width: w / 2, height: h / 2)
        }
        return CGRect(x: box.minX * w, y: (1 - box.maxY) * h, width: box.width * w, height: box.height * h)
    }

    private static func squareCrop(of cg: CGImage, around rect: CGRect) -> CGImage {
        let w = CGFloat(cg.width), h = CGFloat(cg.height)
        let side = min(min(w, h), max(rect.width, rect.height) * 1.15)
        let x = max(0, min(w - side, rect.midX - side / 2))
        let y = max(0, min(h - side, rect.midY - side / 2))
        return cg.cropping(to: CGRect(x: x, y: y, width: side, height: side)) ?? cg
    }
}
