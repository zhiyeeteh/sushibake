import XCTest
@testable import Chorecat

@MainActor final class StoreTests: XCTestCase {
    var day = Calendar.current.date(from: DateComponents(year: 2027, month: 1, day: 10, hour: 12))!
    let file = URL.temporaryDirectory.appending(path: "\(UUID()).json")
    func make() -> Store { Store(file: file, now: { self.day }) }
    func later(_ s: Store, _ days: Int) { day = Calendar.current.date(byAdding: .day, value: days, to: day)!; s.refreshDay() }

    func testTheIconFitsTheWords() async {
        let want: [(String, ChoreKind)] = [("Pay electricity bill", .bills), ("pay the water bill", .bills), ("Cancel Netflix", .subscriptions), ("Cancel gym membership", .subscriptions), ("Cancel dentist appointment", .appointments), ("Call the dentist", .calls), ("Book a haircut", .appointments), ("Reply to Mia's email", .emails), ("Clear my inbox", .emails), ("Buy milk", .groceries), ("Buy a birthday present", .errand), ("Water the plants", .plants), ("Cook dinner", .cooking), ("Fix the leaking tap", .repairs), ("Wash the dishes", .dishes), ("Do a load of laundry", .laundry), ("Sweep the floor", .clean), ("Take the bins out", .bins), ("Finish essay", .study), ("Read a book", .study), ("Pick up parcel", .errand), ("Drink more", .other), ("", .other)]
        for (t, k) in want { XCTAssertEqual(ChoreKind.guess(t), k, t) }
        for k in ChoreKind.allCases { XCTAssertNotNil(Catalog.shared.house.places[k.mess], "\(k) has nowhere to leave its mess"); XCTAssertFalse(k.label.isEmpty)
            for (kind, name, box) in [("monster", k.monster, Box.monster), ("arena", k.monster, CGRect(x: 0, y: -600, width: 390, height: 844)), ("mess", k.mess, Box.mess)] { let img = await InkEngine.shared.still(["kind": kind, "name": name, "mood": "idle"], box: box, scale: 0.5); XCTAssertNotNil(img, "\(kind) \(name)") } }
    }

    /// Behaves like Apple's: ticking a repeating one moves it on and leaves a finished copy with a new id.
    final class PretendGym: WorkoutBook {
        var all: [Moved] = [], says = true, asked = 0; let available = true
        func ask() async -> Bool { asked += 1; return says }
        func workouts(since: Date) async -> [Moved] { all }
    }
    final class PretendBook: ReminderBook {
        var all: [Reminder] = [], next: [String: String] = [:], n = 0, today: () -> String = { "" }
        var allowed = true, refused = false
        func ask() async {}
        func lists() -> [ReminderList] { [.init(id: "Home", name: "Home")] }
        func open(in l: Set<String>, by day: String) async -> [Reminder] { l.isEmpty ? [] : all.filter { $0.done == nil && $0.due <= day } }
        func done(in l: Set<String>, since day: String) async -> [Reminder] { l.isEmpty ? [] : all.filter { $0.done != nil && $0.done! >= day } }
        func tick(_ r: Reminder) {
            guard let i = all.firstIndex(where: { $0.id == r.id && $0.due == r.due && $0.done == nil }) else { return }
            if let d = next[r.id] { n += 1; all.append(.init(id: "copy\(n)", title: r.title, due: r.due, done: today())); all[i].due = d } else { all[i].done = today() }
        }
        func untick(_ r: Reminder, in l: Set<String>) async { if let i = all.firstIndex(where: { $0.done != nil && $0.due == r.due && ($0.id == r.id || $0.title == r.title) }) { all[i].done = nil } }
    }
    func linked(_ r: [Reminder]) async -> (Store, PretendBook) {
        let b = PretendBook(); b.all = r; let s = Store(file: file, book: b, now: { self.day }); b.today = { [unowned s] in s.today }
        for c in s.chores { s.deleteChore(c) }; s.use(list: "Home", true); await s.sync(); return (s, b)
    }
    func testRemindersDueTodayOrEarlierBecomeChores() async {
        let (s, b) = await linked([.init(id: "a", title: "Pay rent", due: "2027-01-10"), .init(id: "b", title: "Call mum", due: "2027-01-07"), .init(id: "c", title: "Buy milk", due: "2027-01-11")])
        XCTAssertEqual(s.chores.map(\.title), ["Call mum", "Pay rent"]); XCTAssertEqual(s.chores.map(\.kind), [.calls, .bills]); await s.sync(); XCTAssertEqual(s.chores.count, 2, "asking again adds nothing")
        XCTAssertNotNil(s.finish(s.chores[1])); XCTAssertEqual(b.all[0].done, "2027-01-10"); await s.sync(); XCTAssertTrue(s.isDone(s.chores[1])); XCTAssertNil(s.finish(s.chores[1]), "it pays once")
        s.untick(s.chores[1]); try? await Task.sleep(for: .seconds(0.2)); XCTAssertNil(b.all[0].done); XCTAssertFalse(s.isDone(s.chores[1]))
        b.all[1].due = "2027-01-12"; await s.sync(); XCTAssertEqual(s.chores.map(\.title), ["Pay rent"], "moved to another day")
        later(s, 1); await s.sync(); XCTAssertEqual(Set(s.chores.map(\.title)), ["Pay rent", "Buy milk"])
        s.use(list: "Home", false); await s.sync(); XCTAssertTrue(s.chores.isEmpty)
    }
    func testARepeatingReminderMovesOnAndCanBeUnticked() async {
        let (s, b) = await linked([.init(id: "a", title: "Pay rent", due: "2027-01-10", repeats: true)]); b.next["a"] = "2027-02-10"
        XCTAssertNotNil(s.finish(s.chores[0])); await s.sync(); XCTAssertEqual(s.chores.count, 1); XCTAssertTrue(s.isDone(s.chores[0])); XCTAssertNil(s.chores[0].waiting); XCTAssertEqual(b.all[0].due, "2027-02-10")
        s.untick(s.chores[0]); try? await Task.sleep(for: .seconds(0.2)); XCTAssertEqual(s.chores.count, 1); XCTAssertFalse(s.isDone(s.chores[0]))
        XCTAssertNil(s.finish(s.chores[0]), "paid already today"); await s.sync(); XCTAssertEqual(s.chores.count, 1); XCTAssertTrue(s.isDone(s.chores[0]))
        later(s, 1); await s.sync(); XCTAssertTrue(s.chores.isEmpty); later(s, 30); await s.sync(); XCTAssertEqual(s.chores.map(\.due), ["2027-02-10"]); XCTAssertFalse(s.isDone(s.chores[0]))
    }
    func testTickedInRemindersKeepsItsFight() async {
        let (s, b) = await linked([.init(id: "a", title: "Pay rent", due: "2027-01-10", repeats: true), .init(id: "b", title: "Buy milk", due: "2027-01-10")]); b.next["a"] = "2027-02-10"
        b.all.filter { $0.id == "a" }.forEach(b.tick); await s.sync(); let c = s.chores.first { $0.title == "Pay rent" }!
        XCTAssertTrue(s.isDone(c)); XCTAssertEqual(c.waiting, true); XCTAssertFalse(s.messes.contains("papers")); XCTAssertEqual(s.finish(c)?.monster, "Bill"); await s.sync(); XCTAssertNil(s.chores.first { $0.title == "Pay rent" }!.waiting); XCTAssertEqual(s.save.coins, 10)
        // Ticked late at night, and only opened here the day after.
        b.all.filter { $0.id == "b" }.forEach(b.tick); later(s, 1); await s.sync(); XCTAssertEqual(s.chores.map(\.waiting), [true]); XCTAssertNotNil(s.finish(s.chores[0]))
    }
    func testTwoRemindersWithOneNameAndAPickedIcon() async {
        let (s, _) = await linked([.init(id: "a", title: "Tablet", due: "2027-01-10"), .init(id: "b", title: "Tablet", due: "2027-01-10")]); XCTAssertEqual(s.chores.count, 2)
        _ = s.finish(s.chores[0]); await s.sync(); XCTAssertEqual(s.chores.count, 2); XCTAssertEqual(s.doneCount, 1)
        var c = s.chores[1]; c.kind = .errand; s.saveChore(c); let again = make(); XCTAssertEqual(again.chores[1].kind, .errand); XCTAssertEqual(again.save.icons["tablet"], .errand); XCTAssertEqual(again.save.lists, ["Home"])
    }

