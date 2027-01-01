import EventKit
import SwiftUI

/// The app is upright everywhere but on the street, which can be looked at with the phone on its side.
final class Turning: NSObject, UIApplicationDelegate {
    private static var mask = UIInterfaceOrientationMask.portrait
    func application(_ app: UIApplication, supportedInterfaceOrientationsFor window: UIWindow?) -> UIInterfaceOrientationMask { Self.mask }
    static func allow(sideways: Bool) {
        mask = sideways ? .allButUpsideDown : .portrait
        for scene in UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }) {
            for w in scene.windows { var v = w.rootViewController; while let c = v { c.setNeedsUpdateOfSupportedInterfaceOrientations(); v = c.presentedViewController } }
        }
    }
}

@main struct ChorecatApp: App {
    @UIApplicationDelegateAdaptor(Turning.self) private var turning
    @State private var store = Store(book: AppleReminders(), post: ApplePost(), gym: Self.gym)
    private static var gym: WorkoutBook {
        #if DEBUG
        if let p = PretendHealth(UserDefaults.standard.string(forKey: "health")) { return p }
        #endif
        return AppleHealth()
    }
    @Environment(\.scenePhase) private var phase
    var body: some Scene {
        WindowGroup {
            Group { if store.save.started { HomeView() } else { PickCatView() } }
                .modifier(SmallPhone()).environment(store).preferredColorScheme(.light).tint(Pen.ink).onChange(of: phase, initial: true) { store.refreshDay(); if phase == .active { store.post?.clear(); Task { await store.sync(); await store.syncHealth() } } }
                .onReceive(NotificationCenter.default.publisher(for: .EKEventStoreChanged).receive(on: RunLoop.main)) { _ in Task { await store.sync() } }
        }
    }
}

/// Debug only: `-small YES` lays the app out at the size of the smallest iPhone.
private struct SmallPhone: ViewModifier {
    func body(content: Content) -> some View {
        #if DEBUG
        if UserDefaults.standard.bool(forKey: "small") { content.frame(width: 375, height: 667).clipped().border(.red) } else { content }
        #else
        content
        #endif
    }
}

struct PickCatView: View {
    @Environment(Store.self) private var store
    @State private var pick = "Marmalade"
    var body: some View {
        VStack(spacing: 0) {
            Text("Pick your cat").font(Pen.title(40, .largeTitle)).padding(.top, 20)
            let p = pick
            InkLive(box: CGRect(x: -206, y: -262, width: 412, height: 282)) { t in ["kind": "action", "name": "Look around", "t": t, "cat": p] }.aspectRatio(412 / 282, contentMode: .fit).padding(.horizontal, 30)
            ScrollView {
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 3), spacing: 10) {
                    ForEach(Catalog.shared.everyday, id: \.self) { n in
                        Button { pick = n; Buzz.hit(.light) } label: {
                            VStack(spacing: 0) { InkStill(spec: ["kind": "stand", "t": 1.0, "cat": n, "fit": "None", "aim": [0.0, 0.0]], box: Box.portrait("None")); Text(n).font(.footnote.weight(.semibold)).padding(.bottom, 8) }
                                .background(.white, in: .rect(cornerRadius: 14)).overlay(RoundedRectangle(cornerRadius: 14).stroke(Pen.ink, lineWidth: pick == n ? Pen.chosen : 0))
                        }.buttonStyle(.plain).accessibilityAddTraits(pick == n ? .isSelected : [])
                    }
                }.padding(16)
            }
            Button("Take \(pick) home") { store.start(with: pick); Buzz.done() }.buttonStyle(InkButton(wide: true)).padding(16)
        }
        .foregroundStyle(Pen.ink).background(Pen.paper.ignoresSafeArea())
    }
}

