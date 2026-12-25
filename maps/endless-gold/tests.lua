-- Each function plays one match in the fake engine (scripts/fake-engine.lua).

local function basesFor(double)
  local fitting = {}
  for _, base in ipairs(BASES) do if base.double == double then fitting[#fitting + 1] = base end end
  return fitting
end

-- The button on screen that starts with a text.
local function shown(id, text)
  for _, d in ipairs(dialogs) do
    if d.shownTo == id then
      for _, b in ipairs(d.buttons) do if b.text:sub(1, #text) == text then return b.text end end
    end
  end
end
local function look(id, base)
  for _ = 1, 3 do
    if not shown(id, base.name .. " (") then click(id, shown(id, "More bases")) end
  end
  click(id, shown(id, base.name .. " (") or base.name)
  advance(LOOK_TIME)
end
local function take(id, base) look(id, base); click(id, "Take this base") end

-- picks are numbers in the list of bases, one per player.
local function start(humans, modeName, races, picks)
  picks = picks or { 1, 5, 2, 10, 11, 6, 7, 12 }
  HUMANS = humans
  config(); main(); advance(1)
  click(0, modeName)
  for id = 0, humans - 1 do
    click(id, races[id % #races + 1])
    take(id, BASES[picks[id + 1]])
  end
  assert(started, "match started")
end

local function restart()
  reset()
  site, mines, income, gates, isWall, isGate = {}, {}, {}, {}, {}, {}
  mode, race, out, started, gameOver, attackers, wave = nil, {}, {}, false, false, {}, 0
  seats, company, nextRoad, spawnMarks = {}, {}, {}, {}
  fortRoads, meetings, roundDialog = {}, {}, nil
  meals, spelled, castClock = {}, {}, 0.0
  titansBought = {}
  scoreboard, scoreRows, watched = nil, {}, {}
  king, queued, bounty, fort, guards, toldToWait = nil, {}, {}, {}, {}, {}
end

-- Halls and mines are 512 wide, so nothing may stand within 256 of their middle, and trees are 128 wide.
local function checkSpots(spots, name)
  for i, a in ipairs(spots) do
    for j = 1, i - 1 do
      local b = spots[j]
      assert(math.max(math.abs(a.x - b.x), math.abs(a.y - b.y)) >= 512, "overlap in " .. name)
    end
    for _, t in ipairs(trees) do
      assert(math.max(math.abs(t.x - a.x), math.abs(t.y - a.y)) >= 320, "tree in the way in " .. name)
    end
  end
end

local function count(id, type)
  local n = 0
  for _, u in ipairs(owned(id)) do if u.type == type and u.life > 0 then n = n + 1 end end
  return n
end

local function razeBase(id)
  for _, u in ipairs(owned(id)) do if STRUCTURES[u.type] then kill(u) end end
  advance(1)
end

return {
  ["every race starts with a hall, 6 workers and the right resources"] = function()
    for i, r in ipairs(RACES) do
      restart()
      local other = RACES[i % #RACES + 1]
      start(2, "Co-op against waves", { r.name, other.name })
      for id, want in pairs({ [0] = r, [1] = other }) do
        assert(count(id, want.hall) == 1 and count(id, want.worker) == 6, want.name .. " start")
        assert(state(id, PLAYER_STATE_FOOD_CAP_CEILING) == 100000, "no food cap")
        assert(state(id, PLAYER_STATE_RESOURCE_GOLD) == 2500, "gold")
        assert(state(id, PLAYER_STATE_RESOURCE_LUMBER) == 500, "lumber")
        for _, hero in ipairs(CUSTOM_HEROES) do assert(techMax[id .. hero] == 1, "one of each custom hero") end
      end
    end
  end,

  ["waves come at 3:30 then every minute, and grow"] = function()
    start(2, "Co-op against waves", { "Orc", "Undead" })
    advance(209); assert(wave == 0, "no wave before 3:30")
    advance(2); assert(wave == 1, "wave 1 at 3:30")
    assert(#attackers == 2 * waveSize(1), "wave 1 size")
    advance(58); assert(wave == 1, "no early wave 2")
    advance(2); assert(wave == 2, "wave 2 at 5:00")
    advance(60 * 40); assert(wave == 42, "still going at wave 42, got " .. wave)
    assert(#attackers <= MAX_WAVE_UNITS, "unit cap")
    local grown = 6000 * 1.05 ^ 42
    assert(king.level == 43 and king.maxLife == math.floor(grown + 42 * 3 * 25), "king grows and levels")
    for _, spell in ipairs(KING_SPELLS) do assert(king.skills[spell] >= 10, "king learns " .. spell) end
    local towers, keep = 0, 0
    for _, u in ipairs(owned(FOE)) do
      if u.type == "n0CT" then towers = towers + 1; assert(u.maxLife == math.floor(100 * 1.05 ^ 42), "towers grow too") end
      if u.type == "n0CK" then keep = keep + 1 end
    end
    assert(towers == 16 and keep == 1 and #guards == 17, "full fortress")
    assert(not next(results), "endless")
  end,

  ["one hero per town hall tier"] = function()
    start(2, "Co-op against waves", { "Draenei", "Human" })
    local altar = startTraining(0, "O0DE"); advance(1); assert(not altar.lastOrder, "first hero")
    altar = startTraining(0, "O0DX"); advance(1); assert(altar.lastOrder == 851976, "second is cancelled at tier 1")
    techCount["0oDh2"] = 1
    altar = startTraining(0, "O0DX"); advance(1); assert(altar.lastOrder == 851976, "three counted at tier 2")
    techCount["0oDh3"] = 1
    altar = startTraining(0, "hfoo"); advance(1); assert(not altar.lastOrder, "other units are left alone")
    techCount = {}
  end,

  ["co-op is won by killing the king"] = function()
    start(2, "Co-op against waves", { "Human", "Night Elf" })
    advance(300); kill(king)
    assert(results[0] == "win" and results[1] == "win")
  end,

  ["co-op is lost only when both bases fall"] = function()
    start(2, "Co-op against waves", { "Human", "Human" })
    advance(200); razeBase(0)
    assert(not next(results), "partner fights on")
    advance(60)
    for i = #attackers - 2, #attackers do assert(attackers[i].target == 1, "new waves target the survivor") end
    razeBase(1)
    assert(results[0] == "loss" and results[1] == "loss")
  end,

  ["solo co-op works and offers no 1v1"] = function()
    HUMANS = 1
    config(); main(); advance(1)
    assert(not hasButton("1v1"), "1v1 hidden")
    click(0, "Co-op against waves"); click(0, "Undead"); take(0, BASES[3])
    advance(250); assert(#attackers == waveSize(1))
    razeBase(0); assert(results[0] == "loss")
  end,

  ["1v1 has rounds for both players and ends when a base falls"] = function()
    start(2, "1v1", { "Orc", "Human" })
    assert(alliance["0-1"] == bj_ALLIANCE_UNALLIED, "enemies")
    assert(#mines == 1 * 2, 'one mine each')
    advance(209); assert(#owned(FOE) == 0, "three and a half minutes to set up")
    advance(2); assert(wave == 1 and #owned(FOE) == 2 * waveSize(1), "creeps for both")
    assert(not king and attackers[1].target == 0 and attackers[#attackers].target == 1, "no king in 1v1")
    advance(60); assert(wave == 2, "one round a minute")
    razeBase(1)
    assert(results[0] == "win" and results[1] == "loss")
  end,

  ["1v1 is won when the opponent leaves"] = function()
    start(2, "1v1", { "Orc", "Human" })
    leave(1); assert(results[0] == "win")
  end,

  ["idle players get defaults"] = function()
    HUMANS = 2
    config(); main(); advance(400)
    assert(started and mode == "co-op" and race[0] == 1 and race[1] == 1)
    assert(site[0] and site[1] and site[0] ~= site[1], "a base each")
  end,

  ["trees never fall, and mines refill"] = function()
    start(1, "Co-op against waves", { "Human" })
    local t = trees[1]
    assert(t.life == 1000000)
    t.life = 0; fireDeath(t); assert(t.life == 1000000, "tree stands again")
    mines[1].resource = 5; advance(30); assert(mines[1].resource == 1000000, "mine refilled")
  end,

  ["co-op players share a double base with a mine each"] = function()
    for i, base in ipairs(basesFor(true)) do
      restart()
      start(2, "Co-op against waves", { "Orc", "Blood Orc" }, { 12 + i, 12 + i })
      advance(5)
      assert(#mines == 2 and site[0] == base and site[1] == base, "shared " .. base.name)
      checkSpots({ owned(0)[1], owned(1)[1], mines[1], mines[2] }, base.name)
    end
  end,

  ["rounds scale and special rounds land on time"] = function()
    assert(waveSize(1) == 6 and waveSize(10) == 15 and waveSize(20) == 25 and waveSize(99) == 30)
    assert(waveTypes(1) == 2 and waveTypes(10) == 4 and waveTypes(20) == 6 and waveTypes(30) == 8 and waveTypes(99) == 8)
    for n = 1, 40 do
      local kind = waveKind(n)
      assert((kind == "air") == (n % 10 == 0) and (kind == "fortified") == (n % 10 == 7), "round " .. n)
      for i = 1, waveSize(n) do
        local type = waveUnitType(n, i)
        assert((FLYERS[type] or false) == (kind == "air") and (type == "n00F") == (kind == "fortified"))
      end
    end
    assert(math.abs(waveHealth(10) - 1.69) < 0.01 and math.abs(waveDamage(30) - 3.12) < 0.01)
    start(1, "Co-op against waves", { "Human" })
    advance(211); assert(attackers[1].unit.maxLife == 100, "round 1 is not boosted")
    advance(540); assert(wave == 10 and attackers[#attackers].unit.maxLife == 168 and attackers[#attackers].unit.damage[0] == 14)
    strengthen(attackers[1].unit, waveHealth(2000), waveDamage(2000)) -- no overflow
  end,

  ["gates open, close and lock, and die with their building"] = function()
    start(2, "Co-op against waves", { "Blood Orc", "Human" })
    local u = build(0, "hBT1", 5000, 5000)
    local gate = gates[1]
    advance(1); assert(gate.door.type == "BBT1" and gate.door.open and u.color[4] == 0, "vertical gate starts open")
    local friend = CreateUnit(Player(1), "hfoo", 5000, 5100, 0.0)
    local flyer = CreateUnit(Player(FOE), "ugar", 5000, 5100, 0.0)
    advance(1); assert(gate.door.open, "ignores friends and flyers")
    local enemy = CreateUnit(Player(FOE), "ugho", 5000, 5100, 0.0)
    advance(1); assert(gate.door.open, "waits for the friend in the doorway")
    advance(2); assert(not gate.door.open, "but not for long")
    kill(enemy); advance(1); assert(gate.door.open)
    friend.x = 5400; enemy = CreateUnit(Player(FOE), "ugho", 5000, 5100, 0.0)
    advance(1); assert(not gate.door.open, "closes on enemies")
    enemy.y = 5800; advance(1); assert(not gate.door.open, "does not flap"); enemy.y = 5100
    assert(blockedCount() == 16 and blockedCells["5016,5080"], "blocks 2x8 cells")
    kill(enemy); advance(1); assert(gate.door.open and blockedCount() == 0, "opens again")
    cast(u, "A0LK"); assert(not gate.door.open and gate.locked, "locks")
    cast(u, "A0LK"); assert(gate.door.open, "unlocks")
    cast(u, "A0LK"); assert(blockedCount() == 16, "a locked gate blocks")
    local old = gate.door
    u.type = "hBT2"; upgrade(u)
    assert(old.removed and gate.door.type == "BBT2" and not gate.door.open, "new look, still locked")
    assert(u.color[4] == 0, "still hidden after an upgrade")
    kill(u); advance(1); assert(gate.door.removed and #gates == 0 and blockedCount() == 0, "gone with the building")
  end,

  ["walls do not keep a player alive, and stuck attackers break them"] = function()
    start(1, "Co-op against waves", { "Human" })
    advance(211)
    local a = attackers[1].unit
    local wall = build(0, "hHH1", a.x + 100, a.y)
    advance(25); assert(a.victim == wall, "stuck attacker hits the wall")
    wall.life = 0; a.victim = nil; a.order = 0
    advance(5); assert(a.order == 1 and not a.victim, "then goes for the base")
    build(0, "hHH1", 0, 0)
    for _, u in ipairs(owned(0)) do if u.type == "htow" then kill(u) end end
    advance(2); assert(results[0] == "loss", "a wall is not a base")
  end,

  ["every base is on the menu, and a full one leaves it"] = function()
    HUMANS = 1
    config(); main(); advance(1); click(0, "Co-op against waves"); click(0, "Human")
    for _, base in ipairs(BASES) do look(0, base); click(0, "Look at another") end
    restart(); HUMANS = 3
    config(); main(); advance(1); click(0, "Co-op against waves")
    for id = 0, 2 do click(id, "Human") end
    take(0, BASES[13]); assert(shown(1, "Miller"), "others keep choosing")
    look(1, BASES[14]); click(1, "Look at another")
    assert(shown(1, "Kingsfork (") and shown(1, "Kingsfork ("):find("join Player 1"), "room for an ally")
    take(1, BASES[13])
    look(2, BASES[14]); click(2, "Look at another"); assert(not shown(2, "Kingsfork"), "full")
    take(2, BASES[1]); assert(started and #mines == 3)
  end,

  ["eight players in co-op"] = function()
    start(8, "Co-op against waves", { "Human", "Orc", "Naga" })
    assert(#mines == 8 and king.maxLife == 24000, "a mine each and a tougher king, got " .. king.maxLife)
    for i, a in ipairs(mines) do for j = 1, i - 1 do assert(a.x ~= mines[j].x or a.y ~= mines[j].y) end end
    advance(211); assert(#attackers == 8 * waveSize(1), "creeps for everyone")
    advance(60 * 12); local per = {}
    for _, a in ipairs(attackers) do per[a.target] = (per[a.target] or 0) + 1 end
    for id = 0, 7 do assert(per[id] == 25, "a fair share each") end
    train(7, "hfoo"); advance(60); assert(#owned(16) == 2 and alliance["16-0"] == bj_ALLIANCE_ALLIED_VISION)
    kill(king); for id = 0, 7 do assert(results[id] == "win") end
  end,

  ["eight players in versus, last one standing"] = function()
    start(8, "Versus, last one standing", { "Human", "Orc" })
    assert(alliance["0-7"] == bj_ALLIANCE_UNALLIED and alliance["9-1"] == bj_ALLIANCE_UNALLIED and alliance["9-0"] == bj_ALLIANCE_ALLIED_VISION)
    razeBase(1); assert(not next(results), "the others play on")
    train(0, "hfoo"); train(7, "hfoo"); advance(211)
    local aims = {}
    for _, a in ipairs(attackers) do local o = a.unit.owner.id; if o > 8 then aims[o] = a.target end end
    assert(aims[9] == 2 and aims[16] == 0, "armies go to the next player in line")
    for id = 2, 7 do razeBase(id) end
    assert(results[0] == "win" and results[7] == "loss", "last one wins")
  end,

  ["allies can share every base, big or not"] = function()
    for i, base in ipairs(BASES) do
      restart()
      start(2, "Co-op against waves", { "Orc", "Human" }, { i, i })
      advance(5)
      assert(#mines == 2 and seats[0] == 1 and seats[1] == 2, "shared " .. base.name)
      checkSpots({ owned(0)[1], owned(1)[1], mines[1], mines[2] }, base.name)
    end
  end,

  ["random race and base, alone or together"] = function()
    local plain = GetRandomInt
    local function begin(humans, modeName)
      restart(); HUMANS = humans
      config(); main(); advance(1); click(0, modeName)
    end
    local function run()
      for pick = 1, #RACES do
        GetRandomInt = function(a, b) return math.min(b, pick) end
        begin(1, "Co-op against waves"); click(0, "Random")
        assert(race[0] == pick, "race " .. pick)
        assert(not shown(0, "Random, build together"), "nobody to build with")
        click(0, "Random"); assert(started and site[0] == BASES[pick])
      end
      GetRandomInt = function(a, b) return b end
      begin(4, "Co-op against waves")
      for id = 0, 3 do click(id, "Human") end
      click(0, "Random"); assert(site[0] == BASES[18])
      click(1, "Random, build together"); assert(site[1] == BASES[17], "not with someone who wants to be alone")
      click(2, "Random, build together"); assert(site[2] == site[1] and seats[1] == 1 and seats[2] == 2, "together")
      click(3, "Random, build together"); assert(site[3] == BASES[16] and started and #mines == 4, "a full base is left alone")
      begin(2, "Co-op against waves")
      for id = 0, 1 do click(id, "Human") end
      take(0, BASES[3]); click(1, "Random, build together"); assert(site[1] == BASES[3] and started, "joins a teammate who chose")
      begin(2, "1v1")
      for id = 0, 1 do click(id, "Human") end
      assert(not shown(0, "Random, build together"), "not against each other")
      click(0, "Random"); click(1, "Random"); assert(site[0] ~= site[1] and started, "a base each")
    end
    local fine, problem = pcall(run)
    GetRandomInt = plain
    assert(fine, problem)
  end,

  ["two players who take the last place at once do not both get it"] = function()
    HUMANS = 3
    config(); main(); advance(1); click(0, "Co-op against waves")
    for id = 0, 2 do click(id, "Human") end
    for id = 0, 2 do click(id, shown(id, BASES[1].name)) end
    advance(LOOK_TIME)
    for id = 0, 2 do click(id, "Take this base") end
    assert(site[0] == BASES[1] and site[1] == BASES[1] and not site[2] and not started, "two in, one out")
    assert(seats[0] == 1 and seats[1] == 2 and not shown(2, BASES[1].name), "and the full base is off the list")
    take(2, BASES[2]); assert(started and #mines == 3)
  end,

  ["a player who leaves while picking gives the place back"] = function()
    HUMANS = 4
    config(); main(); advance(1); click(0, "Co-op against waves")
    for id = 0, 3 do click(id, "Human") end
    take(0, BASES[1]); take(1, BASES[1])
    look(3, BASES[2])
    leave(0); leave(3)
    assert(not site[0] and not started)
    take(2, BASES[1])
    assert(started and seats[1] == 2 and seats[2] == 1, "the free hall, not the taken one")
    advance(120); assert(not site[3] and #mines == 2, "old timers of leavers do nothing")
  end,

  ["the next player picks the mode when the host leaves"] = function()
    HUMANS = 3
    config(); main(); advance(1); leave(0)
    click(1, "Co-op against waves")
    click(1, "Orc"); click(2, "Orc"); take(1, BASES[1]); take(2, BASES[1])
    assert(started and #mines == 2)
    advance(60); assert(mode == "co-op")
  end,

  ["eight idle players each get their own base"] = function()
    HUMANS = 8
    config(); main(); advance(100)
    assert(started and #mines == 8)
    for a = 0, 7 do for b = 0, a - 1 do assert(site[a] ~= site[b], "a base each") end end
  end,

  ["every entrance gets an equal share of each round"] = function()
    for i, base in ipairs(BASES) do
      restart()
      start(1, "Co-op against waves", { "Human" }, { i })
      advance(211 + 120)
      assert(#creepRoads(0) == 1 and wave == 3)
      local per, kinds = {}, {}
      for _, a in ipairs(attackers) do
        per[a.road] = (per[a.road] or 0) + 1
        kinds[a.road] = kinds[a.road] or {}; kinds[a.road][a.unit.type] = true
      end
      local low, high = 999, 0
      for _, road in ipairs(creepRoads(0)) do
        low, high = math.min(low, per[road] or 0), math.max(high, per[road] or 0)
        local n = 0; for _ in pairs(kinds[road]) do n = n + 1 end
        assert(n >= 2, "a mix of units at " .. base.name)
      end
      assert(high - low <= 1, "uneven at " .. base.name)
    end
  end,

  ["flyers keep to the roads, also when a base has fallen"] = function()
    start(3, "Versus, last one standing", { "Human" }, { 2, 5, 8 })
    advance(211)
    local a = attackers[1]; a.unit.type = "ugar"
    local id, spot = a.target, a.road[1]
    a.unit.x, a.unit.y = spot[1] + 400, spot[2]; a.unit.order = 1; a.step = 1; followRoads(); assert(a.step == 1, "cuts no corners")
    a.unit.x = spot[1] + 200; followRoads(); assert(a.step == 2)
    a.road = nil; a.unit.x, a.unit.y = home(id); razeBase(id); a.unit.order = 0; pushAttackers()
    local lane = a.road; assert(a.goal ~= id and lane and a.step <= 3, "leaves by the road")
    local ends = false; for _, l in ipairs(site[a.goal].lanes) do ends = ends or l[#l] == lane[#lane] end
    assert(ends, "to the next base's entrance")
    for step = a.step, #lane do a.unit.x, a.unit.y = lane[step][1], lane[step][2]; a.unit.order = 1; followRoads() end
    assert(not a.road, "through the entrance"); a.unit.order = 0; pushAttackers(); assert(not a.road and a.unit.order == 1, "then its buildings")
  end,

  ["attackers follow their road, and break a wall that closes it"] = function()
    start(1, "Co-op against waves", { "Human" }, { 2 })
    advance(211)
    local a, b = attackers[1], attackers[2]
    local road = a.road
    assert(road == b.road, "one front in co-op")
    for step = 1, #road - 1 do
      a.unit.x, a.unit.y = road[step][1], road[step][2]; advance(1.1)
      assert(a.step == step + 1, "on to the next part")
    end
    local wall = build(0, "hHH1", road[#road - 1][1], road[#road - 1][2])
    a.unit.x = a.unit.x + 1500; advance(1.1)
    assert(a.unit.victim == wall and a.road, "breaks the wall instead of walking around")
    wall.life = 0; a.unit.order = 0; a.unit.x, a.unit.y = road[#road][1], road[#road][2]; advance(1.1)
    assert(not a.road and a.unit.order == 1, "through the entrance, then to the hall")
  end,

  ["12 single bases, with one mine"] = function()
    assert(#basesFor(false) == 12 and #basesFor(true) == 6)
    for pick, base in ipairs(basesFor(false)) do
      restart()
      start(1, "Co-op against waves", { "Human" }, { pick })
      advance(8)
      assert(#mines == 1 and site[0] == base, "one mine in " .. base.name)
      checkSpots({ owned(0)[1], mines[1] }, base.name)
    end
    local seen = {}
    assert(#trees > 2500, "trees: " .. #trees)
    for _, t in ipairs(trees) do
      assert(t.x > VIEW.left - 512 and t.x < VIEW.right + 512 and t.y > VIEW.bottom - 256 and t.y < VIEW.top + 256, "tree off the map")
      assert(not seen[t.x .. "," .. t.y], "two trees in one spot")
      seen[t.x .. "," .. t.y] = true
    end
  end,

  ["the enemy base is top right and sends the waves"] = function()
    start(2, "Co-op against waves", { "Human", "Orc" })
    assert(king.x > 8000 and king.y > 8000, "king top right")
    for _, base in ipairs(BASES) do
      for _, hall in ipairs(base.halls) do assert(math.sqrt((hall[1] - KING_SPOT[1]) ^ 2 + (hall[2] - KING_SPOT[2]) ^ 2) > 5500, base.name .. " is too close to the king") end
    end
    advance(211 + 60 * 25)
    for _, a in ipairs(attackers) do
      assert(a.unit.x > 8000 and a.unit.y > 8000, "creeps come from the enemy base")
    end
  end,

  ["two players cannot take the same base"] = function()
    HUMANS = 2
    config(); main(); advance(1); click(0, "1v1")
    click(0, "Orc"); click(1, "Orc")
    look(0, BASES[3]); look(1, BASES[3])
    click(0, "Take this base"); click(1, "Take this base")
    assert(not started, "second player must pick again")
    look(1, BASES[4]); click(1, "Look at another"); assert(not started, "looking is not taking")
    take(1, BASES[4]); assert(#signs == 0 and #fog == 0, "signs are gone")
    assert(started and site[1] == BASES[4])
  end,

  ["income pays every minute, with the rounds"] = function()
    start(2, "Co-op against waves", { "Human", "Orc" })
    advance(59); assert(state(0, PLAYER_STATE_RESOURCE_GOLD) == 2500, "nothing early")
    advance(2); assert(state(0, PLAYER_STATE_RESOURCE_GOLD) == 2600, "first pay")
    advance(180); assert(wave == 1 and state(1, PLAYER_STATE_RESOURCE_GOLD) >= 2900, "paid with wave 1")
    assert(income[0] == 110, "co-op income grows")
  end,

  ["income also pays a fifth of it in lumber"] = function()
    start(1, "Co-op against waves", { "Human" })
    local before = state(0, PLAYER_STATE_RESOURCE_LUMBER)
    income[0] = 129; advance(61); assert(state(0, PLAYER_STATE_RESOURCE_LUMBER) == before + 25, "rounded down")
  end,

  ["the scoreboard follows every race"] = function()
    for _, r in ipairs(RACES) do
      restart()
      start(2, "Co-op against waves", { r.name, "Human" })
      local cells = scoreboard.cells
      assert(scoreboard.rows == 3 and scoreboard.title == "Before round 1", "a row each")
      assert(cells["1,1"] == "+100" and cells["1,2"] == "+20" and cells["1,8"] == "-", "income, no heroes yet")
      local hero = CreateUnit(Player(0), "Obla", 0, 0, 0); hero.level = 7; watchHero(hero)
      techCount["0" .. SCORE_RESEARCH[r.name][2][1]] = 4; techCount["0R0UH"] = 2
      advance(2)
      assert(cells["1,5"]:sub(1, 1) == "4" and cells["1,6"] == "2" and cells["1,8"] == "7", "research and hero levels")
      assert(cells["2,8"] == "-", "each their own")
      hero.life = 0; advance(1); assert(cells["1,8"] == "|cff8080807|r", "a fallen hero is gray")
      advance(210); assert(scoreboard.title == "Round 1", "the round")
      out[1] = true; advance(1); assert(cells["2,8"] == "out", "a beaten player stays on the board")
    end
  end,

  ["repair research reaches every worker, old and new"] = function()
    start(2, "Co-op against waves", { "Human", "Blood Orc" })
    advance(3); techCount["0R00R"] = 3
    local late = train(0, "hpea")
    advance(3)
    assert(late.levels.Ahrp == 4, "new worker")
    for _, u in ipairs(owned(0)) do assert(not u.levels or u.levels.Ahrp == 4, "all workers") end
    for _, u in ipairs(owned(1)) do assert(not u.levels, "other player keeps level 1") end
  end,

  ["trained units spawn outside the entrances and march on the enemy alone"] = function()
    start(2, "1v1", { "Undead", "Night Elf" }, { 9, 2 })
    local price = UNIT_GOLD.uabo
    train(0, "uabo"); train(0, "uaco"); train(0, "Udea")
    assert(income[0] == BASE_INCOME + math.ceil(price / 20) and income[1] == BASE_INCOME, "only the trainer earns, at once")
    assert(#owned(9) == 0 and count(0, "uabo") == 0 and count(0, "Udea") == 1, "armies wait for round 1, heroes stay")
    advance(211); assert(#owned(9) == 2, "alone, every unit comes twice")
    train(0, "uabo"); advance(30); assert(#owned(9) == 2 and #queued[0] == 1, "waits for the next round")
    advance(30); assert(wave == 2 and #owned(9) == 4 and #queued[0] == 0, "marches with round 2")
    for _, a in ipairs(attackers) do
      if a.from then
        assert(a.from == 0 and a.target == 1 and a.unit.owner.id == 9 and a.unit.order == 1, "attacks the enemy on its own")
        local goal = a.road[#a.road]
        assert(math.abs(goal[1] - BASES[2].halls[1][1]) < 6000 and math.abs(goal[2] - BASES[2].halls[1][2]) < 6000, "ends at the enemy")
      end
    end
    assert(alliance["9-1"] == bj_ALLIANCE_UNALLIED and alliance["9-0"] == bj_ALLIANCE_ALLIED_VISION and alliance["9-8"] == bj_ALLIANCE_ALLIED)
    research(0, "Rume", 3); advance(1); assert(techCount["9Rume"] == 3, "armies get their player's research")
  end,

  ["alone every unit comes twice, together once each, all in front of the entrance"] = function()
    for i, base in ipairs(BASES) do
      local function spots(id)
        local found = {}
        for _, a in ipairs(attackers) do if a.from == id then found[#found + 1] = a.road[1] end end
        return found
      end
      restart(); start(1, "Co-op against waves", { "Human" }, { i })
      train(0, "hfoo"); advance(211)
      local own = spots(0)
      assert(#own == 2, "alone in " .. base.name)
      for _, spot in ipairs(own) do
        local near = false
        for _, lane in ipairs(base.lanes) do near = near or lane[#lane - 1][1] == spot[1] and lane[#lane - 1][2] == spot[2] end
        assert(near, "right outside an entrance")
      end
      restart(); start(2, "Co-op against waves", { "Human", "Orc" }, { i, i })
      train(0, "hfoo"); train(1, "ogru"); advance(211)
      local a, b = spots(0), spots(1)
      assert(#a == 1 and #b == 1, "one each in " .. base.name)
      assert(a[1][1] == b[1][1] and a[1][2] == b[1][2], "side by side in " .. base.name)
      local x, y = owned(9)[1].x - owned(10)[1].x, owned(9)[1].y - owned(10)[1].y
      assert(math.abs(x) + math.abs(y) == 840, "a half each in " .. base.name)
      razeBase(1); train(0, "hfoo"); releaseArmy(0, true); assert(#spots(0) == 3, "twice once the ally is out")
    end
  end,

  ["spawn points are marked, and change when an ally is out"] = function()
    local function marks() local n = 0; for _ in pairs(spawnMarks) do n = n + 1 end; return n end
    start(1, "Co-op against waves", { "Human" }, { 2 }); assert(marks() == 1, "alone")
    restart(); start(2, "Co-op against waves", { "Human", "Orc" }, { 2, 2 })
    assert(marks() == 1); for _, m in pairs(spawnMarks) do assert(m.text == GetPlayerName(Player(0)) .. " + " .. GetPlayerName(Player(1)), "both names") end
    razeBase(1); advance(2.1); assert(marks() == 1)
    for _, m in pairs(spawnMarks) do assert(m.text == GetPlayerName(Player(0)), "yours alone now") end
  end,

  ["armies have a limit and the rest wait"] = function()
    start(8, "Co-op against waves", { "Human" })
    for _ = 1, 40 do train(0, "hfoo") end
    advance(211); assert(#owned(9) == 30 and #queued[0] == 25, "30 each with eight players")
    for i = 1, 4 do kill(owned(9)[i], owned(FOE)[1]) end
    advance(1.1); assert(#queued[0] == 25, "room alone does not start a march")
    advance(60); local alive = 0
    for _, u in ipairs(owned(9)) do if u.life > 0 then alive = alive + 1 end end
    assert(alive == 30 and #queued[0] == 23, "the next march with the next round")
  end,

  ["rock legends cost gold and count as heroes"] = function()
    start(2, "Co-op against waves", { "Naga", "Human" })
    local p, G_, T_ = Player(0), PLAYER_STATE_RESOURCE_GOLD, PLAYER_STATE_RESOURCE_HERO_TOKENS
    assert(techMax["0O0JG"] == 1 and techMax["1O0NP"] == 1, "one of each")
    advance(2); SetPlayerState(p, G_, 1500); SetPlayerState(p, T_, 0) -- the game takes the free hero
    local jerry = buyHero(0, "O0JG")
    assert(state(0, G_) == 500 and state(0, T_) == 1, "paid, and the free hero is back")
    local watching = false
    for _, h in ipairs(watched) do watching = watching or h == jerry end
    assert(watching, "his aura grows")
    buyHero(0, "O0NP"); assert(state(0, G_) == 1500, "refund for a second hero at tier 1")
  end,

  ["jerry's bears each get a color"] = function()
    start(1, "Co-op against waves", { "Human" })
    local a, b = summon(0, "n0DB"), summon(0, "n0DB")
    assert(a.color and b.color and a.color[1] .. a.color[2] ~= b.color[1] .. b.color[2])
    assert(not summon(0, "nwna").color)
  end,

  ["jose's cheese stick hurts, slows and heals"] = function()
    start(2, "1v1", { "Human", "Orc" })
    local cat, foe, far, own = CreateUnit(Player(0), "O0JC", 0, 0, 0), CreateUnit(Player(1), "hfoo", 100, 0, 0), CreateUnit(Player(1), "hfoo", 900, 0, 0), CreateUnit(Player(0), "hfoo", 50, 0, 0)
    foe.life, foe.maxLife, cat.maxLife, cat.life = 5000, 5000, 1000, 100
    local before, mine = far.life, own.life
    cast(cat, CHEESE_STICK)
    assert(foe.life == 5000 - CHEESE.blast[1] and foe.speed == 150, "explosion and slow")
    assert(cat.life == 100 + 10 * CHEESE.joy[1], "pure joy")
    advance(9)
    assert(foe.life == 5000 - CHEESE.blast[1] - 8 * CHEESE.mud[1] and foe.speed == 300, "mud butt, then it wears off")
    assert(far.life == before and own.life == mine, "nobody else")
  end,

  ["the kush palace stands in the middle"] = function()
    start(1, "Co-op against waves", { "Human" })
    local found
    for _, u in ipairs(units) do if u.type == "n0LS" then found = u end end
    assert(found and found.x == CENTER[1] and found.y == CENTER[2])
    assert(#ROCKERS == 15, "the Grateful Dead, three guests and a cat")
    local shop
    for _, u in ipairs(units) do if u.type == "n0LI" then shop = u end end
    assert(shop and math.abs(shop.x - found.x) > 600, "the item shop stands clear of the bears")
    local cantina
    for _, u in ipairs(units) do if u.type == "n0RC" then cantina = u end end
    assert(cantina and cantina.x - found.x > 600, "so does the cantina")
  end,

  ["kills pay gold, with a bonus for summoned units"] = function()
    start(2, "1v1", { "Human", "Orc" })
    train(0, "hgry"); advance(211)
    local function gold(id) return state(id, PLAYER_STATE_RESOURCE_GOLD) end
    local tower, creep, dragon = CreateUnit(Player(1), "tH11", 0, 0, 0), owned(FOE)[1], owned(9)[1]
    local before = gold(1)
    kill(creep, tower); assert(gold(1) == before + creepBounty(1), "creep")
    kill(dragon, tower); assert(gold(1) == before + 2 * creepBounty(1) + UNIT_GOLD.hgry // 10, "army unit")
    before = gold(0); kill(owned(FOE)[2]); assert(gold(0) == before, "no killer, no gold")
    kill(owned(FOE)[3], CreateUnit(Player(9), "hfoo", 0, 0, 0)); assert(gold(0) == before + creepBounty(1), "paid for its army's kills")
    local own = owned(1)[1]; before = gold(1); kill(own, tower); assert(gold(1) == before, "no gold for your own")
  end,

  ["every race has its own walls and gates"] = function()
    start(2, "Co-op against waves", { "Human", "Orc" })
    for r in ("HOEUBNMDP"):gmatch(".") do
      for _, shape in ipairs({ "H", "V", "S", "G", "T" }) do
        for n = 1, 3 do assert(isWall[FourCC("h" .. r .. shape .. n)], r .. shape .. n) end
      end
      local gate = isGate[FourCC("h" .. r .. "G2")]
      assert(gate.door == "B" .. r .. "G2" and gate.wide and not isGate[FourCC("h" .. r .. "T2")].wide)
    end
  end,

  ["heroes get 65% more experience for creeps and 120% more for summons"] = function()
    start(2, "1v1", { "Human", "Orc" })
    train(0, "hgry"); advance(211)
    local creep, dragon, x, y = owned(FOE)[1], owned(9)[1], 0.0, 0.0
    for _, u in ipairs({ creep, dragon }) do u.x, u.y = x, y end
    local hero, second = CreateUnit(Player(1), "Obla", x, y, 0), CreateUnit(Player(1), "Ofar", x, y, 0)
    creep.level, dragon.level = 1, 3
    kill(creep, hero); assert(hero.xp == 8 and second.xp == 8, "65% of 25, split")
    kill(dragon, hero); assert(hero.xp == 44, "120% of 60, split")
    kill(owned(FOE)[2], CreateUnit(Player(1), "htow", 0, 0, 0)); assert(hero.xp == 44, "none for towers")
  end,

  ["a random hero is one of the race's, or rarely a rock legend, with boots"] = function()
    start(2, "Co-op against waves", { "Naga", "Human" })
    assert(#RACE_HEROES == #RACES and #PALACE_HEROES == 11, "every race has a pool")
    local random, add, items = impl.GetRandomInt, impl.UnitAddItemById, {}
    impl.UnitAddItemById = function(u, item) items[u] = item end
    local roll, pick
    impl.GetRandomInt = function(a, b) if b == 1000 then return roll end return pick == "last" and b or a end
    local function draw(id)
      train(id, RANDOM_HERO)
      assert(count(id, RANDOM_HERO) == 0, "the stand-in is gone")
      local u = watched[#watched]
      assert(items[u] == BOOTS and u.owner == Player(id), "has boots")
      return u.type
    end
    HEROES.Hamg, HEROES.Hblm, HEROES.O0NC = true, true, true
    roll = 76
    assert(draw(1) == RACE_HEROES[1][1] and draw(0) == "O0NS", "from the race")
    techCount["0O0NS"] = 1
    assert(draw(0) == "O0NC", "not one the player has")
    pick = "last"; assert(draw(1) == RACE_HEROES[1][4], "all four can come")
    pick, roll = nil, 75
    assert(draw(0) == PALACE_HEROES[1], "7.5% for the Kush Palace")
    impl.GetRandomInt, impl.UnitAddItemById = random, add
  end,

  ["titans march on their own and each costs more"] = function()
    start(2, "Co-op against waves", { "Naga", "Human" })
    local sales = TITAN_SALES.O0TN
    assert(#TITANS == 9 and #sales == 20 and UNIT_GOLD[sales[1]] == 2500 and UNIT_GOLD[sales[2]] == 3500, "prices")
    assert(techMax["0" .. sales[1]] == 1 and techMax["0" .. sales[2]] == 0, "only the first price")
    local before = income[0]
    train(0, sales[1])
    assert(count(0, sales[1]) == 0 and count(0, "O0TN") == 0, "not the player's own")
    assert(techMax["0" .. sales[1]] == 0 and techMax["0" .. sales[2]] == 1 and techMax["1" .. TITAN_SALES.O0TH[1]] == 1, "the next one costs more, for this player")
    assert(income[0] == before + 125, "income like any unit")
    releaseArmies(true)
    assert(count(9, "O0TN") == 1 and count(0, "O0TN") == 0, "one titan, in the army")
    local a = attackers[#attackers]
    assert(a.titan == "O0TN" and a.from == 0 and bounty[a.unit] >= 250, "an attacker with a bounty")
    assert(a.unit.level == nil or a.unit.level == math.max(1, wave), "level of the round")
    local level = GetHeroLevel(a.unit)
    raiseTitans(); assert(GetHeroLevel(a.unit) == level + 2, "two levels a round")
    raiseTitans()
    local learned = 0
    for _, spell in ipairs(TITAN_KITS.O0TN) do learned = learned + (a.unit.skills[spell] or 0) end
    assert(learned == level + 4 and a.spells[1].order == "spiritwolf", "spends its points and can cast its ultimate")
    for _ = 1, 25 do train(0, sales[math.min(titansBought[0] + 1, 20)]) end
    assert(techMax["0" .. sales[20]] == 1, "the last price stays")
  end,

  ["auras nobody learned grow every ten levels up to 50"] = function()
    start(2, "Co-op against waves", { "Orc", "Human" })
    local hero = train(0, "Obla"); hero.skills = { A1AE = 1, AOcr = 1 }
    for level, rank in pairs({ [1] = 1, [9] = 1, [10] = 2, [20] = 3, [49] = 5, [50] = 6, [100] = 6 }) do
      hero.level = level; advance(2); assert(hero.skills.A1AE == rank, "rank at level " .. level)
    end
    assert(hero.skills.AOcr == 1, "learned spells are left alone")
  end,

  ["every base has one entrance, and no two armies appear on top of each other"] = function()
    for i, base in ipairs(BASES) do
      assert(base.ways == 1 and #base.lanes == 1 and #base.fronts == 1, base.name)
      for j = 1, i - 1 do
        local a, b = base.lanes[1], BASES[j].lanes[1]; a, b = a[#a - 1], b[#b - 1]
        assert(math.sqrt((a[1] - b[1]) ^ 2 + (a[2] - b[2]) ^ 2) > 25 * 128, base.name .. " and " .. BASES[j].name)
      end
    end
    start(2, "1v1", { "Human", "Orc" }, { 9, 2 }); assert(#creepRoads(0) == 2, "both fortress gates in versus")
  end,

  ["creeps and armies use the same checkpoints"] = function()
    for _, modeName in ipairs({ "Co-op against waves", "1v1" }) do
      restart(); start(2, modeName, { "Human", "Orc" }, { 9, 2 })
      train(0, "hfoo"); advance(211)
      local creeps, shared, armies = {}, 0, 0
      for _, a in ipairs(attackers) do
        if not a.from and a.target == 0 then for i = 1, #a.road - 1 do creeps[a.road[i][1] .. "," .. a.road[i][2]] = true end end
      end
      for _, a in ipairs(attackers) do
        if a.from == 0 then
          armies = armies + 1
          for _, spot in ipairs(a.road) do
            if creeps[spot[1] .. "," .. spot[2]] then shared = shared + 1 end
            if mode ~= "co-op" and spot[1] == CENTER[1] and spot[2] == CENTER[2] then break end
            assert(creeps[spot[1] .. "," .. spot[2]], "off the creeps' road in " .. mode)
          end
        end
      end
      assert(armies == 2 and shared > 4, "both roads, with checkpoints")
    end
  end,

  ["with enemies inside the base, units appear at the town hall"] = function()
    start(1, "Co-op against waves", { "Human" }, { 3 }); advance(211)
    local hall = owned(0)[1]
    local creep = CreateUnit(Player(FOE), "ugar", hall.x + 600, hall.y, 0)
    train(0, "hfoo")
    local fresh = owned(9)
    assert(#fresh == 2, "still two")
    for _, u in ipairs(fresh) do assert(u.x == hall.x and u.y == hall.y - 336, "at the hall") end
    assert(attackers[#attackers].road[1][1] == creep.x, "fights the invader first")
    creep.life = 0; train(0, "hfoo"); advance(3)
    assert(#owned(9) == 2 and #queued[0] == 1, "waits again once it is clear")
    local second = CreateUnit(Player(FOE), "ugar", hall.x + 600, hall.y, 0); advance(1.1)
    assert(#owned(9) == 4 and #queued[0] == 0, "those who wait come out when an enemy gets in")
    second.life = 0; train(0, "hfoo"); releaseArmies(true)
    assert(owned(9)[5].y ~= hall.y - 336, "outside again with the round")
    for _ = 1, 60 do train(0, "hfoo") end
    releaseArmies(true); assert(#queued[0] > 0, "the army is at its limit")
    local out, waiting = #owned(9), #queued[0]
    CreateUnit(Player(FOE), "ugar", hall.x + 600, hall.y, 0); advance(1.1)
    assert(#owned(9) == out + 2 * math.min(20, waiting) and #queued[0] == math.max(0, waiting - 20), "defenders come out over the limit")
  end,

  ["units and heroes recover near a town hall"] = function()
    start(2, "1v1", { "Human", "Orc" })
    local hall = owned(0)[1]
    local near, far = CreateUnit(Player(0), "Obla", hall.x + 500, hall.y, 0), CreateUnit(Player(0), "Obla", hall.x + 3000, hall.y, 0)
    local foe = CreateUnit(Player(1), "Obla", hall.x + 500, hall.y, 0)
    local footman, soldier = CreateUnit(Player(0), "hfoo", hall.x, hall.y - 400, 0), CreateUnit(Player(9), "hfoo", hall.x, hall.y - 400, 0)
    near.life, far.life, foe.life, footman.life, soldier.life = 50, 50, 50, 50, 50
    advance(5.5); assert(near.life > 60 and near.mana > 20, "health and mana"); assert(footman.life > 60 and soldier.life > 60, "units and armies too")
    assert(far.life == 50 and foe.life == 50, "not far away, and not for enemies")
    advance(60); assert(near.life == 100 and near.mana == 200, "never above full")
    kill(hall); near.life = 50; advance(3); assert(near.life == 50, "not without a town hall")
  end,

  ["every worker swaps to the defenses menu and back"] = function()
    impl.GetLocalPlayer = function() return Player(0) end
    for _, r in ipairs(RACES) do
      restart()
      start(1, "Co-op against waves", { r.name })
      local worker, before = CreateUnit(Player(0), r.worker, 5000, 5000, 0), #owned(0)
      local twin = MENU_SWAPS[r.worker]
      keys, selected = {}, { [worker] = true }
      worker.life = 77
      cast(worker, "A0DW"); advance(1)
      assert(count(0, twin) == 1, "a real new worker")
      worker = nil
      for _, u in ipairs(owned(0)) do if u.type == twin then worker = u end end
      assert(selected[worker] and worker.x == 5000 and worker.y == 5000 and worker.life == 77, "same place, health and selection")
      assert(#keys == 1 and keys[1] == "B", "opens it once")
      cast(worker, "A0DB"); advance(1); assert(count(0, twin) == 0, "town menu")
      assert(#owned(0) == before, "no extra worker")
      local letter = twin:sub(2, 2)
      build(0, "h" .. letter .. "G1", 5000, 5000); build(0, "h" .. letter .. "T1", 6000, 5000); advance(1)
      assert(#gates == 2, "gates work when a worker finishes them")
    end
    impl.GetLocalPlayer = nil
  end,

  ["tower range research reaches the towers"] = function()
    local far = {}
    impl.GetUnitDefaultAcquireRange = function() return 700.0 end
    impl.SetUnitAcquireRange = function(u, range) far[u] = range end
    start(1, "Co-op against waves", { "Human" })
    local tower, footman = build(0, ATTACK_TOWERS[1], 5000, 5000), CreateUnit(Player(0), "hfoo", 5000, 5000, 0)
    advance(3); assert(not far[tower], "nothing without research")
    research(0, "R0TR", 3); advance(3)
    assert(far[tower] == 850 and not far[footman], "50 per level, towers only")
  end,

  ["armies cost food until they die"] = function()
    start(1, "Co-op against waves", { "Human" })
    local function food() return state(0, PLAYER_STATE_RESOURCE_FOOD_USED) or 0 end
    local before = food()
    train(0, "hfoo"); assert(food() == before + 2, "while it waits")
    advance(211); assert(#owned(9) == 2 and food() == before + 2, "a pair counts once")
    kill(owned(9)[1]); assert(food() == before + 2, "one left")
    for _, u in ipairs(owned(9)) do if u.life > 0 then kill(u) end end
    assert(food() == before, "back when both are dead")
  end,

  ["armies and creeps cast their spells"] = function()
    start(1, "Co-op against waves", { "Human" })
    train(0, "hsor"); advance(211)
    local caster = owned(9)[1]
    for _, a in ipairs(attackers) do if a.unit == caster then a.spells = { SPELLS[1] } end end
    local foe = CreateUnit(Player(FOE), "ugho", caster.x + 200, caster.y, 0)
    foe.x, foe.y = caster.x + 200, caster.y
    advance(2.1); assert(caster.spell == "polymorph" and caster.victim.owner == Player(FOE), "casts at an enemy")
    caster.spell, caster.order = nil, 0; for _, u in ipairs(owned(FOE)) do if u ~= foe then u.life = 0 end end
    advance(2.1); assert(caster.order == 1, "marches on")
    spelled = { [foe] = { polymorph = castClock + 100 } }; caster.spell = nil; advance(4); assert(caster.spell ~= "polymorph", "not twice on the same one")
    local shaman = CreateUnit(Player(FOE), "unec", 0, 0, 0); shaman.skills = { Acri = 1 }
    assert(#spellsOf(shaman) == 1 and spellsOf(shaman)[1].order == "cripple", "creeps too")
  end,

  ["allied armies meet between the bases and the king and leave together"] = function()
    start(2, "Co-op against waves", { "Human", "Undead" })
    train(0, "hfoo"); train(1, "uabo"); advance(211)
    local mine, theirs, RALLY = {}, {}, FRONT_LANE[1][#FRONT_LANE[1]]
    for _, a in ipairs(attackers) do
      if a.from == 0 then mine[#mine + 1] = a elseif a.from == 1 then theirs[#theirs + 1] = a end
      if not a.from then local on = false; for _, s in ipairs(a.road) do on = on or s[1] == RALLY[1] and s[2] == RALLY[2] end; assert(on, "creeps pass it too") end
    end
    assert(#mine == 2 and #theirs == 2)
    local function go(a) a.step = a.meet; a.unit.x, a.unit.y = RALLY[1], RALLY[2]; assert(a.road[a.meet][1] == RALLY[1] and a.road[a.meet][2] == RALLY[2], "the meeting point") end
    go(mine[1]); go(mine[2]); advance(5); assert(mine[1].step == mine[1].meet, "waits for the ally")
    go(theirs[1]); advance(3); assert(mine[1].step == mine[1].meet, "for all of them")
    kill(theirs[2].unit); advance(3)
    for _, a in ipairs({ mine[1], mine[2], theirs[1] }) do assert(a.step > a.meet, "then everyone leaves") end
    for i = 1, 3 do
      local x, y = mine[1].road[mine[1].meet + i], theirs[1].road[theirs[1].meet + i]
      assert(x[1] == y[1] and x[2] == y[2], "on the same road to the same gate")
    end
    train(0, "hfoo"); train(1, "uabo"); advance(60)
    local late
    for _, a in ipairs(attackers) do if a.from == 0 and a.round == wave then late = a end end
    go(late); advance(100); assert(late.step == late.meet, "still waits"); advance(30); assert(late.step > late.meet, "nobody waits forever")
  end,

  ["co-op armies march on the king"] = function()
    start(2, "Co-op against waves", { "Human", "Undead" })
    train(1, "uabo"); advance(211)
    local u, mine = owned(10)[1], nil
    for _, a in ipairs(attackers) do if a.unit == u then mine = a end end
    assert(u.order == 1 and mine.target == "king", "attacks the king")
    kill(owned(10)[2]) -- or the first would wait for it at the meeting point
    for _, spot in ipairs(mine.road) do u.x, u.y = spot[1], spot[2]; advance(2.2) end
    assert(not mine.road, "at the king's gate"); u.order = 0; advance(5); assert(u.order == 1, "keeps going when idle")
    assert(alliance["10-8"] == bj_ALLIANCE_UNALLIED and alliance["10-0"] == bj_ALLIANCE_ALLIED_VISION, "both players see them")
  end,

  ["race upgrades change damage"] = function()
    start(2, "1v1", { "Human", "Orc" })
    advance(1)
    local a, b = CreateUnit(Player(9), "hfoo", 0, 0, 0), CreateUnit(Player(1), "ogru", 0, 0, 0)
    a.maxLife, a.life, b.maxLife, b.life = 1000, 1000, 1000, 1000
    local random = 1.0
    impl.GetRandomReal = function() return random end
    local function has(id, name, level)
      for _, u in ipairs(RACIAL) do if u.power == name then research(id, u.id, level); advance(0.2) end end
    end
    local function reads(amount, want, name) assert(math.abs(amount - want) < 0.01, name .. ": " .. amount) end
    local function clean() techCount = {}; updatePowers(0); updatePowers(1); a.life, b.life = 1000, 1000; advance(5) end
    reads(hit(a, b, 100), 100, "nothing yet")
    has(1, "shield", 3); a.ranged = true; reads(hit(a, b, 100), 70, "shield"); a.ranged = false; reads(hit(a, b, 100), 100, "melee"); clean()
    has(0, "brutal", 1); reads(hit(a, b, 100), 100, "no luck"); random = 0.0; reads(hit(a, b, 100), 200, "brutal"); reads(hit(a, b, 100, false), 100, "spell"); random = 1.0; clean()
    has(0, "rage", 1); reads(hit(a, b, 100), 100, "healthy"); a.life = 400; reads(hit(a, b, 100), 115, "rage"); clean()
    impl.GetFloatGameState = function() return 12.0 end
    has(0, "elune", 1); reads(hit(a, b, 100), 108, "day"); impl.GetFloatGameState = function() return 23.0 end; reads(hit(a, b, 100), 116, "night"); clean()
    has(1, "dodge", 1); random = 0.0; reads(hit(a, b, 100), 0, "dodge"); random = 1.0; reads(hit(a, b, 100), 100, "no dodge"); clean()
    has(0, "leech", 1); a.life = 500; hit(a, b, 100); reads(a.life, 510, "leech"); clean()
    has(0, "frenzy", 1); reads(hit(a, b, 100), 112, "frenzy"); reads(hit(b, a, 100), 104, "its price"); clean()
    local c = CreateUnit(Player(1), "ogru", 50, 0, 0); c.life = 500
    has(0, "splash", 1); hit(a, b, 100); reads(c.life, 490, "splash"); c.x = 9000; clean()
    has(0, "crush", 1); reads(hit(a, b, 100), 100, "first"); reads(hit(a, b, 100), 108, "crush"); clean(); reads(hit(a, b, 100), 100, "over"); clean()
    has(0, "numb", 1); hit(a, b, 100); reads(hit(b, a, 100), 92, "numb"); clean()
    has(1, "thorns", 1); hit(a, b, 100); reads(a.life, 985, "thorns"); clean()
    has(0, "swarm", 3); armySize[0] = 20; reads(hit(a, b, 100), 120, "swarm"); armySize[0] = 90; reads(hit(a, b, 100), 140, "most"); clean()
    has(1, "barrier", 3); reads(hit(a, b, 100), 0, "barrier"); reads(hit(a, b, 100), 100, "down"); advance(7); reads(hit(a, b, 100), 0, "back"); clean()
    has(0, "light", 1); random = 0.0; a.life = 500; hit(a, b, 100); reads(a.life, 600, "light"); random = 1.0; clean()
    has(1, "unbroken", 1); b.life = 50; hit(a, b, 100); reads(b.life, 200, "unbroken"); hit(a, b, 300); assert(b.life <= 0, "only once"); b.life = 1000; clean()
    has(0, "flow", 1); for _ = 1, 3 do reads(hit(a, b, 100), 100, "flow") end reads(hit(a, b, 100), 140, "fourth"); clean()
    has(1, "brew", 1); reads(hit(a, b, 100), 90, "brew"); b.life = 400; reads(hit(a, b, 100), 100, "low"); clean()
    has(0, "bloodbath", 1); a.life = 500; b.life = 10; hit(a, b, 100); reads(a.life, 650, "bloodbath"); b.life = 1000; clean()
    has(0, "medics", 2); a.life = 500; advance(1); assert(a.life >= 510 and a.life <= 520, "medics"); clean()
    local hero = CreateUnit(Player(0), "Obla", 0, 0, 0); has(0, "frenzy", 3); reads(hit(hero, b, 100), 100, "not heroes")
  end,

  ["race upgrades at a death"] = function()
    start(2, "1v1", { "Human", "Orc" })
    impl.GetRandomReal = function() return 0.0 end
    local function has(id, name, level)
      for _, u in ipairs(RACIAL) do if u.power == name then research(id, u.id, level); advance(0.2) end end
    end
    local function gold() return state(0, PLAYER_STATE_RESOURCE_GOLD) end
    train(0, "hfoo"); advance(211)
    local u, friend = owned(9)[1], owned(9)[2]
    friend.x, friend.y, friend.life = u.x, u.y, 50
    has(0, "gift", 1); has(0, "burst", 1); has(0, "refund", 1)
    local foe = CreateUnit(Player(1), "ogru", u.x, u.y, 0)
    local before = gold()
    kill(u); assert(friend.life == 60 and foe.life == 90, "heals friends, hurts foes")
    assert(gold() == before + math.floor(UNIT_GOLD.hfoo / 2 * 0.1 + 0.5), "a pair shares the price")
    techCount = {}; has(0, "legion", 1); friend.maxLife = 600
    local entry; for _, e in ipairs(attackers) do if e.unit == friend then entry = e end end
    kill(friend); advance(0.1)
    local risen; for _, s in ipairs(owned(9)) do if s.type == "uske" then risen = s end end
    assert(risen and risen.life == 300 and risen.damage[0] == 5, "half as strong")
    assert(attackers[#attackers].unit == risen and attackers[#attackers].target == entry.target, "marches on")
    kill(risen); advance(0.1); assert(count(9, "uske") == 0, "only once")
  end,

  ["race upgrades for gold, eggs and experience"] = function()
    start(2, "Co-op against waves", { "Human", "Orc" })
    local function has(id, name, level)
      for _, u in ipairs(RACIAL) do if u.power == name then research(id, u.id, level); advance(0.2) end end
    end
    has(0, "treasury", 2); assert(goldIncome(0) == 110 and goldIncome(1) == 100 and lumberIncome(0) == 22, "ten percent more")
    impl.GetRandomReal = function() return 0.0 end
    has(0, "eggs", 1); local before, food = income[0], state(0, PLAYER_STATE_RESOURCE_FOOD_USED) or 0
    train(0, "hfoo"); assert(#queued[0] == 2 and queued[0][2].free, "one free")
    assert(income[0] == before + (UNIT_GOLD.hfoo * 5 + 99) // 100 and state(0, PLAYER_STATE_RESOURCE_FOOD_USED) == food + 2, "no income or food")
    advance(211)
    has(1, "spoils", 3); has(1, "teaching", 1)
    local creep, hero = CreateUnit(Player(FOE), "ugho", 0, 0, 0), CreateUnit(Player(1), "Obla", 0, 0, 0) -- the first one is the king
    creep.x, creep.y = 0, 0; creep.level = 1
    local gold = state(1, PLAYER_STATE_RESOURCE_GOLD); local base = 10; bounty[creep] = base
    kill(creep, hero)
    assert(state(1, PLAYER_STATE_RESOURCE_GOLD) == gold + base + math.ceil(base * 0.75), "spoils")
    assert(hero.xp == math.floor(25 * (1.65 * 1.1 - 1) + 0.5), "teaching")
  end,

  ["a farm upgrade costs one farm, however the game charges"] = function()
    start(1, "Co-op against waves", { "Human" })
    local p, farm = Player(0), CreateUnit(Player(0), "hhou", 0.0, 0.0, 270.0)
    local function event(e) dying = farm; run(trainers["0" .. e]) end
    for _, free in ipairs({ true, false }) do
      farmsFree = free
      SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, 500)
      event(EVENT_PLAYER_UNIT_UPGRADE_START)
      assert(GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) == (free and 410 or 500), "charged only when the game does not")
      event(EVENT_PLAYER_UNIT_UPGRADE_CANCEL)
      assert(GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) == 500, "and given back")
    end
  end,
}
