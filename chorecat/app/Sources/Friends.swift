import SwiftUI

/// The neighbours as friends. Each one has a row of hearts. They fill up when you do something kind for a friend of your own, and when you give a neighbour the heart that a finished chore brings.
/// Hearts never go down, and a reminder never says that it is late.
enum Friendship {
    /// Hearts for a photo together, for visits, and for a soft toy. Six is all there are.
    static let photo = 2, visits = 4, toy = 6, full = 6
    /// What doing a reminder is worth. A finished chore brings one.
    static let kind = 2
    /// How many days there can be between one reminder and the next.
    static let gaps = [(1, "Every day"), (3, "Every 3 days"), (7, "Every week")]
    static let ideas = [
        "Send a friend a kind word", "Check in on a friend you haven't heard from lately", "Tell a friend something you like about them", "Ask a friend how their week is going",
        "Send a friend a photo that made you think of them", "Ask a friend about something they were looking forward to", "Thank a friend for something small they did", "Share a song with a friend",
        "Invite a friend for a coffee or a walk", "Call a friend just to say hello", "Reply to a friend you've been meaning to answer", "Remind a friend of something funny you did together",
        "Ask a friend if they could use a hand", "Wish a friend luck with something coming up", "Tell a friend you miss them", "Tell a friend about something good you ate",
        "Ask a friend what made them laugh lately", "Congratulate a friend on something they're proud of", "Make a plan to see a friend", "Ask a friend how they're really doing",
    ]
}
/// A reminder that one of the neighbours has for you. There is only ever one.
struct Note: Codable, Equatable { var who: String, idea: Int }
/// Something from a neighbour that you have not opened yet.
struct Gift: Codable, Equatable, Identifiable { enum Kind: String, Codable { case photo, visits, toy }; var id = UUID(); var who: String, kind: Kind }
/// Your cat as it was when a photo was taken.
struct Photo: Codable, Equatable { var look: Look, paint: Paint, outfit: String, wearing: [String], breed: String }

extension Store {
    /// Everybody who lives on the street.
    var residents: [House.Neighbour] { house.about(late: false) }
    func called(_ who: String) -> String { house.called[who] ?? who }
    func hearts(_ who: String) -> Int { save.hearts[who, default: 0] }
    /// What is next with somebody, in words.
    func ahead(_ who: String) -> String {
        let h = hearts(who); func more(_ n: Int) -> String { "\(n - h) more \(n - h == 1 ? "heart" : "hearts")" }
        return h < Friendship.photo ? "\(more(Friendship.photo)) for a photo together" : h < Friendship.visits ? "\(more(Friendship.visits)) and \(called(who)) visits you" : h < Friendship.toy ? "Visits you. \(more(Friendship.toy)) for a soft toy" : "Best friends"
    }
    /// The friend in your living room today, if there is one. They take turns, and every so often nobody comes.
    var visitor: String? {
        #if DEBUG
        if let v = UserDefaults.standard.string(forKey: "visitor") { return v }
        #endif
        return HouseView.sleepy ? nil : caller(on: HouseView.day)
    }
    func caller(on day: Int) -> String? { let f = residents.map(\.cat).filter { hearts($0) >= Friendship.visits }, i = day % (f.count + 1); return f.indices.contains(i) ? f[i] : nil }

    // Photos, which hang where the picture in a room goes, and soft toys
    func photoName(_ who: String) -> String { "Photo with \(called(who))" }
    func toyName(_ who: String) -> String { "Little \(called(who))" }
    var photoThings: [House.Thing] { residents.filter { save.photos[$0.cat] != nil }.map { .init(name: photoName($0.cat), price: 0) } }
    var littles: [String] { residents.map { toyName($0.cat) }.filter { save.plushes.contains($0) } }
    func photo(of who: String) -> [String: Any]? {
        guard let p = save.photos[who] else { return nil }; let js = p.look.js(p.paint); var cat = js
        if !p.wearing.isEmpty { var c = js as? [String: Any] ?? ["name": js]; c["extras"] = p.wearing; cat = c }
        return ["cat": cat, "fit": p.outfit, "me": p.breed, "friend": who]
    }
    func photo(named n: String?) -> [String: Any]? { residents.first { photoName($0.cat) == n }.flatMap { photo(of: $0.cat) } }
    /// Adds the photo to the drawing of a room, if one hangs there.
    func hung(_ spec: [String: Any]) -> [String: Any] { guard let p = photo(named: (spec["set"] as? [String: String])?["art"]) else { return spec }; return spec.merging(["photo": p]) { $1 } }
}

