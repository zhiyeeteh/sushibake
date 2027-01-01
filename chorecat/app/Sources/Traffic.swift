import Foundation

/// The cats on their way along the street. Where each one is follows from its own clock, the same way as in town.js. A clock stands still while that cat has stopped for somebody.
final class Traffic {
    struct Rules {
        struct Walker { let y: Double, k: Double, v: Double, gap: Double, off: Double, late: Bool }
        let west: Double, start: Double, end: Double, chat: Double, walkers: [Walker], skater: Walker, turn: Double, down: Double
        init(_ d: [String: Any], west: Double) {
            self.west = west
            func n(_ d: [String: Any], _ k: String) -> Double { (d[k] as? NSNumber)?.doubleValue ?? 0 }
            func walker(_ d: [String: Any]) -> Walker { Walker(y: n(d, "y"), k: n(d, "k"), v: max(1, n(d, "v")), gap: n(d, "gap"), off: n(d, "off"), late: d["late"] as? Bool ?? false) }
            let s = d["skater"] as? [String: Any] ?? [:]
            start = n(d, "start"); end = n(d, "end"); chat = n(d, "chat"); walkers = (d["walkers"] as? [[String: Any]] ?? []).map(walker); skater = walker(s); turn = n(s, "turn"); down = n(s, "down")
        }
    }
    typealias Meeting = (who: String, side: Double, asked: Double, since: Double?)
    private let rules: Rules
    /// How far each clock is behind: the two walkers, then the one on the skateboard.
    var lag = [0.0, 0, 0]
    private var last = 0.0, chat: (since: Double, side: Double)?, rested = 0.0
    var chatting: Bool { chat != nil }
    init(_ r: Rules = Catalog.shared.house.traffic) { rules = r }

    func clock(_ i: Int, _ now: Double) -> Double { (now - lag[i]).truncatingRemainder(dividingBy: 86400) }
    /// How far somebody is along the street, with the pond in the park at 0. Nothing while they are away.
    func x(_ i: Int, _ now: Double, late: Bool) -> Double? {
        let w = i < 2 ? rules.walkers[i] : rules.skater; if late && !w.late { return nil }
        let long = i < 2 ? rules.end - rules.start : rules.end - rules.turn + rules.down, all = long / w.v + w.gap, t = clock(i, now) + w.off, n = (t / all).rounded(.down), d = (t - n * all) * w.v
        guard d <= long else { return nil }; let far = n.truncatingRemainder(dividingBy: 2) == 0 ? d : long - d
        return i < 2 ? rules.start + far : rules.turn - 72 * max(0, rules.down - far) / rules.down + max(0, far - rules.down)
    }
    /// Who is at a point on the street, the nearest first.
    func hit(_ p: CGPoint, now: Double, late: Bool) -> (who: String, x: Double)? {
        for (i, who) in [(2, "skater"), (1, "walker1"), (0, "walker0")] {
            guard let at = x(i, now, late: late) else { continue }; let w = i < 2 ? rules.walkers[i] : rules.skater
            if i == 2, at < rules.turn { continue }   // still coming up the hill
            if abs(p.x - at) < 105 * w.k, p.y < w.y + 20, p.y > w.y - 235 * w.k { return (who, at) }
        }
        return nil
    }
    /// Moves the clocks on, and says what the drawing has to know: the clocks, who your cat is with, who waits for it, and whether the two walkers have stopped for a chat.
    func step(_ now: Double, with m: Meeting?, late: Bool) -> [String: Any] {
        let gap = min(1, max(0, now - last)), held = m.flatMap { Int($0.who.replacingOccurrences(of: "walker", with: "")) }; last = now
        if let held { lag[held] += gap }
        if let c = chat {
            if held != nil || now - c.since > rules.chat { chat = nil; rested = now } else { lag[0] += gap; lag[1] += gap }
        } else if held == nil, now - rested > 40, let a = x(0, now, late: late), let b = x(1, now, late: late), (160...190).contains(abs(a - b)), min(a, b) > rules.west + 80, max(a, b) < rules.end - 800 { chat = (now, b > a ? 1 : -1) }
        var s: [String: Any] = ["clocks": (0..<3).map { clock($0, now) }]
        if let c = chat { s["chat"] = ["t": now - c.since, "side": c.side]; s["fps"] = 15.0 }
        if let m { s["fps"] = 15.0; if let since = m.since { s["meet"] = ["who": m.who, "t": now - since, "side": m.side] as [String: Any] } else { s["wait"] = ["who": m.who, "t": max(0, now - m.asked), "side": m.side] as [String: Any] } }
        return s
    }
}
