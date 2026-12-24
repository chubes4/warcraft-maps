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
  seats, posts, nextRoad = {}, {}, {}
  king, queued, bounty, fort, guards = nil, {}, {}, {}, {}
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

  ["waves come at 4:00 then every minute, and grow"] = function()
    start(2, "Co-op against waves", { "Orc", "Undead" })
    advance(239); assert(wave == 0, "no wave before 4:00")
    advance(2); assert(wave == 1, "wave 1 at 4:00")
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
      if u.type == "uzg1" then towers = towers + 1; assert(u.maxLife == math.floor(100 * 1.05 ^ 42), "towers grow too") end
      if u.type == "unp2" then keep = keep + 1 end
    end
    assert(towers == 8 and keep == 1 and #guards == 13, "full fortress")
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
    advance(239); assert(#owned(FOE) == 0, "four minutes to set up")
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
    advance(241); assert(attackers[1].unit.maxLife == 100, "round 1 is not boosted")
    advance(540); assert(wave == 10 and attackers[#attackers].unit.maxLife == 168 and attackers[#attackers].unit.damage[0] == 14)
    strengthen(attackers[1].unit, waveHealth(2000), waveDamage(2000)) -- no overflow
  end,

  ["gates open, close and lock, and die with their building"] = function()
    start(2, "Co-op against waves", { "Blood Orc", "Human" })
    local u = build(0, "hGV1", 5000, 5000)
    local gate = gates[1]
    advance(1); assert(gate.door.type == "B1GV" and gate.door.open and u.color[4] == 0, "vertical gate starts open")
    local friend = CreateUnit(Player(1), "hfoo", 5000, 5100, 0.0)
    local flyer = CreateUnit(Player(FOE), "ugar", 5000, 5100, 0.0)
    advance(1); assert(gate.door.open, "ignores friends and flyers")
    local enemy = CreateUnit(Player(FOE), "ugho", 5000, 5100, 0.0)
    advance(1); assert(not gate.door.open, "closes on enemies")
    assert(blockedCount() == 16 and blockedCells["5016,5080"], "blocks 2x8 cells")
    kill(enemy); advance(1); assert(gate.door.open and blockedCount() == 0, "opens again")
    cast(u, "A0LK"); assert(not gate.door.open and gate.locked, "locks")
    cast(u, "A0LK"); assert(gate.door.open, "unlocks")
    cast(u, "A0LK"); assert(blockedCount() == 16, "a locked gate blocks")
    local old = gate.door
    u.type = "hGV2"; upgrade(u)
    assert(old.removed and gate.door.type == "B2GV" and not gate.door.open, "new look, still locked")
    assert(u.color[4] == 0, "still hidden after an upgrade")
    kill(u); advance(1); assert(gate.door.removed and #gates == 0 and blockedCount() == 0, "gone with the building")
  end,

  ["walls do not keep a player alive, and stuck attackers break them"] = function()
    start(1, "Co-op against waves", { "Human" })
    advance(241)
    local a = attackers[1].unit
    local wall = build(0, "hWH1", a.x + 100, a.y)
    advance(25); assert(a.victim == wall, "stuck attacker hits the wall")
    wall.life = 0; a.victim = nil; a.order = 0
    advance(5); assert(a.order == 1 and not a.victim, "then goes for the base")
    build(0, "hWH1", 0, 0)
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
    advance(241); assert(#attackers == 8 * waveSize(1), "creeps for everyone")
    advance(60 * 12); local per = {}
    for _, a in ipairs(attackers) do per[a.target] = (per[a.target] or 0) + 1 end
    for id = 0, 7 do assert(per[id] == 25, "a fair share each") end
    train(7, "nS01"); advance(60); assert(#owned(16) == 1 and alliance["16-0"] == bj_ALLIANCE_ALLIED_VISION)
    kill(king); for id = 0, 7 do assert(results[id] == "win") end
  end,

  ["eight players in versus, last one standing"] = function()
    start(8, "Versus, last one standing", { "Human", "Orc" })
    assert(alliance["0-7"] == bj_ALLIANCE_UNALLIED and alliance["9-1"] == bj_ALLIANCE_UNALLIED and alliance["9-0"] == bj_ALLIANCE_ALLIED_VISION)
    razeBase(1); assert(not next(results), "the others play on")
    train(0, "nS01"); train(7, "nS01"); advance(241)
    local aims = {}
    for _, a in ipairs(attackers) do local o = a.unit.owner.id; if o > 8 then aims[o] = a.target end end
    assert(aims[9] == 2 and aims[16] == 0, "summons go to the next player in line")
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
      advance(241 + 120)
      assert(#base.roads == base.ways and wave == 3)
      local per, kinds = {}, {}
      for _, a in ipairs(attackers) do
        per[a.road] = (per[a.road] or 0) + 1
        kinds[a.road] = kinds[a.road] or {}; kinds[a.road][a.unit.type] = true
      end
      local low, high = 999, 0
      for _, road in ipairs(base.roads) do
        low, high = math.min(low, per[road] or 0), math.max(high, per[road] or 0)
        local n = 0; for _ in pairs(kinds[road]) do n = n + 1 end
        assert(n >= 2, "a mix of units at " .. base.name)
      end
      assert(high - low <= 1, "uneven at " .. base.name)
    end
  end,

  ["attackers follow their road, and break a wall that closes it"] = function()
    start(1, "Co-op against waves", { "Human" }, { 2 })
    advance(241)
    local a, b = attackers[1], attackers[2]
    local road = a.road
    assert(road ~= b.road, "take turns")
    for step = 1, #road - 1 do
      a.unit.x, a.unit.y = road[step][1], road[step][2]; advance(1.1)
      assert(a.step == step + 1, "on to the next part")
    end
    local wall = build(0, "hWH1", road[#road - 1][1], road[#road - 1][2])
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
      assert(math.abs(t.x) < 15616 and t.y > -15872 and t.y < 15360, "tree off the map")
      assert(not seen[t.x .. "," .. t.y], "two trees in one spot")
      seen[t.x .. "," .. t.y] = true
    end
  end,

  ["the enemy base is top right and waves spawn in the center"] = function()
    start(2, "Co-op against waves", { "Human", "Orc" })
    assert(king.x > 8000 and king.y > 8000, "king top right")
    for _, base in ipairs(BASES) do
      for _, hall in ipairs(base.halls) do assert(not (hall[1] > 6000 and hall[2] > 6000), "only the king lives there") end
    end
    advance(241 + 60 * 25)
    for _, a in ipairs(attackers) do
      assert(math.abs(a.unit.x - CENTER[1]) < 700 and math.abs(a.unit.y - CENTER[2]) < 700, "spawned off center")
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

  ["repair research reaches every worker, old and new"] = function()
    start(2, "Co-op against waves", { "Human", "Blood Orc" })
    advance(3); techCount["0R00R"] = 3
    local late = train(0, "hpea")
    advance(3)
    assert(late.levels.Ahrp == 4, "new worker")
    for _, u in ipairs(owned(0)) do assert(not u.levels or u.levels.Ahrp == 4, "all workers") end
    for _, u in ipairs(owned(1)) do assert(not u.levels, "other player keeps level 1") end
  end,

  ["summons join the next round against the enemy and raise income"] = function()
    start(2, "1v1", { "Undead", "Night Elf" }, { 9, 2 })
    local total = BASE_INCOME
    for _, s in ipairs(SENDS) do train(0, s.id); total = total + s.income end
    assert(income[0] == total and income[1] == BASE_INCOME, "only the summoner earns, at once")
    assert(#owned(9) == 0 and #attackers == 0, "they wait for the round")
    advance(61); assert(state(0, PLAYER_STATE_RESOURCE_GOLD) == START_GOLD + total)
    advance(180); assert(#owned(9) == #SENDS, "all join round 1")
    for i = 1, #SENDS do
      local a = attackers[i]
      assert(a.unit.owner.id == 9 and a.target == 1 and a.unit.order == 1, "attacks the enemy on its own")
      assert(math.abs(a.unit.x - CENTER[1]) < 700 and math.abs(a.unit.y - CENTER[2]) < 700, "spawns at the center")
    end
    advance(60); assert(#owned(9) == #SENDS, "each joins only one round")
    for i = 2, #SENDS do
      assert(SENDS[i].income / SENDS[i].lumber < SENDS[i - 1].income / SENDS[i - 1].lumber, "bigger summons are less efficient")
    end
    assert(alliance["9-1"] == bj_ALLIANCE_UNALLIED and alliance["9-0"] == bj_ALLIANCE_ALLIED_VISION)
    assert(alliance["9-8"] == bj_ALLIANCE_ALLIED, "creeps and summons do not fight each other")
    local before = income[0]; train(0, "ogru"); assert(income[0] == before, "normal units are not summons")
  end,

  ["kills pay gold, with a bonus for summoned units"] = function()
    start(2, "1v1", { "Human", "Orc" })
    train(0, "nS09"); advance(241)
    local function gold(id) return state(id, PLAYER_STATE_RESOURCE_GOLD) end
    local tower, creep, dragon = CreateUnit(Player(1), "tH11", 0, 0, 0), owned(FOE)[1], owned(9)[1]
    local before = gold(1)
    kill(creep, tower); assert(gold(1) == before + creepBounty(1), "creep")
    kill(dragon, tower); assert(gold(1) == before + 2 * creepBounty(1) + 140, "summoned unit")
    before = gold(0); kill(owned(FOE)[2]); assert(gold(0) == before, "no killer, no gold")
    kill(owned(FOE)[3], CreateUnit(Player(9), "nS01", 0, 0, 0)); assert(gold(0) == before + creepBounty(1), "summoner is paid for its units' kills")
    local own = owned(1)[1]; before = gold(1); kill(own, tower); assert(gold(1) == before, "no gold for your own")
  end,

  ["walls get a post at both ends"] = function()
    start(2, "Co-op against waves", { "Human", "Orc" })
    local u = build(0, "hWH1", 5000, 5000)
    assert(#posts == 1 and posts[1].unit == u, "a mirrored copy")
    build(0, "hWS1", 5200, 5000); assert(#posts == 1, "none for stubs")
    u.type = "hWH2"; upgrade(u); assert(#posts == 1, "replaced, not added")
    u.life = 0; advance(1); assert(#posts == 0, "gone with the wall")
  end,

  ["heroes get 50% more experience for creeps and 100% more for summons"] = function()
    start(2, "1v1", { "Human", "Orc" })
    train(0, "nS09"); advance(241)
    local creep, dragon, x, y = owned(FOE)[1], owned(9)[1], CENTER[1], CENTER[2]
    local hero, second = CreateUnit(Player(1), "Obla", x, y, 0), CreateUnit(Player(1), "Ofar", x, y, 0)
    creep.level, dragon.level = 1, 3
    kill(creep, hero); assert(hero.xp == 6 and second.xp == 6, "half of 25, split")
    kill(dragon, hero); assert(hero.xp == 36, "all of 60, split")
    kill(owned(FOE)[2], CreateUnit(Player(1), "htow", 0, 0, 0)); assert(hero.xp == 36, "none for towers")
  end,

  ["co-op summons march on the king and pay income"] = function()
    start(2, "Co-op against waves", { "Human", "Undead" })
    train(1, "nS01"); advance(241)
    local u = owned(10)[1]
    assert(u.order == 1 and attackers[1].unit == u and attackers[1].target == "king", "attacks the king")
    assert(income[1] == BASE_INCOME + SENDS[1].income + WAVE_INCOME and income[0] == BASE_INCOME + WAVE_INCOME, "only the summoner earns")
    assert(alliance["10-8"] == bj_ALLIANCE_UNALLIED and alliance["10-0"] == bj_ALLIANCE_ALLIED_VISION and alliance["9-1"] == bj_ALLIANCE_ALLIED_VISION, "both players see them")
    u.order = 0; advance(5); assert(u.order == 1, "keeps going when idle")
    for _ = 1, 150 do train(0, "nS01") end
    advance(60); assert(#attackers == 151 + 2 * (waveSize(1) + waveSize(2)), "summons do not crowd out creeps")
  end,
}