struct HomeView: View {
    @Environment(Store.self) private var store
    enum Cover: Identifiable { case fight(Battle), packs, wardrobe, toybox, claw, friends, gift(Gift); var id: String { switch self { case .friends: return "friends"; case .gift(let g): return g.id.uuidString; case .fight(let b): return b.id.uuidString; case .packs: return "packs"; case .wardrobe: return "wardrobe"; case .toybox: return "toybox"; case .claw: return "claw" } } }
    @State private var cover: Cover?
    @State private var editing: Chore?
    @State private var workout = false
    @State private var linking = false
    @State private var messaging = false
    @State private var pending: Battle?
    // The house
    @State private var at = Catalog.shared.house.outdoors.count   // the living room, with the street on its left
    @State private var decorating = false
    @State private var spot = "left"
    @State private var trying: [String: String] = [:]
    @State private var messes: Set<String> = []
    @State private var poof: HouseView.Poof?
    @State private var meal: HouseView.Meal?
    @State private var full = false    // the list is put away
    @State private var whole = false   // looking at the house from outside
    /// The shop the cat is in, what is picked on its menu, and what has just been bought.
    @State private var shop: House.Shop?
    @State private var picked = ""
    @State private var bought: ShopView.Bought?
    /// The neighbour the cat is sent to, and the one that has just come to like it better.
    @State private var callOn: String?
    @State private var warm: Warm?
    @State private var holding = false   // true from ticking a chore until its mess has gone

