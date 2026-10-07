import PhotosUI
import SwiftUI

struct ContentView: View {
    @State private var skins: [Skin] = []
    @State private var activeID: UUID?
    @State private var pick: PhotosPickerItem?
    @State private var busy = false

    var body: some View {
        NavigationStack {
            List {
                Section {
                    PhotosPicker(selection: $pick, matching: .images) {
                        Label(busy ? "Cooking up a skin..." : "Pick a picture to make a skin", systemImage: "photo.badge.plus")
                    }
                    .disabled(busy)
                }
                Section("Your skins") {
                    ForEach([Skin.sushi] + skins) { skin in
                        NavigationLink {
                            SkinDetailView(skin: skin, onChange: reload)
                        } label: {
                            HStack {
                                swatch(skin)
                                Text(skin.name)
                                Spacer()
                                if skin.id == (activeID ?? Skin.sushi.id) { Image(systemName: "checkmark.circle.fill").foregroundColor(.pink) }
                            }
                        }
                    }
                }
                Section("Turn the keyboard on") {
                    Text("1. Open Settings, then General, Keyboard, Keyboards.\n2. Tap Add New Keyboard and choose SushiKeys.\n3. In any text box, hold the globe key and pick SushiKeys.\nNo Full Access needed.")
                        .font(.callout)
                }
            }
            .navigationTitle("SushiKeys")
            .onAppear(perform: reload)
            .onChange(of: pick) { _, item in
                guard let item else { return }
                Task { await make(from: item) }
            }
        }
    }

    private func swatch(_ skin: Skin) -> some View {
        HStack(spacing: 0) {
            ForEach([skin.background, skin.accent, skin.accent2], id: \.self) { Color(hex: $0) }
        }
        .frame(width: 48, height: 24)
        .clipShape(RoundedRectangle(cornerRadius: 6))
    }

    private func reload() {
        skins = SkinStore.loadAll()
        activeID = SkinStore.activeID
    }

    private func make(from item: PhotosPickerItem) async {
        busy = true
        defer { busy = false; pick = nil }
        guard let data = try? await item.loadTransferable(type: Data.self),
              let image = UIImage(data: data),
              let generated = SkinGenerator.make(from: image, name: "Skin \(skins.count + 1)")
        else { return }
        try? SkinStore.save(generated.skin, images: generated.images)
        SkinStore.activeID = generated.skin.id
        reload()
    }
}

struct SkinDetailView: View {
    let skin: Skin
    let onChange: () -> Void
    @StateObject private var model: KeyboardModel
    @State private var text = ""
    @Environment(\.dismiss) private var dismiss

    init(skin: Skin, onChange: @escaping () -> Void) {
        self.skin = skin
        self.onChange = onChange
        _model = StateObject(wrappedValue: KeyboardModel(skin: skin))
    }

    var body: some View {
        VStack(spacing: 12) {
            Text(text.isEmpty ? "Type on the preview below..." : text)
                .frame(maxWidth: .infinity, minHeight: 80, alignment: .topLeading)
                .padding(12)
                .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 12))
                .foregroundColor(text.isEmpty ? .secondary : .primary)
            Spacer()
            HStack {
                Button("Use this skin") {
                    SkinStore.activeID = skin.id == Skin.sushi.id ? nil : skin.id
                    onChange()
                }
                .buttonStyle(.borderedProminent).tint(.pink)
                if skin.id != Skin.sushi.id {
                    Button("Delete", role: .destructive) {
                        SkinStore.delete(skin.id)
                        onChange()
                        dismiss()
                    }
                    .buttonStyle(.bordered)
                }
            }
            KeyboardView(
                model: model,
                actions: KeyboardActions(
                    insert: { text += $0 },
                    delete: { if !text.isEmpty { text.removeLast() } }
                )
            )
        }
        .padding([.horizontal, .top])
        .navigationTitle(skin.name)
        .navigationBarTitleDisplayMode(.inline)
    }
}