/// Six hearts, filled as far as they go. The last `new` ones pop in.
struct Hearts: View {
    var count: Int, new = 0, size: CGFloat = 18
    @State private var on = false
    @Environment(\.accessibilityReduceMotion) private var calm
    var body: some View {
        HStack(spacing: size * 0.16) { ForEach(0..<Friendship.full, id: \.self) { i in
            let fresh = i >= count - new && i < count, full = i < count && (!fresh || on || calm)
            Image(systemName: "heart.fill").font(.system(size: size)).foregroundStyle(full ? Pen.red : .white).overlay(Image(systemName: "heart").font(.system(size: size, weight: .bold)).foregroundStyle(Pen.ink))
                .scaleEffect(fresh && !on && !calm ? 0.6 : 1).animation(.spring(duration: 0.45, bounce: 0.6).delay(0.35 + Double(i - count + new) * 0.18), value: on)
        } }.onAppear { on = true }.accessibilityElement(children: .ignore).accessibilityLabel("\(count) of \(Friendship.full) hearts")
    }
}

/// Shown for a moment when somebody likes your cat better than before.
struct Warm: Equatable { let id = UUID(); var who: String, hearts: Int, new: Int }
struct WarmTag: View {
    let warm: Warm
    @Environment(Store.self) private var store
    var body: some View {
        HStack(spacing: 10) { Text(store.called(warm.who)).font(Pen.title(20, .headline)).lineLimit(1); Hearts(count: warm.hearts, new: warm.new) }
            .padding(.horizontal, 16).frame(minHeight: 42).background(.white, in: .capsule).overlay(Capsule().stroke(Pen.ink, lineWidth: Pen.line)).fixedSize()
            .accessibilityElement(children: .ignore).accessibilityLabel("\(store.called(warm.who)) has \(warm.hearts) of \(Friendship.full) hearts")
    }
}

/// One of the neighbours, from the front.
struct NeighbourPicture: View {
    let who: String
    var face = "Bored"
    @Environment(Store.self) private var store
    var body: some View { InkStill(spec: ["kind": "local", "name": who, "me": store.breed, "face": face, "t": 1.0], box: CGRect(x: -160, y: -278, width: 300, height: 300)).accessibilityHidden(true) }
}

/// The reminder in the list. The circle ticks it off; the arrows give another idea.
struct NoteRow: View {
    let note: Note
    var done: () -> Void
    @Environment(Store.self) private var store
    var body: some View {
        let idea = Friendship.ideas[note.idea % Friendship.ideas.count]
        HStack(spacing: 0) {
            NeighbourPicture(who: note.who).frame(width: 54, height: 54).padding(.trailing, 10)
            VStack(alignment: .leading, spacing: 1) { Text(idea).font(.body.weight(.semibold)).fixedSize(horizontal: false, vertical: true); Text("A reminder from \(store.called(note.who))").font(.subheadline).foregroundStyle(Pen.ink.opacity(0.7)) }.accessibilityElement(children: .combine)
            Spacer(minLength: 0)
            Button { withAnimation(.snappy) { store.anotherIdea() }; Buzz.hit(.light) } label: { Image(systemName: "arrow.triangle.2.circlepath").font(.body.weight(.bold)).frame(width: 44, height: 54).contentShape(.rect) }.accessibilityLabel("Another idea")
            Button(action: done) { ZStack { Circle().fill(.white); Circle().stroke(Pen.ink, lineWidth: Pen.line); Image(systemName: "heart.fill").font(.system(size: 13)).foregroundStyle(Pen.red) }.frame(width: 30, height: 30).frame(width: 50, height: 54).contentShape(.rect) }.accessibilityLabel("I did it")
        }
        .buttonStyle(.plain).padding(.leading, 10).padding(.trailing, 2).padding(.vertical, 8).background(Color(red: 1, green: 0.9, blue: 0.92), in: .rect(cornerRadius: 14)).overlay(RoundedRectangle(cornerRadius: 14).stroke(Pen.ink, lineWidth: Pen.line))
    }
}