    var body: some View {
        GeometryReader { outer in
            let screen = outer.size.height + outer.safeAreaInsets.top + outer.safeAreaInsets.bottom, low = outer.safeAreaInsets.bottom, side = outer.size.width > outer.size.height, wide = side && outside && shop == nil, tall = full || side ? screen : min(460, (screen - low) * 0.53)
            VStack(spacing: 0) {
                HouseView(at: $at, top: outer.safeAreaInsets.top, trying: decorating ? trying : [:], messes: messes, poof: poof, decorating: decorating && !outside, full: full, foot: max(low, 16) + 60, wide: wide, meal: meal, shop: $shop, bought: $bought, callOn: $callOn, warm: $warm, pick: { picked = $0; if full { show(list: true) } }, zoomOut: { whole = true }) { touch($0) }.frame(height: tall)
                    .overlay(alignment: .bottom) { if !full && !side { Rectangle().fill(Pen.ink).frame(height: Pen.line) } }
                    .overlay(alignment: .bottom) { if !side && (!decorating || outside) { handle.padding(.bottom, full ? max(low, 16) : 0).offset(y: full ? 0 : 17) } }.zIndex(1)
                if full || side { EmptyView() } else if let shop { ShopPanel(shop: shop, pick: $picked, bought: $bought, packs: { cover = .packs }, play: { cover = .claw }).transition(.move(edge: .bottom)) } else if decorating && !outside { DecoratePanel(room: store.house.stops[at], spot: $spot, trying: $trying) { withAnimation(.snappy) { decorating = false; trying = [:] } }.transition(.move(edge: .bottom)) } else { list.transition(.move(edge: .bottom)) }
            }
            .frame(maxHeight: .infinity, alignment: .top).ignoresSafeArea(edges: side ? .all : full ? .vertical : .top)
            .accessibilityHidden(whole)
            if whole { WholeHouse(at: at, messes: messes, panel: tall, full: full, edges: outer.safeAreaInsets, go: { at = $0 }) { whole = false } }
        }
        .background(Pen.paper.ignoresSafeArea()).foregroundStyle(Pen.ink)
        .onAppear { messes = store.messes; if HouseView.sleepy && store.owns(room: "Bedroom") && !store.allDone { at = index("Bedroom") } else if store.allDone { at = index("Kitchen") } }
        .onChange(of: store.messes) { if !holding { withAnimation(.snappy) { messes = store.messes } } }
        .onChange(of: shop) { picked = ""; bought = nil }
        .onChange(of: at) { shop = nil; if outside { decorating = false }; trying = [:]; meal = nil; if spot == "plush" { spot = "toys" } }
        .onChange(of: cover?.id) { _, now in if now == nil { tidy() } }
        .onChange(of: outside && shop == nil && cover == nil && editing == nil && !workout && !linking && !messaging && !whole, initial: true) { _, free in Turning.allow(sideways: free) }
        .fullScreenCover(item: $cover) { c in
            switch c {
            case .fight(let b): FightView(battle: b) { cover = b.pack ? .packs : nil }
            case .packs: PackView { cover = nil }.modifier(SmallPhone())
            case .wardrobe: WardrobeView { cover = nil }
            case .toybox: ToyBoxView { cover = nil }.modifier(SmallPhone())
            case .claw: ClawView { cover = nil }.modifier(SmallPhone())
            case .friends: FriendsView(go: { who in cover = nil; call(on: who) }) { cover = nil }.modifier(SmallPhone())
            case .gift(let g): GiftView(gift: g) { cover = nil }.modifier(SmallPhone())
            }
        }
        // A present waits until the cats are done with each other, and never covers something else.
        .task(id: "\(store.save.gifts.first?.id.uuidString ?? "")\(quiet)") { guard quiet, let g = store.save.gifts.first else { return }; try? await Task.sleep(for: .seconds(warm == nil ? 5 : 14)); if !Task.isCancelled { cover = .gift(g) } }
        .task(id: warm?.id) { guard warm != nil else { return }; try? await Task.sleep(for: .seconds(3.4)); if !Task.isCancelled { withAnimation(.smooth(duration: 0.3)) { warm = nil } } }
        .sheet(item: $editing) { ChoreEditor(chore: $0) }
        .sheet(isPresented: $linking) { RemindersView() }
        .sheet(isPresented: $messaging) { MessagesView() }
        .task(id: store.knock) { if let k = store.knock { store.knock = nil; answer(k) } }
        .sheet(isPresented: $workout, onDismiss: { if let b = pending { pending = nil; visit("workout"); cover = .fight(b) } }) { WorkoutView { holding = true; pending = $0; workout = false } }
        #if DEBUG
        .task { if UserDefaults.standard.string(forKey: "room") != nil { at = min(store.house.stops.count - 1, store.house.outdoors.count + UserDefaults.standard.integer(forKey: "room")) }; if let s = UserDefaults.standard.string(forKey: "stop") { at = index(s) }; if let s = UserDefaults.standard.string(forKey: "shop").flatMap(store.house.shop) { at = index(s.place); try? await Task.sleep(for: .seconds(0.3)); shop = s }; whole = UserDefaults.standard.bool(forKey: "whole"); full = UserDefaults.standard.bool(forKey: "full"); decorating = UserDefaults.standard.bool(forKey: "decorate")
            switch UserDefaults.standard.string(forKey: "open") { case "packs": cover = .packs; case "wardrobe": cover = .wardrobe; case "toybox": cover = .toybox; case "friends": cover = .friends; case "claw": cover = .claw; case "workout": workout = true
            case "reminders": linking = true; case "messages": messaging = true; case let m? where m != "": cover = .fight(Battle(title: "Test fight", monster: m, coins: 10, comeback: 0, pack: false, food: "Egg tart")); default: break } }
        #endif
    }

