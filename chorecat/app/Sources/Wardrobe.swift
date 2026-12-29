import SwiftUI

/// Dress the cat, swap cats, or mix your own from the colours and patterns you have found.
struct WardrobeView: View {
    var close: () -> Void
    @Environment(Store.self) private var store
    enum Tab: String, CaseIterable { case clothes = "Clothes", extras = "Extras", costumes = "Costumes", cats = "Cats", own = "My own" }
    @State private var tab = Tab.clothes
    @State private var aim: [Double]?
    @State private var naming = false
    @State private var name = ""
    private var c: Catalog { .shared }

    var body: some View {
        VStack(spacing: 0) {
            ZStack(alignment: .topTrailing) {
                GeometryReader { g in
                    let look = aim, cat = store.catJS, fit = store.save.outfit
                    InkLive(box: CGRect(x: -206, y: -352, width: 412, height: 372), fps: 18) { t in var s: [String: Any] = ["kind": "stand", "t": t, "cat": cat, "fit": fit]; if let look { s["aim"] = look }; return s }
                        .aspectRatio(412 / 372, contentMode: .fit).frame(maxWidth: .infinity, maxHeight: .infinity).contentShape(.rect)
                        .gesture(DragGesture(minimumDistance: 0).onChanged { v in func k(_ x: Double) -> Double { max(-1, min(1, x)) }; aim = [k((v.location.x - g.size.width / 2) / 130), k((g.size.height * 0.6 - v.location.y) / 110)] }.onEnded { _ in aim = nil })
                }
                .accessibilityElement().accessibilityLabel("\(store.catName) wearing \(([store.save.outfit].filter { $0 != "None" } + store.save.wearing).formatted().isEmpty ? "nothing" : ([store.save.outfit].filter { $0 != "None" } + store.save.wearing).formatted())")
                HStack(alignment: .top) {
                    Button { name = store.save.name; naming = true } label: { HStack(spacing: 6) { Text(store.catName).lineLimit(1); Image(systemName: "pencil").font(.body.weight(.black)) } }.buttonStyle(InkButton(fill: .white)).accessibilityLabel("Name: \(store.catName). Change it")
                    Spacer(minLength: 8)
                    Button("Done", action: close).buttonStyle(InkButton(fill: .white))
                }.padding(16)
            }
            .frame(height: 300).background(Pen.blue.opacity(0.35).background(.white).ignoresSafeArea())
            Rectangle().fill(Pen.ink).frame(height: Pen.line)
            Picker("Show", selection: $tab) { ForEach(Tab.allCases, id: \.self) { Text($0.rawValue) } }.pickerStyle(.segmented).padding(16)
            ScrollView {
                switch tab {
                case .clothes: grid(["None"] + c.clothes, owned: store.save.outfits.union(["None"]), chosen: store.save.outfit) { store.wear($0) } spec: { ("stand", store.catJS, $0) }
                case .extras: extras
                case .costumes: grid(c.costumes, owned: store.save.outfits, chosen: store.save.outfit) { store.wear($0) } spec: { ("stand", store.catJS, $0) }
                case .cats: grid(c.everyday + c.colourful, owned: store.save.cats, chosen: store.breed) { store.choose(.named($0)) } spec: { ("stand", $0, "None") }
                case .own: own
                }
            }
        }
        .background(Pen.paper.ignoresSafeArea()).foregroundStyle(Pen.ink)
        .alert("Name your cat", isPresented: $naming) { TextField(store.breed, text: $name).textInputAutocapitalization(.words); Button("Save") { store.call(name); Buzz.hit(.light) }; Button("Cancel", role: .cancel) {} } message: { Text("It shows above your cat when it's outside.") }
    }

