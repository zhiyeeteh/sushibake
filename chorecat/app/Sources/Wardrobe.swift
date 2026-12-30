import SwiftUI

/// Dress the cat one piece at a time, swap cats, or mix your own from the colours and patterns you have found.
struct WardrobeView: View {
    var close: () -> Void
    @Environment(Store.self) private var store
    enum Tab: String, CaseIterable { case clothes = "Clothes", extras = "Extras", cats = "Cats", own = "My own" }
    @State private var tab = Tab.clothes
    @State private var part = "Hat"
    private static let whole = "Outfits"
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
                .accessibilityElement().accessibilityLabel("\(store.catName) wearing \((store.on + store.save.wearing).isEmpty ? "nothing" : (store.on + store.save.wearing).formatted())")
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
                case .clothes: clothes
                case .extras: extras
                case .cats: cats
                case .own: own
                }
            }
        }
        .background(Pen.paper.ignoresSafeArea()).foregroundStyle(Pen.ink)
        .alert("Name your cat", isPresented: $naming) { TextField(store.breed, text: $name).textInputAutocapitalization(.words); Button("Save") { store.call(name); Buzz.hit(.light) }; Button("Cancel", role: .cancel) {} } message: { Text("It shows above your cat when it's outside.") }
    }

    /// Accessories go on top of any outfit, and only your cat has them. Tapping one that is on takes it off.
    private var extras: some View {
        tiles("Only your cat can wear these. They go with any outfit.") {
            ForEach(c.extras.sorted { store.save.extras.contains($0) && !store.save.extras.contains($1) }, id: \.self) { n in
                tile(n, spec: Self.stand(store.dressed(in: [n]), "None"), box: Box.portrait("None"), has: store.save.extras.contains(n), on: store.save.wearing.contains(n)) { store.toggle(n) }
            }
        }
        .padding(.horizontal, 16).padding(.bottom, 24)
    }
    private var cats: some View {
        let all = c.everyday + c.colourful
        return tiles("\(all.filter(store.save.cats.contains).count) of \(all.count) found") {
            ForEach(all.sorted { store.save.cats.contains($0) && !store.save.cats.contains($1) }, id: \.self) { n in tile(n, spec: Self.stand(n, "None"), box: Box.portrait("None"), has: store.save.cats.contains(n), on: store.breed == n) { store.choose(.named(n)) } }
        }
        .padding(.horizontal, 16).padding(.bottom, 24)
    }

    // MARK: Clothes
    /// One piece for each part of the cat, in any mix. Outfits puts a whole one on at once, when all of its pieces are found.
    private var clothes: some View {
        VStack(alignment: .leading, spacing: 12) {
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 6) { ForEach(c.slots + [Self.whole], id: \.self) { s in
                    let on = part == s
                    Button(["Hat": "Hats", "Top": "Tops"][s] ?? s) { part = s; Buzz.hit(.light) }.font(.subheadline.weight(.semibold)).padding(.horizontal, 10).frame(height: 44).background(on ? Pen.ink : .white, in: .capsule).foregroundStyle(on ? .white : Pen.ink).buttonStyle(.plain).accessibilityAddTraits(on ? .isSelected : [])
                } }.padding(.horizontal, 16)
            }.padding(.horizontal, -16)
            Group { if part == Self.whole { outfits } else { pieces } }.id(part)
        }
        .padding(.horizontal, 16).padding(.bottom, 24)
    }
    private var pieces: some View {
        let all = c.wardrobe[part] ?? [], on = store.on.first { c.slot[$0] == part }
        return tiles("\(all.filter(store.save.pieces.contains).count) of \(all.count) found") {
            tile("Nothing", spec: Self.stand(store.catJS, "None"), box: Box.piece(all.first ?? ""), has: true, on: on == nil) { store.bare(part) }
            ForEach(all.sorted { store.save.pieces.contains($0) && !store.save.pieces.contains($1) }, id: \.self) { n in tile(n, spec: Self.stand(store.catJS, "+" + n), box: store.save.pieces.contains(n) ? Box.piece(n) : Box.portrait("+" + n), has: store.save.pieces.contains(n), on: on == n) { store.wear(n) } }
        }
    }
    private var outfits: some View {
        func found(_ s: Catalog.Outfit) -> Int { s.pieces.filter(store.save.pieces.contains).count }
        let whole = c.sets.filter { found($0) == $0.pieces.count }, rest = c.sets.filter { found($0) < $0.pieces.count }.sorted { found($0) > found($1) }
        return tiles("\(whole.count) of \(c.sets.count) complete") {
            tile("Nothing", spec: Self.stand(store.catJS, "None"), box: Box.portrait("None"), has: true, on: store.on.isEmpty) { store.dress([]) }
            ForEach(whole + rest, id: \.name) { s in tile(s.name, spec: Self.stand(store.catJS, s.name), box: Box.portrait(s.name), has: found(s) == s.pieces.count, on: Set(store.on) == Set(s.pieces), missing: found(s) == 0 ? "Not found yet" : "\(found(s)) of \(s.pieces.count) found") { store.dress(s.pieces) } }
        }
    }

    // MARK: Tiles
    private static func stand(_ cat: Any, _ fit: String) -> [String: Any] { ["kind": "stand", "t": 1.0, "cat": cat, "fit": fit, "aim": [0.2, 0.0]] }
    private func tiles(_ count: String, @ViewBuilder _ t: () -> some View) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(count).font(.subheadline.weight(.medium))
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 3), spacing: 10, content: t)
        }
    }
    private func tile(_ name: String, spec: [String: Any], box: CGRect, has: Bool, on: Bool, missing: String = "Not found yet", pick: @escaping () -> Void) -> some View {
        Button { pick(); Buzz.hit(.light) } label: {
            VStack(spacing: 0) {
                InkStill(spec: spec, box: box).colorMultiply(has ? .white : .black).opacity(has ? 1 : 0.16)
                Text(has ? name : missing).font(.footnote.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.7).padding(.bottom, 8)
            }
            .padding(.horizontal, 4).background(.white, in: .rect(cornerRadius: 14)).clipShape(.rect(cornerRadius: 14)).overlay(RoundedRectangle(cornerRadius: 14).stroke(Pen.ink, lineWidth: on ? Pen.chosen : 0))
        }
        .buttonStyle(.plain).disabled(!has).accessibilityAddTraits(on ? .isSelected : [])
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