    /// Puts the list away and brings it back. Dragging it works too.
    private var handle: some View {
        Button { show(list: full) } label: {
            HStack(spacing: 8) {
                if full { Text(shop != nil ? (shop!.game ? "Prizes" : shop!.menu.isEmpty ? "Packs" : "Menu") : store.allDone ? "All done today" : "Today: \(store.doneCount) of \(store.totalCount) done").font(.body.weight(.semibold)).monospacedDigit().lineLimit(1).fixedSize().transition(.opacity) }
                Image(systemName: full ? "chevron.up" : "chevron.down").font(.body.weight(.black))
            }
            .padding(.horizontal, full ? 20 : 0).frame(width: full ? nil : 64, height: full ? 48 : 34).background(.white, in: .capsule).overlay(Capsule().stroke(Pen.ink, lineWidth: Pen.line)).padding(full ? 0 : 6).contentShape(.rect).geometryGroup()
        }
        .buttonStyle(.plain).padding(full ? 0 : -6).accessibilityLabel(full ? shop != nil ? "Show the menu" : "Show today's list" : "Hide the list and see the whole room")
        .simultaneousGesture(DragGesture(minimumDistance: 12).onEnded { v in if v.translation.height > 20 && !full { show(list: false) } else if v.translation.height < -20 && full { show(list: true) } })
    }
    private func show(list: Bool) { guard full == list else { return }; Buzz.hit(.soft); withAnimation(.smooth(duration: Self.fold)) { full = !list } }
    /// How long it takes. -fold 6 is slow enough to look at.
    private static var fold: Double {
        #if DEBUG
        if let s = UserDefaults.standard.string(forKey: "fold").flatMap(Double.init) { return s }
        #endif
        return 0.45
    }

    // MARK: Friends
    /// Whether nothing else is open or going on.
    private var quiet: Bool { cover == nil && editing == nil && !workout && !linking && !messaging && !whole && !holding && !decorating }
    /// Takes the cat to somebody, wherever they are now. At night some of them have gone home, and then it stays where it is.
    private func call(on who: String) {
        let stop = store.visitor == who ? HouseView.parlour : store.house.about(late: HouseView.sleepy).first { $0.cat == who }?.place
        guard let stop, meal == nil else { return }; withAnimation(.snappy) { shop = nil; decorating = false }; let move = at != index(stop); at = index(stop)
        Task { try? await Task.sleep(for: .seconds(move ? 1.2 : 0.4)); if at == index(stop), cover == nil { callOn = who } }
    }
    /// Goes to what a message on the phone was about. A fight, a pack or a present is never cut short.
    private func answer(_ a: Message.About) {
        switch cover { case .fight, .packs, .gift: return; default: break }
        guard !holding else { return }; cover = nil; editing = nil; workout = false; linking = false; messaging = false; whole = false; shop = nil; decorating = false; show(list: true)
        if a == .friends, let who = store.save.note?.who, let stop = store.visitor == who ? HouseView.parlour : store.house.about(late: HouseView.sleepy).first(where: { $0.cat == who })?.place { at = index(stop) }
    }
    private func kindness() {
        guard let w = withAnimation(.snappy, { store.finishNote() }) else { return }; Buzz.done()
        if w.new > 0 { withAnimation(.spring(duration: 0.4, bounce: 0.3)) { warm = w } }; call(on: w.who)
    }

    // MARK: The house
    private func index(_ room: String) -> Int { store.house.stops.firstIndex { $0.name == room } ?? store.house.outdoors.count }
    private var outside: Bool { store.house.isOutside(store.house.stops[at].name) }
    private func touch(_ s: HouseView.Spot) {
        guard case .piece(let p) = s, store.owns(room: store.house.stops[at].name) else { return }
        if decorating { spot = p; Buzz.hit(.light); return }
        switch (store.house.stops[at].name, p) {
        case ("Bedroom", "right"): cover = .wardrobe
        case ("Gym", "left"): workout = true
        case ("Shops", "packs"): cover = .packs
        case ("Arcade", "claw"): cover = .claw
        default: break
        }
    }
    /// Puts the cat in the room a chore belongs to. Called just before the fight covers the screen.
    private func visit(_ mess: String) { if let s = store.spot(for: mess) { at = index(s.room) } }
    /// Back from a fight: the mess goes up in a puff, and if that was the last chore the cat goes to make dinner.
    private func tidy() {
        guard holding else { return }
        Task {
            try? await Task.sleep(for: .seconds(0.6)); let gone = messes.subtracting(store.messes)
            if let m = gone.first(where: { store.spot(for: $0)?.room == store.house.stops[at].name }), let s = store.spot(for: m) { poof = .init(room: s.room, at: s.at); Buzz.hit(.medium) }
            withAnimation(.easeIn(duration: 0.22)) { messes = store.messes }; holding = false
            if store.allDone { try? await Task.sleep(for: .seconds(1.1)); if cover == nil { withAnimation(.easeInOut(duration: 0.85)) { at = index("Kitchen") } } }
        }
    }