/// One way to say hello, shown by your own cat. The one that is picked moves.
struct HelloCard: View {
    let name: String, on: Bool
    var pick: () -> Void
    @Environment(Store.self) private var store
    @Environment(\.accessibilityReduceMotion) private var calm
    private static let box = CGRect(x: -156, y: -286, width: 350, height: 300)
    var body: some View {
        let js = store.catJS, fit = store.save.outfit, name = name, spec: (Double) -> [String: Any] = { ["kind": "life", "name": name, "cat": js, "fit": fit, "t": $0] }
        Button(action: pick) {
            VStack(spacing: 4) {
                Group { if on && !calm { InkLive(box: Self.box) { t in spec(min(t.truncatingRemainder(dividingBy: 3.4), 2.39)) } } else { InkStill(spec: spec(1.12), box: Self.box) } }.aspectRatio(Self.box.width / Self.box.height, contentMode: .fit).accessibilityHidden(true)
                Text(name).font(.subheadline.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.7)
            }.padding(8).frame(maxWidth: .infinity).background(on ? Pen.yellow : .white, in: .rect(cornerRadius: 14)).overlay(RoundedRectangle(cornerRadius: 14).stroke(Pen.ink, lineWidth: on ? Pen.line : 0)).contentShape(.rect)
        }.buttonStyle(.plain).accessibilityLabel(name).accessibilityAddTraits(on ? .isSelected : [])
    }
}

/// Everybody on the street, and how well they know your cat.
struct FriendsView: View {
    var go: (String) -> Void
    var close: () -> Void
    @Environment(Store.self) private var store
    @State private var messaging = false
    var body: some View {
        VStack(spacing: 0) {
            HStack { Text("Friends").font(Pen.title(34, .largeTitle)); Spacer(); Button("Done", action: close).buttonStyle(InkButton(fill: .white)) }.padding(.horizontal, 16).padding(.top, 12).padding(.bottom, 8)
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    Text("Your neighbours remind you to be kind to the friends you have. Each time you are, one of them likes \(store.catName) more.").font(.body)
                    Text(store.save.purse > 0 ? "You have \(store.save.purse) \(store.save.purse == 1 ? "heart" : "hearts") to give, from your chores. Visit a neighbour to give one." : "The first thing you finish each day also brings a heart to give. Visit a neighbour to give it.").font(.body)
                    Text("Remind me").font(Pen.title(22, .headline)).padding(.top, 4)
                    Picker("Remind me", selection: Binding { store.save.every } set: { store.remind(every: $0) }) { ForEach(Friendship.gaps, id: \.0) { Text($0.1).tag($0.0) } }.pickerStyle(.segmented)
                    if store.save.note == nil, let d = store.nextNote.flatMap(Store.date) { Text("The next reminder comes on \(d.formatted(.dateTime.weekday(.wide).day().month(.wide))).").font(.subheadline).foregroundStyle(Pen.ink.opacity(0.7)) }
                    Button { messaging = true } label: { Label(store.save.friendMessage ? "Phone messages" : "Get these on your phone", systemImage: "bell").font(.body.weight(.semibold)).frame(minHeight: 44).contentShape(.rect) }.buttonStyle(.plain)
                    Text("Say hello with").font(Pen.title(22, .headline)).padding(.top, 4)
                    HStack(spacing: 10) { ForEach(store.house.hellos, id: \.self) { n in HelloCard(name: n, on: store.save.hello == n) { store.sayHello(with: n); Buzz.hit(.light) } } }
                    ForEach(store.residents, id: \.cat) { f in
                        let home = store.visitor == f.cat
                        Button { go(f.cat) } label: {
                            HStack(spacing: 12) {
                                NeighbourPicture(who: f.cat, face: store.hearts(f.cat) >= Friendship.visits ? "Happy" : "Bored").frame(width: 76, height: 76)
                                VStack(alignment: .leading, spacing: 4) {
                                    HStack(alignment: .firstTextBaseline) { Text(store.called(f.cat)).font(Pen.title(22, .headline)); Spacer(minLength: 4); Text(home ? "At your house" : f.place).font(.footnote.weight(.medium)).foregroundStyle(Pen.ink.opacity(0.7)) }.lineLimit(1)
                                    Hearts(count: store.hearts(f.cat)); Text(store.ahead(f.cat)).font(.subheadline).foregroundStyle(Pen.ink.opacity(0.7)).multilineTextAlignment(.leading)
                                }
                            }.padding(12).background(.white, in: .rect(cornerRadius: 14)).contentShape(.rect).accessibilityElement(children: .combine)
                        }.buttonStyle(.plain).accessibilityHint("Takes \(store.catName) there")
                    }
                }.padding(.horizontal, 16).padding(.bottom, 24)
            }
        }.foregroundStyle(Pen.ink).background(Pen.paper.ignoresSafeArea()).sheet(isPresented: $messaging) { MessagesView() }
    }
}

