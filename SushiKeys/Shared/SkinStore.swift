import UIKit

enum SkinStore {
    static let groupID = "group.com.zhiyeeteh.sushikeys"

    static var root: URL {
        let base = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: groupID)
            ?? FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        let dir = base.appendingPathComponent("Skins", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }

    static func folder(for id: UUID) -> URL {
        root.appendingPathComponent(id.uuidString, isDirectory: true)
    }

    static func save(_ skin: Skin, images: [String: Data]) throws {
        let dir = folder(for: skin.id)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        for (name, data) in images {
            try data.write(to: dir.appendingPathComponent(name + ".jpg"))
        }
        try JSONEncoder().encode(skin).write(to: dir.appendingPathComponent("skin.json"))
    }

    static func loadAll() -> [Skin] {
        let dirs = (try? FileManager.default.contentsOfDirectory(at: root, includingPropertiesForKeys: nil)) ?? []
        return dirs
            .compactMap { try? Data(contentsOf: $0.appendingPathComponent("skin.json")) }
            .compactMap { try? JSONDecoder().decode(Skin.self, from: $0) }
            .sorted { $0.name < $1.name }
    }

    static func delete(_ id: UUID) {
        try? FileManager.default.removeItem(at: folder(for: id))
        if activeID == id { activeID = nil }
    }

    static var activeID: UUID? {
        get {
            let text = try? String(contentsOf: root.appendingPathComponent("active.txt"), encoding: .utf8)
            return text.flatMap { UUID(uuidString: $0.trimmingCharacters(in: .whitespacesAndNewlines)) }
        }
        set {
            let url = root.appendingPathComponent("active.txt")
            if let id = newValue {
                try? id.uuidString.write(to: url, atomically: true, encoding: .utf8)
            } else {
                try? FileManager.default.removeItem(at: url)
            }
        }
    }

    static func activeSkin() -> Skin {
        loadAll().first { $0.id == activeID } ?? .sushi
    }
}

final class SkinAssets {
    private let folder: URL
    private var cache: [String: UIImage] = [:]

    init(skin: Skin) { folder = SkinStore.folder(for: skin.id) }

    func image(_ name: String) -> UIImage? {
        if let hit = cache[name] { return hit }
        guard let img = UIImage(contentsOfFile: folder.appendingPathComponent(name + ".jpg").path) else { return nil }
        cache[name] = img
        return img
    }
}