    /// Hands the cat something from the shelf. It takes about six seconds to finish it.
    private func eat(_ f: String) {
        guard meal == nil else { return }
        withAnimation(.snappy) { _ = store.eat(f) }; Buzz.hit(.medium); let m = HouseView.Meal(food: f, since: HouseView.now()); meal = m
        Task { try? await Task.sleep(for: .seconds(Catalog.shared.eatSeconds + 0.3)); if meal == m { meal = nil } }
    }

    // MARK: Today's list
    private var list: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 10) {
                if ["Kitchen", "Coffee corner"].contains(store.house.stops[at].name) { Larder(busy: meal != nil, eat: eat).padding(.bottom, 6) }
                HStack(spacing: 8) {
                    Button { cover = .wardrobe } label: { Text("Wardrobe") }.buttonStyle(InkButton(fill: .white, wide: true))
                    if !outside { Button { withAnimation(.snappy) { decorating = true } } label: { Text("Decorate") }.buttonStyle(InkButton(fill: .white, wide: true)) }
                }
                HStack(spacing: 8) {
                    Button { cover = .packs } label: { Text(store.save.packs > 0 ? "Packs (\(store.save.packs))" : "Packs") }.accessibilityLabel("Packs, \(store.save.packs) to open").buttonStyle(InkButton(fill: store.save.packs > 0 ? Pen.yellow : .white, wide: true))
                    Button { cover = .toybox } label: { Text("Toy box") }.buttonStyle(InkButton(fill: .white, wide: true))
                    Button { cover = .friends } label: { Text("Friends") }.buttonStyle(InkButton(fill: .white, wide: true))
                }
                HStack(alignment: .firstTextBaseline) { Text("Today").font(Pen.title(30)); Spacer(); if store.totalCount > 0 { Text("\(store.doneCount) of \(store.totalCount) done").font(.subheadline.weight(.medium)).monospacedDigit() } }.padding(.top, 6)
                if let n = store.save.note { NoteRow(note: n, done: kindness).transition(.opacity) }
                if store.hasWorkout {
                    let waiting = store.workoutWaiting
                    Button { if waiting { fightWorkout() } else { workout = true } } label: { Row(title: "Baseline workout", note: store.workoutNote, monster: "Kettlebell", done: store.workoutDone, waiting: waiting) }.buttonStyle(.plain).accessibilityHint(waiting ? "Starts the fight" : "Opens your workout")
                }
                ForEach(store.chores) { c in
                    let done = store.isDone(c), waiting = c.waiting == true
                    ZStack(alignment: .trailing) {
                        Button { if waiting { tick(c) } else { editing = c } } label: { Row(title: c.title, note: note(c), monster: c.kind.monster, done: done, waiting: waiting) }.buttonStyle(.plain).accessibilityHint(waiting ? "Starts the fight" : "Edits this chore")
                        // Only the circle finishes a chore, so scrolling past one cannot tick it by accident.
                        Button { if done && !waiting { store.untick(c); Buzz.hit(.light) } else { tick(c) } } label: { Color.clear.frame(width: 64).frame(maxHeight: .infinity).contentShape(.rect) }.buttonStyle(.plain).accessibilityLabel(waiting ? "Start the fight for \(c.title)" : done ? "Mark \(c.title) as not done" : "Finish \(c.title)")
                    }
                }
                Button { editing = Chore(title: "", kind: .other, daily: false) } label: { Label("Add a chore", systemImage: "plus").font(.body.weight(.semibold)).frame(maxWidth: .infinity, minHeight: 52).contentShape(.rect) }.buttonStyle(.plain)
                Button { linking = true } label: { Label(store.save.lists.isEmpty ? "Bring in Apple Reminders" : "Apple Reminders lists", systemImage: "checklist").font(.body.weight(.semibold)).frame(maxWidth: .infinity, minHeight: 52).contentShape(.rect) }.buttonStyle(.plain)
                Button { messaging = true } label: { Label("Phone messages", systemImage: "bell").font(.body.weight(.semibold)).frame(maxWidth: .infinity, minHeight: 52).contentShape(.rect) }.buttonStyle(.plain)
                if !store.hasWorkout { Button { workout = true } label: { Label("Set up a workout", systemImage: "plus").font(.body.weight(.semibold)).frame(maxWidth: .infinity, minHeight: 52).contentShape(.rect) }.buttonStyle(.plain) }
            }
            .padding(16)
        }
    }
    /// The workout was done away from the app, so all that is left is its fight.
    private func fightWorkout() {
        Buzz.hit(.medium); holding = true
        if let b = withAnimation(.snappy, { store.finishWorkout() }) { Task { try? await Task.sleep(for: .seconds(0.35)); cover = .fight(b); try? await Task.sleep(for: .seconds(0.5)); visit("workout") } } else { holding = false }
    }
    private func tick(_ c: Chore) {
        guard !store.isDone(c) || c.waiting == true else { return }
        Buzz.hit(.medium)
        holding = true
        if let b = withAnimation(.snappy, { store.finish(c) }) { Task { try? await Task.sleep(for: .seconds(0.35)); cover = .fight(b); try? await Task.sleep(for: .seconds(0.5)); visit(c.kind.mess) } } else { visit(c.kind.mess); tidy() }
    }
    private func note(_ c: Chore) -> String {
        guard c.linked else { return c.daily ? "Every day" : "Just once" }
        if c.waiting == true { return "Done in Reminders. Tap to fight." }
        guard let due = c.due, due < store.today, let d = Store.date(due) else { return "From Reminders, due today" }
        return "From Reminders, due \(d.formatted(.dateTime.day().month(.abbreviated)))"
    }
}