/// A present from a neighbour. Tap the box and the lid flies off.
struct GiftView: View {
    let gift: Gift
    var close: () -> Void
    @Environment(Store.self) private var store
    @Environment(\.accessibilityReduceMotion) private var calm
    @State private var open = false
    @State private var shown = false
    @State private var nudge = false
    private static let box = CGRect(x: -84, y: -150, width: 168, height: 162)
    private var name: String { store.called(gift.who) }
    private var boxed: Bool { gift.kind != .visits }
    var body: some View {
        VStack(spacing: 0) {
            Text(!boxed ? "\(name) wants to visit" : shown ? (gift.kind == .photo ? store.photoName(gift.who) : store.toyName(gift.who)) : "A present from \(name)").font(Pen.title(34, .largeTitle)).multilineTextAlignment(.center).minimumScaleFactor(0.6).padding(.top, 36).padding(.horizontal, 20)
            Spacer(minLength: 10)
            ZStack {
                if !boxed { NeighbourPicture(who: gift.who, face: "Happy").frame(width: 260, height: 260) }
                else {
                    if shown { prize.transition(.scale(scale: 0.2, anchor: .bottom).combined(with: .opacity)) }
                    Button(action: unwrap) { ZStack {
                        InkStill(spec: ["kind": "gift", "part": "body"], box: Self.box)
                        InkStill(spec: ["kind": "gift", "part": "lid"], box: Self.box).rotationEffect(.degrees(open ? 38 : 0)).offset(x: open ? 120 : 0, y: open ? -260 : 0).opacity(open ? 0 : 1)
                    }.frame(width: 250).rotationEffect(.degrees(nudge && !open ? 2.5 : 0), anchor: .bottom).contentShape(.rect) }.buttonStyle(.plain).disabled(open).scaleEffect(shown ? 0.4 : 1, anchor: .bottom).opacity(shown ? 0 : 1).accessibilityLabel("Open the present").accessibilityHidden(shown)
                }
            }.frame(height: 320)
            Text(words).font(.body).multilineTextAlignment(.center).padding(.horizontal, 30).padding(.top, 18).frame(minHeight: 76, alignment: .top)
            Spacer(minLength: 10)
            VStack(spacing: 10) {
                if !boxed { Button("Come over any time") { finish() }.buttonStyle(InkButton(wide: true)) }
                else if !shown { Button("Open it", action: unwrap).buttonStyle(InkButton(wide: true)).disabled(open) }
                else {
                    Button(gift.kind == .photo ? "Hang it in the living room" : "Sleep with it tonight") { if gift.kind == .photo { store.hang(gift.who) } else { store.cuddle(store.toyName(gift.who)) }; finish() }.buttonStyle(InkButton(wide: true))
                    Button("Put it away for now") { finish() }.buttonStyle(InkButton(fill: .white, wide: true))
                }
            }.padding(16)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity).foregroundStyle(Pen.ink).background(Pen.paper.ignoresSafeArea())
        .onAppear { if boxed && !calm { withAnimation(.easeInOut(duration: 0.14).repeatForever(autoreverses: true)) { nudge = true } } }
    }
    @ViewBuilder private var prize: some View {
        if gift.kind == .photo, let p = store.photo(of: gift.who) { InkStill(spec: ["kind": "photo", "photo": p], box: CGRect(x: -254, y: -392, width: 136, height: 138)).frame(width: 290) }
        else { InkStill(spec: ["kind": "plush", "name": store.toyName(gift.who)], box: CGRect(x: -72, y: -110, width: 144, height: 120)).frame(width: 290) }
    }
    private var words: String {
        if !boxed { return "Some days \(name) will be on the seat in your living room. Tap to go and say hello." }
        guard shown else { return "\(name) likes \(store.catName) a lot." }
        return gift.kind == .photo ? "It can hang in any room but the attic. Look under Wall when you decorate." : "\(store.catName) can hug it in bed. Look under Soft toys when you decorate the bedroom."
    }
    private func unwrap() {
        guard !open else { return }; store.opened(gift); Buzz.hit(.heavy); withAnimation(calm ? nil : .easeOut(duration: 0.45)) { open = true }
        Task { try? await Task.sleep(for: .seconds(calm ? 0 : 0.28)); Buzz.done(); withAnimation(.spring(duration: 0.55, bounce: 0.45)) { shown = true } }
    }
    private func finish() { store.opened(gift); Buzz.hit(.light); close() }
}