    func testANameAndAccessories() async {
        let s = make(); s.start(with: "Ragdoll"); XCTAssertEqual(s.catName, "Ragdoll"); XCTAssertEqual(s.catJS as? String, "Ragdoll")
        s.call("  Mochi "); XCTAssertEqual(s.catName, "Mochi"); XCTAssertEqual(s.breed, "Ragdoll", "the street still knows which cat to leave out")
        s.toggle("Round glasses"); s.toggle("Bow"); XCTAssertEqual(s.save.wearing, ["Round glasses", "Bow"]); s.toggle("Flower"); XCTAssertEqual(s.save.wearing, ["Round glasses", "Flower"], "one by the ear"); s.toggle("Round glasses"); XCTAssertEqual(s.save.wearing, ["Flower"])
        s.toggle("Backpack"); XCTAssertEqual(s.save.wearing, ["Flower"], "not found yet"); XCTAssertEqual(Set(s.missing.compactMap { p -> String? in if case .extra(let n) = p { return n }; return nil }), ["Backpack", "Heart sunglasses"])
        XCTAssertEqual((s.catJS as? [String: Any])?["name"] as? String, "Ragdoll"); s.choose(.mine); XCTAssertEqual((s.catJS as? [String: Any])?["extras"] as? [String], ["Flower"]); XCTAssertNotNil((s.catJS as? [String: Any])?["fur"])
        let again = make(); XCTAssertEqual(again.catName, "Mochi"); XCTAssertEqual(again.save.wearing, ["Flower"]); again.call(" "); XCTAssertEqual(again.catName, "Your cat")
        for n in Catalog.shared.extras { XCTAssertNotNil(Catalog.shared.extraSlots[n]); for o in ["None", "Frog"] { let img = await InkEngine.shared.still(["kind": "stand", "t": 1.0, "cat": s.dressed(in: [n]), "fit": o], box: Box.portrait(o), scale: 0.5); XCTAssertNotNil(img) } }
    }
    func testAChorePaysOncePerDay() {
        let s = make(), c = s.chores[0]
        XCTAssertNotNil(s.finish(c)); XCTAssertEqual(s.save.coins, 10); XCTAssertEqual(s.save.packs, 1, "the first chore ever comes with a pack")
        s.untick(c); XCTAssertNil(s.finish(s.chores[0])); XCTAssertEqual(s.save.coins, 10)
        later(s, 1); XCTAssertFalse(s.isDone(s.chores[0])); XCTAssertNotNil(s.finish(s.chores[0])); XCTAssertEqual(s.save.coins, 20); XCTAssertEqual(s.save.packs, 1)
    }
    func testComingBackAddsABonusAndMissedDaysCostNothing() {
        let s = make(); _ = s.finish(s.chores[0]); let coins = s.save.coins
        later(s, 5); XCTAssertEqual(s.save.coins, coins)
        XCTAssertEqual(s.finish(s.chores[0])?.comeback, 10); XCTAssertEqual(s.finish(s.chores[1])?.comeback, 0)
    }
    func testWorkoutWinsOnePackADay() {
        let s = make(); s.save.exercises.dropLast().forEach { s.tick($0) }; XCTAssertNil(s.finishWorkout())
        s.tick(s.save.exercises.last!); XCTAssertEqual(s.finishWorkout()?.pack, true); XCTAssertEqual(s.save.packs, 1)
        s.tick(s.save.exercises[0]); s.tick(s.save.exercises[0]); XCTAssertNil(s.finishWorkout()); XCTAssertEqual(s.save.packs, 1)
    }
    func testOneOffChoresLeaveTheNextDay() {
        let s = make(), c = Chore(title: "Post the parcel", kind: .errand, daily: false); s.saveChore(c); later(s, 3)
        XCTAssertTrue(s.chores.contains { $0.id == c.id }); _ = s.finish(c); XCTAssertTrue(s.chores.contains { $0.id == c.id }); later(s, 1); XCTAssertFalse(s.chores.contains { $0.id == c.id })
    }
    func testPacksNeverRepeatAndRareCatsComeByTheFifth() {
        let s = make(); s.start(with: "Soot"); let total = s.missing.count; var seen: Set<Prize> = [], dry = 0
        while !s.missing.isEmpty {
            s.earnFromFight(40); s.buyPack(); let rareLeft = s.missing.contains { $0.rarity == .rare }, got = s.openPack(); XCTAssertEqual(got.count, 4); XCTAssertEqual(got.filter { if case .food = $0 { return true }; return false }.count, 1)
            for p in got { if case .coins = p { continue }; if case .food = p { continue }; XCTAssertTrue(seen.insert(p).inserted, "\(p) came twice") }
            dry = got.contains { $0.rarity == .rare } || !rareLeft ? 0 : dry + 1; XCTAssertLessThan(dry, 5)
        }
        XCTAssertEqual(seen.count, total); print("PACKS TO FINISH THE COLLECTION:", s.save.opened, "for", total, "things")
        s.earnFromFight(40); s.buyPack(); XCTAssertEqual(Array(s.openPack().prefix(3)), [.coins(10), .coins(10), .coins(10)])
    }
    func testBuyingNeedsEnoughCoinsAndProgressIsSaved() {
        let s = make(); s.buyPack(); XCTAssertEqual(s.save.packs, 0); s.start(with: "Tabby"); s.earnFromFight(45); s.buyPack()
        let again = make(); XCTAssertEqual(again.save.coins, 5); XCTAssertEqual(again.save.packs, 1); XCTAssertEqual(again.catName, "Tabby")
    }
    /// Opens packs until the collection is complete.
    func collect(_ s: Store) { while !s.missing.isEmpty { s.earnFromFight(40); s.buyPack(); _ = s.openPack() } }
    func testClothesMixAndComeOffOneByOne() {
        let s = make(); s.wear("Hoodie"); XCTAssertEqual(s.save.outfit, "None", "not found yet"); collect(s)
        s.wear("Pyjama bottoms"); s.wear("Denim jacket"); XCTAssertEqual(s.save.outfit, "+Denim jacket+Pyjama bottoms", "from the head down, whichever went on first")
        s.wear("Hoodie"); s.wear("Wizard hat"); XCTAssertEqual(s.on, ["Wizard hat", "Hoodie", "Pyjama bottoms"], "one top at a time"); XCTAssertEqual(make().save.outfit, s.save.outfit)
        s.wear("Hoodie"); XCTAssertEqual(s.on, ["Wizard hat", "Pyjama bottoms"], "a second tap takes it off"); XCTAssertEqual(Catalog.shared.tall(s.save.outfit), -322); s.bare("Hat"); XCTAssertEqual(Catalog.shared.tall(s.save.outfit), 0); s.dress([]); XCTAssertEqual(s.save.outfit, "None")
    }
    func testEveryPieceBelongsToAnOutfitAndOutfitsAreMadeOfPieces() {
        let c = Catalog.shared; XCTAssertEqual(c.slots, ["Hat", "Top", "Bottoms", "Shoes"]); XCTAssertEqual(c.slot.count, c.wardrobe.values.map(\.count).reduce(0, +), "no two share a name")
        XCTAssertEqual(Set(c.sets.flatMap(\.pieces)), Set(c.slot.keys)); for o in c.sets { XCTAssertEqual(c.pieces(of: c.outfit(o.pieces)), o.pieces, o.name) }
    }
    func testAnOlderSaveKeepsItsOutfitsAsPieces() throws {
        func old(_ found: [String], _ on: String) throws -> Store { try JSONSerialization.data(withJSONObject: ["started": true, "coins": 77, "outfits": found, "outfit": on]).write(to: file); return make() }
        var s = try old(["Hoodie", "Summer dress", "Bee", "None"], "Hoodie"); XCTAssertEqual(s.save.coins, 77); XCTAssertEqual(s.save.pieces, ["Hoodie", "Black joggers", "White trainers", "Straw hat", "Summer dress", "Sandals", "Bee feelers", "Bee suit"])
        XCTAssertEqual(s.on, ["Hoodie", "Black joggers", "White trainers"]); XCTAssertEqual(s.save.outfit, "+Hoodie+Black joggers+White trainers")
        s.wear("Straw hat"); s = make(); XCTAssertEqual(s.on.count, 4); XCTAssertEqual(s.save.pieces.count, 8, "only turned into pieces once")
        XCTAssertEqual(try old([], "None").save.outfit, "None"); XCTAssertEqual(try old(["Green cap"], "Green cap").save.outfit, "+Green cap")
    }
    func testNobodyOnTheStreetWearsYourHatOrTop() async {
        func street(_ mine: String) async -> Data? { await InkEngine.shared.still(["kind": "crowd", "front": false, "t": 3.0, "day": 0, "me": "Soot", "mine": mine, "lo": -1400.0, "hi": 3080.0], box: Box.crowd, scale: 0.3)?.dataProvider?.data as Data? }
        let usual = await street("None"), jeans = await street("+Jeans"); XCTAssertNotNil(usual); XCTAssertEqual(usual, jeans, "plenty of cats have the same jeans")
        var changed = 0; for n in Catalog.shared.wardrobe["Top"]! { if await street("+" + n) != usual { changed += 1 } }; XCTAssertGreaterThan(changed, 3)
    }
    func testEverythingInTheCatalogDraws() async {
        let c = Catalog.shared, s = make(); XCTAssertEqual(c.everyday.count + c.colourful.count, 17); XCTAssertEqual(c.hueOrder.count, c.hues.count)
        for p in s.missing + c.foods.map(Prize.food) { let pic = s.picture(p); let img = await InkEngine.shared.still(pic.spec, box: pic.box, scale: 0.5); XCTAssertNotNil(img, p.name) }
    }
    func testRoomsAreFreeAndFurnitureIsBoughtOnceAndRemembered() {
        let s = make(), sofa = s.house.rooms[0].things["left"]!.first { $0.name == "Blue sofa" }!
        for r in s.house.rooms { XCTAssertTrue(s.owns(room: r.name), r.name) }; XCTAssertFalse(s.buy(room: "Gym"), "nothing to pay"); XCTAssertFalse(s.buy(sofa)); s.place(sofa, in: "Living room", spot: "left"); XCTAssertNotEqual(s.decor("Living room")["left"], "Blue sofa", "cannot place what is not bought")
        s.earnFromFight(250); XCTAssertEqual(s.save.coins, 250); XCTAssertTrue(s.buy(sofa)); XCTAssertFalse(s.buy(sofa)); XCTAssertEqual(s.save.coins, 170)
        s.place(sofa, in: "Living room", spot: "left"); let again = make(); XCTAssertEqual(again.decor("Living room")["left"], "Blue sofa"); XCTAssertEqual(again.decor("Living room")["rug"], "Red rug")
    }
    func testMessFollowsTheChores() {
        let s = make(); XCTAssertEqual(s.messes, ["laundry", "dishes", "clean", "bins", "workout"]); XCTAssertEqual(s.spot(for: "laundry")?.room, "Laundry room"); XCTAssertTrue(s.messes.contains("workout"))
        _ = s.finish(s.chores[0]); XCTAssertFalse(s.messes.contains("laundry")); s.untick(s.chores[0]); XCTAssertTrue(s.messes.contains("laundry"))
        _ = s.finish(s.chores[1]); later(s, 6); XCTAssertEqual(s.messes, ["laundry", "dishes", "clean", "bins", "workout"])
    }
    func testAnOlderSaveKeepsItsProgress() throws {
        let s = make(); s.start(with: "Soot"); s.earnFromFight(77)
        var d = try JSONSerialization.jsonObject(with: Data(contentsOf: file)) as! [String: Any]; for k in ["rooms", "things", "decor", "box", "toys", "floors", "food", "plushes", "plush", "baked", "bakedOn"] { d[k] = nil }
        try JSONSerialization.data(withJSONObject: d).write(to: file); let again = make(); XCTAssertEqual(again.save.coins, 77); XCTAssertEqual(again.catName, "Soot"); XCTAssertTrue(again.save.started); XCTAssertEqual(again.save.plush, "Fish"); XCTAssertTrue(again.larder.isEmpty)
    }
    func testEveryChoreBringsFoodOnceADayAndEatingUsesItUp() {
        let s = make(); XCTAssertTrue(s.larder.isEmpty); let b = s.finish(s.chores[0])!; XCTAssertEqual(s.save.food, [b.food!: 1]); XCTAssertTrue(Catalog.shared.foods.contains(b.food!))
        s.untick(s.chores[0]); XCTAssertNil(s.finish(s.chores[0])); XCTAssertEqual(s.larder.map(\.count).reduce(0, +), 1, "doing it twice brings nothing more")
        XCTAssertFalse(s.eat("Nothing")); XCTAssertTrue(s.eat(b.food!)); XCTAssertFalse(s.eat(b.food!)); XCTAssertTrue(make().larder.isEmpty)
        later(s, 1); XCTAssertNotNil(s.finish(s.chores[0])?.food)
    }
    func testAFinishedDayBakesOneThing() {
        let s = make(); s.save.exercises.forEach { s.tick($0) }; _ = s.finishWorkout(); s.chores.dropLast().forEach { _ = s.finish($0) }; XCTAssertNil(s.bakedToday)
        let n = s.larder.map(\.count).reduce(0, +); XCTAssertEqual(n, 4); _ = s.finish(s.chores.last!); let f = s.bakedToday; XCTAssertNotNil(f); XCTAssertTrue(["Cake", "Pastry"].contains(Catalog.shared.foodSorts[f!])); XCTAssertEqual(s.larder.map(\.count).reduce(0, +), n + 2)
        s.untick(s.chores[0]); _ = s.finish(s.chores[0]); XCTAssertEqual(s.larder.map(\.count).reduce(0, +), n + 2, "only once a day"); later(s, 1); XCTAssertNil(s.bakedToday)
    }
    func testTheCatHugsTheNewestSoftToyAndCanSwapBack() {
        let s = make(); s.start(with: "Soot"); XCTAssertEqual(s.save.plush, "Fish"); s.cuddle("Bear"); XCTAssertEqual(s.save.plush, "Fish", "not found yet")
        var last = "Fish"; while !s.missing.isEmpty { s.earnFromFight(40); s.buyPack(); for p in s.openPack() { if case .plush(let n) = p { last = n } }; XCTAssertEqual(s.save.plush, last) }
        XCTAssertEqual(s.save.plushes, Set(Catalog.shared.plushes)); s.cuddle("Fish"); XCTAssertEqual(make().save.plush, "Fish")
    }
    /// Runs the cat by itself for four minutes in every room: it must always draw, never leave the room, and get round to everything.
    func testTheCatKeepsBusyInEveryRoom() async {
        for r in Catalog.shared.house.rooms { for done in [false, true] {
            let plan = CatLife.plan(room: r.name, seat: r.start["left"], open: true, sleepy: false, bed: true, baked: done ? "Cheesecake" : nil, done: done, plush: "Bear"), cat = CatLife(); var seen: Set<String> = [], now = 1000.0; XCTAssertGreaterThan(plan.count, 1)
            for i in 0..<2400 { now += 0.1; cat.enter(r.name) { plan }; let p = cat.picture(now: now, order: nil, walking: i < 8, left: false, calm: false, chair: CatLife.chair(room: r.name, seat: r.start["left"])), at = p["at"] as! [Double]; seen.insert(p["name"] as! String); XCTAssertTrue(abs(at[0]) <= 190 && at[1] > -140 && at[1] < 20, r.name)
                if i % 40 == 0 { let img = await InkEngine.shared.still(p.merging(["cat": "Soot", "fit": "None"]) { a, _ in a }, box: Box.stroll, scale: 0.2); XCTAssertNotNil(img) } }
            XCTAssertTrue(seen.isSuperset(of: plan.map(\.name)), "\(r.name): \(seen)")
        } }
    }
    /// Every tappable thing, with every piece of furniture that can be there: the cat goes, does it, stays in the room, and then carries on with its own plans.
    func testTappingThingsSendsTheCatToThem() {
        let c = Catalog.shared
        func names(_ t: CatLife.Thing, _ room: String, _ set: [String: String] = [:]) -> [String] { CatLife.asked(t, room: room, set: c.house.rooms.first { $0.name == room }!.start.merging(set) { $1 }, plush: "Bear", not: nil).map(\.name) }
        XCTAssertEqual(CatLife.thing(at: CGPoint(x: -170, y: -170), room: "Coffee corner"), .left); XCTAssertEqual(names(.left, "Coffee corner"), ["Make coffee", "Sip coffee"])
        XCTAssertEqual(CatLife.thing(at: CGPoint(x: 60, y: -320), room: "Gym"), .window); XCTAssertEqual(CatLife.thing(at: CGPoint(x: 170, y: -20), room: "Living room"), .table); XCTAssertEqual(CatLife.thing(at: CGPoint(x: 0, y: 30), room: "Attic"), .rug); XCTAssertEqual(CatLife.thing(at: CGPoint(x: 190, y: -100), room: "Kitchen"), .right); XCTAssertEqual(CatLife.thing(at: CGPoint(x: 60, y: -150), room: "Kitchen"), .chair)
        XCTAssertEqual(names(.right, "Kitchen"), ["Fry a fish"]); XCTAssertEqual(names(.left, "Kitchen").last, "Milk"); XCTAssertTrue(names(.right, "Bedroom").isEmpty, "that opens the wardrobe"); XCTAssertTrue(names(.left, "Gym").isEmpty, "that opens the workout"); XCTAssertEqual(CatLife.thing(at: CGPoint(x: 30, y: -80), room: "Bedroom"), .left); XCTAssertEqual(names(.left, "Bedroom"), ["Bear"], "it gets into bed with its soft toy"); XCTAssertEqual(CatLife.thing(at: CGPoint(x: 0, y: -200), room: "Attic"), .chair); XCTAssertEqual(names(.chair, "Attic"), ["Read"]); for i in 0..<2 { for n in ["Record player", "Board game", "Yo-yo"] { XCTAssertFalse(HouseView.toyHit(n, i, "Kitchen").contains(CGPoint(x: i == 0 ? 160 : -170, y: -60)), "\(n) does not cover the furniture") } }
        for r in c.house.rooms { for t in CatLife.Thing.allCases { for piece in r.things[t.rawValue]?.map(\.name) ?? [""] {
            let set = piece == "" ? r.start : r.start.merging([t.rawValue: piece]) { $1 }, seat = set["left"], d = CatLife.asked(t, room: r.name, set: set, plush: "Bear", not: nil); if d.isEmpty { continue }
            let plan = CatLife.plan(room: r.name, seat: seat, open: true, sleepy: false, bed: true, baked: nil, done: false, plush: "Bear"), cat = CatLife(); var now = 1000.0, seen: [String] = []
            for i in 0..<1500 { now += 0.05; cat.enter(r.name) { plan }; if i == 60 { cat.ask(d, now: now) }
                let p = cat.picture(now: now, order: i > 40 && i < 62 ? .init(spec: ["kind": "play", "name": "Yo-yo"], since: now) : nil, walking: false, left: false, calm: false, chair: CatLife.chair(room: r.name, seat: seat)), at = p["at"] as! [Double]; XCTAssertTrue(abs(at[0]) <= 190 && at[1] > -140 && at[1] < 20, "\(r.name) \(t)")
                if i > 62, let n = p["name"] as? String, !(n == "Walk" || p["kind"] as? String == "face"), seen.last != n { seen.append(n) } }
            XCTAssertEqual(Array(seen.prefix(d.count)), d.map(\.name), "\(r.name) \(t) \(piece)"); XCTAssertGreaterThan(seen.count, d.count, "\(r.name) \(t): goes back to its own plans")
        } } }
    }
    func testEveryToyGetsOnePlaceAndTheLaptopAndJournalGoOnTheDesk() {
        let s = make(), c = Catalog.shared; s.start(with: "Soot"); s.earnFromFight(5000); for r in c.house.rooms { s.buy(room: r.name) }
        XCTAssertEqual(c.toys.count, 14); XCTAssertNotNil(CatLife.chair(room: Store.study, seat: nil)); var tries = 0
        while s.save.toys.count < c.toys.count, tries < 400 { tries += 1; s.earnFromFight(40); s.buyPack(); _ = s.openPack()
            for t in Store.deskToys where s.save.toys.contains(t) { XCTAssertTrue(s.onDesk(in: Store.study).contains(t), t) }
        }
        let placed = s.save.floors.values.flatMap { $0 }.filter { !$0.isEmpty }; XCTAssertEqual(placed.count, 14); XCTAssertEqual(Set(placed), Set(c.toys))
        XCTAssertEqual(s.onDesk(in: Store.study, except: "Laptop"), ["Journal"]); XCTAssertEqual(s.onDesk(in: "Kitchen"), [])
        s.toggle(toy: "Laptop", in: "Kitchen"); XCTAssertTrue(s.toys(in: "Kitchen").contains("Laptop")); XCTAssertEqual(s.onDesk(in: Store.study), ["Journal"])
    }
    func testTheCatHopsOnToTheChairAndSitsLikeAPerson() {
        let c = Catalog.shared; XCTAssertNotNil(CatLife.chair(room: "Living room", seat: c.house.rooms[0].start["left"]), "there is a chair from the start"); XCTAssertNil(CatLife.chair(room: "Living room", seat: "Floor cushion")); XCTAssertNil(CatLife.chair(room: "Gym", seat: nil)); XCTAssertEqual(c.lapToys, ["Game console", "Laptop", "Journal"])
        let cat = CatLife(), floor = CatLife.Doing(kind: "action", name: "Look around", long: 99), chair = CatLife.chair(room: "Kitchen", seat: nil)!; cat.enter("a") { [floor] }; var now = 50.0, p: [String: Any] = [:]
        func run(_ s: Double, _ o: CatLife.Order?) { for _ in 0..<Int(s * 20) { now += 0.05; p = cat.picture(now: now, order: o, walking: false, left: false, calm: false, chair: chair) } }
        run(2, nil); XCTAssertEqual(p["chair"] as? Bool, false); run(2, .init(spec: ["kind": "play", "name": "Laptop"], since: now)); XCTAssertEqual(p["chair"] as? Bool, true); XCTAssertEqual((p["at"] as! [Double])[1], chair.y, accuracy: 0.01)
        run(0.5, .init(spec: ["kind": "face", "name": "Happy"], since: now)); XCTAssertEqual(p["chair"] as? Bool, true, "petting it does not make it fall off")
        run(2, nil); XCTAssertEqual(p["chair"] as? Bool, false); XCTAssertEqual((p["at"] as! [Double])[1], 0); run(2, .init(spec: ["kind": "play", "name": "Skateboard"], since: now)); XCTAssertEqual(p["chair"] as? Bool, false)
    }
    func testFoodAndPettingInterruptTheCat() {
        let cat = CatLife(), far = CatLife.Doing(name: "Read", at: [-180, -40, 0.8], long: 14, sits: true); cat.enter("a") { [far] }; var now = 50.0
        func run(_ s: Double, _ o: CatLife.Order?) -> [String: Any] { var p: [String: Any] = [:]; for _ in 0..<Int(s * 20) { now += 0.05; p = cat.picture(now: now, order: o, walking: false, left: false, calm: false) }; return p }
        XCTAssertEqual(run(3, nil)["name"] as? String, "Read"); let pet = run(0.5, .init(spec: ["kind": "face", "name": "Happy"], since: now)); XCTAssertEqual(pet["sit"] as? Bool, true); XCTAssertEqual((pet["at"] as! [Double])[0], -180, accuracy: 0.1)
        let o = CatLife.Order(spec: ["kind": "eat", "name": "Milk"], since: now, length: 6.3); XCTAssertEqual(run(0.3, o)["name"] as? String, "Walk"); let p = run(3, o); XCTAssertEqual(p["kind"] as? String, "eat"); XCTAssertEqual((p["at"] as! [Double])[0], 0); XCTAssertLessThan(p["t"] as! Double, 3, "eating starts when it gets there"); XCTAssertEqual(run(9, o)["t"] as! Double, 6.3)
    }
    /// The street is free, comes before the living room, and leaves the rooms as they were.
    func testTheStreetIsFreeAndJoinsTheFrontDoor() async {
        let s = make(), h = s.house; XCTAssertEqual(h.outdoors.map(\.name), ["Woods", "Picnic lawn", "Park", "Shops", "Arcade", "Café", "Chocolate shop", "Front yard"]); XCTAssertEqual(h.middle(2), 0); XCTAssertEqual(h.middle(7), 2800); XCTAssertEqual(h.stops[h.outdoors.count].name, "Living room"); XCTAssertEqual(h.stops.count, h.rooms.count + 8)
        for o in h.outdoors { XCTAssertTrue(s.owns(room: o.name)); XCTAssertTrue(h.isOutside(o.name)); XCTAssertFalse(h.sights[o.name]!.isEmpty); XCTAssertEqual(s.toys(in: o.name), ["", ""]); XCTAssertEqual(s.decor(o.name), [:])
            for night in [false, true] { let img = await InkEngine.shared.still(["kind": "street", "name": o.name, "night": night], box: CGRect(x: -283, y: -770, width: 566, height: 980), scale: 0.5); XCTAssertNotNil(img) } }
        XCTAssertFalse(h.isOutside("Kitchen")); XCTAssertEqual(s.spot(for: "bins")?.room, "Front yard"); XCTAssertEqual(s.spot(for: "errand")?.room, "Front yard")
        for (_, all) in h.sights { for k in all.keys { XCTAssertNotNil(CatLife.sightNames[k], k); if !["packs", "door"].contains(k) { XCTAssertFalse(CatLife.outside(k, room: "", not: nil).isEmpty, k) } } }
        for f in h.neighbours { XCTAssertTrue(h.isOutside(f.place), f.cat) }
    }
    /// Every sight sends the cat somewhere on the pavement, and left alone it keeps itself busy.
    func testTheCatGetsAboutOnTheStreet() {
        let h = Catalog.shared.house
        for o in h.outdoors { let chair = CatLife.chair(room: o.name, seat: nil), plan = CatLife.plan(room: o.name, seat: nil, open: true, sleepy: false, bed: true, baked: nil, done: false, plush: "Bear"); XCTAssertGreaterThan(plan.count, 2)
            for k in [nil] + h.sights[o.name]!.keys.map(Optional.some) { let d = CatLife.outside(k, room: o.name, not: nil), cat = CatLife(); var now = 1000.0, seen: [String] = []; cat.enter(o.name) { plan }; if !d.isEmpty { cat.ask(d, now: now) }
                for _ in 0..<3000 { now += 0.05; let p = cat.picture(now: now, order: nil, walking: false, left: false, calm: false, chair: chair), at = p["at"] as! [Double]; XCTAssertTrue(abs(at[0]) <= 190 && at[1] > -90 && at[1] < 20, "\(o.name) \(k ?? "ground") \(at)"); if p["kind"] as? String != "face", let n = p["name"] as? String, n != "Walk", seen.last != n { seen.append(n) } }
                XCTAssertEqual(Array(seen.prefix(d.count)), d.map { $0.kind == "door" ? "Look out" : $0.name }, "\(o.name) \(k ?? "ground")"); XCTAssertGreaterThan(Set(seen).count, 2) } }
    }
    /// Every day has its own weather, it is the same whenever you ask, and it only snows in winter.
    func testEveryDayHasItsWeather() {
        for (month, snows) in [(1, true), (2, true), (12, true), (3, false), (7, false), (11, false)] {
            let days = (-40..<4000).map { Weather.on(day: $0, month: month) }; XCTAssertEqual(days, (-40..<4000).map { Weather.on(day: $0, month: month) }); XCTAssertEqual(days.contains(.snow), snows)
            for w in [Weather.sun, .wind, .rain] { XCTAssertTrue(days.contains(w)); let on = days.indices.filter { days[$0] == w }; XCTAssertLessThan(zip(on, on.dropFirst()).map { $1 - $0 }.max()!, 16, "never away for long") }
            XCTAssertGreaterThan(Set(stride(from: 0, to: 800, by: 8).map { days[$0..<$0 + 8].map(\.rawValue).joined() }).count, 40, "the weeks are not all alike")
        }
    }
    /// A snowflake keeps its place on the street when you swipe, when the list is put away and the picture grows, and at every size in between. There is weather everywhere you can look.
    func testTheWeatherKeepsItsPlaceOnTheStreet() {
        let small = (unit: 0.718, ground: 344.0, door: 2412.0), big = (unit: 0.75, ground: 612.0, door: 2511.0)
        for x in stride(from: 3.0, to: 1600, by: 41) { for y in stride(from: -890.0, to: 390, by: 97) { for k in stride(from: 0.0, through: 1, by: 0.1) { for by in [-402.0, -13, 0, 55] {
            func at(_ a: Double, _ b: Double) -> Double { a + (b - a) * k }
            let u = at(small.unit, big.unit), g = at(small.ground, big.ground), d = at(small.door, big.door) + by, p = WeatherView.spot(x, y, unit: u, ground: g, door: d), laps = ((p.x - d) / u - x) / WeatherView.along
            XCTAssertEqual(laps, laps.rounded(), accuracy: 1e-6); XCTAssertEqual((p.y - g) / u, y, accuracy: 1e-6); XCTAssertTrue(p.x >= -200.001 * u && p.x < 1400.001 * u)
        } } } }
        for s in [CGSize(width: 402, height: 874), CGSize(width: 440, height: 956), CGSize(width: 375, height: 667)] { for full in [false, true] { let (u, low) = HouseView.scale(s, full: full), under = low + 44
            XCTAssertLessThan(under, WeatherView.sky + WeatherView.tall); if full { XCTAssertLessThan(s.height / u - under, -WeatherView.sky) } } }
        XCTAssertGreaterThan(WeatherView.along - 200, HouseView.wideHeight * 956 / 440)
    }
    /// In any weather the cat keeps itself busy where it can be seen. It has puddles to jump in, and it does not lie down in the rain.
    func testTheCatKnowsWhatToDoInAnyWeather() {
        let h = Catalog.shared.house; XCTAssertEqual(h.wet.count, 6); XCTAssertEqual(h.white.keys.sorted(), ["Front yard"]); XCTAssertNil(h.sights("Shops", .sun)["puddle"]); XCTAssertNotNil(h.sights("Shops", .rain)["puddle"]); XCTAssertNotNil(h.sights("Shops", .rain)["bakery"])
        for w in Weather.allCases { for o in h.outdoors { let plan = CatLife.plan(room: o.name, seat: nil, open: true, sleepy: false, bed: true, baked: nil, done: false, plush: "Bear", weather: w); XCTAssertGreaterThan(Set(plan.map(\.name)).count, 2, "\(w) \(o.name)")
            if w == .rain { XCTAssertFalse(plan.contains { ["Loaf", "Belly up"].contains($0.name) && !CatLife.sheltered($0.at, in: o.name) }, o.name); XCTAssertEqual(plan.contains { $0.name == "Splash" }, h.wet[o.name] != nil) }
            for k in [nil] + h.sights(o.name, w).keys.map(Optional.some) { for d in plan + CatLife.outside(k, room: o.name, not: nil, weather: w) { XCTAssertTrue(abs(d.at.x) <= 190 && d.at.y > -90 && d.at.y < 20, "\(w) \(o.name) \(d.name)") }; if let k { XCTAssertNotNil(CatLife.sightNames[k], k); if k != "door" { XCTAssertFalse(CatLife.outside(k, room: o.name, not: nil, weather: w).isEmpty, k) } } } } }
        XCTAssertFalse(CatLife.plan(room: "Kitchen", seat: nil, open: true, sleepy: false, bed: true, baked: nil, done: false, plush: "Bear", weather: .rain).contains { $0.name == "Splash" })
    }
    /// With the phone on its side the whole street is one picture, and the cat walks from one place to another without jumping.
    func testTheWholeStreetDrawsAndTheCatWalksAcrossIt() async {
        for front in [false, true] { for t in stride(from: 0.0, to: 90, by: 9) {
            let img = await InkEngine.shared.still(["kind": "crowd", "front": front, "late": false, "me": "Soot", "t": t, "lo": -1400.0, "hi": 3080.0], box: front ? Box.crowdNear : Box.crowd, scale: 0.3); XCTAssertNotNil(img)
        } }
        let cat = CatLife(), cafe = CatLife.plan(room: "Café", seat: nil, open: true, sleepy: false, bed: true, baked: nil, done: false, plush: "Bear"), park = CatLife.plan(room: "Park", seat: nil, open: true, sleepy: false, bed: true, baked: nil, done: false, plush: "Bear"), chair = CatLife.chair(room: "Café", seat: nil); var now = 1000.0, x = 0.0, first = true, seen: [String] = []
        cat.pace = 1.45; for _ in 0..<200 { now += 0.05; cat.enter("Café") { cafe }; x = (cat.picture(now: now, order: nil, walking: false, left: false, calm: false, chair: chair)["at"] as! [Double])[0] }
        cat.later = CatLife.outside("pond", room: "Park", not: nil); cat.moved(by: 1680); x += 1680
        for _ in 0..<300 { now += 0.05; cat.enter("Park") { park }; let p = cat.picture(now: now, order: nil, walking: false, left: false, calm: false), at = p["at"] as! [Double]; XCTAssertLessThan(abs(at[0] - x), 25, "no jumps"); x = at[0]; if first { XCTAssertGreaterThan(x, 900, "it starts out at the café"); first = false }; if p["kind"] as? String != "face", let n = p["name"] as? String, seen.last != n { seen.append(n) } }
        XCTAssertEqual(Array(seen.prefix(2)), ["Walk", "Fish"]); XCTAssertEqual(x, -88, accuracy: 0.1)
        cat.moved(by: 1680); cat.hurry(); XCTAssertLessThanOrEqual(cat.spot.x, 190, "turned upright, it is back in the picture")
    }
    /// You never meet your own cat, and somebody is about at every hour.
    func testNeighboursDrawAtEveryHour() async {
        for o in Catalog.shared.house.outdoors { for late in [false, true] { for front in [false, true] { for t in stride(from: 0.0, to: 90, by: 9) {
            let img = await InkEngine.shared.still(["kind": "folk", "name": o.name, "late": late, "front": front, "me": "Siamese", "t": t, "greet": "Siamese"], box: Box.folk, scale: 0.3); XCTAssertNotNil(img)
        } } } }
    }
    func testEveryRoomAndThingDraws() async {
        let h = Catalog.shared.house; XCTAssertEqual(h.rooms.count, 7); XCTAssertEqual(h.rooms.filter { $0.price == 0 }.map(\.name), h.rooms.map(\.name), "every room is open from the start"); var names: Set<String> = [], cost = h.rooms.map(\.price).reduce(0, +)
        for r in h.rooms {
            let img = await InkEngine.shared.still(["kind": "room", "name": r.name, "night": true, "set": r.start], box: CGRect(x: -280, y: -500, width: 560, height: 600), scale: 0.5); XCTAssertNotNil(img); XCTAssertEqual(r.labels.count, h.spots.count)
            for spot in h.spots { XCTAssertTrue(r.things[spot]!.contains { $0.name == r.start[spot] }, "\(r.name) \(spot)"); XCTAssertEqual(r.things[spot]!.first { $0.name == r.start[spot] }?.price, 0)
                for t in r.things[spot]! where names.insert(t.name).inserted { cost += t.price; let img = await InkEngine.shared.still(["kind": "thing", "room": r.name, "spot": spot, "name": t.name], box: h.views[spot]!, scale: 0.5); XCTAssertNotNil(img, t.name) } }
        }
        XCTAssertEqual(names.count, 45 + 19 + 12 + 11, "every name is used once"); print("COINS TO FILL THE HOUSE:", cost)
        for k in ChoreKind.allCases { XCTAssertNotNil(h.places[k.mess]) }
    }
    func testTheFirstPackHasAToyAndItGoesInARoom() {
        for _ in 0..<20 {
            let s = Store(file: URL.temporaryDirectory.appending(path: "\(UUID()).json"), now: { self.day }); s.start(with: "Soot"); s.earnFromFight(40); s.buyPack()
            let toys = s.openPack().compactMap { p -> String? in if case .toy(let n) = p { return n }; return nil }
            XCTAssertFalse(toys.isEmpty); XCTAssertEqual(s.save.toys, Set(toys)); for t in toys { XCTAssertTrue(s.toys(in: Store.deskToys.contains(t) ? Store.study : "Living room").contains(t), t) }
        }
    }
    func testAToyStandsInOneRoomAtATime() {
        let s = make(); s.start(with: "Soot"); while s.save.toys.count < 12 { s.earnFromFight(40); s.buyPack(); _ = s.openPack() }
        XCTAssertEqual(s.save.floors.values.flatMap { $0 }.filter { !$0.isEmpty }.count, s.save.toys.count, "every toy has a place")
        let t = s.save.toys.subtracting(Store.deskToys).sorted()[0], all = { s.save.floors.values.flatMap { $0 }.filter { $0 == t }.count }
        if s.toys(in: "Kitchen").contains(t) { s.toggle(toy: t, in: "Kitchen") }
        s.toggle(toy: t, in: "Kitchen"); XCTAssertTrue(s.toys(in: "Kitchen").contains(t)); XCTAssertEqual(all(), 1); XCTAssertEqual(s.toys(in: "Kitchen").count, 2)
        s.toggle(toy: t, in: "Living room"); XCTAssertFalse(s.toys(in: "Kitchen").contains(t)); XCTAssertEqual(all(), 1)
        s.toggle(toy: t, in: "Living room"); XCTAssertEqual(all(), 0); s.toggle(toy: t, in: "Gym"); XCTAssertEqual(all(), 1)
        s.toggle(toy: t, in: "Kitchen"); XCTAssertTrue(make().toys(in: "Kitchen").contains(t))
    }
    func testEveryPrizeCanTumble() async {
        let s = make()
        for p in s.missing + Catalog.shared.foods.map(Prize.food) + [.plush("Fish")] { let o = s.object(p), piece = await Piece.make(o.spec, box: o.box, size: o.size)
            guard let piece else { XCTFail("\(p.name) has no outline"); continue }
            XCTAssertTrue((3...8).contains(piece.hull.count), p.name); XCTAssertTrue((36...190).contains(max(piece.size.width, piece.size.height)), "\(p.name) \(piece.size)")
            let h = piece.hull, area = h.indices.map { h[$0].x * h[($0 + 1) % h.count].y - h[($0 + 1) % h.count].x * h[$0].y }.reduce(0, +) / 2; XCTAssertGreaterThan(area, 300, "\(p.name) runs the right way round")
            XCTAssertNotNil(TumbleScene.Loose(piece, tag: 0, grow: 0).physicsBody, p.name)
        }
        for n in Piece.fillers { let f = await Piece.filler(n, size: 0.6); XCTAssertNotNil(f, n) }
    }
    func testTheToyBoxOnlyHoldsWhatWasFoundAndPaysNothing() {
        let s = make(); s.start(with: "Soot"); XCTAssertTrue(s.toyBox(12).contains(.cat("Soot"))); XCTAssertFalse(s.toyBox(12).contains { $0.what == "Toy" })
        for _ in 0..<8 { s.earnFromFight(40); s.buyPack(); _ = s.openPack() }
        let coins = s.save.coins, missing = Set(s.missing)
        for _ in 0..<30 { let b = s.toyBox(12); XCTAssertEqual(b.count, 12); XCTAssertEqual(Set(b).count, 12); XCTAssertTrue(missing.isDisjoint(with: b)); XCTAssertFalse(b.contains { $0.what == "Coins" }); XCTAssertTrue(b.contains { $0.what == "Toy" }) }
        XCTAssertEqual(s.save.coins, coins)
    }
    func testAFullToyBoxDropsTheOldestSmallThing() async {
        let scene = ToyBoxScene(cat: "Soot", fit: "None"), p = await Piece.filler("star", size: 0.68)!
        scene.add(p, at: CGPoint(x: 50, y: 300), tag: 0); for _ in 0..<100 { scene.makeRoom(); scene.add(p, at: CGPoint(x: 100, y: 300)) }
        XCTAssertEqual(scene.pieces.count, ToyBoxScene.most); XCTAssertEqual(scene.pieces.filter { $0.tag == 0 }.count, 1, "found things stay")
        scene.dropAll(); XCTAssertTrue(scene.open); XCTAssertNil(scene.physicsBody); scene.shut(); XCTAssertTrue(scene.pieces.isEmpty); XCTAssertNotNil(scene.physicsBody)
    }
    /// Where the app thinks the cats going past are is where they are drawn.
    func testTheAppAndTheDrawingAgreeOnWhoIsWhere() {
        let r = Traffic(); r.lag = [3, 40, 7.5]
        for late in [false, true] { for now in stride(from: 86390.0 * 3, to: 86390.0 * 3 + 400, by: 3.7) {
            let c = (0..<3).map { r.clock($0, now) }, drawn = InkEngine.shared.ask("Town.movers(0, 'Soot', \(late), 'None', [\(c[0]), \(c[1]), \(c[2])]).map(m => ({ id: m.id, x: m.x, y: m.y }))") as! [[String: Any]]
            for (i, id) in ["walker0", "walker1", "skater"].enumerated() {
                let a = r.x(i, now, late: late), b = drawn.first { $0["id"] as? String == id }; XCTAssertEqual(a == nil, b == nil, "\(id) \(now)")
                if let a, let b { XCTAssertEqual(a, b["x"] as! Double, accuracy: 0.01, "\(id) \(now)"); if (b["y"] as! Double) < 95 { let hit = r.hit(CGPoint(x: a, y: (b["y"] as! Double) - 40), now: now, late: late); XCTAssertNotNil(hit) } }
            }
        } }
    }
    /// Tapping any cat, from anywhere: yours gets there, stays in the picture, does it for the right time, and goes back to its own things.
    func testTheCatGoesOverToEveryNeighbour() async {
        let h = Catalog.shared.house; XCTAssertEqual(h.meets.count, h.about(late: false).count + 4, "the two walkers, the skater and a guest"); for f in h.neighbours { XCTAssertNotNil(h.meet(f.cat, late: f.late), f.cat) }; for n in h.nightMeets.keys { XCTAssertTrue(h.about(late: true).contains { $0.cat == n }, n) }
        for (who, m, late) in h.meets.map({ ($0.key, $0.value, false) }) + h.nightMeets.map({ ($0.key, $0.value, true) }) { let place = h.about(late: late).first { $0.cat == who }?.place ?? "Café", chair = CatLife.chair(room: place, seat: nil), plan = CatLife.plan(room: place, seat: nil, open: true, sleepy: false, bed: true, baked: nil, done: false, plush: "Bear")
            for x in m.gap > 0 || who == "skater" ? stride(from: -330.0, through: 330, by: 66).map({ $0 }) : [0] {
                let cat = CatLife(), rules = Traffic(); var now = 1000.0, met = 0.0; cat.enter(place) { plan }
                for _ in 0..<100 { now += 0.05; _ = cat.picture(now: now, order: nil, walking: false, left: false, calm: false, chair: chair) }
                let d = CatLife.meet(who, x: x, from: cat.feet, late: late); XCTAssertEqual(d.count, 1); XCTAssertEqual(d[0].at, m.gap > 0 || who == "skater" ? d[0].at : m.at); XCTAssertLessThanOrEqual(abs(d[0].at.x), 200, "\(who) \(x)"); if m.gap > 0 { XCTAssertEqual(d[0].at.x + d[0].side * m.gap, x, accuracy: 0.01) }
                cat.ask(d, now: now); XCTAssertEqual(cat.meeting?.who, who); XCTAssertNil(cat.meeting?.since, "it has to get there first")
                for _ in 0..<Int((m.long + 6) * 20) { now += 0.05; let p = cat.picture(now: now, order: nil, walking: false, left: false, calm: false, chair: chair), s = rules.step(now, with: cat.meeting, late: late)
                    if p["kind"] as? String == "meet" { met += 0.05; XCTAssertEqual(p["late"] as? Bool, late); XCTAssertNotNil(s["meet"]); XCTAssertNil(s["wait"]) } }
                XCTAssertEqual(met, m.long, accuracy: 0.2, "\(who) \(x)"); XCTAssertNil(cat.meeting)
                if let i = ["walker0", "walker1"].firstIndex(of: who) { XCTAssertGreaterThan(rules.lag[i], m.long - 0.3, "it stood still for as long as that took"); XCTAssertEqual(rules.lag[1 - i] , 0, accuracy: 7) }
            }
            for t in stride(from: 0.0, to: m.long, by: 1.1) { let img = await InkEngine.shared.still(["kind": "meet", "name": who, "late": late, "side": -1.0, "cat": "Ragdoll", "fit": "None", "t": t], box: Box.stroll, scale: 0.4); XCTAssertNotNil(img, who) }
        }
    }
    /// A cat that has stopped goes on from the same spot, and food or another tap lets it go at once.
    func testSomebodyWalkingPastStopsAndThenCarriesOn() {
        let r = Traffic(), cat = CatLife(); var now = 5000.0; cat.enter("Café") { [CatLife.Doing(kind: "action", name: "Look around", long: 6)] }
        while r.x(0, now, late: false).map({ abs($0 - 1680) > 5 }) ?? true { now += 0.05; _ = r.step(now, with: nil, late: true); _ = cat.picture(now: now, order: nil, walking: false, left: false, calm: false) }
        let x = r.x(0, now, late: false)!; cat.ask(CatLife.meet("walker0", x: x - 1680, from: cat.feet), now: now); var most = 0.0, was = x
        for _ in 0..<60 { now += 0.05; _ = cat.picture(now: now, order: nil, walking: false, left: false, calm: false); _ = r.step(now, with: cat.meeting, late: false); XCTAssertEqual(r.x(0, now, late: false)!, x, accuracy: 0.01) }
        let food = CatLife.Order(spec: ["kind": "eat", "name": "Milk"], since: now, length: 6.3)
        for _ in 0..<40 { now += 0.05; _ = cat.picture(now: now, order: food, walking: false, left: false, calm: false); _ = r.step(now, with: cat.meeting, late: false); let at = r.x(0, now, late: false)!; most = max(most, abs(at - was)); was = at }
        XCTAssertNil(cat.meeting); XCTAssertLessThan(most, 5, "no jump"); XCTAssertGreaterThan(abs(was - x), 60, "it has gone on")
    }
    /// The neighbours do and wear something else from one day to the next, and the five things to see outside are there every day.
    func testEveryDayIsDifferentOutside() {
        let days = InkEngine.shared.ask("[0,1,2,3,4,5,6,7,8,9,10,11,12,13].map(d => Town.FOLK.map(f => { const t = Town.today(f, d); return f.cat + t.fit + JSON.stringify(t.does); }))") as! [[String]]
        for (a, b) in zip(days, days.dropFirst()) { XCTAssertGreaterThanOrEqual(zip(a, b).filter { $0 != $1 }.count, 6) }; XCTAssertEqual(Set(days.map { $0.joined() }).count, 14, "no two days in a fortnight are the same")
        for d in days { let all = d.joined(); for n in ["Fish", "Knead", "Grill", "Laptop"] { XCTAssertTrue(all.contains("\"\(n)\""), n) } }
        for d in 0..<4 { let rides = InkEngine.shared.ask("(() => { const s = new Set(); for (let t = 0; t < 200; t += 2) Town.movers(t, 'Ragdoll', false, 'None', null, \(d)).filter(m => m.id === 'skater').forEach(m => s.add(m.name)); return [...s]; })()") as! [String]; XCTAssertEqual(Set(rides), ["Skateboard", "Cycle"]) }
    }
    /// From ten at night until six there is still somebody in every place, both walkers are out, and the rider has gone home.
    func testSomebodyIsAboutAtNight() {
        let h = Catalog.shared.house, r = Traffic(), night = h.about(late: true)
        for o in h.outdoors { XCTAssertFalse(night.filter { $0.place == o.name }.isEmpty, o.name) }; XCTAssertEqual(Set(night.map(\.cat)).count, night.count); XCTAssertLessThan(night.count, h.about(late: false).count)
        var seen = [0, 0, 0]; for t in stride(from: 0.0, to: 600, by: 1) { for i in 0..<3 where r.x(i, t, late: true) != nil { seen[i] += 1 } }; XCTAssertGreaterThan(seen[0], 400); XCTAssertGreaterThan(seen[1], 300); XCTAssertEqual(seen[2], 0)
        let same = InkEngine.shared.ask("[...Array(30).keys()].every(d => { const f = Town.NIGHT.filter(f => ['Biscuit', 'Olive'].includes(f.cat)).map(f => Town.today(f, d)); return f[0].fit !== f[1].fit && f.every(x => x.does[0][1] === 'Stargaze' && x.does.reduce((a, q) => a + q[2], 0) === 36); })") as? Bool; XCTAssertEqual(same, true, "the two on the blanket look up at the same time")
    }
    /// Each shop: the way in, everything in it that can be tapped, and buying something to have there or at home.
    func testTheCatGoesIntoTheShops() async {
        let h = Catalog.shared.house, s = make(); XCTAssertEqual(h.shops.map(\.name), ["Pack shop", "Bakery", "Café", "Chocolate shop", "Arcade"])
        for shop in h.shops {
            let d = CatLife.outside(shop.sight, room: shop.place, not: nil); XCTAssertEqual(d.map(\.kind), ["door"]); XCTAssertEqual(d[0].name, shop.name); XCTAssertNotNil(h.sights[shop.place]?[shop.sight])
            for part in ["back", "front"] { for night in [false, true] { let img = await InkEngine.shared.still(["kind": "shop", "part": part, "name": shop.name, "night": night, "day": 3], box: HouseView.page, scale: 0.4); XCTAssertNotNil(img) } }
            for front in [false, true] { for day in 0..<3 { let img = await InkEngine.shared.still(["kind": "staff", "name": shop.name, "front": front, "me": "Calico", "mine": "Chef", "late": false, "day": day, "t": 12.0], box: Box.folkNear, scale: 0.4); XCTAssertNotNil(img) } }
            XCTAssertEqual(shop.thing(at: CGPoint(x: -222, y: -120), late: true, day: 0), .door); XCTAssertEqual(shop.thing(at: CGPoint(x: shop.keeperAt.x, y: -190), late: true, day: 0), .keeper); XCTAssertEqual(shop.thing(at: CGPoint(x: -20, y: 40), late: true, day: 0), .floor)
            for (i, g) in shop.guests.enumerated() { let p = CGPoint(x: g.x, y: g.y - 40); XCTAssertEqual(shop.thing(at: p, late: false, day: i), .guest(g.x)); XCTAssertNotEqual(shop.thing(at: p, late: true, day: i), .guest(g.x), "nobody is there at night") }
            var asks = [CatLife.hello(shop), CatLife.hello(shop, guest: 200), CatLife.hello(shop, guest: -190), [CatLife.lookRound(shop)], [CatLife.lie(shop)]] + (shop.game ? [[CatLife.lookRound(shop)]] : shop.seat == nil ? [[CatLife.clawMachine]] : [CatLife.rest(shop)])
            for i in shop.menu { XCTAssertTrue(Catalog.shared.foods.contains(i.name), i.name); XCTAssertEqual(shop.thing(at: CGPoint(x: i.x, y: i.y - 20), late: true, day: 0), .food(i.name)); asks += [CatLife.order(i.name, home: true, in: shop), CatLife.order(i.name, home: false, in: shop)] }
            for d in asks { XCTAssertFalse(d.isEmpty); let cat = CatLife(); var now = 1000.0, seen: [String] = [], busy = true; cat.stand(at: [-190, -24, 0.7]); cat.enter(shop.name) { CatLife.browse(shop) }; cat.ask(d, now: now)
                for _ in 0..<1800 { now += 0.05; let p = cat.picture(now: now, order: nil, walking: false, left: false, calm: false, chair: shop.seat), at = p["at"] as! [Double]; XCTAssertTrue(abs(at[0]) <= 191 && at[1] > -90 && at[1] < 20, "\(shop.name) \(at)")
                    if cat.there, let n = cat.doing?.name, seen.last != n { seen.append(n) }; if now > 1040 { busy = busy && !cat.free } }
                XCTAssertEqual(Array(seen.prefix(d.count)), d.map(\.name), shop.name); XCTAssertGreaterThan(seen.count, d.count, "it goes back to its own plans"); XCTAssertFalse(busy, "it can be asked again") }
        }
        let cake = h.shop("Bakery")!.menu.first { $0.name == "Cheesecake" }!, before = s.save.food["Cheesecake", default: 0]
        while s.save.coins >= cake.price { XCTAssertTrue(s.order(cake)) }; let coins = s.save.coins, n = s.save.food["Cheesecake", default: 0]; XCTAssertFalse(s.order(cake)); XCTAssertEqual(s.save.coins, coins); XCTAssertEqual(s.save.food["Cheesecake", default: 0], n); XCTAssertGreaterThanOrEqual(n, before)
    }
    /// The arcade: what a go costs, the free one after three misses, and what happens to a toy.
    func testTheClawMachineIsPaidForAndGivesItsToys() {
        let s = make(), prizes = Catalog.shared.prizes; s.start(with: "Soot"); s.earnFromFight(40); XCTAssertEqual(prizes.count, 8); XCTAssertTrue(Set(prizes).isDisjoint(with: Catalog.shared.plushes)); XCTAssertFalse(s.missing.contains { prizes.contains($0.name) }, "never in a pack")
        XCTAssertEqual(s.won, 0); XCTAssertEqual(Set(s.machine()).count, 6)
        let coins = s.save.coins; for _ in 0..<3 { XCTAssertFalse(s.clawFree); XCTAssertTrue(s.dropClaw()); s.clawMissed() }; XCTAssertEqual(s.save.coins, coins - 30)
        XCTAssertTrue(s.clawFree); XCTAssertTrue(make().clawFree, "it is remembered"); XCTAssertTrue(s.dropClaw()); XCTAssertEqual(s.save.coins, coins - 30); XCTAssertFalse(s.clawFree); s.clawMissed(); XCTAssertEqual(s.save.misses, 1)
        XCTAssertTrue(s.clawWon("Shark")); XCTAssertEqual(s.save.misses, 0); XCTAssertEqual(s.won, 1); XCTAssertEqual(s.save.coins, coins - 30); XCTAssertFalse(s.clawWon("Shark")); XCTAssertEqual(s.save.coins, coins - 20, "a second one pays the go back")
        s.cuddle("Shark"); XCTAssertEqual(s.save.plush, "Shark"); XCTAssertFalse(s.machine().contains("Shark"), "what is new goes in first"); XCTAssertEqual(s.restock(prizes.filter { !["Duck", "Shark"].contains($0) }), "Duck")
        for p in prizes { s.clawWon(p) }; XCTAssertEqual(s.machine().count, 6); XCTAssertNotNil(s.restock(s.machine()))
        while s.dropClaw() { s.clawMissed(); if s.clawFree { s.clawWon("Duck") } }; XCTAssertLessThan(s.save.coins, 10); XCTAssertFalse(s.dropClaw())
    }
    /// Only the distance from the middle of the toy decides.
    func testTheClawIsFair() {
        typealias T = (x: Double, top: Double, half: Double); let row: [T] = [(0, 60, 28), (60, 60, 28)]
        for d in [-12.0, -5, 0, 12] { XCTAssertEqual(ClawScene.aim(d, row)?.how, .hold); XCTAssertEqual(ClawScene.aim(60 + d, row)?.which, 1) }
        for d in [-24.0, 14, 24] { if case .slip? = ClawScene.aim(d, row)?.how {} else { XCTFail("\(d)") } }; XCTAssertEqual(ClawScene.aim(27, row)?.how, .miss); XCTAssertNil(ClawScene.aim(-40, row))
        XCTAssertEqual(ClawScene.aim(0, [(0, 60, 28), (20, 110, 28)])?.which, 1, "the one on top is in the way"); XCTAssertEqual(ClawScene.aim(0, [(0, 60, 28), (20, 70, 28)])?.which, 0, "side by side, the nearer one")
        let s = ClawScene(unit: 1, still: false); XCTAssertTrue(s.ready); s.want = -500; XCTAssertEqual(s.want, s.reach.lowerBound); s.want = 500; XCTAssertEqual(s.want, s.reach.upperBound); s.drop(); XCTAssertFalse(s.ready)
    }
    /// The stick is a motor: the claw goes for as long as it is pushed, stays where it is let go, and stops at the ends. Away from you is the back row, and only the row the claw is over counts.
    func testTheStickSteersTheClaw() async {
        XCTAssertEqual(ClawScene.motor(0.1), 0); XCTAssertEqual(ClawScene.motor(-1), -ClawScene.motor(1)); XCTAssertLessThan(ClawScene.motor(0.3), ClawScene.motor(1) / 2); XCTAssertEqual(ClawScene.gate(0.3), 0); XCTAssertEqual(ClawScene.gate(-0.8), -1)
        let s = ClawScene(unit: 1, still: false); var now = 1000.0; func run(_ long: Double) { let to = now + long; while now < to { now += 1 / 60; s.update(now) } }
        func push(_ x: Double, _ y: Double, _ long: Double) { s.push = CGVector(dx: x, dy: y); run(long); s.push = .zero }
        run(0.5); let from = s.want; push(-0.6, 0, 0.5); let a = s.want; XCTAssertLessThan(a, from - 15); XCTAssertEqual(s.row, 0); run(3); XCTAssertEqual(s.want, a, accuracy: 9, "it stays where it was let go")
        push(1, 0, 4); XCTAssertEqual(s.want, s.reach.upperBound); push(-1, 0.3, 4); XCTAssertEqual(s.want, s.reach.lowerBound); XCTAssertEqual(s.row, 0, "a crooked push does not change rows")
        push(0, 1, 0.8); XCTAssertEqual(s.row, 1); run(1); XCTAssertEqual(s.row, 1); push(0, -1, 0.8); XCTAssertEqual(s.row, 0); push(0, 0.6, 0.1); run(1); XCTAssertEqual(s.row, 0, "a nudge is not enough")
        // Round and round, the way people do.
        for i in 0..<240 { s.push = CGVector(dx: cos(Double(i) / 9), dy: sin(Double(i) / 9)); run(1 / 60); XCTAssertTrue(s.reach.contains(s.want)) }; s.push = .zero
        // A duck in the back row, straight under the claw. From the front row the claw comes up empty.
        for row in [0, 1] {
            let s = ClawScene(unit: 1, still: true); var now = 1000.0, got: [String?] = [], out: [ClawScene.Result] = []; await s.load(); await s.put("Duck", at: 44, from: 80, row: 1); XCTAssertEqual(s.room, 0); s.onGrab = { got.append($0) }; s.onDone = { r, _ in out.append(r) }
            XCTAssertEqual(s.next(-1), nil); s.want = 0; XCTAssertEqual(s.next(1), "Duck"); XCTAssertEqual(s.row, 1); s.push = CGVector(dx: 0, dy: row == 1 ? 1 : -1)
            while now < 1000 + 2.1 * 1.5 { now += 1 / 60; s.update(now) }; s.push = .zero; XCTAssertEqual(s.row, row)
            while abs(sin(now * 2 * .pi / 2.1)) > 0.2 || now < 1008 { now += 1 / 60; s.update(now) }; s.drop(); let end = now + 12; while now < end { now += 1 / 60; s.update(now) }
            XCTAssertEqual(got, [row == 1 ? "Duck" : nil]); if row == 0 { XCTAssertEqual(out, [.missed]) }
        }
    }
    /// The two walkers stop for a chat now and then, facing each other, and part again.
    func testTwoNeighboursStopForAChat() {
        for late in [false, true] {
        let r = Traffic(); var now = 9000.0, chats = 0, on = false, long = 0.0
        for _ in 0..<12000 { now += 0.1; let s = r.step(now, with: nil, late: late); if r.chatting { long += 0.1; if !on { chats += 1; let d = r.x(1, now, late: false)! - r.x(0, now, late: false)!; XCTAssertTrue((155...195).contains(abs(d))); XCTAssertEqual((s["chat"] as! [String: Double])["side"], d > 0 ? 1 : -1) } }; on = r.chatting }
        print("CHATS IN 20 MINUTES:", chats); XCTAssertGreaterThan(chats, 5); XCTAssertLessThan(chats, 28); XCTAssertEqual(long / Double(chats), 6.4, accuracy: 0.4)
        }
    }