private struct Row: View {
    let title: String, note: String, monster: String, done: Bool
    var waiting = false
    var body: some View {
        HStack(spacing: 12) {
            InkStill(spec: ["kind": "monster", "name": monster, "mood": done && !waiting ? "cut" : "idle", "t": 1.0], box: CGRect(x: -115, y: -215, width: 230, height: 230)).frame(width: 46, height: 46).opacity(done && !waiting ? 0.45 : 1)
            VStack(alignment: .leading, spacing: 1) { Text(title).font(.body.weight(.semibold)).strikethrough(done).multilineTextAlignment(.leading); Text(note).font(.subheadline).foregroundStyle(Pen.ink.opacity(0.7)) }
            Spacer(minLength: 0)
            ZStack { Circle().fill(waiting ? Pen.yellow : done ? Pen.green : .white); Circle().stroke(Pen.ink, lineWidth: Pen.line); if done { Image(systemName: "checkmark").font(.system(size: 14, weight: .black)) } }.frame(width: 30, height: 30)
        }
        .padding(.horizontal, 12).padding(.vertical, 10).background(.white, in: .rect(cornerRadius: 14)).contentShape(.rect).accessibilityElement(children: .combine).accessibilityAddTraits(done ? .isSelected : [])
    }
}

struct ChoreEditor: View {
    @State var chore: Chore
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    @FocusState private var typing: Bool
    @State private var picked = false   // the player chose the icon, so typing no longer changes it
    @State private var timed = false    // the same for how often it comes back
    private var exists: Bool { store.save.chores.contains { $0.id == chore.id } }
    private var title: String { chore.title.trimmingCharacters(in: .whitespacesAndNewlines) }
    var body: some View {
        NavigationStack {
            Form {
                Section { if chore.linked { Text(chore.title) } else { TextField("Water the plants", text: $chore.title).focused($typing).onChange(of: chore.title) { if !exists { if !picked { chore.kind = .guess(title) }; if !timed { chore.daily = chore.kind.daily } } } } } footer: { if chore.linked { Text("This one lives in Apple Reminders. Change its name or date there.") } }
                Section("Icon") {
                    LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 4), count: 4), spacing: 6) { ForEach(ChoreKind.allCases) { k in
                        Button { chore.kind = k; picked = true; if !timed && !exists { chore.daily = k.daily }; Buzz.hit(.light) } label: { VStack(spacing: 2) { InkStill(spec: ["kind": "monster", "name": k.monster, "mood": "idle", "t": 1.0], box: CGRect(x: -115, y: -215, width: 230, height: 230)).frame(width: 52, height: 52); Text(k.label).font(.caption.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.7) }.padding(5).frame(maxWidth: .infinity).contentShape(.rect).overlay(RoundedRectangle(cornerRadius: 10).stroke(Pen.ink, lineWidth: chore.kind == k ? Pen.chosen : 0)) }.buttonStyle(.plain).accessibilityAddTraits(chore.kind == k ? .isSelected : [])
                    } }
                }
                if !chore.linked { Section { Toggle("Repeat every day", isOn: Binding { chore.daily } set: { chore.daily = $0; timed = true }).tint(Pen.green) } }
                if exists && !chore.linked { Section { Button("Delete chore", role: .destructive) { store.deleteChore(chore); dismiss() } } }
            }
            .navigationTitle(exists ? "Edit chore" : "New chore").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }; ToolbarItem(placement: .confirmationAction) { Button("Save") { chore.title = title; store.saveChore(chore); dismiss() }.disabled(title.isEmpty) } }
            .onAppear { typing = chore.title.isEmpty }
        }
        .scrollContentBackground(.hidden).background(Pen.paper).presentationDetents([.fraction(0.72), .large]).presentationBackground(Pen.paper)
    }
}

