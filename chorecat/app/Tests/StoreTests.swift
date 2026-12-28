import XCTest
@testable import Chorecat

@MainActor final class StoreTests: XCTestCase {
    var day = Calendar.current.date(from: DateComponents(year: 2027, month: 1, day: 10, hour: 12))!
    let file = URL.temporaryDirectory.appending(path: "\(UUID()).json")
    func make() -> Store { Store(file: file, now: { self.day }) }
    func later(_ s: Store, _ days: Int) { day = Calendar.current.date(byAdding: .day, value: days, to: day)!; s.refreshDay() }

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
        let s = make(); s.buyPack(); XCTAssertEqual(s.save.packs, 0); s.start(with: "Tabby"); s.earnFromFight(45); s.buyPack(); s.wear("Hoodie")
        let again = make(); XCTAssertEqual(again.save.coins, 5); XCTAssertEqual(again.save.packs, 1); XCTAssertEqual(again.save.outfit, "Hoodie"); XCTAssertEqual(again.catName, "Tabby")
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
    func testEveryRoomAndThingDraws() async {
        let h = Catalog.shared.house; XCTAssertEqual(h.rooms.count, 7); XCTAssertEqual(h.rooms.filter { $0.price == 0 }.map(\.name), h.rooms.map(\.name), "every room is open from the start"); var names: Set<String> = [], cost = h.rooms.map(\.price).reduce(0, +)
        for r in h.rooms {
            let img = await InkEngine.shared.still(["kind": "room", "name": r.name, "night": true, "set": r.start], box: CGRect(x: -280, y: -500, width: 560, height: 600), scale: 0.5); XCTAssertNotNil(img); XCTAssertEqual(r.labels.count, h.spots.count)
            for spot in h.spots { XCTAssertTrue(r.things[spot]!.contains { $0.name == r.start[spot] }, "\(r.name) \(spot)"); XCTAssertEqual(r.things[spot]!.first { $0.name == r.start[spot] }?.price, 0)
                for t in r.things[spot]! where names.insert(t.name).inserted { cost += t.price; let img = await InkEngine.shared.still(["kind": "thing", "room": r.name, "spot": spot, "name": t.name], box: h.views[spot]!, scale: 0.5); XCTAssertNotNil(img, t.name) } }
        }
        XCTAssertEqual(names.count, 45 + 19 + 12 + 11, "every name is used once"); print("COINS TO FILL THE HOUSE:", cost)
        for k in ChoreKind.allCases { XCTAssertNotNil(h.places[k.rawValue]) }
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
}