    // MARK: Apple Health
    /// Off until it is switched on. Ten minutes in a day ticks the workout off once, and it pays the same as doing it by hand.
    func testAWorkoutFromHealthCountsOnceADay() async {
        let gym = PretendGym(); func make() -> Store { Store(file: file, gym: gym, now: { self.day }) }
        let s = make(); s.start(with: "Tabby"); gym.all = [Moved(name: "run", minutes: 32.4)]; await s.syncHealth(); XCTAssertFalse(s.workoutDone); XCTAssertEqual(gym.asked, 0, "nobody is asked before it is switched on")
        gym.says = false; await s.useHealth(true); XCTAssertFalse(s.save.health); gym.says = true; gym.all = [Moved(name: "walk", minutes: 6)]; await s.useHealth(true); XCTAssertTrue(s.save.health); XCTAssertFalse(s.workoutDone, "too short")
        gym.all.append(Moved(name: "run", minutes: 5)); await s.syncHealth(); XCTAssertTrue(s.workoutDone); XCTAssertTrue(s.workoutWaiting); XCTAssertEqual(s.workoutNote, "11 min workout, from Health. Tap to fight."); XCTAssertFalse(s.messes.contains("workout")); XCTAssertEqual(s.save.coins, 0, "it pays when the fight starts")
        let b = make().finishWorkout(); XCTAssertEqual(b?.coins, 10); XCTAssertEqual(b?.pack, true); XCTAssertEqual(b?.title, "11 min workout"); let t = make(); XCTAssertEqual(t.save.coins, 10); XCTAssertEqual(t.save.packs, 1); XCTAssertFalse(t.workoutWaiting); XCTAssertNil(t.finishWorkout()); t.save.exercises.forEach { t.tick($0) }; XCTAssertNil(t.finishWorkout(), "once a day, whichever way")
        day = Calendar.current.date(byAdding: .day, value: 1, to: day)!; gym.all = []; let u = make(); await u.syncHealth(); XCTAssertFalse(u.workoutDone); u.save.exercises.forEach { u.tick($0) }; XCTAssertNotNil(u.finishWorkout()); gym.all = [Moved(name: "run", minutes: 40)]; await u.syncHealth(); XCTAssertFalse(u.fromHealth, "already paid today")
        day = Calendar.current.date(byAdding: .day, value: 1, to: day)!; let v = make(); v.save.exercises.indices.reversed().forEach { v.deleteExercises([$0]) }; XCTAssertFalse(v.hasWorkout); await v.syncHealth(); XCTAssertTrue(v.hasWorkout); XCTAssertEqual(v.workoutNote, "40 min run, from Health. Tap to fight."); await v.useHealth(false); XCTAssertFalse(v.save.health)
    }