struct WorkoutView: View {
    var finished: (Battle) -> Void
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var new = ""
    var body: some View {
        NavigationStack {
            List {
                Section {
                    let cat = store.catJS, move = store.workoutCount % 2 == 0 ? "Lift weights" : "Skip rope"
                    InkLive(box: CGRect(x: -206, y: -352, width: 412, height: 372)) { t in ["kind": "action", "name": move, "t": t, "cat": cat] }.aspectRatio(412 / 372, contentMode: .fit).frame(height: 200).frame(maxWidth: .infinity).accessibilityHidden(true)
                }.listRowBackground(Color.clear).listRowInsets(EdgeInsets())
                Section { ForEach(store.save.exercises) { e in
                    let on = e.doneOn == store.today
                    Button { store.tick(e); Buzz.hit(.medium); if let b = store.finishWorkout() { finished(b) } } label: { HStack { Text(e.title).font(.body.weight(.semibold)).strikethrough(on); Spacer(); Image(systemName: on ? "checkmark.circle.fill" : "circle").font(.title2).foregroundStyle(on ? Pen.green : Pen.ink) }.contentShape(.rect) }.buttonStyle(.plain).accessibilityAddTraits(on ? .isSelected : [])
                }.onDelete { store.deleteExercises($0) }
                    HStack { TextField("Add an exercise", text: $new).onSubmit(add); Button("Add", action: add).disabled(new.trimmingCharacters(in: .whitespaces).isEmpty) }
                } footer: { Text("Tick them all to win a pack. Swipe left on one to delete it.") }
                HealthSwitch()
            }
            .scrollContentBackground(.hidden).background(Pen.paper).foregroundStyle(Pen.ink)
            .navigationTitle("Baseline workout").navigationBarTitleDisplayMode(.inline).toolbar { ToolbarItem(placement: .confirmationAction) { Button("Close") { dismiss() } } }
        }
    }
    private func add() { let t = new.trimmingCharacters(in: .whitespaces); guard !t.isEmpty else { return }; store.addExercise(t); new = "" }
}