    /// Accessories go on top of any outfit, and only your cat has them. Tapping one that is on takes it off.
    private var extras: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Only your cat can wear these. They go with any outfit.").font(.subheadline.weight(.medium))
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 3), spacing: 10) {
                ForEach(c.extras.sorted { store.save.extras.contains($0) && !store.save.extras.contains($1) }, id: \.self) { n in
                    let has = store.save.extras.contains(n), on = store.save.wearing.contains(n)
                    Button { store.toggle(n); Buzz.hit(.light) } label: {
                        VStack(spacing: 0) {
                            InkStill(spec: ["kind": "stand", "t": 1.0, "cat": store.dressed(in: [n]), "fit": "None", "aim": [0.2, 0.0]], box: Box.portrait("None")).colorMultiply(has ? .white : .black).opacity(has ? 1 : 0.16)
                            Text(has ? n : "Not found yet").font(.footnote.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.7).padding(.bottom, 8)
                        }
                        .padding(.horizontal, 4).background(.white, in: .rect(cornerRadius: 14)).overlay(RoundedRectangle(cornerRadius: 14).stroke(Pen.ink, lineWidth: on ? Pen.chosen : 0))
                    }
                    .buttonStyle(.plain).disabled(!has).accessibilityAddTraits(on ? .isSelected : [])
                }
            }
        }
        .padding(.horizontal, 16).padding(.bottom, 24)
    }

    private func grid(_ names: [String], owned: Set<String>, chosen: String, pick: @escaping (String) -> Void, spec: @escaping (String) -> (String, Any, String)) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("\(names.filter { owned.contains($0) && $0 != "None" }.count) of \(names.filter { $0 != "None" }.count) found").font(.subheadline.weight(.medium))
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 3), spacing: 10) {
                ForEach(names.sorted { owned.contains($0) && !owned.contains($1) }, id: \.self) { n in
                    let has = owned.contains(n), s = spec(n)
                    Button { pick(n); Buzz.hit(.light) } label: {
                        VStack(spacing: 0) {
                            InkStill(spec: ["kind": s.0, "t": 1.0, "cat": s.1, "fit": s.2, "aim": [0.2, 0.0]], box: Box.portrait(s.2)).colorMultiply(has ? .white : .black).opacity(has ? 1 : 0.16)
                            Text(has ? (n == "None" ? "Nothing" : n) : "Not found yet").font(.footnote.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.7).padding(.bottom, 8)
                        }
                        .padding(.horizontal, 4).background(.white, in: .rect(cornerRadius: 14)).overlay(RoundedRectangle(cornerRadius: 14).stroke(Pen.ink, lineWidth: chosen == n ? Pen.chosen : 0))
                    }
                    .buttonStyle(.plain).disabled(!has).accessibilityAddTraits(chosen == n ? .isSelected : [])
                }
            }
        }
        .padding(.horizontal, 16).padding(.bottom, 24)
    }

    // MARK: Make your own
    private var own: some View {
        VStack(alignment: .leading, spacing: 18) {
            Text("Patterns").font(Pen.title(22, .headline))
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) { ForEach(c.patterns.filter { store.save.patterns.contains($0) }, id: \.self) { p in
                    let on = store.save.paint.pattern == p
                    Button(p) { edit { $0.pattern = p } }.font(.body.weight(.semibold)).padding(.horizontal, 16).frame(height: 44).background(on ? Pen.ink : .white, in: .capsule).foregroundStyle(on ? .white : Pen.ink).buttonStyle(.plain)
                } }.padding(.horizontal, 16)
            }.padding(.horizontal, -16)
            swatches("Fur", \.fur)
            if store.save.paint.pattern != "Plain" { swatches("Pattern colour 1", \.a); swatches("Pattern colour 2", \.b) }
            swatches("Eyes", \.eye)
            Text("Find more colours and patterns in packs. You have \(store.save.hues.count) of \(c.hueOrder.count) colours and \(store.save.patterns.count) of \(c.patterns.count) patterns.").font(.subheadline)
        }
        .padding(.horizontal, 16).padding(.bottom, 24).onAppear { if store.save.look != .mine { store.choose(.mine) } }
    }
    private func edit(_ f: (inout Paint) -> Void) { var p = store.save.paint; f(&p); store.paint(p); Buzz.hit(.light) }
    private func swatches(_ title: String, _ key: WritableKeyPath<Paint, String>) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title).font(.body.weight(.semibold))
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 46), spacing: 0)], alignment: .leading, spacing: 0) {
                ForEach(c.hueOrder.filter { store.save.hues.contains($0) }, id: \.self) { n in
                    let on = store.save.paint[keyPath: key] == n
                    Button { edit { $0[keyPath: key] = n } } label: { Circle().fill(Color(hex: c.hues[n] ?? "#fff")).overlay(Circle().stroke(Pen.ink, lineWidth: Pen.line)).padding(7).overlay(Circle().stroke(Pen.ink, lineWidth: on ? Pen.chosen : 0).padding(2)).frame(width: 46, height: 46) }
                        .buttonStyle(.plain).accessibilityLabel("\(title): \(n)").accessibilityAddTraits(on ? .isSelected : [])
                }
            }
        }
    }
}
extension Color {
    init(hex: String) { let v = UInt32(hex.dropFirst(), radix: 16) ?? 0xFFFFFF; self.init(red: Double(v >> 16 & 255) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255) }
}