    // MARK: Friends
    func testAReminderWaitsAndTheNextOneComesLater() {
        let s = make(); XCTAssertNil(s.save.note, "nobody asks before there is a cat"); s.start(with: "Tabby"); let n = s.save.note!; XCTAssertTrue(s.residents.contains { $0.cat == n.who }); let count = s.totalCount
        later(s, 40); XCTAssertEqual(s.save.note, n, "it waits, and nothing piles up"); XCTAssertEqual(s.totalCount, count, "it is no chore")
        s.anotherIdea(); XCTAssertEqual(s.save.note?.who, n.who); XCTAssertNotEqual(s.save.note?.idea, n.idea)
        let w = s.finishNote()!; XCTAssertEqual(w.who, n.who); XCTAssertEqual(s.hearts(n.who), 2); XCTAssertNil(s.save.note); XCTAssertNil(s.finishNote(), "it counts once")
        later(s, 2); XCTAssertNil(s.save.note); later(s, 1); XCTAssertNotNil(s.save.note); XCTAssertNotEqual(s.save.note?.who, n.who, "somebody else asks next")
        _ = s.finishNote(); s.remind(every: 7); later(s, 6); XCTAssertNil(s.save.note); s.remind(every: 1); XCTAssertNotNil(s.save.note); XCTAssertEqual(make().save.note, s.save.note)
    }
    func testAFinishedChoreBringsAHeartToGive() {
        let s = make(); s.start(with: "Tabby"); XCTAssertFalse(s.greet("Miso")); _ = s.finish(s.chores[0]); _ = s.finish(s.chores[1]); XCTAssertEqual(s.save.purse, 1, "one a day")
        XCTAssertFalse(s.greet("walker0")); XCTAssertTrue(s.greet("Miso")); XCTAssertEqual(s.hearts("Miso"), 1); XCTAssertEqual(s.save.purse, 0)
        later(s, 1); _ = s.finish(s.chores[0]); later(s, 1); _ = s.finish(s.chores[0]); XCTAssertEqual(s.save.purse, 2, "they keep"); XCTAssertTrue(s.greet("Miso")); XCTAssertFalse(s.greet("Miso"), "one a day for each of them"); XCTAssertTrue(s.greet("Olive"))
        later(s, 90); XCTAssertEqual(s.hearts("Miso"), 2, "they never go down")
    }
    func testPresentsPhotosAndVisits() async {
        let s = make(); s.start(with: "Ragdoll"); s.dress(["Hoodie", "Jeans"]); let far = HouseView.day
        for _ in 0..<60 where s.hearts("Biscuit") < Friendship.full { s.remind(every: 1); later(s, 1); if s.save.note?.who == "Biscuit" { _ = s.finishNote() } else { _ = s.finish(s.chores[0]); if !s.greet("Biscuit") { _ = s.finishNote() } } }
        XCTAssertEqual(s.hearts("Biscuit"), Friendship.full); XCTAssertEqual(s.save.gifts.filter { $0.who == "Biscuit" }.map(\.kind), [.photo, .visits, .toy])
        XCTAssertFalse(s.save.plushes.contains("Little Biscuit"), "not before it is opened"); for g in s.save.gifts { s.opened(g) }; XCTAssertTrue(s.save.gifts.isEmpty); XCTAssertTrue(s.littles.contains("Little Biscuit")); s.cuddle("Little Biscuit"); XCTAssertEqual(s.save.plush, "Little Biscuit")
        XCTAssertTrue(s.photoThings.contains { $0.name == "Photo with Biscuit" }); s.hang("Biscuit"); XCTAssertEqual(s.decor("Living room")["art"], "Photo with Biscuit"); s.choose(.named("Soot")); let again = make(); XCTAssertEqual(again.photo(of: "Biscuit")?["cat"] as? String, "Ragdoll", "a photo stays as it was"); XCTAssertEqual(again.photo(of: "Biscuit")?["fit"] as? String, "+Hoodie+Jeans")
        XCTAssertNotNil(again.hung(["set": again.decor("Living room")])["photo"]); XCTAssertNil(again.hung(["set": again.decor("Kitchen")])["photo"])
        let turns = Set((0..<60).map { again.caller(on: far + $0) }); XCTAssertTrue(turns.contains("Biscuit")); XCTAssertTrue(turns.contains(nil))
        for spec: [String: Any] in [["kind": "photo", "photo": again.photo(of: "Biscuit")!], ["kind": "plush", "name": "Little Biscuit"], ["kind": "gift"], ["kind": "local", "name": "Ragdoll", "me": "Ragdoll"]] { let img = await InkEngine.shared.still(spec, box: Box.cat, scale: 0.5); XCTAssertNotNil(img) }
    }
    func testEverybodyHasANameAndASaveFromBeforeStillOpens() throws {
        let s = make(), names = s.residents.map { s.called($0.cat) }; XCTAssertEqual(Set(names).count, 14); XCTAssertEqual(s.called("Ragdoll"), "Clover"); for n in ["Ragdoll", "Tabby", "Calico", "Siamese", "Tuxedo"] { XCTAssertFalse(names.contains(n)) }
        var old = try JSONSerialization.jsonObject(with: JSONEncoder().encode(s.save)) as! [String: Any]; for k in ["hearts", "seenOn", "purse", "every", "gifts", "photos"] { old[k] = nil }; old["coins"] = 77
        let r = Save.read(try JSONSerialization.data(withJSONObject: old)); XCTAssertEqual(r?.coins, 77); XCTAssertEqual(r?.every, 3); XCTAssertEqual(r?.hearts, [:])
    }
    /// With somebody on the seat the cat never gets on it, and it can go over to say hello.
    func testTheCatLeavesTheSeatToAGuest() {
        let plan = CatLife.plan(room: "Living room", seat: "Blue sofa", open: true, sleepy: false, bed: true, baked: nil, done: false, plush: "Bear", guest: true); XCTAssertFalse(plan.contains { $0.chair }); for d in plan { XCTAssertGreaterThanOrEqual(d.at.x, 0, d.name) }
        let cat = CatLife(); var now = 1000.0, met = false; cat.enter("a") { plan }; cat.ask([CatLife.hello], now: now); for _ in 0..<400 { now += 0.05; let p = cat.picture(now: now, order: nil, walking: false, left: false, calm: false); if p["kind"] as? String == "meet" { met = true; XCTAssertEqual(p["side"] as? Double, -1) } }; XCTAssertTrue(met)
    }
    /// Every way to say hello draws with everybody on the street and in the shops, takes the same time, and is kept.
    func testTheCatSaysHelloTheWayThatWasPicked() async {
        let s = make(); XCTAssertEqual(s.save.hello, "Wave"); s.sayHello(with: "Nonsense"); XCTAssertEqual(s.save.hello, "Wave"); let h = s.house; XCTAssertEqual(h.hellos, ["Wave", "Finger guns", "Fist bump"])
        for hi in h.hellos { s.sayHello(with: hi); XCTAssertEqual(make().save.hello, hi); XCTAssertEqual(Catalog.shared.lives[hi], Catalog.shared.lives["Wave"], "they all fit in the same time") }
        func same(_ spec: [String: Any]) async -> Bool { var a = spec, b = spec; a["hello"] = "Wave"; b["hello"] = "Fist bump"; a["still"] = true; b["still"] = true; let x = await InkEngine.shared.still(a, box: Box.stroll, scale: 0.4)?.dataProvider?.data as Data?, y = await InkEngine.shared.still(b, box: Box.stroll, scale: 0.4)?.dataProvider?.data as Data?; XCTAssertNotNil(x); return x == y }
        for who in ["Miso", "Blueberry", "Siamese", "guest", "skater"] { let r = await same(["kind": "meet", "name": who, "side": -1.0, "cat": "Soot", "fit": "None", "t": 1.0]); XCTAssertFalse(r, who) }
        for shop in h.shops { for (front, at) in [(false, shop.keeperAt), (true, shop.guests[0])] { let from = SIMD3(at.x < 0 ? -40.0 : 40, 14, 0.7)
            let mine = await same(["kind": "hello", "name": shop.name, "front": front, "day": 0, "cat": "Soot", "fit": "None", "t": 1.0, "at": [from.x, from.y, from.z]]), theirs = await same(["kind": "staff", "name": shop.name, "front": front, "day": 0, "me": "Soot", "mine": "None", "t": 3.0, "greet": 1.0, "from": [from.x, from.y, from.z]]); XCTAssertFalse(mine, shop.name); XCTAssertFalse(theirs, shop.name) } }
    }

    // MARK: Phone messages
    final class PretendPost: Post {
        var tapped: ((Message.About) -> Void)?, box: [Message] = []
        func allowed() async -> Bool? { true }
        func ask() async -> Bool { true }
        func send(_ m: [Message]) { box = m }
        func clear() {}
        func days(_ a: Message.About) -> [String] { box.filter { $0.about == a }.map(\.day) }
        func first(_ a: Message.About) -> String? { box.first { $0.about == a }?.title }
    }
    func testChoreMessagesCountWhatIsLeft() {
        let p = PretendPost(), s = Store(file: file, post: p, now: { self.day }); s.start(with: "Tabby"); XCTAssertTrue(p.box.isEmpty, "off until turned on")
        s.message(.chores, on: true); XCTAssertEqual(p.days(.chores).count, 14); XCTAssertEqual(p.days(.chores)[0], "2027-01-10"); XCTAssertEqual(p.first(.chores), "4 chores and a workout left"); XCTAssertEqual(p.box[0].body, "Tabby is ready when you are.")
        XCTAssertEqual(p.box[0].date, Calendar.current.date(from: DateComponents(year: 2027, month: 1, day: 10, hour: 19)))
        s.message(.chores, at: 11 * 60 + 30); XCTAssertEqual(p.days(.chores)[0], "2027-01-11", "that time has passed today"); s.message(.chores, at: 19 * 60)
        let e = s.save.exercises; e.forEach(s.tick); XCTAssertEqual(p.first(.chores), "4 chores left today"); s.tick(e[0])
        for c in s.chores.dropLast() { _ = s.finish(c) }; XCTAssertEqual(p.first(.chores), "1 chore and a workout left"); _ = s.finish(s.chores.last!); XCTAssertEqual(p.first(.chores), "Your workout is left today")
        s.tick(e[0]); XCTAssertTrue(s.allDone); XCTAssertEqual(p.days(.chores)[0], "2027-01-11", "nothing left, so nothing comes"); XCTAssertEqual(p.first(.chores), "4 chores and a workout left", "they are open again tomorrow")
        s.untick(s.chores[0]); XCTAssertEqual(p.first(.chores), "1 chore left today"); s.saveChore(Chore(title: "Post a letter", kind: .errand, daily: false)); XCTAssertEqual(p.first(.chores), "2 chores left today")
        s.message(.chores, on: false); XCTAssertTrue(p.box.isEmpty); s.message(.chores, on: true); XCTAssertTrue(Store(file: file, now: { self.day }).save.choreMessage)
    }
    func testChoreMessagesKnowWhatRemindersHasNext() async {
        let b = PretendBook(), p = PretendPost(), s = Store(file: file, book: b, post: p, now: { self.day }); b.today = { [unowned s] in s.today }; s.start(with: "Tabby"); s.chores.forEach(s.deleteChore); s.deleteExercises(IndexSet(s.save.exercises.indices)); s.message(.chores, on: true); XCTAssertTrue(p.box.isEmpty)
        b.all = [.init(id: "a", title: "Pay rent", due: "2027-01-12"), .init(id: "b", title: "Call mum", due: "2027-01-14")]; s.use(list: "Home", true); await s.sync(); XCTAssertTrue(s.chores.isEmpty)
        XCTAssertEqual(p.days(.chores).first, "2027-01-12"); XCTAssertEqual(p.first(.chores), "1 chore left today"); XCTAssertEqual(p.box[2].title, "2 chores left today")
        s.use(list: "Home", false); await s.sync(); XCTAssertTrue(p.box.isEmpty)
    }
    func testFriendMessagesSayWhatTheNeighbourWillSay() {
        let p = PretendPost(), s = Store(file: file, post: p, now: { self.day }); s.message(.friends, on: true); XCTAssertTrue(p.box.isEmpty, "no cat yet"); s.start(with: "Tabby"); let n = s.save.note!
        XCTAssertEqual(p.days(.friends), ["2027-01-13", "2027-01-16", "2027-01-19", "2027-01-22"], "ten o'clock has passed today"); XCTAssertEqual(p.first(.friends), "\(s.called(n.who)) has a thought"); XCTAssertEqual(p.box[0].body, Friendship.ideas[n.idea] + ".")
        s.message(.friends, at: 13 * 60); XCTAssertEqual(p.days(.friends)[0], "2027-01-10"); s.anotherIdea(); XCTAssertEqual(p.box[0].body, Friendship.ideas[s.save.note!.idea] + ".")
        _ = s.finishNote(); XCTAssertNil(s.save.note); let next = s.save.nextUp!; XCTAssertNotEqual(next.who, n.who); XCTAssertEqual(p.days(.friends)[0], "2027-01-13"); XCTAssertEqual(p.first(.friends), "\(s.called(next.who)) has a thought")
        let said = p.box[0]; later(s, 3); XCTAssertEqual(s.save.note, next, "the message told the truth"); XCTAssertEqual(p.box[0], said); XCTAssertNil(s.save.nextUp)
        later(s, 1); XCTAssertEqual(p.days(.friends)[0], "2027-01-16", "looking later doesn't bring the same one the day after"); s.remind(every: 1); XCTAssertEqual(p.days(.friends).count, 14)
        p.tapped?(.friends); XCTAssertEqual(s.knock, .friends)
    }
}
