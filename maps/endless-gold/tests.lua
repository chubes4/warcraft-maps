-- Each function plays one match in the fake engine (scripts/fake-engine.lua).

local function note(text) NOTES = NOTES .. text .. "\n" end

local function basesFor(double)
  local fitting = {}
  for _, base in ipairs(BASES) do if base.double == double then fitting[#fitting + 1] = base end end
  return fitting
end

-- picks are numbers in the list of bases, one per player.
local function start(humans, modeName, races, picks)
  picks = picks or { 1, 5, 2, 10, 8, 6, 7, 9, 3, 4 }
  HUMANS = humans
  local plain = randomBase
  randomBase = function(free, id)
    for i, base in ipairs(free) do if base == BASES[picks[id + 1]] then return i end end
    error("no free base for player " .. id)
  end
  config(); main(); advance(1)
  click(0, modeName)
  for id = 0, humans - 1 do
    click(id, races[id % #races + 1])
  end
  randomBase = plain
  assert(started, "match started")
end

local function restart()
  reset()
  site, mines, income, gates, isWall, isGate = {}, {}, {}, {}, {}, {}
  bots, forest = {}, {}
  mode, race, out, started, gameOver, attackers, wave, revealed = nil, {}, {}, false, false, {}, 0, {}
  nextRoad, spawnMarks = {}, {}
  fortRoads, roundDialog = {}, nil
  meals, spelled, castClock = {}, {}, 0.0
  titansBought = {}
  scoreboard, scoreRows, watched = nil, {}, {}
  packed, trainingHero, raceLoaded, departed, chooser = {}, {}, {}, {}, nil
  king, queued, bounty, fort, guards, toldToWait = nil, {}, {}, {}, {}, {}
  fury, provoked, fortTowers, citadel = 0, {}, {}, nil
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

-- A whole match of 28 minutes for a computer player of one race. LOSING: from minute 12 its army and heroes die every minute.
LOSING = false
local function computerMatch(n, level, style)
  local order, dice = IssueImmediateOrderById, GetRandomInt
  local roll, structures = 7 * (style or 1), {}
  for _, plan in ipairs(COMPUTER_PLANS) do
    for _, a in ipairs(plan.army) do STRUCTURES[a.id] = true end
    STRUCTURES[plan.altar], STRUCTURES[plan.forge] = true, true
    for _, list in ipairs({ plan.halls, plan.farms, plan.towers, plan.shops }) do for i, type in ipairs(list) do structures[type], STRUCTURES[type] = i, true end end
  end
  restart(); techCount = {}
  local function rolled(a, b) roll = (roll * 75 + 74) % 65537; return a + roll % (b - a + 1) end
  local function first(a, b) return b == #RACES and n or a end
  local draw = newComputer
  newComputer = function(set) GetRandomInt = rolled; local b = draw(set, style or 1); GetRandomInt = first; return b end
  GetRandomInt = first
  HUMANS = 1; SEATED = { [1] = level or true }; config(); main(); advance(1)
  click(0, "Free for all"); click(0, "Human")
  newComputer = draw
    assert(race[1] == n and bots[1].level == (level == AI_DIFFICULTY_INSANE and BOT_LEVELS.insane or level and BOT_LEVELS.easy or BOT_LEVELS.normal))
  GetRandomInt = rolled
  local plan, spent, made = COMPUTER_PLANS[n], 0, { units = 0, workers = 0, heroes = 0, titans = 0, research = 0, types = {} }
  techCount["1" .. plan.halls[1]] = 1
  for _, hero in ipairs(ALL_HEROES) do HEROES[hero] = true end
  -- What the game does with an order: takes the money, and finishes two seconds later.
  IssueImmediateOrderById = function(u, id)
    if u.owner.id ~= 1 or not (COMPUTER_PRICES[id] or COMPUTER_TECHS[id] or titanSold[id]) then return order(u, id) end
    local gold, lumber = purse(1)
    local tech, level = COMPUTER_TECHS[id], techCount["1" .. id] or 0
    local cost = tech and { tech[1] + tech[2] * level, tech[3] + tech[4] * level } or COMPUTER_PRICES[id] or { armyUnits[id], 0 }
    if HEROES[id] and made.heroes == 0 then cost = { 0, 0 } end
    if cost[1] > gold or cost[2] > lumber then return false end
    if not tech and not structures[id] and (state(1, PLAYER_STATE_RESOURCE_FOOD_USED) or 0) + 2 > (state(1, PLAYER_STATE_RESOURCE_FOOD_CAP) or 0) then return false end
    if made.types then made.types[id] = (made.types[id] or 0) + 1 end
    SetPlayerState(Player(1), PLAYER_STATE_RESOURCE_GOLD, gold - cost[1]); SetPlayerState(Player(1), PLAYER_STATE_RESOURCE_LUMBER, lumber - cost[2])
    spent = spent + cost[1]
    if tech then techCount["1" .. id] = level + 1; made.research = made.research + 1
    elseif structures[id] then u.type = id; techCount["1" .. id] = 1
    else
      after(0.5, function() train(1, id) end)
      if HEROES[id] then made.heroes = made.heroes + 1; techCount["1" .. id] = 1
      elseif titanSold[id] then made.titans = made.titans + 1
      elseif id == RACES[n].worker then made.workers = made.workers + 1
      else made.units = made.units + 1 end
    end
    return true
  end
  SetPlayerState(Player(1), PLAYER_STATE_GOLD_GATHERED, 10); SetPlayerState(Player(1), PLAYER_STATE_RESOURCE_GOLD, purse(1) + 10); advance(0.2) -- the first load
  local bags, worn, bought = {}, {}, 0
  local add, remove, size, count = impl.UnitAddItemById, impl.RemoveItem, impl.UnitInventorySize, impl.UnitInventoryCount
  impl.UnitAddItemById = function(u, item) bags[u] = (bags[u] or 0) + 1; bought = bought + 1; local i = { item = item, of = u }; worn[i] = true; return i end
  impl.RemoveItem = function(i) if worn[i] then worn[i] = nil; bags[i.of] = bags[i.of] - 1 end end
  impl.UnitInventorySize = function() return 6 end
  impl.UnitInventoryCount = function(u) return bags[u] or 0 end
  local lowest = math.huge -- gold in the last five minutes
  for minute = 1, 28 do
    for _ = 1, 6 do
      advance(10)
      SetPlayerState(Player(1), PLAYER_STATE_RESOURCE_GOLD, purse(1) + 150)
      SetPlayerState(Player(1), PLAYER_STATE_GOLD_GATHERED, mined(1) + 150)
      SetPlayerState(Player(1), PLAYER_STATE_RESOURCE_LUMBER, select(2, purse(1)) + 80)
      local cap = 12; for _, u in ipairs(owned(1)) do for i, f in ipairs(plan.farms) do if u.type == f then cap = cap + 10 * i end end end
      SetPlayerState(Player(1), PLAYER_STATE_RESOURCE_FOOD_CAP, cap)
    end
    local marching = {}
    for _, a in ipairs(attackers) do marching[#marching + 1] = a.unit end
    for i, u in ipairs(marching) do if (i % 9 == 0 or LOSING and minute >= 12) and isAlive(u) then kill(u) end end -- the war goes on
    if LOSING and minute >= 12 then for _, u in ipairs(watched) do u.level = minute // 2; if isAlive(u) then kill(u) end end end
    if DEBUG then local g = nextGoal(1, survey(1), heroLimit(1)); note(minute .. ' gold ' .. purse(1) .. ' wood ' .. select(2, purse(1)) .. ' debt ' .. bots[1].debt .. ' units ' .. made.units .. ' res ' .. made.research .. ' food ' .. state(1, PLAYER_STATE_RESOURCE_FOOD_USED) .. '/' .. state(1, PLAYER_STATE_RESOURCE_FOOD_CAP) .. ' queued ' .. #queued[1] .. ' marching ' .. #attackers .. ' goal ' .. (g and g.name .. ' ' .. g.gold .. '/' .. g.lumber or '-')) end
    if minute > 23 then lowest = math.min(lowest, purse(1)) end
    if minute == 4 then assert(made.units >= 2 and wave > 0, "an army for the first rounds: " .. made.units) end
  end
  local who, count = RACES[n].name, {}
  if DEBUG then local l = {}; for k, v in pairs(made.types) do l[#l+1] = k .. '=' .. v end table.sort(l); note(table.concat(l, ' ')) end
  for _, u in ipairs(owned(1)) do count[u.type] = (count[u.type] or 0) + 1 end
  assert(count[plan.halls[3]] == 1 and count[plan.altar] == 1 and count[plan.forge] == 1, who .. " grows its base")
  for _, a in ipairs(plan.army) do assert(count[a.id] == 1, who .. " has " .. a.id) end
  assert(made.units > 40 and made.research > 5 and made.titans > 0, who .. ": " .. made.units .. " units, " .. made.research .. " research, " .. made.titans .. " titans")
  local better = 0 -- not all of them in every style
  for _, id in ipairs({ "R0TD", "R0TA", "R0TR", plan.towers[2] }) do if made.types[id] then better = better + 1 end end
  assert(better >= 2, who .. " upgrades its base: " .. better)
  assert(count[plan.shops[3]] == 1 and bought >= 7 and bots[1].gear >= 0.05 * bots[1].earned, who .. " buys items: " .. bought .. " for " .. bots[1].gear)
  for _, n in pairs(bags) do assert(n <= 6, "six items at most") end
  local b = bots[1]
  assert(b.gear > 0 and b.gear <= b.earned * b.share, who .. " keeps to its share")
  note(who .. " bought " .. bought .. " items for " .. b.gear .. " of " .. b.earned)
  impl.UnitAddItemById, impl.RemoveItem, impl.UnitInventorySize, impl.UnitInventoryCount = add, remove, size, count
  local single = 0
  for _, r in ipairs(plan.research) do if r.kind == "units" and made.types[r.id] then single = single + 1 end end
  local sold = 0
  for _, r in ipairs(plan.research) do if r.kind == "units" then sold = sold + 1 end end
  assert(single >= math.min(4, sold), who .. " researches for single units: " .. single)
  local kinds, elite = 0, false
  for _, a in ipairs(plan.army) do for _, type in ipairs(a.units) do
    if made.types[type] then kinds = kinds + 1; elite = elite or COMPUTER_TIERS[type] == 3 end
  end end
  assert(kinds >= 7 and elite, who .. " uses all kinds of units: " .. kinds)
  assert(made.workers == 10 and ownedHeroes(1) == 3, who .. ": " .. made.workers .. " workers, " .. ownedHeroes(1) .. " heroes")
  assert(lowest < (bots[1].double and 6000 or 4000), who .. " does not hoard, though it may save up for a moment: " .. lowest)
  note(who .. " as " .. b.style.name .. ": " .. made.units .. " units, " .. made.research .. " research, " .. made.titans .. " titans, income " .. income[1] .. ", left " .. purse(1))
  IssueImmediateOrderById, GetRandomInt = order, dice
  SEATED = {}
  return made, spent
end

local TESTS = {
  ["a big fight does not do all its work in one frame"] = function()
    start(4, "Free for all", { "Human", "Undead", "Orc", "Night Elf" }); advance(1)
    local level = impl.GetUnitAbilityLevel
    impl.GetUnitAbilityLevel = function(u, a) if u.caster and (a == "Aply" or a == "ACfn") then return 1 end return level(u, a) end
    for i = 1, 240 do
      local id = i % 4
      local u = CreateUnit(Player(11 + id), "hfoo", CENTER[1] + i % 20 * 60, CENTER[2] + i // 20 * 60, 0.0)
      u.life, u.maxLife, u.caster = 100000, 100000, i // 4 % 3 == 0
      addAttacker(u, (id + 1) % 4, nil, id)
    end
    local function total() local n = 0; for _, c in pairs(calls) do n = n + c end return n end
    local worst = 0
    for _ = 1, 500 do local before = total(); advance(0.02); worst = math.max(worst, total() - before) end
    impl.GetUnitAbilityLevel = level
    local cast = 0
    for _, a in ipairs(attackers) do if a.unit.spell then cast = cast + 1 end end
    note("calls to the game in the worst frame: " .. worst)
    if DEBUG then -- what the fight costs: calls to the game in 10 seconds, the most frequent first
      local kinds = {}
      for name, n in pairs(calls) do kinds[#kinds + 1] = { name, n } end
      table.sort(kinds, function(x, y) return x[2] > y[2] end)
      for i = 1, 14 do note(kinds[i][2] .. " " .. kinds[i][1]) end
    end
    assert(cast > 0, "still casts")
    assert(worst < 10000, "too much in one frame: " .. worst) -- 126000 in v0.83
  end,

  ["ten armies waiting in the middle do not do all their work in one frame"] = function()
    HUMANS = 5; SEATED = {}
    for id = 5, 9 do SEATED[id] = AI_DIFFICULTY_NORMAL end
    config(); main(); advance(1); click(0, "Players vs computers")
    for id = 0, 4 do click(id, "Human") end
    advance(1); assert(started and #playing() == 10)
    local looked, plain = {}, fightForMiddle
    fightForMiddle = function(a, idle) looked[a] = (looked[a] or 0) + 1; plain(a, idle) end
    for i = 1, 240 do
      local id = i % 10
      local u = CreateUnit(Player(FOE + 1 + id), "hfoo", CENTER[1] + (i % 16 - 8) * 60, CENTER[2] + (i // 16 - 7) * 60, 0.0)
      u.life, u.maxLife = 100000, 100000
      addAttacker(u, "center", nil, id)
    end
    local function total() local n = 0; for _, c in pairs(calls) do n = n + c end return n end
    local worst = 0
    local function watch(seconds) for _ = 1, seconds * 50 do local before = total(); advance(0.02); worst = math.max(worst, total() - before) end end
    watch(20) -- the first look only notes where a unit stands
    for _, a in ipairs(attackers) do assert(looked[a] >= 3 and looked[a] <= 5, "everyone gets a turn every 5 seconds: " .. (looked[a] or 0)) end
    note("calls to the game in the worst frame: " .. worst)
    assert(worst < 10000, "too much in one frame: " .. worst) -- 173000 in v0.139
    kill(attackers[1].unit); local many = #attackers; advance(5.1); assert(#attackers == many - 1, "the fallen are forgotten")
    worst = 0; watch(210 - now); note("worst frame when a round starts: " .. worst)
    fightForMiddle = plain; SEATED = {}
  end,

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
    advance(60 * 18); assert(wave == 20, "still going at wave 20, got " .. wave)
    assert(#attackers <= MAX_WAVE_UNITS, "unit cap")
    local grown = 12000 * 1.05 ^ 20
    assert(king.level == 21 and king.maxLife == math.floor(grown + 20 * 3 * 25), "king grows and levels")
    for _, spell in ipairs(KING_SPELLS) do assert(king.skills[spell] >= 3, "king learns " .. spell) end
    local towers, keep = 0, 0
    for _, u in ipairs(owned(FOE)) do
      if u.type == "n0CT" then towers = towers + 1; assert(u.maxLife == math.floor(100 * 1.05 ^ 20), "towers grow too") end
      if u.type == "n0CK" then keep = keep + 1 end
    end
    assert(towers == 12 and keep == 1 and #guards == 13, "a tower every five rounds, a guard every three")
    -- Skips rounds, because playing them all takes most of a minute.
    wave = 29; advance(60); assert(wave == 30 and fortTowers[14] and #guards == 14, "the last guard")
    wave = 39; advance(60); assert(wave == 40 and fortTowers[16], "the last tower")
    wave = 44; advance(60); assert(wave == 45 and #fortTowers == 16 and #guards == 14, "nothing after the last ones")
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
    -- Titans take no hero place, whatever the game counts (Chubes).
    restart(); start(2, "Co-op against waves", { "Orc", "Human" }); techCount["0ofrt"] = 1; HEROES.O0TO = true
    train(0, TITAN_SALES.O0TO[1]); releaseArmies(true); techCount["0HERO"] = 3
    for _, hero in ipairs({ "Obla", "Ofar", "Otch" }) do
      altar = startTraining(0, hero); advance(1); assert(not altar.lastOrder, hero .. " after a titan")
      altar.life = 0; HEROES[hero] = true; train(0, hero)
    end
    altar = startTraining(0, "Oshd"); advance(1); assert(altar.lastOrder == 851976, "but never a fourth")
    techCount = {}
  end,

  ["co-op is won by killing the king"] = function()
    start(2, "Co-op against waves", { "Human", "Night Elf" })
    advance(300); kill(king)
    advance(LOOK_AROUND); assert(results[0] == "win" and results[1] == "win")
  end,

  ["creeps appear beside the king while enemies are in his base"] = function()
    start(2, "Co-op against waves", { "Human", "Orc" })
    assert(count(FOE, "n0CA") == 6, "anti-air towers")
    assert(techCount[FOE .. "Ruwb"] == 1, "webs")
    advance(215); assert(wave == 1 and distanceTo(attackers[#attackers].unit, KING_SPOT) > 3500, "outside at first")
    local u = CreateUnit(Player(0), FourCC("hfoo"), KING_SPOT[1], KING_SPOT[2] - 3000.0, 270.0)
    local from, length = #attackers, #creepRoads(0)[1]
    advance(60); assert(wave == 2 and #attackers == from + 2 * waveSize(2), "round 2")
    for i = from + 1, #attackers do
      local a = attackers[i]
      assert(distanceTo(a.unit, KING_SPOT) < 1000, "beside the king")
      assert(a.target ~= 0 or #a.road == length + 1, "then the road")
    end
    assert(#creepRoads(0)[1] == length, "the shared road is unchanged")
    RemoveUnit(u); advance(60); assert(distanceTo(attackers[#attackers].unit, KING_SPOT) > 3500, "outside again")
  end,

  ["breaking a part of the fortress makes it stronger and sends a swarm"] = function()
    start(2, "Co-op against waves", { "Human", "Orc" })
    advance(215); local before, level, life, armor = #attackers, king.level, king.maxLife, BlzGetUnitArmor(king)
    kill(fortTowers[1]); advance(2); assert(fury == 0, "one tower is not enough")
    kill(fortTowers[2]); advance(2); assert(fury == 1, "a tier of towers")
    assert(#attackers == before + 2 * (waveSize(1) * 3 // 2), "a swarm for each player")
    assert(king.level == level + 5 and king.maxLife > life * 1.25 and BlzGetUnitArmor(king) == armor + 3, "a stronger king")
    kill(fortTowers[3]); kill(fortTowers[4]); advance(2); assert(fury == 1, "once a tier")
    kill(fortTowers[8]); advance(2); assert(fury == 2, "the only tower on the terrace")
    kill(fortTowers[5]); kill(fortTowers[7]); advance(2); assert(fury == 3, "the keep")
    kill(citadel); advance(2); assert(fury == 4, "the citadel")
    king.life = king.maxLife * 0.4; advance(2); assert(fury == 5, "the king himself")
    king.life = king.maxLife * 0.4; advance(5); assert(fury == 5, "only once")
  end,

  ["co-op is lost only when both bases fall"] = function()
    start(2, "Co-op against waves", { "Human", "Human" })
    advance(200); razeBase(0)
    assert(not next(results), "partner fights on")
    advance(60)
    for i = #attackers - 2, #attackers do assert(attackers[i].target == 1, "new waves target the survivor") end
    razeBase(1)
    advance(LOOK_AROUND); assert(results[0] == "loss" and results[1] == "loss")
  end,

  ["solo co-op works, and Free for all alone needs a computer in the lobby"] = function()
    HUMANS = 1
    config(); main(); advance(1)
    assert(not hasButton("Free for all"), "Free for all hidden")
    click(0, "Co-op against waves"); click(0, "Undead")
    advance(250); assert(#attackers == waveSize(1))
    razeBase(0); advance(LOOK_AROUND); assert(results[0] == "loss")
  end,

  ["Free for all has rounds without creeps and ends when a base falls"] = function()
    start(2, "Free for all", { "Orc", "Human" })
    assert(alliance["0-1"] == bj_ALLIANCE_UNALLIED, "enemies")
    assert(#mines == 1 * 2, 'one mine each')
    advance(209); assert(#owned(FOE) == 0, "three and a half minutes to set up")
    train(0, "hfoo"); local before = income[1]
    advance(2); assert(wave == 1 and #attackers == 2 and attackers[1].from == 0 and attackers[1].target == "center", "only armies march, and to the middle first")
    assert(not king and income[1] == before + WAVE_INCOME, "no king, and income grows")
    advance(60 * 12); assert(wave == 13 and #owned(FOE) == 0, "one round a minute, never a creep")
    razeBase(1)
    advance(LOOK_AROUND); assert(results[0] == "win" and results[1] == "loss")
  end,

  ["computer players come only from the lobby, and the game ends when no person is left"] = function()
    HUMANS = 1; SEATED = { [2] = AI_DIFFICULTY_INSANE, [4] = AI_DIFFICULTY_NEWBIE }; config(); main(); advance(1)
    click(0, "Free for all"); click(0, "Human")
    assert(bots[2].level.name == "Insane" and bots[4].level.name == "Easy", "each as set in the lobby")
    assert(started and #playing() == 3 and #people() == 1 and mode == "versus" and bots[2] and bots[4] and not bots[1])
    assert(#mines == 3 and not site[1] and not site[3], "three bases")
    advance(30)
    for _, id in ipairs({ 1, 3, 5, 6, 7 }) do assert(#owned(id) == 0, "nothing for empty slot " .. id) end
    assert(alliance["0-2"] == bj_ALLIANCE_UNALLIED and alliance["2-4"] == bj_ALLIANCE_UNALLIED, "everyone for themselves")
    razeBase(2); assert(out[2] and not next(results), "one computer left")
    razeBase(4); assert(gameOver and revealed[0] and not next(results), "time to look at the whole map")
    advance(LOOK_AROUND); assert(results[0] == "win")
    restart(); results = {}; HUMANS = 1; config(); main(); advance(1)
    click(0, "Free for all"); click(0, "Human")
    razeBase(0); advance(LOOK_AROUND); assert(results[0] == "loss" and gameOver and not results[2], "computers do not play on alone")
    SEATED = {}
  end,

  ["players vs computers has two sides that march, win and lose together"] = function()
    local function begin()
      HUMANS = 2; SEATED = { [2] = AI_DIFFICULTY_NEWBIE, [4] = AI_DIFFICULTY_NEWBIE }; config(); main(); advance(1)
      click(0, "Players vs computers"); click(0, "Human"); click(1, "Orc")
      for _, what in ipairs({ PLAYER_STATE_RESOURCE_GOLD, PLAYER_STATE_RESOURCE_LUMBER }) do assert(state(0, what) == state(2, what), "computers start with the same") end
      advance(1)
      assert(started and #playing() == 4)
    end
    begin()
    assert(site[0] == site[1] and site[0].big and site[2] ~= site[0] and site[4] ~= site[0] and site[2] ~= site[4], "people share a base, computers do not")
    local ax, ay = home(0); local bx, by = home(1)
    assert((ax - bx) ^ 2 + (ay - by) ^ 2 > 1500 ^ 2 and #mines == 4, "each with a town hall and a mine")
    assert(goldIncome(0) == goldIncome(2) and lumberIncome(0) == lumberIncome(2), "and earn the same")
    local function foes(a, b) return alliance[a .. "-" .. b] == bj_ALLIANCE_UNALLIED and alliance[b .. "-" .. a] == bj_ALLIANCE_UNALLIED end
    for _, first in ipairs({ 0, FOE + 1 }) do for _, second in ipairs({ 0, FOE + 1 }) do
      assert(not foes(first, second + 1) and not foes(first + 2, second + 4), "allies, their armies too")
      assert(foes(first, second + 2) and foes(first + 1, second + 4), "people against computers")
    end end
    for _, id in ipairs({ 0, 1 }) do assert(bots[nextFoe(id)]) end
    for _, id in ipairs({ 2, 4 }) do assert(not bots[nextFoe(id)]) end
    -- Allies help each other defend (Chubes).
    local hx, hy = home(4)
    local function train2() queued[2] = { { type = "hfoo", food = 2, price = 135 } }; releaseArmy(2) end
    local raiders = {}
    local function raid(n) for _ = 1, n do raiders[#raiders + 1] = CreateUnit(Player(FOE + 1), "hfoo", hx, hy - 500.0, 0) end; racialClock = racialClock + 0.5 end
    raid(HELP_FROM - 1); train2(); assert(#queued[2] == 1, "a few enemies are left to the owner")
    raid(1); local before = #attackers; train2()
    assert(#queued[2] == 0 and #attackers == before + 2, "help comes out at once")
    local helper = attackers[#attackers]; local spot = musterSpot(4)
    assert(helper.from == 2 and helper.unit.owner == Player(FOE + 1 + 2) and helper.unit.x == spot[1] and helper.unit.y == spot[2], "at the ally's town hall")
    assert(helper.road[1][1] == hx and helper.road[2][1] == armyRoad(4, "center")[1][1] and helper.target == "center", "fights, then marches from there")
    assert(not allyInNeed(0) and not allyInNeed(4), "enemies do not help")
    for _, u in ipairs(raiders) do u.life = 0 end
    racialClock = racialClock + 0.5; train2(); assert(#queued[2] == 1, "and waits again afterwards"); queued[2] = {}
    for n = before + 1, #attackers do attackers[n].unit.life = 0 end
    placeFountain(0); racialClock = racialClock + HOLD_TIME
    assert(controls(0) and controls(1) and not controls(2) and middleShare(1) > 100, "the side controls the middle")
    placeFountain(nil); assert(not controls(0) and not controls(nil))
    razeBase(2); assert(out[2] and not gameOver and nextFoe(0) == 4 and targetFor(2, 1) == 4, "on to the other one")
    local raider = CreateUnit(Player(FOE + 1 + 4), "hfoo", ax, ay, 0); addAttacker(raider, 0, nil, 4)
    local mate = attackers[#attackers]; knockOut(0); followRoads(); assert(mate.target == 1 and not mate.road, "goes for the other one in the base")
    out[0] = nil; raider.life = 0; CreateUnit(Player(0), "htow", ax, ay, 0)
    razeBase(1); assert(out[1] and not gameOver)
    razeBase(4); advance(LOOK_AROUND); assert(results[0] == "win" and results[1] == "win", "also who fell before")
    restart(); results = {}; begin()
    razeBase(0); assert(not gameOver, "the other one plays on")
    razeBase(1); advance(LOOK_AROUND); assert(results[0] == "loss" and results[1] == "loss")
    -- Three people: the third lives next door, and only the gate between them is open.
    for pick = 1, 5 do
      restart()
      local plain = randomBase
      randomBase = function(free) return math.min(pick, #free) end
      HUMANS = 3; SEATED = { [4] = AI_DIFFICULTY_NEWBIE, [5] = AI_DIFFICULTY_NEWBIE }; config(); main(); advance(1)
      click(0, "Players vs computers"); for id = 0, 2 do click(id, "Human") end
      randomBase = plain
      local function checkDoors()
        for _, p in ipairs(PASSAGES) do
          for _, part in ipairs(p.parts) do
            assert((part.door.open or false) == p.open, "doors as told")
            assert((blockedCells[math.floor(part.x + 16) .. "," .. math.floor(part.y + 16)] == nil) == p.open, "shut means shut")
          end
        end
      end
      local between
      for _, p in ipairs(PASSAGES) do if BASES[p.a] == site[0] and BASES[p.b] == site[2] then between = p end end
      assert(between and between.open, "open between friends")
      for _, p in ipairs(PASSAGES) do if p.open then assert(friendsLiveIn(p.a, p.b)) end end
      checkDoors()
      razeBase(2); advance(1.1); assert(not between.open, "shut once nobody lives there"); checkDoors()
    end
    HUMANS = 1
    SEATED = {}
  end,

  ["without computers in the lobby there are none, and they stay out of co-op"] = function()
    start(2, "Free for all", { "Orc", "Human" })
    assert(#playing() == 2 and not next(bots) and #mines == 2)
    restart(); HUMANS = 1; SEATED = { [4] = true }; config(); main(); advance(1)
    click(0, "Co-op against waves"); click(0, "Human")
    assert(started and #playing() == 1 and #mines == 1, "not in co-op"); SEATED = {}
  end,

  ["research for a unit reaches its army, and those marching switch the new spell on"] = function()
    start(1, "Co-op against waves", { "Draenei" })
    train(0, "nD04")
    local function marching() for _, a in ipairs(attackers) do if a.unit.type == "nD04" and isAlive(a.unit) then return true end end end
    for _ = 1, 400 do if marching() then break end advance(1) end
    assert(marching(), "a Disciple marches")
    local army, ordered, order = Player(FOE + 1), {}, IssueImmediateOrder
    IssueImmediateOrder = function(u, o) ordered[u.type .. o] = true return order(u, o) end
    research(0, "R2D5", 1); advance(0.5)
    IssueImmediateOrder = order
    assert(GetPlayerTechCount(army, "R2D5", true) == 1, "the army knows it")
    assert(ordered["nD04innerfireon"], "switched on")
    techCount["0R2D9"] = 1; advance(1.5) -- one the game did not report
    assert(GetPlayerTechCount(army, "R2D9", true) == 1, "caught later")
    local seen = {}
    for _, s in ipairs(SPELLS) do assert(not seen[s.id], s.id .. " twice"); seen[s.id] = s end
    assert(seen.A3D5.order == "antimagicshell" and seen.A3D5.at == "friend" and seen.A2M5.order == "hex" and seen.A3M5.order == "cripple" and seen.A3D6.order == "lightningshield")
    local known = {}
    for _, s in ipairs(UNIT_SPELLS) do known[s.like] = true end
    for _, like in ipairs({ "Arej", "Acri", "Alsh" }) do assert(known[like] and seen[like], like) end
  end,

  ["plain numbers for units come with the town hall, once each"] = function()
    start(2, "Free for all", { "Human", "Satyr" }); advance(2)
    local said, plain = 0, impl.DisplayTimedTextToPlayer
    impl.DisplayTimedTextToPlayer = function(p, _, _, _, text) if p.id == 0 and text:find("Your new town hall") then said = said + 1 end end
    assert(techCount["0Rhri"] == 1 and techCount["11Rhri"] == 1, "Long Rifles from the start, the army too")
    assert((techCount["0Rhan"] or 0) == 0 and techCount["1R2S1"] == 1 and (techCount["1Rhri"] or 0) == 0, "not yet, and only the own race's")
    techCount["0hkee"] = 1; advance(1.1); assert(techCount["11Rhfl"] == 1 and (techCount["11Rhan"] or 0) == 0, "tier 2")
    techCount["0hkee"], techCount["0hcas"] = 0, 1; advance(3); assert(techCount["0Rhan"] == 1 and techCount["11Rhan"] == 1, "tier 3")
    assert(said == 2, "told once for each town hall: " .. said); impl.DisplayTimedTextToPlayer = plain
  end,

  ["armies fight each other only in Free for all, and creeps in co-op"] = function()
    start(3, "Free for all", { "Orc", "Human" })
    local mine, theirs = CreateUnit(Player(FOE + 1), "hfoo", 0, 0, 0), CreateUnit(Player(FOE + 3), "hfoo", 100, 0, 0)
    assert(IsUnitEnemy(mine, Player(FOE + 3)) and IsUnitEnemy(theirs, Player(FOE + 1)), "hostile both ways")
    assert(not IsUnitEnemy(mine, Player(0)) and IsUnitEnemy(theirs, Player(0)), "own army stays a friend")
    for _, p in ipairs(PASSAGES) do assert(not p.open, "no way through between enemies") end
    restart(); start(2, "Co-op against waves", { "Orc", "Human" })
    mine = CreateUnit(Player(FOE + 1), "hfoo", 0, 0, 0)
    assert(not IsUnitEnemy(mine, Player(FOE + 2)), "co-op armies are allies")
    assert(IsUnitEnemy(mine, Player(FOE)), "creeps are enemies of armies")
  end,

  ["Free for all is won when the opponent leaves"] = function()
    start(2, "Free for all", { "Orc", "Human" })
    leave(1); advance(LOOK_AROUND); assert(results[0] == "win")
  end,

  ["idle players get defaults"] = function()
    HUMANS = 2
    config(); main(); advance(400)
    assert(started and mode == "co-op" and race[0] == 1 and race[1] == 1)
    assert(site[0] and site[1] and site[0] ~= site[1], "a base each")
  end,

  ["the forests stand before the game starts"] = function()
    config(); main()
    local planned = 0
    for _, row in ipairs(TREES) do planned = planned + row[3] end
    assert(#trees == planned, "planted while the map loads: " .. #trees .. " of " .. planned)
    advance(10); assert(#trees == planned, "and none after that")
  end,

  ["a hero who appears gives the script little to do"] = function()
    start(4, "Free for all", { "Human", "Undead", "Orc", "Night Elf" }); advance(5)
    local function total() local n = 0; for _, c in pairs(calls) do n = n + c end return n end
    local function worst() local most = 0; for _ = 1, 100 do local before = total(); advance(0.02); most = math.max(most, total() - before) end return most end
    local quiet, before = worst(), total()
    train(0, "Hpal")
    local own = total() - before
    local after = worst()
    note("calls when a hero appears: " .. own .. ", worst frame in the 2 seconds after: " .. after .. ", without a hero: " .. quiet)
    assert(own < 200 and after < quiet + 200, "too much work for one hero")
  end,

  ["heroes load ahead of time, those of a race once it is picked"] = function()
    local added, removed, shown, gone = {}, {}, {}, 0
    impl.UnitAddAbility = function(_, a) added[a] = true; return true end
    impl.UnitRemoveAbility = function(_, a) removed[a] = added[a]; return true end
    impl.AddSpecialEffect = function(path) shown[path] = (shown[path] or 0) + 1; return { path = path } end
    impl.DestroyEffect = function() gone = gone + 1 end
    local function loaded(list)
      local n = 0
      for _, spell in ipairs(list.spells) do if removed[FourCC(spell)] then n = n + 1 end end
      for _, model in ipairs(list.models) do if shown[model] then n = n + 1 end end
      return n == #list.spells + #list.models, n
    end
    config(); main(); assert(not loaded(LOAD_ALWAYS), "off for now"); restart()
    LOAD_AHEAD = true
    config(); main()
    assert(select(2, loaded(LOAD_ALWAYS)) == 0, "nothing holds up the loading screen")
    advance(1); assert(select(2, loaded(LOAD_ALWAYS)) == 0)
    for _ = 1, 55 do advance(1) end
    assert(loaded(LOAD_ALWAYS), "heroes for everyone load in the first minute")
    assert(#LOAD_RACES == #RACES)
    local late = 0
    for n, list in ipairs(LOAD_RACES) do
      assert(#list.spells >= 12 and #list.models >= 4, RACES[n].name .. " has something to load")
      assert(select(2, loaded(list)) == 0, RACES[n].name .. " waits"); late = late + #list.spells
    end
    note(#LOAD_ALWAYS.spells .. " spells and " .. #LOAD_ALWAYS.models .. " models load one by one, " .. late .. " spells wait for their race")
    click(0, "Co-op against waves"); click(0, "Orc"); click(1, "Orc"); assert(started)
    for n, list in ipairs(LOAD_RACES) do assert(loaded(list) == (RACES[n].name == "Orc"), RACES[n].name) end
    for _, model in ipairs(LOAD_RACES[2].models) do assert(shown[model] == 1, "loaded once: " .. model) end
    advance(4); assert(gone >= #LOAD_ALWAYS.models + #LOAD_RACES[2].models, "models are taken away")
  end,

  ["a race and its titan have the same number"] = function()
    local letters = { "H", "O", "E", "U", "B", "N", "M", "D", "P", "Q", "S", "Y", "Z" }
    for n in ipairs(RACES) do assert(TITANS[n] == "O0T" .. letters[n], RACES[n].name .. " gets " .. TITANS[n]) end
  end,

  ["trees never fall, and mines refill"] = function()
    start(1, "Co-op against waves", { "Human" })
    local t = trees[1]
    assert(t.life == 1000000)
    t.life = 0; fireDeath(t); assert(t.life == 1000000, "tree stands again")
    mines[1].resource = 5; advance(30); assert(mines[1].resource == 1000000, "mine refilled")
  end,

  ["rounds scale and special rounds land on time"] = function()
    assert(waveSize(1) == 6 and waveSize(10) == 15 and waveSize(20) == 20 and waveSize(99) == 20 and wavePack(15) == 1 and wavePack(25) == 1.5)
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
    local shut = blockedCount() -- the passages between the bases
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
    assert(blockedCount() == shut + 16 and blockedCells["5016,5080"], "blocks 2x8 cells")
    kill(enemy); advance(1); assert(gate.door.open and blockedCount() == shut, "opens again")
    cast(u, "A0LK"); assert(not gate.door.open and gate.locked, "locks")
    cast(u, "A0LK"); assert(gate.door.open, "unlocks")
    cast(u, "A0LK"); assert(blockedCount() == shut + 16, "a locked gate blocks")
    local old = gate.door
    u.type = "hBT2"; upgrade(u)
    assert(old.removed and gate.door.type == "BBT2" and not gate.door.open, "new look, still locked")
    assert(u.color[4] == 0, "still hidden after an upgrade")
    kill(u); advance(1); assert(gate.door.removed and #gates == 0 and blockedCount() == shut, "gone with the building")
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
    advance(2 + LOOK_AROUND); assert(results[0] == "loss", "a wall is not a base")
  end,

  ["ten players in co-op"] = function()
    start(10, "Co-op against waves", { "Human", "Orc", "Naga" })
    assert(#mines == 10 and king.maxLife == 60000, "a mine each and a tougher king, got " .. king.maxLife)
    for i, a in ipairs(mines) do for j = 1, i - 1 do assert(a.x ~= mines[j].x or a.y ~= mines[j].y) end end
    advance(211); assert(#attackers == 10 * waveSize(1), "creeps for everyone")
    advance(60 * 6); local per = {}
    for _, a in ipairs(attackers) do per[a.target] = (per[a.target] or 0) + 1 end
    for id = 0, 9 do assert(per[id] == 20, "a fair share each") end
    train(9, "hfoo"); advance(60); assert(#owned(20) == 2 and alliance["20-0"] == bj_ALLIANCE_ALLIED_VISION)
    kill(king); advance(LOOK_AROUND); for id = 0, 9 do assert(results[id] == "win") end
  end,

  ["ten players in Free for all"] = function()
    start(10, "Free for all", { "Human", "Orc" })
    assert(alliance["0-9"] == bj_ALLIANCE_UNALLIED and alliance["11-1"] == bj_ALLIANCE_UNALLIED and alliance["11-0"] == bj_ALLIANCE_ALLIED_VISION)
    razeBase(1); assert(not next(results), "the others play on")
    assert(revealed[1] and not revealed[0], "only who is out sees the whole map")
    train(0, "hfoo"); train(7, "hfoo"); advance(211)
    local aims = {}
    for _, a in ipairs(attackers) do local o = a.unit.owner.id; if o > FOE then aims[o] = a.target end end
    assert(aims[11] == "center" and aims[18] == "center", "armies go to the middle first")
    for id = 2, 9 do razeBase(id) end
    advance(LOOK_AROUND); assert(results[0] == "win" and results[7] == "loss", "last one wins")
  end,

  ["everyone gets a random base of their own, without a menu"] = function()
    local plain = GetRandomInt
    local fine, problem = pcall(function()
      for _, modeName in ipairs({ "Co-op against waves", "Free for all" }) do
        for pick = 1, #BASES do
          restart(); HUMANS = 10
          GetRandomInt = function(a, b) return math.max(a, math.min(b, pick)) end
          config(); main(); advance(1); click(0, modeName)
          for id = 0, 9 do assert(not started); click(id, "Random (+250 gold)") end
          assert(started and site[0] == BASES[pick] and race[0] == math.min(pick, #RACES) and #mines == 10, "straight into the match")
          for a = 0, 9 do for b = 0, a - 1 do assert(site[a] ~= site[b], "a base each") end end
        end
      end
    end)
    GetRandomInt = plain
    assert(fine, problem)
  end,

  ["the enemy has no slot in the lobby but still fights"] = function()
    local plain, slots = impl.SetPlayers, nil
    impl.SetPlayers = function(n) slots = n end
    config(); impl.SetPlayers = plain
    assert(slots == SLOTS, "only people in the lobby: " .. tostring(slots))
    assert(GetPlayerSlotState(Player(FOE)) == PLAYER_SLOT_STATE_EMPTY)
    start(1, "Co-op against waves", { "Random (+250 gold)" })
    advance(212); assert(king.owner == Player(FOE) and #attackers > 0, "king and waves")
  end,

  ["a pick says who everyone waits for"] = function()
    HUMANS = 2; config(); main(); advance(1.1)
    click(0, "Co-op against waves")
    local plain, said = impl.DisplayTimedTextToPlayer, {}
    impl.DisplayTimedTextToPlayer = function(p, _, _, _, text) if p.id == 0 then said[#said + 1] = text end end
    click(0, "Random (+250 gold)"); impl.DisplayTimedTextToPlayer = plain
    assert(race[0] and not started and said[#said]:find("Waiting for Player 2", 1, true), "feedback")
    click(1, "Random (+250 gold)"); assert(started)
  end,

  ["the race menu fits on the screen, with Random on top, and one clock for both pages"] = function()
    HUMANS = 1
    config(); main(); advance(1); click(0, "Co-op against waves")
    local function shown()
      local open
      for _, d in ipairs(dialogs) do if d.shownTo == 0 then assert(not open, "one menu at a time"); open = d end end
      return open
    end
    assert(shown().buttons[1].text == "Random (+250 gold)")
    local seen = {}
    for _ = 1, 2 do
      assert(#shown().buttons <= 9, "the menu fits")
      for _, b in ipairs(shown().buttons) do seen[b.text] = true end
      if seen["Back"] then click(0, "Back") else click(0, "More races") end
    end
    for _, r in ipairs(RACES) do assert(seen[r.name], r.name .. " can be picked") end
    advance(40); click(0, "More races"); assert(not started)
    advance(21); assert(started and race[0] == 1 and not shown(), "time runs out on any page")
  end,

  ["a random race brings 250 extra gold"] = function()
    start(2, "Free for all", { "Random (+250 gold)", "Orc" })
    local function gold(id) return GetPlayerState(Player(id), PLAYER_STATE_RESOURCE_GOLD) end
    assert(gold(0) - gold(1) == 250 and gold(1) == START_GOLD, "only who picked Random, got " .. gold(0) .. " and " .. gold(1))
  end,

  ["a player who leaves while others pick a race holds nobody up"] = function()
    HUMANS = 4
    config(); main(); advance(1); click(0, "Co-op against waves")
    click(0, "Human"); click(1, "Human"); leave(0); click(2, "Human"); assert(not started, "one still picks")
    leave(3); assert(started and not site[0] and not site[3] and #mines == 2)
    advance(120); assert(#mines == 2, "old timers of leavers do nothing")
  end,

  ["a player who is dropped while the others pick does not stop the match"] = function()
    -- The game still calls him playing in the moment he leaves (Chubes: no town hall after Marty was dropped).
    HUMANS = 2
    config(); main(); advance(1); click(0, "Co-op against waves"); click(0, "Orc"); assert(not started)
    run(leavers[1]); assert(started and #mines == 1 and site[0] and not site[1], "starts at once")
    -- Or it never tells the script that he left.
    restart(); HUMANS = 2
    config(); main(); advance(1); click(0, "Co-op against waves"); click(0, "Orc"); gone[1] = true
    advance(2); assert(started and #mines == 1 and not site[1], "starts within two seconds")
    restart(); HUMANS = 2
    config(); main(); advance(1); gone[0] = true; advance(3)
    click(1, "Co-op against waves"); click(1, "Orc"); assert(started, "and somebody else picks the mode")
  end,

  ["the next player picks the mode when the host leaves"] = function()
    HUMANS = 3
    config(); main(); advance(1); leave(0)
    click(1, "Co-op against waves")
    click(1, "Orc"); click(2, "Orc")
    assert(started and #mines == 2)
    advance(60); assert(mode == "co-op")
  end,

  ["ten idle players each get their own base"] = function()
    HUMANS = 10
    config(); main(); advance(160)
    assert(started and #mines == 10)
    for a = 0, 9 do for b = 0, a - 1 do assert(site[a] ~= site[b], "a base each") end end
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
    start(3, "Free for all", { "Human" }, { 2, 5, 8 })
    train(2, "hgry"); advance(211)
    local a = attackers[1]; a.unit.type = "ugar"
    local id, spot = nextFoe(2), a.road[1]
    a.unit.x, a.unit.y = spot[1] + 400, spot[2]; a.unit.order = 1; a.step = 1; followRoads(); assert(a.step == 1, "cuts no corners")
    a.unit.x = spot[1] + 200; followRoads(); assert(a.step == 2)
    a.target, a.road = id, nil; a.unit.x, a.unit.y = home(id); razeBase(id); a.unit.order = 0; followRoads()
    local back = a.road; assert(a.target == "center" and back and #back >= 3, "leaves by the road, back to the middle")
    for step = a.step, #back do a.unit.x, a.unit.y = back[step][1], back[step][2]; a.unit.order = 1; followRoads() end
    assert(not a.road and a.target == "center", "waits in the middle")
    holder, heldSince = 2, racialClock - HOLD_TIME; followRoads()
    local lane = a.road; assert(a.target == nextFoe(2) and lane, "goes on once its player controls it")
    local ends = false; for _, l in ipairs(site[a.target].lanes) do ends = ends or l[#l] == lane[#lane] end
    assert(ends, "to the next base's entrance")
    for step = a.step, #lane do a.unit.x, a.unit.y = lane[step][1], lane[step][2]; a.unit.order = 1; followRoads() end
    assert(not a.road, "through the entrance"); a.unit.order = 0; pushAttackers(); assert(not a.road and a.unit.order == 1, "then its buildings")
  end,

  ["in Free for all a base is destroyed to the last building, and then nobody goes there"] = function()
    start(3, "Free for all", { "Human" }); advance(1)
    train(0, "hfoo"); advance(211)
    local a; for _, other in ipairs(attackers) do if other.from == 0 then a = other end end
    local x, y = home(1)
    local far = CreateUnit(Player(1), "htow", x + 900.0, y + 900.0, 0)
    local worker = CreateUnit(Player(1), "hpea", x, y, 0)
    a.target, a.road = 1, nil; a.unit.x, a.unit.y = x, y
    for _, u in ipairs(owned(1)) do if STRUCTURES[u.type] and u ~= far then u.life = 0 end end
    for _, other in ipairs(attackers) do if other ~= a then other.unit.x, other.unit.y = 9000.0, 9000.0 end end
    a.unit.order = 0; pushAttackers(); assert(a.unit.sent[1] == "attack" and a.unit.sent[2] == far.x and a.unit.victim ~= far, "fights its way there")
    a.unit.order = 0; pushAttackers(); assert(a.unit.victim == far, "then goes straight for the last building")
    local theirs = CreateUnit(Player(12), "hfoo", 0, 0, 0)
    a.unit.sent = nil; kill(far); advance(2)
    assert(out[1] and worker.life == 0 and theirs.life == 0, "nothing of theirs stays")
    assert(a.target == "center" and a.road and a.unit.sent[1] == "attack", "back to the middle at once")
    for _, other in ipairs(attackers) do assert(not isAlive(other.unit) or (other.goal or other.target) ~= 1, "nobody goes there") end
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

  ["ten bases, with one mine each"] = function()
    assert(#BASES == 10 and #basesFor(false) == 10)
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
    advance(211 + 60 * 5)
    for _, a in ipairs(attackers) do
      assert(a.unit.x > 5000 and a.unit.y > 5000, "creeps come from the enemy base")
    end
  end,

  ["income pays every minute, with the rounds"] = function()
    start(2, "Co-op against waves", { "Human", "Orc" })
    advance(59); assert(state(0, PLAYER_STATE_RESOURCE_GOLD) == 2500, "nothing early")
    advance(2); assert(state(0, PLAYER_STATE_RESOURCE_GOLD) == 2590, "first pay")
    advance(180); assert(wave == 1 and state(1, PLAYER_STATE_RESOURCE_GOLD) >= 2860, "paid with wave 1")
    assert(income[0] == 110, "co-op income grows")
  end,

  ["income pays 90% in gold and 30% in lumber"] = function()
    start(1, "Co-op against waves", { "Human" })
    local before = state(0, PLAYER_STATE_RESOURCE_LUMBER)
    income[0] = 129; advance(61); assert(state(0, PLAYER_STATE_RESOURCE_LUMBER) == before + 38 and goldIncome(0) == 116, "rounded down")
  end,

  ["the scoreboard follows every race"] = function()
    for _, r in ipairs(RACES) do
      restart()
      start(2, "Co-op against waves", { r.name, "Human" })
      local cells = scoreboard.cells
      assert(scoreboard.rows == 3 and scoreboard.title == "Before round 1", "a row each")
      assert(cells["1,1"] == "+90" and cells["1,2"] == "+30" and cells["1,8"] == "-", "income, no heroes yet")
      local hero = CreateUnit(Player(0), "Obla", 0, 0, 0); hero.level = 7; watchHero(hero)
      techCount["0" .. SCORE_RESEARCH[r.name][2]] = 4; techCount["0R0US"] = 2
      advance(2)
      assert(cells["1,5"] == "4" and cells["1,6"] == "2" and cells["1,8"] == "7", "research and hero levels")
      assert(cells["2,8"] == "-", "each their own")
      hero.life = 0; advance(1); assert(cells["1,8"] == "|cff8080807|r", "a fallen hero is gray")
      advance(210); assert(scoreboard.title == "Round 1", "the round")
      out[1] = true; advance(1); assert(cells["2,8"] == "out", "a beaten player stays on the board")
    end
  end,

  ["the scoreboard counts hero kills and deaths"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local cells = scoreboard.cells
    local function hero(id) local u = CreateUnit(Player(id), "Obla", 0, 0, 0); watchHero(u); return u end
    local a, b = hero(0), hero(1)
    kill(b, a); updateScores(); assert(cells["1,7"] == "1/0" and cells["2,7"] == "0/1", "a kill")
    b.life = 100; kill(b, CreateUnit(Player(FOE + 1), "hfoo", 0, 0, 0)); assert(heroScore(0) == "2/0", "by the army")
    kill(a, nil); assert(heroScore(0) == "2/1" and heroScore(1) == "0/2", "without a killer")
    b.life = 100; kill(b, CreateUnit(Player(1), "hfoo", 0, 0, 0)); assert(heroScore(1) == "0/3", "no point for your own hero")
    kill(CreateUnit(Player(1), "Obla", 0, 0, 0), a); kill(CreateUnit(Player(1), "hfoo", 0, 0, 0), a); assert(heroScore(0) == "2/1", "only heroes that were summoned")
    out[1] = true; b.life = 100; kill(b, a); updateScores(); assert(cells["2,7"] == "0/3" and cells["1,7"] == "2/1", "a beaten player keeps the score")
  end,

  ["trained units spawn outside the entrances and march on the enemy alone"] = function()
    start(2, "Free for all", { "Undead", "Night Elf" }, { 9, 2 })
    local price = UNIT_GOLD.uabo
    train(0, "uabo"); train(0, "uaco"); train(0, "Udea")
    assert(income[0] == BASE_INCOME + math.ceil(price / 20) and income[1] == BASE_INCOME, "only the trainer earns, at once")
    assert(#owned(11) == 0 and count(0, "uabo") == 0 and count(0, "Udea") == 1, "armies wait for round 1, heroes stay")
    advance(211); assert(#owned(11) == 2, "alone, every unit comes twice")
    train(0, "uabo"); advance(30); assert(#owned(11) == 2 and #queued[0] == 1, "waits for the next round")
    advance(30); assert(wave == 2 and #owned(11) == 4 and #queued[0] == 0, "marches with round 2")
    for _, a in ipairs(attackers) do
      if a.from then
        assert(a.from == 0 and a.target == "center" and a.unit.owner.id == 11 and a.unit.order == 1, "marches on its own")
        local goal = a.road[#a.road]
        assert(goal[1] == CENTER[1] and goal[2] == CENTER[2], "ends in the middle")
      end
    end
    assert(alliance["11-1"] == bj_ALLIANCE_UNALLIED and alliance["11-0"] == bj_ALLIANCE_ALLIED_VISION and alliance["11-10"] == bj_ALLIANCE_UNALLIED)
    research(0, "Rume", 3); advance(1); assert(techCount["11Rume"] == 3, "armies get their player's research")
  end,

  ["weapon research of the new races reaches their units"] = function()
    for _, name in ipairs({ "Pandaren", "Naga", "Murloc", "Draenei", "Blood Orc", "Quilboar", "Satyr", "High Elf", "Bandit" }) do
      restart(); techCount = {}
      start(2, "Free for all", { name, "Human" }); advance(1)
      local tech = SCORE_RESEARCH[name][1]
      local army, own = CreateUnit(Player(11), "nP01", 0, 0, 0), CreateUnit(Player(0), "nsgg", 0, 0, 0)
      local foe, hero = CreateUnit(Player(12), "hfoo", 0, 0, 0), CreateUnit(Player(0), "Hpal", 0, 0, 0)
      HEROES.Hpal = true
      advance(2); assert(army.damage[0] == 10, "nothing without research")
      research(0, tech, 1); advance(2); assert(army.damage[0] == 13 and own.damage[0] == 13, name .. " level 1")
      research(0, tech, 3); advance(5); assert(army.damage[0] == 19 and army.damage[1] == 0, "every level counts once")
      local late = CreateUnit(Player(11), "nP01", 0, 0, 0); advance(1); assert(late.damage[0] == 19, "new units too")
      assert(foe.damage[0] == 10 and hero.damage[0] == 10, "nobody else")
    end
    restart(); techCount = {}
    start(2, "Free for all", { "Human", "Orc" }); advance(1)
    local a = CreateUnit(Player(11), "hfoo", 0, 0, 0); research(0, "Rhme", 3); advance(2); assert(a.damage[0] == 19, "the old races too")
    a.damage[0] = 40; advance(2); assert(a.damage[0] == 49, "a new form starts over")
    advance(3); assert(a.damage[0] == 49, "and stays")
    local tower = CreateUnit(Player(0), ATTACK_TOWERS[1], 0, 0, 0); STRUCTURES[ATTACK_TOWERS[1]] = true
    research(0, "R0TD", 5); advance(2); assert(tower.damage[0] == 20, "towers")
  end,

  ["all research of every race reaches its army, also when the game does not report it"] = function()
    for _, r in ipairs(RACES) do
      restart()
      start(2, "Free for all", { r.name, r.name == "Human" and "Orc" or "Human" }); advance(1)
      local techs = { SCORE_RESEARCH[r.name][1], SCORE_RESEARCH[r.name][2], "R0US" }
      for n, tech in ipairs(techs) do
        research(0, tech, n + 1); advance(0.2); assert(techCount["11" .. tech] == n + 1, r.name .. " " .. tech)
        techCount["0" .. tech] = n + 5; advance(1.1); assert(techCount["11" .. tech] == n + 5, r.name .. " missed " .. tech)
        assert((techCount["12" .. tech] or 0) == 0, "not the other army")
      end
      local worker = CreateUnit(Player(0), r.worker, 0, 0, 0); advance(1.1)
      assert(worker.damage[0] == 10, "workers get none")
    end
  end,

  ["every unit comes twice, in front of the entrance"] = function()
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
    end
  end,

  ["spawn points are marked until their player is out"] = function()
    start(2, "Co-op against waves", { "Human", "Orc" })
    assert(spawnMarks[0] and spawnMarks[1], "one each")
    razeBase(1); advance(2.1); assert(spawnMarks[0] and not spawnMarks[1], "yours stays")
  end,

  ["a round tells each player how many units they send"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local plain, said = impl.DisplayTimedTextToPlayer, { [0] = {}, {} }
    impl.DisplayTimedTextToPlayer = function(p, _, _, _, text) if text:find("You send") then table.insert(said[p.id], text) end end
    local quiet, pings = impl.PingMinimapForPlayer, {}
    impl.PingMinimapForPlayer = function(p, x, y, time) if time == 5.0 then pings[#pings + 1] = { p.id, x, y } end end -- not the marks at the start
    train(0, "hfoo"); train(0, "hrif"); train(0, "hfoo")
    advance(211); impl.PingMinimapForPlayer = quiet
    local spot, seen = armyRoad(0, "center")[1], 0
    for _, ping in ipairs(pings) do if ping[1] == 0 and ping[2] == spot[1] and ping[3] == spot[2] then seen = seen + 1 end end
    assert(seen == 1, "one signal, where the army appears")
    assert(#said[0] == 1 and said[0][1]:find("You send 6 units:|r 4x hfoo, 2x hrif", 1, true), said[0][1])
    assert(#said[1] == 0, "nothing without units, and nobody sees yours")
    for _ = 1, 100 do train(0, "hfoo") end
    advance(60); impl.DisplayTimedTextToPlayer = plain
    assert(#said[0] == 2 and said[0][2]:find("You send 200 units", 1, true), "merged units all count: " .. tostring(said[0][2]))
  end,

  ["large armies merge into units that fight as well as those they stand for"] = function()
    start(10, "Co-op against waves", { "Human" })
    for _ = 1, 40 do train(0, "hfoo") end
    advance(211)
    local function army() local n, stands = 0, 0; for _, u in ipairs(owned(11)) do if u.life > 0 then n = n + 1; stands = stands + (packed[u] or 1) end end; return n, stands end
    local n, stands = army()
    assert(n <= 12 and stands == 80 and #queued[0] == 0, "80 units march as 12 at most, and nobody waits")
    local big = owned(11)[1]
    local size = packed[big]; local worth = mergeWorth(size)
    assert(size == 7 and math.abs(worth - math.sqrt(28) * 1.036) < 0.001 and math.abs(mergeWorth(2) - 1.75) < 0.01 and mergeWorth(1) == 1)
    assert(math.abs(big.maxLife - 100 * worth) <= 1 and math.abs(big.damage[0] + 2 - 12 * worth) <= 1, "health and damage, the roll of the die included")
    assert(big.name:find(" x7", 1, true), "its name tells")
    advance(3); assert(math.abs(big.damage[0] + 2 - 12 * worth) <= 1, "and it stays that way")
    local food = state(0, PLAYER_STATE_RESOURCE_FOOD_USED)
    kill(big); assert(state(0, PLAYER_STATE_RESOURCE_FOOD_USED) < food and not merged[big], "gives back the food of all of them")
    for _ = 1, 40 do train(0, "hfoo") end
    advance(60); assert(#queued[0] == 0, "still nobody waits")
    for _ = 1, 4 do train(0, "hfoo"); advance(60) end
    n = army(); assert(n <= 24, "never more than the limit, got " .. n)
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

  ["the spring lounge sells the normal tavern heroes"] = function()
    start(2, "Co-op against waves", { "Naga", "Human" })
    local p, G_, T_ = Player(0), PLAYER_STATE_RESOURCE_GOLD, PLAYER_STATE_RESOURCE_HERO_TOKENS
    assert(#TAVERN_HEROES == 8 and techMax["0Nngs"] == 1, "one of each")
    advance(2); SetPlayerState(p, G_, 1000); SetPlayerState(p, T_, 0) -- the game takes the free hero, no gold
    local tinker = buyHero(0, "Ntin")
    assert(state(0, G_) == 1000 and state(0, T_) == 0, "the first hero is free")
    local watching = false
    for _, h in ipairs(watched) do watching = watching or h == tinker end
    assert(watching and rockerDamage(tinker) == 1.0, "a normal hero")
    advance(2); buyHero(0, "Nfir"); assert(state(0, G_) == 1000 + TAVERN_GOLD, "refund for a second hero at tier 1")
  end,

  ["jerry's bears each get a color"] = function()
    start(1, "Co-op against waves", { "Human" })
    local a, b = summon(0, "n0DB"), summon(0, "n0DB")
    assert(a.color and b.color and a.color[1] .. a.color[2] ~= b.color[1] .. b.color[2])
    assert(not summon(0, "nwna").color)
  end,

  ["what heroes summon joins the army where it appears"] = function()
    start(2, "Free for all", { "Human", "Orc" }); advance(1)
    local hero = train(0, "Ofar")
    local road = armyRoad(0, 1)
    local wolf = summon(0, "osw1", hero); wolf.x, wolf.y = road[2][1], road[2][2]
    advance(0.1)
    assert(wolf.owner == Player(11) and not followers[wolf], "the army's")
    local a = attackers[#attackers]
    assert(a.unit == wolf and a.target == "center" and a.from == 0 and a.risen, "marches, on top of the limit")
    assert(wolf.sent[1] == "attack" and wolf.sent[2] == road[3][1] and wolf.sent[3] == road[3][2], "onwards, not back")
    assert(not bounty[wolf], "pays no gold")
    local own = summon(11, "uske", wolf); advance(0.1)
    assert(own.owner == Player(11) and attackers[#attackers].unit == own, "so do summons of the army")
    local tower = summon(0, "htow", hero); advance(0.1); assert(tower.owner == Player(0), "buildings are left alone")
    local speed = impl.GetUnitDefaultMoveSpeed
    impl.GetUnitDefaultMoveSpeed = function() return 0.0 end
    local ward = summon(0, "osp1", hero); advance(0.1)
    impl.GetUnitDefaultMoveSpeed = speed
    assert(ward.owner == Player(11) and attackers[#attackers].unit ~= ward, "wards stay put")
    local dead = summon(0, "osw1", hero); dead.life = 0; advance(0.1); assert(dead.owner == Player(0))
  end,

  ["summons have the attack and defense research of their owner"] = function()
    start(2, "Free for all", { "Pandaren", "Human" })
    local own = SCORE_RESEARCH.Pandaren
    SetPlayerTechResearched(Player(0), FourCC(own[1]), 7); SetPlayerTechResearched(Player(0), FourCC(own[2]), 4)
    local wolf, skeleton, foe = summon(0, "osw3", train(0, "Ofar")), summon(0, "uske"), summon(1, "osw3")
    local before, bones, theirs = wolf.damage[0], skeleton.damage[0], foe.damage[0]
    advance(2)
    for _, owner in ipairs({ 0, FOE + 1 }) do
      assert(GetPlayerTechCount(Player(owner), FourCC(SUMMON_RESEARCH[1]), true) == 7 and GetPlayerTechCount(Player(owner), FourCC(SUMMON_RESEARCH[2]), true) == 4, "owner " .. owner)
    end
    assert(GetPlayerTechCount(Player(FOE + 2), FourCC(SUMMON_RESEARCH[1]), true) == 0 and foe.damage[0] == theirs, "not the enemy's")
    assert(wolf.owner == Player(FOE + 1) and wolf.damage[0] >= before + 14, "the wolf hits harder: " .. before .. " " .. wolf.damage[0])
    assert(skeleton.damage[0] >= bones + 14, "so does a raised skeleton")
  end,

  ["summons march on the king in co-op"] = function()
    start(1, "Co-op against waves", { "Human" }); advance(1)
    local bear = summon(0, "n0DB", train(0, "Ofar")); advance(0.1)
    assert(bear.owner == Player(11) and attackers[#attackers].target == "king" and bear.sent[1] == "attack")
  end,

  ["heroes fight on their own when the town hall says so"] = function()
    start(2, "Free for all", { "Human", "Orc" }); advance(1)
    local hero, hall = train(0, "Ofar"), nil
    for _, u in ipairs(owned(0)) do if isHall[u.type] then hall = u end end
    hero.x, hero.y = home(0)
    IssuePointOrder(hero, "move", 5.0, 5.0); advance(1.1); assert(hero.sent[2] == 5.0 and not drafted[hero], "obeys at first")
    cast(hall, "A0HO"); advance(1.1); assert(handsOff[0] and not drafted[hero], "waits in the base")
    IssuePointOrder(hero, "move", 6.0, 6.0); advance(0.1); assert(hero.sent[2] == 6.0, "and obeys there")
    releaseArmies(true)
    local a, road = drafted[hero], armyRoad(0, "center")
    assert(a and a.target == "center" and a.from == 0 and hero.owner == Player(0), "marches, still the player's")
    assert(hero.x == road[1][1] and hero.y == road[1][2] and hero.sent[1] == "attack", "starts outside")
    IssuePointOrder(hero, "move", 9.0, 9.0); advance(0.1); assert(hero.sent[1] == "attack" and hero.sent[2] ~= 9.0, "no longer obeys")
    hero.points = 3; advance(1.1); assert(hero.points == 0 and #a.spells > 0, "learns by himself")
    local n = #attackers
    hero.life = 0; advance(1.1); assert(not drafted[hero] and #attackers == n - 1, "falls")
    hero.life, hero.x, hero.y = 100, home(0); advance(1.1); assert(not drafted[hero], "revived, waits for the next round")
    local foe = CreateUnit(Player(1), "hfoo", hero.x + 300.0, hero.y, 0.0); advance(1.1)
    assert(drafted[hero] and drafted[hero].road[1][1] == foe.x, "defends the base"); foe.life = 0
    cast(hall, "A0HC"); advance(0.1); assert(not drafted[hero] and not handsOff[0], "taken back")
    IssuePointOrder(hero, "move", 7.0, 7.0); advance(1.1); assert(hero.sent[2] == 7.0, "obeys again")
    hero.x, hero.y = road[2][1], road[2][2]
    cast(hall, "A0HO"); advance(0.1); assert(drafted[hero] and hero.sent[2] == road[3][1], "one who is out joins where he is")
  end,

  ["nobody controls the spirits of storm, earth, and fire"] = function()
    start(2, "Free for all", { "Human", "Orc" }); advance(1)
    local hero = train(0, "Ofar")
    hero.x, hero.y = 1000.0, 1000.0
    local spirit = summon(0, "npn1", hero); spirit.x, spirit.y = 1000.0, 1000.0; advance(0.1)
    assert(spirit.owner == Player(0), "still the player's")
    IssuePointOrder(spirit, "move", -3000.0, -3000.0); assert(spirit.sent[2] == -3000.0)
    advance(0.1); assert(spirit.sent[1] == "attack" and spirit.sent[2] == 1000.0, "goes back to the hero")
    IssuePointOrder(hero, "move", 5.0, 5.0); advance(0.1); assert(hero.sent[2] == 5.0, "heroes obey")
    hero.x = 2000.0; advance(1.1); assert(spirit.sent[1] == "attack" and spirit.sent[2] == 2000.0, "follows")
    hero.x = 6000.0; advance(1.1); assert(spirit.sent[1] == "move" and spirit.sent[2] == 6000.0, "leaves a fight the hero left")
    local other = train(0, "Obla"); other.x, other.y = 3000.0, 1000.0
    hero.life = 0; advance(1.1); assert(spirit.sent[2] == 3000.0, "another hero when its own is dead")
    other.life = 0; spirit.sent = nil; advance(2); assert(not spirit.sent, "stands and fights without one")
    IssuePointOrder(spirit, "move", 9.0, 9.0); advance(0.1); assert(spirit.sent[2] == spirit.x, "still does not obey")
    local tower = summon(0, "htow", hero); assert(not followers[tower], "buildings are left alone")
    spirit.life = 0; advance(1.1); assert(not followers[spirit], "forgotten when dead")
  end,

  ["heroes from the middle take off after level 50"] = function()
    start(1, "Co-op against waves", { "Human" })
    local field = { STR = "strength", AGI = "agility", INT = "intellect" }
    local function hero(id) local u = CreateUnit(Player(0), FourCC(id), 0, 0, 0); u.strength, u.agility, u.intellect = 30, 30, 30; watched[#watched + 1] = u; return u end
    local plain = hero("Obla"); plain.level = 80
    local all = {}
    for i, id in ipairs(ROCKERS) do all[i] = hero(id); all[i].level = 50 end
    advance(3)
    for _, u in ipairs(all) do assert(u.strength == 30 and u.agility == 30 and u.intellect == 30, "nothing extra up to 50"); u.level = 51 end
    advance(3)
    for i, u in ipairs(all) do
      for main, name in pairs(field) do assert(u[name] == 30 + (LEGEND_MAIN[ROCKERS[i]] == main and LEGEND_LATE[main] or 0), "only the main attribute, once per level") end
      u.level = 100
    end
    advance(3)
    for i, u in ipairs(all) do local main = LEGEND_MAIN[ROCKERS[i]]; assert(u[field[main]] == 30 + 50 * LEGEND_LATE[main], "several levels at once") end
    assert(plain.strength == 30 and plain.agility == 30 and plain.intellect == 30, "only them")
  end,

  ["heroes from the middle deal 1% more damage per level, up to 10%"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local neil, other, foe = CreateUnit(Player(0), "O0NP", 0, 0, 0), CreateUnit(Player(0), "Obla", 0, 0, 0), CreateUnit(Player(1), "hfoo", 0, 0, 0)
    for level, bonus in pairs({ [1] = 1.01, [5] = 1.05, [10] = 1.1, [60] = 1.1 }) do
      neil.level, other.level = level, level
      assert(math.abs(rockerDamage(neil) - bonus) < 0.0001, "level " .. level)
      assert(rockerDamage(other) == 1.0 and rockerDamage(foe) == 1.0, "only them")
      foe.life = 5000; assert(math.abs(hit(neil, foe, 100, false) - 100 * bonus) < 0.01, "spells")
      foe.life = 5000; assert(math.abs(hit(neil, foe, 100, true) - 100 * bonus * HERO_DAMAGE) < 0.01, "attacks")
    end
  end,

  ["geddy's four spells deal their damage"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 10000, 10000; return u end
    local geddy = unit(0, "O0GL", 0)
    local foe, own, hero, far, tower = unit(1, "hfoo", 500), unit(0, "hfoo", 500), unit(1, "Obla", 600), unit(1, "hfoo", 2000), unit(1, "htow", 550)
    local dealt, plain = {}, impl.UnitDamageTarget -- counted here, because units heal in between
    impl.UnitDamageTarget = function(u, t, d) dealt[t] = (dealt[t] or 0) + d; return true end
    local function lost(u) local n = dealt[u] or 0; dealt[u] = nil; return n end
    cast(geddy, GEDDY.limelight.id, { x = 500, y = 0 })
    assert(lost(foe) == GEDDY.limelight.damage[1] and lost(hero) == GEDDY.limelight.damage[1], "limelight")
    cast(geddy, GEDDY.sawyer.id, foe); assert(lost(foe) == GEDDY.sawyer.damage[1], "tom sawyer")
    foe.life = 4000; cast(geddy, GEDDY.sawyer.id, foe); assert(lost(foe) == GEDDY.sawyer.damage[1] * 1.5, "weak ones take more"); foe.life = 10000
    cast(geddy, GEDDY.yyz.id); advance(6)
    assert(#YYZ == 12 and lost(foe) + lost(hero) == 20 * GEDDY.yyz.damage[1], "8 dashes and 4 dots")
    cast(geddy, GEDDY.cygnus.id, { x = 200, y = 0 }); advance(3)
    assert(foe.x < 300 and foe.x > 100 and hero.x == 600, "drags units in, not heroes")
    advance(4); local all = 6 * GEDDY.cygnus.damage[1] + GEDDY.cygnus.blast[1]
    assert(lost(foe) == all and lost(hero) == all, "every second and the collapse")
    assert(lost(own) == 0 and lost(far) == 0 and lost(tower) == 0 and own.x == 500, "nobody else")
    foe.life = 10000; cast(geddy, GEDDY.yyz.id); geddy.life = 0; advance(6); assert(lost(foe) == 0, "stops when he dies")
    impl.UnitDamageTarget = plain
  end,

  ["the spells of the quilboar heroes and their titan"] = function()
    start(2, "Free for all", { "Quilboar", "Orc" })
    local by = {}
    for _, spell in ipairs(RACE_SPELLS) do by[spell.key] = spell end
    local dealt, plain = {}, impl.UnitDamageTarget
    impl.UnitDamageTarget = function(u, t, d) dealt[t] = (dealt[t] or 0) + d; return true end
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 50000, 100000; return u end
    local hero, titan = unit(0, "O0QC", 0), unit(11, "O0TQ", 0)
    local foe, big, own, far, tower = unit(1, "hfoo", 150), unit(1, "Obla", 170), unit(0, "hfoo", 100), unit(1, "hfoo", 6000), unit(1, "htow", 160)
    local casts = 0
    local QUILBOAR_SPELLS = {}
    for _, key in ipairs({ "ridedown", "gore", "warsqueal", "wallow", "kraulcharge", "quillburst", "hitandrun", "pincushion", "needles", "bramblepatch", "boarspirits", "mudbath", "thornheart", "trample", "bonequake", "spinestorm", "lastboar" }) do QUILBOAR_SPELLS[key] = true end
    for key, spell in pairs(by) do if QUILBOAR_SPELLS[key] then
      local caster = (key == "trample" or key == "bonequake" or key == "spinestorm" or key == "lastboar") and titan or hero
      for _, u in ipairs({ hero, titan, own }) do u.x, u.y, u.life = 0, 0, 50000 end
      foe.x, foe.y, big.x, big.y, foe.life, big.life, dealt = 150, 0, 170, 0, 50000, 50000, {}
      cast(caster, spell.id, foe); advance(15)
      casts = casts + 1
      if spell.damage[1] > 0 then assert((dealt[foe] or 0) + (dealt[big] or 0) >= spell.damage[1], key .. " deals damage") end
      if spell.heal then assert(caster.life > 50000, key .. " heals") end
      assert(not dealt[own] and not dealt[far] and not dealt[tower], key .. " hits nobody else")
      assert((foe.paused or 0) == 0 and (big.paused or 0) == 0 and (caster.paused or 0) == 0, key .. " lets everyone go")
      assert(not bent[foe] and not bent[caster] and not coldOne[caster], key .. " wears off")
    end end
    assert(casts == 17, "all seventeen")
    impl.UnitDamageTarget = plain
  end,

  ["the spells of the satyr heroes and their titan"] = function()
    start(2, "Free for all", { "Satyr", "Orc" })
    local by = {}
    for _, spell in ipairs(RACE_SPELLS) do by[spell.key] = spell end
    local dealt, plain = {}, impl.UnitDamageTarget
    impl.UnitDamageTarget = function(u, t, d) dealt[t] = (dealt[t] or 0) + d; return true end
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 50000, 100000; return u end
    local hero, titan = unit(0, "O0SK", 0), unit(11, "O0TS", 0)
    local foe, big, own, far, tower = unit(1, "hfoo", 150), unit(1, "Obla", 170), unit(0, "hfoo", 100), unit(1, "hfoo", 6000), unit(1, "htow", 160)
    local kits = { [hero] = { "flurry", "shadowstep", "hamstring", "thousandknives", "packfrenzy", "nightmare", "feast", "longnight", "hexbolt", "mirebog", "madden", "unravel" }, [titan] = { "thousandfold", "rakingclaws", "terror", "nevertowake" } }
    for _, caster in ipairs({ hero, titan }) do for _, key in ipairs(kits[caster]) do
      local spell = by[key]
      for _, u in ipairs({ hero, titan, own }) do u.x, u.y, u.life = 0, 0, 50000 end
      foe.x, foe.y, big.x, big.y, foe.life, big.life, dealt = 150, 0, 170, 0, 50000, 50000, {}
      local slow = BlzGetUnitAttackCooldown(caster, 0)
      cast(caster, spell.id, foe); advance(1)
      if spell.quick then assert(math.abs(BlzGetUnitAttackCooldown(caster, 0) - slow / (1 + spell.quick[1] / 100)) < 0.001, key .. " makes the caster faster") end
      if spell.quick and spell.army then assert(BlzGetUnitAttackCooldown(own, 0) < slow, key .. " makes friends faster") end
      advance(16)
      assert(math.abs(BlzGetUnitAttackCooldown(caster, 0) - slow) < 0.001 and math.abs(BlzGetUnitAttackCooldown(own, 0) - slow) < 0.001, key .. " wears off")
      if spell.damage[1] > 0 then assert((dealt[foe] or 0) + (dealt[big] or 0) >= spell.damage[1], key .. " deals damage") end
      if spell.heal then assert(caster.life > 50000, key .. " heals") end
      assert(not dealt[own] and not dealt[far] and not dealt[tower], key .. " hits nobody else")
      assert((foe.paused or 0) == 0 and (big.paused or 0) == 0 and (caster.paused or 0) == 0 and not bent[foe], key .. " lets everyone go")
    end end
    impl.UnitDamageTarget = plain
  end,

  ["the spells of the bandit heroes and their titan"] = function()
    start(2, "Free for all", { "Bandit", "Orc" })
    local by = {}
    for _, spell in ipairs(RACE_SPELLS) do by[spell.key] = spell end
    local dealt, plain, casts = {}, impl.UnitDamageTarget, 0
    impl.UnitDamageTarget = function(u, t, d) dealt[t] = (dealt[t] or 0) + d; return true end
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 50000, 100000; return u end
    local hero, titan = unit(0, "O0ZP", 0), unit(11, "O0TZ", 0)
    local foe, big, own, far, tower = unit(1, "hfoo", 150), unit(1, "Obla", 170), unit(0, "hfoo", 100), unit(1, "hfoo", 6000), unit(1, "htow", 160)
    local kits = { [hero] = { "ricochet", "robtherich", "ropeswing", "fairshares", "poisonedapple", "smokepowder", "blackcats", "witchinghour", "arrest", "dirtyfighting", "pardon", "laststand" }, [titan] = { "grandheist", "shortdrop", "cutandrun", "everythief" } }
    for _, caster in ipairs({ hero, titan }) do for _, key in ipairs(kits[caster]) do
      local spell = by[key]
      casts = casts + 1
      for _, u in ipairs({ hero, titan, own }) do u.x, u.y, u.life = 0, 0, 50000 end
      foe.x, foe.y, big.x, big.y, foe.life, big.life, dealt = 150, 0, 170, 0, 50000, 50000, {}
      local slow = BlzGetUnitAttackCooldown(caster, 0)
      cast(caster, spell.id, foe); advance(1)
      if spell.quick then assert(BlzGetUnitAttackCooldown(caster, 0) < slow, key .. " makes the caster faster") end
      if spell.more then assert(coldOne[caster], key .. " makes the caster stronger") end
      advance(16)
      assert(math.abs(BlzGetUnitAttackCooldown(caster, 0) - slow) < 0.001 and not coldOne[caster] and not coldOne[own], key .. " wears off")
      if spell.damage[1] > 0 then assert((dealt[foe] or 0) + (dealt[big] or 0) >= spell.damage[1], key .. " deals damage") end
      if spell.heal then assert(caster.life > 50000, key .. " heals") end
      assert(not dealt[own] and not dealt[far] and not dealt[tower], key .. " hits nobody else")
      assert((foe.paused or 0) == 0 and (big.paused or 0) == 0 and (caster.paused or 0) == 0 and not bent[foe] and not bent[caster], key .. " lets everyone go")
    end end
    assert(casts == 16, "all sixteen")
    impl.UnitDamageTarget = plain
  end,

  ["the spells of the draenei heroes, by people and computers"] = function()
    start(2, "Free for all", { "Draenei", "Orc" })
    local by, known = {}, {}
    for _, spell in ipairs(RACE_SPELLS) do by[spell.key] = spell end
    for _, spell in ipairs(HERO_CASTS) do known[spell.id] = spell end
    local dealt, plain = {}, impl.UnitDamageTarget
    impl.UnitDamageTarget = function(u, t, d) dealt[t] = (dealt[t] or 0) + d; return true end
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 50000, 100000; return u end
    local foe, big, own, far, tower = unit(1, "hfoo", 150), unit(1, "Obla", 170), unit(0, "hfoo", 100), unit(1, "hfoo", 6000), unit(1, "htow", 160)
    for type, keys in pairs({ O0DE = { "ancestorstep", "spiritwave", "vengeance" }, O0DX = { "naaruhammer", "mendinglight", "holyground", "judgment" }, O0DF = { "stormcall", "crystalprison", "shardrain", "fallofargus" } }) do
      local hero = unit(0, type, 0)
      for _, key in ipairs(keys) do
        local spell = by[key]
        for _, u in ipairs({ hero, own }) do u.x, u.y, u.life = 0, 0, 50000 end
        foe.x, foe.y, big.x, big.y, foe.life, big.life, dealt = 150, 0, 170, 0, 50000, 50000, {}
        cast(hero, spell.id, foe); advance(16)
        if spell.damage[1] > 0 then assert((dealt[foe] or 0) + (dealt[big] or 0) >= spell.damage[1], key .. " deals damage") end
        if spell.area[1] > 0 and spell.damage[1] > 0 then assert(dealt[big], key .. " hits heroes too") end
        if spell.heal then assert(hero.life > 50000, key .. " heals") end
        assert(not dealt[own] and not dealt[far] and not dealt[tower], key .. " hits nobody else")
        assert((foe.paused or 0) == 0 and (big.paused or 0) == 0 and (hero.paused or 0) == 0 and not bent[foe], key .. " lets everyone go")
        assert(known[spell.id], key .. " is cast by computers")
      end
      hero.life = 0
    end
    impl.UnitDamageTarget = plain
  end,

  ["the spells of the high elf heroes and their titan"] = function()
    start(2, "Free for all", { "High Elf", "Orc" })
    local by = {}
    for _, spell in ipairs(RACE_SPELLS) do by[spell.key] = spell end
    local dealt, plain, casts = {}, impl.UnitDamageTarget, 0
    impl.UnitDamageTarget = function(u, t, d) dealt[t] = (dealt[t] or 0) + d; return true end
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 50000, 100000; return u end
    local hero, titan = unit(0, "O0YF", 0), unit(11, "O0TY", 0)
    local foe, big, own, far, tower = unit(1, "hfoo", 150), unit(1, "Obla", 170), unit(0, "hfoo", 100), unit(1, "hfoo", 6000), unit(1, "htow", 160)
    local kits = { [hero] = { "farshot", "vault", "volleyline", "arrowsky", "sunlance", "repulse", "fallingstars", "secondsun", "dawnward", "galewall", "sunbreak", "untouchable" }, [titan] = { "solarflare", "burningtrail", "rekindle", "firstdawn" } }
    for _, caster in ipairs({ hero, titan }) do for _, key in ipairs(kits[caster]) do
      local spell = by[key]
      casts = casts + 1
      for _, u in ipairs({ hero, titan, own }) do u.x, u.y, u.life = 0, 0, 50000 end
      foe.x, foe.y, big.x, big.y, foe.life, big.life, dealt = 150, 0, 170, 0, 50000, 50000, {}
      cast(caster, spell.id, foe); advance(16)
      if spell.damage[1] > 0 then assert((dealt[foe] or 0) + (dealt[big] or 0) >= spell.damage[1], key .. " deals damage") end
      if spell.heal then assert(caster.life > 50000, key .. " heals") end
      if spell.push then assert(foe.x > 150 + spell.push * 0.9 and big.x > 170 + spell.push * 0.45, key .. " throws back") end
      if spell.away then assert(caster.x < -300, key .. " leaps away") end
      assert(tower.x == 160 and own.x == 0, key .. " moves nobody else")
      assert(not dealt[own] and not dealt[far] and not dealt[tower], key .. " hits nobody else")
      assert((foe.paused or 0) == 0 and (big.paused or 0) == 0 and (caster.paused or 0) == 0 and not bent[foe], key .. " lets everyone go")
    end end
    assert(casts == 16, "all sixteen")
    foe.x, foe.y, hero.x, hero.y, dealt = 1400, 0, 0, 0, {}
    cast(hero, by.farshot.id, foe); advance(1); assert(math.abs(dealt[foe] - 2 * by.farshot.damage[1]) < 1, "twice from the end of its range")
    impl.UnitDamageTarget = plain
  end,

  ["bond's four spells and his aura"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 100000, 100000; return u end
    local bond = unit(0, "O007", 0)
    local foe, near, hero, far, own = unit(1, "hfoo", 500), unit(1, "hfoo", 700), unit(1, "Obla", 600), unit(1, "hfoo", 2500), unit(0, "hfoo", 500)
    local bonus = rockerDamage(bond)
    local dealt, plain = {}, impl.UnitDamageTarget
    impl.UnitDamageTarget = function(u, t, d) dealt[t] = (dealt[t] or 0) + d; if t.fragile then t.life = 0 end return true end
    local function lost(u, n) local d = dealt[u] or 0; dealt[u] = nil; return math.abs(d - n) < 0.01 end
    cast(bond, BOND.licence.id, foe); advance(1); assert(lost(foe, BOND.licence.damage[1]) and not bond.ready, "licence")
    local weak = unit(1, "hfoo", 5000); weak.fragile = true
    cast(bond, BOND.licence.id, weak); advance(1); assert(bond.ready, "a kill makes it ready")
    cast(bond, BOND.martini.id, { x = 500, y = 0 })
    assert(lost(foe, BOND.martini.damage[1]) and lost(near, BOND.martini.damage[1]) and lost(hero, BOND.martini.damage[1]), "martini")
    assert(foe.paused == 1 and hero.paused == 1 and not own.paused and not far.paused, "stunned")
    advance(1.2); assert(foe.paused == 1 and hero.paused == 0, "heroes recover first")
    advance(1.2); assert(foe.paused == 0, "all recover")
    hit(bond, foe, 100, true); advance(0.1); assert(lost(near, 0), "one target without goldeneye")
    cast(bond, BOND.goldeneye.id); hit(bond, foe, 100, true); advance(0.1)
    assert(lost(near, 100 * HERO_DAMAGE * BOND.goldeneye.damage[1] / 100) and lost(foe, 0) and lost(far, 0) and lost(own, 0), "goldeneye")
    advance(11); hit(bond, foe, 100, true); advance(0.1); assert(lost(near, 0), "goldeneye ends")
    dealt = {}; cast(bond, BOND.skyfall.id, { x = 500, y = 0 }); advance(5)
    assert(lost(foe, 8 * BOND.skyfall.damage[1]) and lost(far, 0) and lost(own, 0), "skyfall")
    impl.UnitDamageTarget = plain
    shareSights(0, 3); shareSights(0, 2)
    assert(techCount["0" .. BOND_RANGE] == 3 and techCount[(FOE + 1) .. BOND_RANGE] == 3 and not techCount["1" .. BOND_RANGE], "range for him and his army")
  end,

  ["the big fella's beers and body slams"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 100000, 100000; return u end
    local fella, foe, far, own = unit(0, "O0BF", 0), unit(1, "hfoo", 600), unit(1, "hfoo", 2500), unit(0, "hfoo", 600)
    local dealt, plain = {}, impl.UnitDamageTarget
    impl.UnitDamageTarget = function(u, t, d) dealt[t] = (dealt[t] or 0) + d; return true end
    local function lost(u) local d = dealt[u] or 0; dealt[u] = nil; return d end
    cast(fella, FELLA.bodyslam.id, { x = 500, y = 0 }); advance(0.4)
    assert(fella.paused == 1 and fella.x > 50 and fella.x < 500 and lost(foe) == 0, "in the air")
    advance(0.5); assert(fella.x == 500 and fella.paused == 0 and lost(foe) == FELLA.bodyslam.damage[1] and foe.paused == 1, "lands")
    advance(2); assert(foe.paused == 0, "recovers")
    fella.life = 1000; cast(fella, FELLA.coldone.id); assert(fella.life == 1000 + FELLA.coldone.heal[1], "beer heals")
    local with = hit(fella, foe, 100, true); advance(11); local without = hit(fella, foe, 100, true)
    assert(math.abs(with / without - 1 - FELLA.coldone.damage[1] / 100) < 0.001, "beer hits harder, then wears off")
    cast(fella, FELLA.lastcall.id); advance(6)
    assert(lost(foe) == 5 * FELLA.lastcall.damage[1] and foe.paused == 0 and lost(far) == 0 and lost(own) == 0, "last call")
    cast(fella, FELLA.bodyslam.id, { x = 900, y = 0 }); advance(0.3); fella.life = 0; advance(2)
    assert(lost(foe) == 0 and fella.paused == 0, "dies in the air")
    impl.UnitDamageTarget = plain
  end,

  ["alex lifeson's four spells"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local S = HERO_SPELLS
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 100000, 100000; return u end
    local alex, foe, far, own, army = unit(0, "O0LX", 0), unit(1, "hfoo", 300), unit(1, "hfoo", 3000), unit(0, "hfoo", 200), unit(FOE + 1, "hfoo", 250)
    local dealt, plain = {}, impl.UnitDamageTarget
    impl.UnitDamageTarget = function(u, t, d) dealt[t] = (dealt[t] or 0) + d; return true end
    local function lost(u) local d = dealt[u] or 0; dealt[u] = nil; return d end
    cast(alex, S.bytor.id, foe); assert(lost(foe) == S.bytor.damage[1] and foe.paused == 1, "the snow dog bites"); advance(2); assert(foe.paused == 0)
    alex.life, own.life, army.life, foe.life = 1000, 1000, 1000, 1000
    cast(alex, S.heart.id); for _, u in ipairs({ alex, own, army }) do assert(u.life == 1000 + S.heart.heal[1], "heals friends") end
    assert(foe.life == 1000, "not enemies")
    foe.life = 100000; local before = hit(foe, alex, 100, false)
    cast(alex, S.working.id); assert(math.abs(hit(foe, alex, 100, false) - before * 0.8) < 0.01, "working man"); advance(11)
    assert(hit(foe, alex, 100, false) == before, "wears off")
    own.life = 1000; cast(alex, S.suite.id); advance(2.5); assert(foe.paused == 1, "the temples of syrinx"); advance(8)
    assert(lost(foe) == 8 * S.suite.damage[1] and foe.paused == 0 and lost(far) == 0 and lost(own) == 0 and own.life >= 1000 + S.suite.heal[1], "2112")
    impl.UnitDamageTarget = plain
  end,

  ["down with disease heals friends in a tie-dye cloud"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local s, clouds, cured = HERO_SPELLS.disease, 0, {}
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 1000, 100000; return u end
    local trey, own, army, far, foe = unit(0, "O0TR", 0), unit(0, "hfoo", 200), unit(FOE + 1, "hfoo", 300), unit(0, "hfoo", 900), unit(1, "hfoo", 100)
    impl.AddSpecialEffectTarget = function(model) if model == TIE_DYE then clouds = clouds + 1 end return {} end
    impl.UnitRemoveAbility = function(u, id) if id == "Bapl" then cured[u] = true end return true end
    trey.skills = {}; spreadHealth(trey); assert(own.life == 1000 and clouds == 0, "not learned")
    trey.skills[s.id] = 3; for _ = 1, 5 do spreadHealth(trey) end
    for _, u in ipairs({ trey, own, army }) do assert(u.life == 1000 + 5 * 6 and cured[u], "friends get well") end
    assert(far.life == 1000 and foe.life == 1000 and not cured[foe], "nobody else"); assert(clouds == 1, "one cloud")
    trey.life = 0; spreadHealth(trey); assert(own.life == 1030 and not dyeClouds[trey], "gone when he dies")
    trey.life = 500; spreadHealth(trey); assert(clouds == 2, "back with him")
    watchHero(trey); local before = own.life; advance(3.1); assert(own.life > before, "runs by itself")
    impl.AddSpecialEffectTarget, impl.UnitRemoveAbility = nil, nil
  end,

  ["units glow while they recover"] = function()
    restart(); start(2, "Free for all", { "Human", "Orc" })
    local hall
    for u in pairs(isHall) do hall = hall or u end
    local home = CreateUnit(Player(0), hall, 9000, 9000, 0)
    local function unit(x) local u = CreateUnit(Player(0), "Hpal", x, 9000, 0); u.life, u.maxLife = 1000, 2000; return u end
    local near, far = unit(9200), unit(11500)
    local full = unit(9300); full.life, full.mana = 2000, 200
    local lit, gone = {}, 0
    impl.AddSpecialEffectTarget = function(model, u) if model == MEND_GLOW then lit[u] = (lit[u] or 0) + 1; return { mend = u } end return {} end
    impl.DestroyEffect = function(e) if type(e) == "table" and e.mend == near then gone = gone + 1 end end
    for _ = 1, 3 do restUnits() end
    assert(near.life > 1000 and lit[near] == 1 and gone == 0, "one glow that stays")
    assert(not lit[far] and not lit[full], "only who recovers")
    near.x = 11500; restUnits(); restUnits(); assert(gone == 1 and not mendingOf[near], "gone when it leaves")
    recover(near, ARENA_RATE); assert(lit[near] == 2, "the fountain too")
    near.life = 0; fadeMending(); assert(gone == 2, "gone when it dies")
    impl.AddSpecialEffectTarget, impl.DestroyEffect = nil, nil
  end,

  ["machine gun trey fires many weak shots"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local trey, foe = CreateUnit(Player(0), "O0TR", 0, 0, 0), CreateUnit(Player(1), "hfoo", 200, 0, 0)
    local function lost(attack) foe.life, foe.maxLife = 1000, 1000; hit(trey, foe, 100, attack); return 1000 - foe.life end
    assert(math.abs(lost(true) - 100 * HERO_DAMAGE * rockerDamage(trey) * RAPID_FIRE.O0TR) < 0.01, "attacks: " .. lost(true))
    assert(math.abs(lost(false) - 100 * rockerDamage(trey)) < 0.01, "spells keep all of it")
  end,

  ["jimmy buffett's four spells"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local S = HERO_SPELLS
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 1000, 100000; return u end
    local jimmy, foe, near, far, own = unit(0, "O0JB", 0), unit(1, "hfoo", 300), unit(1, "hfoo", 500), unit(1, "hfoo", 3000), unit(0, "hfoo", 200)
    local dealt, plain = {}, impl.UnitDamageTarget
    impl.UnitDamageTarget = function(u, t, d) dealt[t] = (dealt[t] or 0) + d; return true end
    cast(jimmy, S.chalice.id); assert(jimmy.life == 1000 + S.chalice.heal[1] and own.life == 1000, "only himself")
    cast(jimmy, S.latitudes.id); hit(jimmy, foe, 10, true); advance(0.1)
    assert(dealt[foe] == S.latitudes.damage[1] and dealt[near] == dealt[foe] and not dealt[far] and not dealt[own], "the wave")
    hit(jimmy, foe, 10, true); advance(0.1); assert(dealt[near] == S.latitudes.damage[1], "only the first hit")
    cast(jimmy, S.latitudes.id); advance(S.latitudes.seconds[1] + 1); hit(jimmy, foe, 10, true); advance(0.1); assert(dealt[near] == S.latitudes.damage[1], "too late")
    jimmy.skills, jimmy.life = { [S.buzz.id] = 4 }, 1000; watchHero(jimmy); advance(5.05); assert(jimmy.life >= 1000 + 4 * 20, "constant buzz")
    jimmy.skills, dealt, own.life = nil, {}, 1000
    cast(jimmy, S.burger.id, { x = 300, y = 0 }); advance(0.3); assert(not dealt[foe], "still falling"); advance(0.5)
    assert(dealt[foe] == S.burger.damage[1] and foe.paused == 1 and not dealt[far] and not dealt[own], "lands"); advance(10)
    assert(foe.paused == 0 and own.life >= 1000 + 8 * 1000 * S.burger.share[1] / 100 and foe.life <= 1000, "lunch for friends")
  end,

  ["ken kesey's and neal cassady's spells"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local S, dealt, plain = HERO_SPELLS, {}, impl.UnitDamageTarget
    local me, foe, hero, own, far
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 100000, 100000; return u end
    local function scene(type)
      for _, u in ipairs({ me, foe, hero, own, far }) do RemoveUnit(u) end
      me, foe, hero, own, far = unit(0, type, 0), unit(1, "hfoo", 200), unit(1, "Obla", 300), unit(0, "hfoo", 100), unit(1, "hfoo", 5000)
      dealt, impl.UnitDamageTarget = {}, function(u, t, d) dealt[t] = (dealt[t] or 0) + d; return true end
    end
    local function lost(u) return dealt[u] or 0 end
    local function clean(what) assert(lost(own) == 0 and lost(far) == 0 and (foe.paused or 0) == 0 and (hero.paused or 0) == 0, what) end
    local function near(a, b) return math.abs(a - b) < 0.01 end
    local spot = { x = 250, y = 0 }
    scene("O0KK"); local speed = GetUnitMoveSpeed(foe); cast(me, S.paint.id, spot)
    assert(lost(foe) == S.paint.damage[1] and lost(hero) == S.paint.damage[1] and near(GetUnitMoveSpeed(foe), speed * 0.6), "paint"); advance(5); assert(GetUnitMoveSpeed(foe) == speed, "it dries"); clean("paint")
    scene("O0KK"); local before = hit(foe, own, 100, true); cast(me, S.medication.id, spot)
    assert(near(hit(foe, own, 100, true), before * (1 - S.medication.less[1] / 100)), "medication time"); advance(9); assert(near(hit(foe, own, 100, true), before), "wears off")
    scene("O0KK"); me.life = 1000; cast(me, S.inch.id); advance(9); assert(near(me.life, 1000 + 8 * 2 * S.inch.heal[1]), "an inch for each of the two"); clean("inch")
    scene("O0KK"); foe.lastOrder = nil; cast(me, S.acid.id, spot); advance(1.1); assert(GetUnitMoveSpeed(hero) < GetUnitDefaultMoveSpeed(hero), "heroes are slow"); advance(10)
    assert(lost(foe) == 8 * S.acid.damage[1] and lost(hero) == lost(foe) and GetUnitMoveSpeed(hero) == GetUnitDefaultMoveSpeed(hero), "the acid test"); clean("acid")
    scene("O0CY"); cast(me, S.hammer.id, foe); advance(2); assert(lost(foe) == S.hammer.damage[1] and lost(hero) == S.hammer.damage[1], "the hammer bounces, once each"); clean("hammer")
    scene("O0CY"); local pause = BlzGetUnitAttackCooldown(me, 0); cast(me, S.fastest.id); assert(near(BlzGetUnitAttackCooldown(me, 0), pause / (1 + S.fastest.haste[1] / 100)), "fastest man alive"); advance(11); assert(near(BlzGetUnitAttackCooldown(me, 0), pause), "slows down")
    scene("O0CY"); pause = BlzGetUnitAttackCooldown(foe, 0); cast(me, S.talk.id); advance(1.1); assert(BlzGetUnitAttackCooldown(foe, 0) > pause, "they listen"); advance(10)
    assert(lost(foe) == 8 * S.talk.damage[1] and near(BlzGetUnitAttackCooldown(foe, 0), pause), "nonstop rap"); clean("talk")
    scene("O0CY"); own.life = 1000; cast(me, S.wheel.id, spot); advance(4)
    assert(lost(foe) == S.wheel.damage[1] and lost(hero) == S.wheel.damage[1] and own.life == 1000 + S.wheel.heal[1], "on the bus or off the bus"); clean("wheel")
    advance(9); assert(GetUnitMoveSpeed(own) == GetUnitDefaultMoveSpeed(own), "back to walking")
    impl.UnitDamageTarget = plain
  end,

  ["salem and rosie's four spells"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local S, dealt, plain = HERO_SPELLS, {}, impl.UnitDamageTarget
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 100000, 100000; return u end
    STRUCTURES.couch = true
    local cats, foe, hero, couch, own, far = unit(0, "O0SR", 0), unit(1, "hfoo", 200), unit(1, "Obla", 250), unit(1, "couch", 280), unit(0, "hfoo", 100), unit(1, "hfoo", 5000)
    impl.UnitDamageTarget = function(u, t, d) dealt[t] = (dealt[t] or 0) + d; return true end
    local function clean(what) assert(not dealt[own] and not dealt[far] and (foe.paused or 0) == 0 and (hero.paused or 0) == 0, what); dealt = {} end
    local speed, mine = GetUnitMoveSpeed(foe), GetUnitMoveSpeed(cats)
    cast(cats, S.shelf.id, { x = 220, y = 0 }); assert(not dealt[foe], "still falling"); advance(0.6)
    assert(dealt[foe] == S.shelf.damage[1] and dealt[hero] == dealt[foe] and foe.paused == 1, "the vase"); advance(2); clean("vase")
    cast(cats, S.fouram.id); assert(GetUnitMoveSpeed(cats) > mine, "zoom"); advance(8)
    assert(dealt[foe] == 6 * S.fouram.damage[1] and GetUnitMoveSpeed(cats) == mine, "four in the morning"); clean("fouram")
    hit(cats, foe, 10, true); hit(cats, foe, 10, true); hit(cats, foe, 10, true); advance(0.1); assert(not dealt[foe], "not learned")
    cats.skills = { [S.partners.id] = 2 }; watchHero(cats); advance(1.1)
    hit(cats, foe, 10, true); hit(cats, foe, 10, true); advance(0.1); assert(not dealt[foe], "two attacks")
    hit(cats, foe, 10, false); advance(0.1); assert(not dealt[foe], "spells do not count")
    hit(cats, foe, 10, true); advance(0.1); assert(dealt[foe] == S.partners.damage[2], "the other one jumps in"); cats.skills = nil; clean("partners")
    local before = hit(foe, own, 100, true)
    cast(cats, S.terrorism.id); advance(1.1); assert(foe.paused == 1, "the plant"); advance(2); assert(GetUnitMoveSpeed(foe) < speed, "the litter box")
    advance(1); assert(math.abs(hit(foe, own, 100, true) - before * 0.7) < 0.01, "yowling"); advance(8)
    assert(dealt[foe] == 8 * S.terrorism.damage[1] and dealt[couch] == 12 * S.terrorism.damage[1], "eight crimes, and the couch had it worst")
    assert(GetUnitMoveSpeed(foe) == speed and math.abs(hit(foe, own, 100, true) - before) < 0.01, "it passes"); clean("terrorism")
    impl.UnitDamageTarget, STRUCTURES.couch = plain, nil
  end,

  ["slim shady's four spells"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local S, dealt, plain = HERO_SPELLS, {}, impl.UnitDamageTarget
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 100000, 100000; return u end
    local slim, foe, hero, own, far = unit(0, "O0SS", 0), unit(1, "hfoo", 300), unit(1, "Obla", 350), unit(0, "hfoo", 100), unit(1, "hfoo", 5000)
    impl.UnitDamageTarget = function(u, t, d) dealt[t] = (dealt[t] or 0) + d; return true end
    local function clean(what) assert(not dealt[own] and not dealt[far] and not dealt[slim] and (foe.paused or 0) == 0 and (hero.paused or 0) == 0, what); dealt = {} end
    local speed, before, taken = GetUnitMoveSpeed(foe), hit(foe, own, 100, true), hit(foe, slim, 100, true)
    cast(slim, S.oneshot.id, foe); assert(dealt[foe] == S.oneshot.damage[1] and not dealt[hero], "one enemy"); clean("one shot")
    foe.life = 30000; cast(slim, S.oneshot.id, foe); assert(dealt[foe] == 2 * S.oneshot.damage[1], "one opportunity"); foe.life = 100000; clean("one shot")
    cast(slim, S.standup.id, { x = 320, y = 0 }); advance(1); assert(math.abs(hit(foe, own, 100, true) - before * 0.75) < 0.01, "who is real?"); advance(7)
    assert(dealt[foe] == 5 * S.standup.damage[1] and dealt[hero] == dealt[foe] and math.abs(hit(foe, own, 100, true) - before) < 0.01, "they sit down again"); clean("stand up")
    slim.skills = { [S.punchline.id] = 2 }; watchHero(slim); advance(1.1)
    for _ = 1, 3 do hit(slim, foe, 10, true) end; advance(0.1); assert(not dealt[foe], "three lines")
    hit(slim, foe, 10, true); advance(0.1); assert(dealt[foe] == S.punchline.damage[2] and dealt[hero] == dealt[foe], "the punchline"); slim.skills = nil; clean("punchline")
    cast(slim, S.spaghetti.id); advance(0.5); assert(math.abs(hit(foe, own, 100, true) - before * 0.6) < 0.01, "palms")
    assert(math.abs(hit(far, slim, 100, true) - taken * 0.5) < 0.01, "calm and ready"); advance(0.7); assert(GetUnitMoveSpeed(foe) < speed, "knees")
    advance(1); assert(foe.paused == 1 and not dealt[foe], "arms"); advance(1); assert(dealt[foe] == S.spaghetti.damage[1], "spaghetti"); advance(8)
    assert(dealt[foe] == S.spaghetti.damage[1] + 5 * S.spaghetti.burn[1] and dealt[hero] == dealt[foe], "all of it")
    assert(GetUnitMoveSpeed(foe) == speed and math.abs(hit(foe, own, 100, true) - before) < 0.01, "it passes"); clean("spaghetti")
    impl.UnitDamageTarget = plain
  end,

  ["the ultimates that are no summons"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local S = HERO_SPELLS
    local function unit(id, type, x) local u = CreateUnit(Player(id), type, x, 0, 0); u.life, u.maxLife = 100000, 100000; return u end
    local dealt, plain = {}, impl.UnitDamageTarget
    local function count(u, t, d) dealt[t] = (dealt[t] or 0) + d; return true end
    local function near(a, b) return math.abs(a - b) < 0.01 end
    -- Every spell gets fresh units: the hero, an enemy, an enemy hero, a friend and an enemy far away.
    local me, foe, hero, own, far
    local function scene(type)
      for _, u in ipairs({ me, foe, hero, own, far }) do RemoveUnit(u) end
      me, foe, hero, own, far = unit(0, type, 0), unit(1, "hfoo", 200), unit(1, "Obla", 300), unit(0, "hfoo", 100), unit(1, "hfoo", 5000)
      dealt, impl.UnitDamageTarget = {}, count
    end
    local function lost(u) return dealt[u] or 0 end
    local function clean(what) assert(lost(own) == 0 and lost(far) == 0 and (foe.paused or 0) == 0 and (hero.paused or 0) == 0 and (me.paused or 0) == 0, what) end
    local spot = { x = 250, y = 0 }

    scene("O0JG"); cast(me, S.dew.id); assert(foe.paused == 1 and hero.paused == 1, "spellbound"); advance(2); assert(foe.paused == 1 and hero.paused == 0, "heroes wake first"); advance(8)
    local alone = lost(foe); clean("dew"); assert(near(alone, 8 * S.dew.damage[1] * 1.04), "one deadhead")
    scene("O0JG"); local heads = {}; for i = 1, 60 do heads[i] = unit(FOE + 1, "hfoo", -100) end
    cast(me, S.dew.id); advance(9); assert(near(lost(foe), 8 * S.dew.damage[1] * (1 + 0.04 * 61)), "every deadhead counts"); for _, u in ipairs(heads) do RemoveUnit(u) end
    scene("O0MN"); local safe = {}; impl.SetUnitInvulnerable = function(u, on) if u == me then safe[#safe + 1] = on end end
    cast(me, S.bites.id); advance(4); assert(lost(foe) + lost(hero) == S.bites.waves[1] * S.bites.damage[1] and #safe == 2 and safe[1] and not safe[2], "bites"); clean("bites")
    impl.SetUnitInvulnerable = nil
    scene("O0DE"); impl.UnitDamageTarget = plain; cast(me, S.naaru.id); own.life = 50; hit(foe, own, 500, false); assert(own.life == 1, "cannot die"); hit(foe, own, 500, false); assert(own.life == 1, "still not")
    advance(5); hit(foe, own, 500, false); assert(own.life <= 0, "over")
    scene("O0PM"); own.life = 1000; cast(me, S.serpent.id); advance(9); assert(lost(foe) == 8 * S.serpent.damage[1] and own.life >= 1000 + 8 * S.serpent.heal[1], "serpent"); clean("serpent")
    scene("O0PL"); cast(me, S.chain.id); assert(chained[me] and chained[own] == chained[me] and not chained[foe] and not chained[far], "two links"); local held = chained[own]; chained[own] = nil; local alone1 = hit(own, foe, 100, false); chained[own] = held
    assert(near(hit(own, foe, 100, false), alone1 * (1 + S.chain.more[1] / 100)), "stronger together")
    me.life, own.life = 1000, 400; local full = own.maxLife; own.maxLife = 1000; assert(near(hit(foe, own, 200, false), 100), "half is shared"); advance(0.6)
    local each = 100 * (1 - S.chain.swallow[1] / 100) / 2; assert(near(own.life, 300 - each) and near(me.life, 1000 - each), "over the chain")
    local friend = unit(0, "hfoo", 150); own.life = 0; advance(0.6); assert(chained[friend] == chained[me] and not chained[own], "others join"); own.life, own.maxLife = 400, full
    hit(foe, friend, 10, false); advance(10); assert(near(lost(foe), 105 * S.chain.swallow[1] / 100) and lost(hero) == lost(foe) and not chained[me] and not chained[friend], "the bass note"); RemoveUnit(friend); clean("chain")
    local luck, rolls = GetRandomInt, 0
    GetRandomInt = function(a, b) if b ~= 100 then return luck(a, b) end rolls = rolls + 1; return rolls % 2 == 0 and 100 or 20 end
    scene("O0PL"); local hall = unit(1, "htow", 250); cast(me, S.rainbox.id, spot); advance(0.6); assert(lost(foe) + lost(hero) + lost(hall) > 0 and lost(foe) ~= lost(hero), "it melts roughly")
    assert(near(GetUnitMoveSpeed(foe), GetUnitDefaultMoveSpeed(foe) * 0.7), "in the rain"); advance(6); local wet = lost(foe); assert(wet > 5 * S.rainbox.damage[1] * 0.2 and lost(hall) > 0)
    advance(8); assert(lost(foe) == wet and GetUnitMoveSpeed(foe) == GetUnitDefaultMoveSpeed(foe), "it drifted on"); clean("rainbox"); RemoveUnit(hall); GetRandomInt = luck
    scene("O0BB"); local pack = #attackers; cast(me, S.direwolf.id)
    local wolf = attackers[#attackers].unit; assert(#attackers == pack + 1 and wolf.type == FourCC("n0DW") and wolf.owner == Player(FOE + 1), "the wolf came in")
    assert(wolf.maxLife == S.direwolf.health[1] and wolf.life == wolf.maxLife and wolf.damage[0] >= S.direwolf.bite[1], "six hundred pounds"); RemoveUnit(wolf)
    SetPlayerTechResearched(Player(0), FourCC(SUMMON_RESEARCH[2]), 10); scene("O0BB"); cast(me, S.direwolf.id); wolf = attackers[#attackers].unit
    assert(near(wolf.maxLife, S.direwolf.health[1] * (1 + 10 * DEFENSE_HEALTH)), "with Unit Defense: " .. wolf.maxLife); RemoveUnit(wolf)
    scene("O0BB"); cast(me, S.rain.id, spot); advance(5.5); assert(lost(foe) == 5 * S.rain.damage[1] and near(GetUnitMoveSpeed(foe), GetUnitDefaultMoveSpeed(foe) * 0.6) and (foe.paused or 0) == 0, "cold rain")
    advance(0.6); assert(foe.paused == 1 and hero.paused == 1, "frozen solid"); advance(4); assert(lost(hero) == 6 * S.rain.damage[1] and GetUnitMoveSpeed(foe) == GetUnitDefaultMoveSpeed(foe), "it thaws"); clean("rain")
    scene("O0BB"); cast(me, S.uncle.id); advance(2); assert(lost(foe) == 3 * S.uncle.damage[1] and lost(hero) == lost(foe), "six shots for two"); clean("uncle")
    scene("O0BB"); RemoveUnit(hero); cast(me, S.uncle.id); advance(2); assert(lost(foe) == 6 * S.uncle.damage[1], "six for one")
    scene("O0BB"); RemoveUnit(hero); local purse = GetPlayerState(GetOwningPlayer(me), PLAYER_STATE_RESOURCE_GOLD); impl.UnitDamageTarget = function(_, t) t.life = 0; return true end; cast(me, S.uncle.id); advance(0.3); assert(GetPlayerState(GetOwningPlayer(me), PLAYER_STATE_RESOURCE_GOLD) == purse + S.uncle.gold, "grabs the gold"); advance(1)
    scene("O0BB"); foe.y, hero.y = 60.0, -60.0; local hall = unit(1, "htow", 700); cast(me, S.terrapin.id, spot); advance(0.4); assert(lost(foe) == 0, "you hear it first")
    advance(1.6); assert(lost(foe) == S.terrapin.damage[1] and lost(hero) == lost(foe), "the locomotive")
    assert(foe.paused == 1 and foe.y > 300 and foe.x > 200 and hero.y < -300, "off the track, one to each side")
    advance(6); assert(lost(hall) == S.terrapin.damage[1] + 7 * S.terrapin.car[1] and hall.x == 700 and lost(foe) == S.terrapin.damage[1], "the hall takes the whole train"); clean("terrapin"); RemoveUnit(hall)
    scene("O0PP"); impl.UnitDamageTarget = plain; local before = hit(own, foe, 100, false); own.life = 1000; cast(me, S.lovelight.id)
    assert(near(hit(own, foe, 100, false), before * (1 + S.lovelight.more[1] / 100)) and own.life > 1000, "lovelight"); advance(13); assert(near(hit(own, foe, 100, false), before), "lights out")
    scene("O0TR"); cast(me, S.bouncing.id, spot); advance(1); assert((foe.paused or 0) == 0, "words first"); advance(1); assert(foe.paused == 1 and hero.paused == 1 and me.paused == 1, "all jump"); advance(4); assert(lost(foe) == 4 * S.bouncing.damage[1] and lost(hero) == 2 * S.bouncing.damage[1], "bounces"); clean("bouncing")
    scene("O0BK"); cast(me, S.eleven.id); advance(7); assert(lost(foe) == 66 * S.eleven.damage[1], "eleven"); clean("eleven")
    scene("O0MH"); cast(me, S.devils.id); hit(own, foe, 1000, false); advance(1)
    assert(near(lost(hero) * rockerDamage(me), 1000 * S.devils.share[1] / 100) and lost(foe) == 0, "one rhythm"); advance(10); hit(own, foe, 1000, false); advance(1); assert(near(lost(hero) * rockerDamage(me), 1000 * S.devils.share[1] / 100), "ends"); clean("devils")
    scene("O0MH"); impl.UnitDamageTarget = plain; cast(me, S.devils.id); foe.life, hero.life = 100000, 100000; hit(own, foe, 1000, false); local after_ = foe.life; advance(9); assert(near(100000 - hero.life, 1000 * S.devils.share[1] / 100) and foe.life >= after_, "no echo of the echo")
    scene("O0TC"); cast(me, S.darkstar.id, spot); advance(1); assert(foe.paused == 1 and lost(foe) == 0); advance(3); assert(lost(foe) == S.darkstar.damage[1], "dark star"); clean("darkstar")
    scene("O0NP"); STRUCTURES.solohall = true; local hall, real = unit(1, "solohall", 250), king; cast(me, S.solo.id, spot); advance(11)
    local all, flat = 100000 * S.solo.share[1] / 10, 10 * S.solo.damage[1] -- ten seconds
    assert(near(lost(foe), all + flat) and near(lost(hero), all / 3 + flat) and near(lost(hall), all / 4 + flat), "the drum solo"); clean("solo"); RemoveUnit(hall); STRUCTURES.solohall = nil
    scene("O0NP"); king = hero; cast(me, S.solo.id, spot); advance(11); assert(near(lost(hero), all / 10 + flat), "the king stands more"); king = real
    scene("O0NP"); cast(me, S.solo.id, spot); advance(2.1); local health = me.life; me.life = 0; advance(9); assert(near(lost(foe), (all + flat) / 5), "it ends with him"); me.life = health
    scene("O0KG"); foe.speed = 300; cast(me, S.flood.id, spot); advance(1.5); assert(foe.speed == 150, "wet"); advance(9); assert(near(lost(foe), 8 * 100000 * S.flood.share[1] / 100) and near(lost(hero) * 3, lost(foe)) and foe.speed == 300, "flood"); clean("flood")
    scene("O0DJ"); foe.x, hero.x = 600, 650; cast(me, S.siren.id, { x = 600, y = 0 }); advance(1); assert(lost(foe) == S.siren.damage[1] and foe.sent[1] == "move" and foe.sent[2] == 0 and hero.sent[2] == 0 and not own.sent, "lured"); advance(4); clean("siren")
    scene("O0DJ"); foe.x = 150; cast(me, S.wail.id); assert(lost(foe) == 2 * S.wail.damage[1] and lost(hero) == S.wail.damage[1], "louder up close"); clean("wail")
    scene("O0DJ"); foe.x, hero.x = 600, 650; cast(me, S.dancin.id, { x = 600, y = 0 }); advance(1.5); assert(foe.paused == 1 and hero.paused == 1 and not own.paused, "dancing"); advance(1); assert(foe.paused == 1 and hero.paused == 0, "heroes stop sooner"); advance(4); assert(foe.paused == 0 and lost(foe) == 4 * S.dancin.damage[1] and lost(hero) == 2 * S.dancin.damage[1], "danced out"); clean("dancin")
    scene("O0DJ"); cast(me, S.band.id); advance(7); assert(lost(foe) == 6 * S.band.damage[1] and lost(hero) == lost(foe) and foe.sent[1] == "move" and foe.sent[2] > 700 and hero.sent[2] > 800 and not own.sent, "everyone runs"); clean("band")
    scene("O0BM"); cast(me, S.engines.id, { x = 900, y = 0 }); advance(1); assert(me.x == 900 and lost(foe) == S.engines.damage[1], "runs over"); advance(7); assert(lost(foe) == S.engines.damage[1] + 6 * S.engines.burn[1], "burns"); clean("engines")
    scene("O0VW"); foe.x, hero.x = 3000, 3000; cast(me, S.roses.id, spot); advance(3); assert(lost(foe) == 0); foe.x = 550; advance(1); assert(lost(foe) >= S.roses.damage[1], "bursts")
    local once = lost(foe); advance(2); assert(lost(foe) == once, "only once"); advance(40); clean("roses")
    impl.UnitDamageTarget = plain
  end,

  ["jose's cheese stick hurts, slows and heals"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local cat, foe, far, own = CreateUnit(Player(0), "O0JC", 0, 0, 0), CreateUnit(Player(1), "hfoo", 100, 0, 0), CreateUnit(Player(1), "hfoo", 900, 0, 0), CreateUnit(Player(0), "hfoo", 50, 0, 0)
    foe.life, foe.maxLife, cat.maxLife, cat.life = 5000, 5000, 1000, 100
    local before, mine = far.life, own.life
    cast(cat, CHEESE_STICK)
    local function took(n) return math.abs(5000 - foe.life - n * rockerDamage(cat)) < 0.01 end
    assert(took(CHEESE.blast[1]) and foe.speed == 150, "explosion and slow")
    assert(cat.life == 100 + 10 * CHEESE.joy[1], "pure joy")
    advance(9)
    assert(took(CHEESE.blast[1] + 8 * CHEESE.mud[1]) and foe.speed == 300, "mud butt, then it wears off")
    assert(far.life == before and own.life == mine, "nobody else")
  end,

  ["furthur travels, and nitrous brings wooks"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local function shops() local n = 0; for _, u in ipairs(units) do if u.type == "n0FB" or u.type == "n0SD" then n = n + 1 end end; return n end
    assert(parked.n == 1 and shops() == 2 and #STOPS >= 10, "by the Kush Palace")
    local dx, dy = parked.x - PALACE_SPOT[1], parked.y - PALACE_SPOT[2]; assert(dx * dx + dy * dy < 1200 * 1200, "near the palace")
    local hero, a, b = CreateUnit(Player(0), "O0JC", parked.x, parked.y - 300, 0), CreateUnit(Player(0), "hfoo", parked.x + 50, parked.y - 250, 0), CreateUnit(Player(0), "hfoo", parked.x + 90, parked.y - 250, 0)
    for _, u in ipairs({ hero, a, b }) do u.life, u.maxLife = 100000, 100000 end
    buyItem(hero, wareOf("cheese").item); assert(#wooks == 0, "only nitrous")
    buyItem(hero, wareOf("nitrous").item)
    local w = wareOf("nitrous"); assert(#wooks >= w.wooks and #wooks <= w.wooks + w.more, "wooks")
    for id = 0, 1 do SetPlayerAllianceStateBJ(Player(id), Player(PLAYER_NEUTRAL_AGGRESSIVE), bj_ALLIANCE_UNALLIED) end
    advance(4); assert(#vibing > 0 and (a.victim == b or a.victim == hero or b.victim == a or b.victim == hero), "they turn on each other"); assert(not hero.victim, "not heroes")
    for _ = 1, 20 do buyItem(hero, w.item) end; assert(#wooks == WOOKS_MOST, "not without end")
    for _, wook in ipairs(wooks) do wook.unit.life = 0 end; advance(8); assert(#wooks == 0 and #vibing == 0, "it passes")
    local pause, speed = BlzGetUnitAttackCooldown(hero, 0), GetUnitMoveSpeed(hero)
    cast(hero, FourCC(w.id)); assert(math.abs(BlzGetUnitAttackCooldown(hero, 0) - pause / 2) < 0.001 and GetUnitMoveSpeed(hero) > speed, "wah wah"); advance(w.seconds + 1); assert(math.abs(BlzGetUnitAttackCooldown(hero, 0) - pause) < 0.001, "gone")
    local seen, last = {}, 1
    local random, roll = GetRandomInt, 7
    GetRandomInt = function(low, high) roll = (roll * 75 + 74) % 65537; return low + roll % (high - low + 1) end
    for _ = 1, 12 do
      for _ = 1, 400 do if not parked then break end; advance(1) end
      assert(not parked and shops() == 0, "on the road"); buyItem(hero, w.item); assert(#wooks == 0, "no bus, no wooks"); advance(BUS_AWAY + 1)
      assert(parked and parked.n ~= last and shops() == 2, "somewhere else"); last = parked.n; seen[last] = true
    end
    GetRandomInt = random
    local n = 0; for _ in pairs(seen) do n = n + 1 end; assert(n >= 3, "all over the map")
  end,

  ["the wares of Furthur work and wear off"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local hero, friend, foe = CreateUnit(Player(0), "O0JC", 0, 0, 0), CreateUnit(Player(0), "hfoo", 50, 0, 0), CreateUnit(Player(1), "hfoo", 100, 0, 0)
    foe.life, foe.maxLife, hero.maxLife, hero.life = 5000, 5000, 1000, 100
    local function use(key) cast(hero, FourCC(wareOf(key).id)) end
    local cup, before = wareOf("koolaid"), GetHeroStr(hero, false)
    use("koolaid"); advance(cup.seconds - 10); use("koolaid")
    assert(GetHeroStr(hero, false) == before + cup.points, "two cups do not add up")
    advance(20); assert(GetHeroStr(hero, false) == before + cup.points, "the second cup starts the time again")
    advance(cup.seconds); assert(GetHeroStr(hero, false) == before, "sober")
    hero.life = 100; use("cheese"); assert(hero.life == 1000, "full")
    local bacon = wareOf("cheese"); hero.life = 100; advance(bacon.bites + 1); assert(math.abs(hero.life - 100 - bacon.bites * bacon.share * 1000) < 0.01, "bacon on every bite")
    use("miracle"); assert(undying[hero] and undying[friend] and not undying[foe], "friends only")
    advance(wareOf("miracle").seconds + 1); assert(not undying[hero] and not undying[friend], "over")
    use("truckin"); assert(friend.speed == 2 * ownSpeed(friend), "fast"); advance(wareOf("truckin").seconds + 1); assert(friend.speed == ownSpeed(friend), "slow again")
    local pause, other = BlzGetUnitAttackCooldown(friend, 0), BlzGetUnitAttackCooldown(foe, 0)
    use("drums"); assert(math.abs(BlzGetUnitAttackCooldown(friend, 0) - pause / (1 + wareOf("drums").share)) < 0.001 and BlzGetUnitAttackCooldown(foe, 0) == other, "drums")
    advance(wareOf("drums").seconds + 1); assert(math.abs(BlzGetUnitAttackCooldown(friend, 0) - pause) < 0.001, "the drums stop")
    use("brownie"); assert(undying[hero] and not undying[friend], "only the hero"); advance(wareOf("brownie").seconds + 1); assert(not undying[hero] and not grown[hero], "small again")
    local life = foe.life; use("trip"); use("lava")
    assert(foe.life < life, "lava")
    -- The Pink Pony Club.
    advance(20); hero.life = 100; foe.life = 5000; local slow = ownSpeed(foe)
    use("dance"); advance(3.5); assert(hero.life > 100 and foe.life == 5000 and friend.speed > ownSpeed(friend), "they dance"); advance(8); assert(friend.speed == ownSpeed(friend), "the song is over")
    use("disco"); assert(foe.speed < slow and lit[foe] and not lit[friend], "enemies dance"); advance(9); assert(foe.speed == slow and not lit[foe], "home again")
    local swing = BlzGetUnitAttackCooldown(hero, 0); use("boots"); assert(BlzGetUnitAttackCooldown(hero, 0) < swing and hero.speed > ownSpeed(hero), "boots"); advance(21); assert(math.abs(BlzGetUnitAttackCooldown(hero, 0) - swing) < 0.001 and hero.speed == ownSpeed(hero), "boots off")
    local resets, reset = 0, UnitResetCooldown
    UnitResetCooldown = function(u) assert(u == hero); resets = resets + 1 end
    use("encore"); assert(resets == 1, "one more time"); UnitResetCooldown = reset
    local random = GetRandomInt
    for roll = 1, 4 + #WARES - 1 do
      GetRandomInt = function(low, high) assert(high == 4 + #WARES - 1); return roll end
      local gold = state(0, PLAYER_STATE_RESOURCE_GOLD)
      use("mystery"); GetRandomInt = random -- the bus rolls too
      if roll == 1 then assert(state(0, PLAYER_STATE_RESOURCE_GOLD) == gold + wareOf("mystery").gold, "gold") end
      advance(1)
    end
    GetRandomInt = random
    advance(70); assert(GetHeroStr(hero, false) == before, "nothing stays")
  end,

  ["holy light hurts the undead around its target"] = function()
    start(2, "Free for all", { "Human", "Undead" })
    local paladin = CreateUnit(Player(0), "Hpal", 0, 0, 0)
    local function unit(owner, x, undead)
      local u = CreateUnit(Player(owner), "hfoo", x, 0, 0)
      u.life, u.maxLife, u.undead = 5000, 5000, undead
      return u
    end
    local target, near, living, far, own = unit(1, 400, true), unit(1, 600, true), unit(1, 500, false), unit(1, 900, true), unit(0, 450, true)
    cast(paladin, "AHhb", target)
    assert(near.life == 5000 - HOLY_LIGHT.damage, "undead near the target")
    assert(target.life == 5000 and living.life == 5000 and far.life == 5000 and own.life == 5000, "nobody else, and the game itself hurts the target")
    cast(paladin, "AHhb", own)
    assert(near.life == 5000 - HOLY_LIGHT.damage, "not when it heals")
  end,

  ["who controls the middle earns more and marches on, counterclockwise"] = function()
    start(4, "Free for all", { "Human" }); advance(1)
    local function angle(id) return math.atan(site[id].middle[2] - CENTER[2], site[id].middle[1] - CENTER[1]) end
    local seen, id = {}, 0
    for _ = 1, 4 do
      local foe = nextFoe(id)
      for other = 0, 3 do if other ~= id then assert((angle(foe) - angle(id)) % (2 * math.pi) <= (angle(other) - angle(id)) % (2 * math.pi), "the closest one counterclockwise") end end
      assert(not seen[foe], "everyone has one enemy behind and one ahead"); seen[foe] = true; id = foe
    end
    train(0, "hfoo"); advance(211)
    local mine = {}; for _, a in ipairs(attackers) do if a.from == 0 then mine[#mine + 1] = a end end
    local a, b, foe = mine[1], mine[2], nextFoe(0)
    local last = a.road[#a.road]; assert(a.target == "center" and last[1] == CENTER[1] and last[2] == CENTER[2], "the road ends in the middle")
    a.unit.x, a.unit.y = CENTER[1] + 200, CENTER[2]; a.step = #a.road; advance(1.1)
    assert(a.target == "center" and not a.road, "nobody controls it, so it stays")
    a.unit.order = 0; a.unit.victim = nil; pushAttackers(); assert(a.unit.victim == fountain, "takes the fountain")
    local enemy = CreateUnit(Player(12), "hfoo", CENTER[1] + 300, CENTER[2], 0)
    a.unit.order = 0; a.unit.victim = nil; pushAttackers(); assert(a.unit.victim ~= fountain and a.unit.sent[1] == "attack", "enemies first"); enemy.life = 0
    local gold, lumber = goldIncome(0), lumberIncome(0)
    kill(fountain, a.unit); advance(5)
    assert(holder == 0 and not controls(0) and a.target == "center" and goldIncome(0) == gold, "not yet")
    advance(8)
    assert(controls(0) and a.target == foe and a.road, "on to the next base")
    assert(goldIncome(0) == income[0] * 90 * 110 // 10000 and goldIncome(0) > gold and lumberIncome(0) > lumber, "and more income")
    assert(goldIncome(1) == income[1] * 90 // 100, "nobody else")
    assert(b.target == "center", "the one still on its way goes to the middle first")
    kill(fountain, CreateUnit(Player(12), "hfoo", 0, 0, 0)); advance(1)
    assert(holder == 1 and goldIncome(0) == income[0] * 90 // 100, "lost again")
    b.unit.x, b.unit.y = CENTER[1] + 200, CENTER[2]; b.step = #b.road; advance(2)
    assert(b.target == "center" and a.target == foe, "new ones stop there, and those past it go on")
    a.unit.x, a.unit.y = home(foe); a.road = nil
    local risen = CreateUnit(Player(11), "hfoo", a.unit.x, a.unit.y, 0); enlist(risen); assert(attackers[#attackers].target == foe, "a summon fights where it appears")
    knockOut(foe); advance(1.1)
    assert(a.target == "center" and a.road, "back to the middle")
  end,

  ["who destroys the fountain in the middle holds it"] = function()
    start(3, "Free for all", { "Human", "Orc", "Human" })
    local function now()
      local all = {}
      for _, u in ipairs(units) do if u.type == "n0FR" then all[#all + 1] = u end end
      assert(#all == 1 and all[1].x == CENTER[1] and all[1].y == CENTER[2], "one fountain, in the middle")
      return all[1]
    end
    local first = now()
    assert(first.owner.id == PLAYER_NEUTRAL_AGGRESSIVE, "nobody holds it at first")
    local mine, foe = CreateUnit(Player(11), "hfoo", CENTER[1] + 300, CENTER[2], 0), CreateUnit(Player(12), "ogru", CENTER[1] - 300, CENTER[2], 0)
    local hero, far = CreateUnit(Player(0), "Hpal", CENTER[1], CENTER[2] + 300, 0), CreateUnit(Player(11), "hfoo", CENTER[1] + 1500, CENTER[2], 0)
    for _, u in ipairs({ mine, foe, hero, far }) do u.maxLife, u.life = 1000, 100 end
    advance(3)
    assert(mine.life == 100 and foe.life == 100, "it heals nobody yet")
    kill(first, mine); advance(3.2)
    assert(now().owner.id == 11, "the army's slot, so it does not keep a player in the game")
    assert(mine.life > 100 and hero.life > 100, "army and hero")
    assert(foe.life == 100 and far.life == 100, "not enemies, nor far away")
    kill(now(), CreateUnit(Player(1), "Obla", 0, 0, 0)); advance(0.5)
    assert(now().owner.id == 12, "a hero takes it for its player")
    knockOut(1); advance(0.5)
    assert(now().owner.id == PLAYER_NEUTRAL_AGGRESSIVE, "free again once its holder is out")
  end,

  ["the enemy king can take the fountain, and allies share it"] = function()
    start(2, "Co-op against waves", { "Human", "Orc" })
    local function now() for _, u in ipairs(units) do if u.type == "n0FR" then return u end end end
    kill(now(), CreateUnit(Player(FOE), "ugho", 0, 0, 0)); advance(0.5)
    assert(now().owner.id == FOE)
    kill(now(), CreateUnit(Player(11), "hfoo", 0, 0, 0)); advance(0.5)
    local friend = CreateUnit(Player(12), "ogru", CENTER[1], CENTER[2] - 300, 0)
    friend.maxLife, friend.life = 1000, 100
    advance(2)
    assert(friend.life > 100)
  end,

  ["the shops stand in a ring around the arena"] = function()
    start(1, "Co-op against waves", { "Human" })
    local found
    for _, u in ipairs(units) do if u.type == "n0LS" then found = u end end
    assert(found and found.y > CENTER[2] + 2000)
    local count = {}
    for _, u in ipairs(units) do
      if u.type:match("^n0") and u.owner.id == PLAYER_NEUTRAL_PASSIVE then
        count[u.type] = (count[u.type] or 0) + 1
        local away = math.sqrt((u.x - CENTER[1]) ^ 2 + (u.y - CENTER[2]) ^ 2)
        assert(u.type == "n0FB" or u.type == "n0SD" or away > 2500 and away < 3500, u.type .. " is " .. away .. " from the fountain")
      end
    end
    assert(count.n0LS == 1 and count.n0RC == 1 and count.n0LI == 2 and count.n0TV == 4 and count.n0PC == 1 and count.n0SL == 1 and count.n0FB == 1 and count.n0SD == 1, "twelve shops")
    assert(#ROCKERS == 24, "the Grateful Dead, eight guests, a cat, two kittens as one and two Pranksters")
  end,

  ["kills pay gold, with a bonus for summoned units"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    train(0, "hgry"); advance(211)
    for _ = 1, 3 do sendCreep(1, "ugho", {}, 1.0, 1.0) end
    local function gold(id) return state(id, PLAYER_STATE_RESOURCE_GOLD) end
    local tower, creep, dragon = CreateUnit(Player(1), "tH11", 0, 0, 0), owned(FOE)[1], owned(11)[1]
    local before = gold(1)
    kill(creep, tower); assert(gold(1) == before + creepBounty(1), "creep")
    kill(dragon, tower); assert(gold(1) == before + 2 * creepBounty(1) + UNIT_GOLD.hgry // 10, "army unit")
    before = gold(0); kill(owned(FOE)[2]); assert(gold(0) == before, "no killer, no gold")
    kill(owned(FOE)[3], CreateUnit(Player(11), "hfoo", 0, 0, 0)); assert(gold(0) == before + creepBounty(1), "paid for its army's kills")
    local own = owned(1)[1]; before = gold(1); kill(own, tower); assert(gold(1) == before, "no gold for your own")
  end,

  ["buildings, workers and heroes pay their killer"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local function gold(id) return state(id, PLAYER_STATE_RESOURCE_GOLD) end
    local soldier, x, y = CreateUnit(Player(11), "hfoo", 0, 0, 0), 5000, 5000
    local function paid(type, killer) local before = gold(0); kill(CreateUnit(Player(1), type, x, y, 0), killer); return gold(0) - before end
    for _, type in ipairs({ "opeo", "wO00", "ogre", "ofrt", "tO11" }) do
      local got = paid(type, soldier); assert(got == (BOUNTY_PRICES[type] or -5) // BASE_BOUNTY, type .. ' paid ' .. got .. ' of ' .. tostring(BOUNTY_PRICES[type]))
    end
    HEROES.Obla = true
    assert(paid("Obla", soldier) >= HERO_BOUNTY.base + HERO_BOUNTY.level, "hero")
    assert(paid("ogre") == 0, "sold or replaced")
    assert(paid("uske", soldier) == 0, "summons")
    local image = CreateUnit(Player(1), "Obla", x, y, 0); image.illusion = true; local had = gold(0); kill(image, soldier); assert(gold(0) == had, "illusions")
    local before = gold(1); kill(CreateUnit(Player(1), "ogre", x, y, 0), CreateUnit(Player(12), "ogru", x, y, 0)); assert(gold(1) == before, "not your own")
    for _, r in ipairs(RACES) do assert(BOUNTY_PRICES[r.worker], "a price for the worker of " .. r.name) end
  end,

  ["an army clears the middle that it holds before it marches on"] = function()
    start(2, "Free for all", { "Human", "Orc" }); advance(1)
    train(0, "hfoo"); advance(211)
    local a; for _, other in ipairs(attackers) do if other.from == 0 then a = a or other end end
    holder, heldSince = 0, racialClock - HOLD_TIME; assert(controls(0))
    local foe = CreateUnit(Player(12), "ogru", CENTER[1] + 1200, CENTER[2], 0)
    a.unit.x, a.unit.y = CENTER[1] - 200, CENTER[2]; a.step = #a.road; a.unit.order = 0; advance(2)
    assert(a.target == "center", "stays while enemies are there")
    a.road = nil; a.unit.sent = nil; a.unit.order = 0; pushAttackers(); assert(a.unit.sent and a.unit.sent[1] == "attack" and a.unit.sent[2] == foe.x, "and goes for them")
    foe.x = CENTER[1] + 9000; for _, other in ipairs(attackers) do if other.from == 1 then other.unit.x, other.unit.y = 20000, 20000 end end
    advance(2); assert(a.target == 1, "then on to the enemy base")
  end,

  ["computers keep a home guard, and army and heroes come back to defend"] = function()
    HUMANS = 1; SEATED = { [1] = true, [2] = true }; config(); main(); advance(1)
    click(0, "Players vs computers"); click(0, "Human"); SEATED = {}
    assert(bots[2].wait > bots[1].wait, "they do not all build at once")
    local function fill(n) queued[1] = {}; for i = 1, n do queued[1][i] = { type = "hfoo", food = 2, price = 135, n = i } end end
    fill(10); releaseArmy(1, true)
    assert(#queued[1] == BOT_GUARD[1] and queued[1][1].n == 7 and #attackers == 12, "the newest stay")
    fill(1); releaseArmy(1, true); assert(#queued[1] == 0, "never all of them"); fill(4)
    local hx, hy = home(1)
    local raiders = {}
    local function raid(n) for _ = 1, n do raiders[#raiders + 1] = CreateUnit(Player(FOE + 1), "hfoo", hx, hy - 500.0, 0) end; racialClock = racialClock + 0.5 end
    raid(1); releaseArmy(1); assert(#queued[1] == 2, "a scout does not draw out everyone")
    fill(0); for _, a in ipairs(attackers) do a.unit.x, a.unit.y, a.road = CENTER[1], CENTER[2], nil end
    recallArmies(); assert(not attackers[1].home, "nor the army")
    raid(5); recallArmies()
    local back = 0; for _, a in ipairs(attackers) do if a.home then back = back + 1; assert(a.road and a.from == 1) end end
    assert(back == 9, "as many as it takes: " .. back)
    local a = attackers[#attackers]; assert(a.home, "the last to leave first")
    a.unit.x, a.unit.y, a.road = hx, hy, nil; march(a); assert(a.unit.sent[2] == hx and a.unit.sent[3] == hy - 500.0, "fights in the base")
    placeFountain(1); racialClock = racialClock + HOLD_TIME; followRoads(); assert(a.home and a.target == "center", "not off to the enemy")
    -- Heroes by portal, also to an ally who is far away.
    raid(6); local spot = musterSpot(1)
    for id = 1, 2 do
      local hero, h = CreateUnit(Player(id), "Hpal", CENTER[1], CENTER[2], 0), {}
      SetPlayerState(Player(id), PLAYER_STATE_RESOURCE_GOLD, PORTAL_GOLD - 1); assert(not takePortal(id, hero, h), "has to pay")
      SetPlayerState(Player(id), PLAYER_STATE_RESOURCE_GOLD, PORTAL_GOLD); assert(takePortal(id, hero, h) and purse(id) == 0)
      after(PORTAL_WAIT + 0.01, function() assert(hero.x == spot[1] and hero.y == spot[2] and h.host == 1, "arrives") end)
    end
    local plain = think; think = function() end; advance(PORTAL_WAIT + 0.1); think = plain
    for _, u in ipairs(raiders) do u.life = 0 end
    racialClock = racialClock + 0.5; recallArmies(); assert(not a.home and a.target == "center", "and back to the middle")
  end,

  ["no two computers play alike, and none has more to spend for it"] = function()
    local dice, roll = GetRandomInt, 7
    GetRandomInt = function(a, b) roll = (roll * 75 + 74) % 65537; return a + roll % (b - a + 1) end
    local styles, habits, found = {}, {}, 0
    for _ = 1, 60 do
      local b = newComputer(BOT_LEVELS.normal)
      if not styles[b.style.name] then styles[b.style.name] = true; found = found + 1 end
      local habit = b.upgrades .. " " .. b.owes .. " " .. b.share .. " " .. b.nerve
      assert(not habits[habit], "its own habits"); habits[habit] = true
      assert(b.nerve > 0.29 and b.nerve < 0.41 and b.share <= 0.19 and not b.double)
    end
    assert(found == #BOT_STYLES, "every style comes up")
    GetRandomInt = dice
  end,

  ["a computer whose attacks fail keeps growing, and does not spend it all on dead heroes"] = function()
    LOSING = true
    impl.ReviveHero = function(u) u.life = 100; return true end
    computerMatch(4)
    LOSING, impl.ReviveHero = false, nil
    local b = bots[1]
    assert(b.revived > 0 and b.revived <= b.earned * BOT_REVIVE, "revived for " .. b.revived .. " of " .. b.earned)
    assert(income[1] > 1400, "income " .. income[1])
    note("income " .. income[1])
  end,

  ["Insane computers mine double gold, as in the normal game, and only once"] = function()
    local spent = {}
    for i, level in ipairs({ AI_DIFFICULTY_NEWBIE, false, AI_DIFFICULTY_INSANE }) do local _, gold = computerMatch(1, level or nil); spent[i] = gold; note(({ "Easy", "Normal", "Insane" })[i] .. " spends " .. gold) end
    assert(spent[3] > 1.1 * spent[2], "Insane is richer")
    for _, case in ipairs({ { AI_DIFFICULTY_INSANE, 10, true }, { AI_DIFFICULTY_INSANE, 20, false }, { AI_DIFFICULTY_NORMAL, 10, nil } }) do
      restart(); techCount = {}; HUMANS = 1; SEATED = { [1] = case[1] }; config(); main(); advance(1)
      click(0, "Free for all"); click(0, "Human"); advance(1)
      SetPlayerState(Player(1), PLAYER_STATE_GOLD_GATHERED, case[2]); SetPlayerState(Player(1), PLAYER_STATE_RESOURCE_GOLD, purse(1) + case[2]); advance(0.2)
      assert(bots[1].double == case[3], "first load of " .. case[2])
    end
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

  ["heroes get 25% more experience for creeps and 65% more for summons"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    train(0, "hgry"); advance(211)
    for _ = 1, 3 do sendCreep(1, "ugho", {}, 1.0, 1.0) end
    local creep, dragon, x, y = owned(FOE)[1], owned(11)[1], 0.0, 0.0
    for _, u in ipairs({ creep, dragon }) do u.x, u.y = x, y end
    local hero, second = CreateUnit(Player(1), "Obla", x, y, 0), CreateUnit(Player(1), "Ofar", x, y, 0)
    creep.level, dragon.level = 1, 3
    kill(creep, hero); assert(hero.xp == 3 and second.xp == 3, "25% of 25, split")
    kill(dragon, hero); assert(hero.xp == 22, "65% of 60, split")
    kill(owned(FOE)[2], CreateUnit(Player(1), "htow", 0, 0, 0)); assert(hero.xp == 22, "none for towers")
  end,

  ["a random hero is one of the race's, or one time in ten from the middle, with boots"] = function()
    start(2, "Co-op against waves", { "Naga", "Human" })
    assert(#RACE_HEROES == #RACES and #ROCKERS > 11, "every race has a pool")
    local random, add, items, portals = impl.GetRandomInt, impl.UnitAddItemById, {}, 0
    impl.UnitAddItemById = function(u, item) if item == "stwp" then portals = portals + 1 else items[u] = item end end
    local roll, picks
    impl.GetRandomInt = function(a, b)
      if b == 100 then return roll end
      local n = table.remove(picks, 1); return n == "last" and b or n
    end
    local function draw(id, r, ...)
      roll, picks = r, { ... }
      train(id, RANDOM_HERO)
      assert(count(id, RANDOM_HERO) == 0, "the stand-in is gone")
      local u = watched[#watched]
      assert(items[u] == BOOTS and u.owner == Player(id), "has boots")
      return u.type
    end
    for _, heroes in ipairs(RACE_HEROES) do for _, hero in ipairs(heroes) do HEROES[hero] = true end end
    assert(techMax["0" .. RANDOM_HERO] == 1 and techMax["1" .. RANDOM_HERO] == 1, "one each")
    local mine = race[1]
    for n, heroes in ipairs(RACE_HEROES) do
      race[1] = n
      for i, hero in ipairs(heroes) do assert(draw(1, i == 1 and RANDOM_LEGEND + 1 or 100, i) == hero, "every hero of the race") end
    end
    race[1] = mine
    assert(techMax["1" .. RANDOM_HERO] == 0 and techMax["0" .. RANDOM_HERO] == 1, "gone, but only for who used it")
    local own = RACE_HEROES[race[0]]
    techCount["0" .. own[1]] = 1
    assert(draw(0, 100, 1) == own[2], "not one the player has")
    assert(RANDOM_LEGEND == 10 and draw(0, 10, 1) == ROCKERS[1] and draw(0, 1, "last") == ROCKERS[#ROCKERS], "10% for the middle")
    impl.GetRandomInt, impl.UnitAddItemById = random, add
    assert(portals > 0, "new heroes carry a town portal")
  end,

  ["titans march on their own and each costs more"] = function()
    start(2, "Co-op against waves", { "Naga", "Human" })
    local sales = TITAN_SALES.O0TN
    assert(#TITANS == 13 and #sales == 20 and UNIT_GOLD[sales[1]] == 2500 and UNIT_GOLD[sales[2]] == 3500, "prices")
    assert(techMax["0" .. sales[1]] == 0, "none at tier 1")
    techCount["0oNh2"] = 1; advance(2); assert(techMax["0" .. sales[1]] == 0, "none at tier 2")
    techCount["0oNh3"] = 1; advance(2)
    assert(techMax["0" .. sales[1]] == 1 and techMax["0" .. sales[2]] == 0, "only the first price")
    assert(techMax["1" .. TITAN_SALES.O0TH[1]] == 0, "the ally needs their own")
    techCount["0oNh3"] = 0; advance(2); assert(techMax["0" .. sales[1]] == 0, "gone with the hall")
    techCount["0oNh3"], techCount["1hcas"] = 1, 1; advance(2)
    local before = income[0]
    train(0, sales[1])
    assert(count(0, sales[1]) == 0 and count(0, "O0TN") == 0, "not the player's own")
    assert(techMax["0" .. sales[1]] == 0 and techMax["0" .. sales[2]] == 0 and techMax["1" .. TITAN_SALES.O0TH[1]] == 1, "no second one while the first waits, for this player")
    assert(income[0] == before + 125, "income like any unit")
    releaseArmies(true)
    assert(count(11, "O0TN") == 1 and count(0, "O0TN") == 0, "one titan, in the army")
    local a = attackers[#attackers]
    assert(a.titan == "O0TN" and a.from == 0 and bounty[a.unit] >= 250, "an attacker with a bounty")
    assert(a.unit.level == nil or a.unit.level == math.max(1, wave), "level of the round")
    local level = GetHeroLevel(a.unit)
    raiseTitans(); assert(GetHeroLevel(a.unit) == level + 2, "two levels a round")
    raiseTitans()
    local learned = 0
    for _, spell in ipairs(TITAN_KITS.O0TN) do learned = learned + (a.unit.skills[spell] or 0) end
    assert(learned == level + 4 and a.spells[1].order == "spiritwolf", "spends its points and can cast its ultimate")
    advance(3); assert(techMax["0" .. sales[2]] == 0, "none while it lives")
    a.unit.level = 99; advance(2); assert(techMax["0" .. sales[2]] == 0, "not at level 99")
    a.unit.level = 100; advance(2); assert(techMax["0" .. sales[2]] == 1, "a second one beside level 100")
    train(0, sales[2]); advance(2); assert(techMax["0" .. sales[3]] == 0, "no third"); releaseArmies(true)
    assert(count(11, "O0TN") == 2, "two titans")
    local second = attackers[#attackers].unit
    second.level = 100; advance(2); assert(techMax["0" .. sales[3]] == 0, "no third beside two of level 100")
    titansBought[0] = 1; kill(second); a.unit.level = 5
    kill(a.unit); advance(TITAN_REST - 5); assert(techMax["0" .. sales[2]] == 0, "none right after it died")
    advance(10); assert(techMax["0" .. sales[1]] == 0 and techMax["0" .. sales[2]] == 1, "the next one costs more")
    titansBought[0] = 25; priceTitans(0)
    assert(techMax["0" .. sales[20]] == 1, "the last price stays")
    techCount = {}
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
        assert(math.sqrt((a[1] - b[1]) ^ 2 + (a[2] - b[2]) ^ 2) > 20 * 128, base.name .. " and " .. BASES[j].name)
      end
    end
    start(2, "Free for all", { "Human", "Orc" }, { 9, 2 }); assert(#creepRoads(0) == 2, "both fortress gates in versus")
  end,

  ["creeps and armies use the same checkpoints"] = function()
    do
      start(2, "Co-op against waves", { "Human", "Orc" }, { 9, 2 })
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
            assert(creeps[spot[1] .. "," .. spot[2]], "off the creeps' road")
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
    local fresh = owned(11)
    assert(#fresh == 2, "still two")
    for _, u in ipairs(fresh) do assert(u.x == hall.x and u.y == hall.y - 336, "at the hall") end
    assert(attackers[#attackers].road[1][1] == creep.x, "fights the invader first")
    creep.life = 0; train(0, "hfoo"); advance(3)
    assert(#owned(11) == 2 and #queued[0] == 1, "waits again once it is clear")
    local second = CreateUnit(Player(FOE), "ugar", hall.x + 600, hall.y, 0); advance(1.1)
    assert(#owned(11) == 4 and #queued[0] == 0, "those who wait come out when an enemy gets in")
    second.life = 0; train(0, "hfoo"); releaseArmies(true)
    assert(owned(11)[5].y ~= hall.y - 336, "outside again with the round")
    for _ = 1, 60 do train(0, "hfoo") end
    assert(#queued[0] == 60); releaseArmies(true); assert(#queued[0] == 0 and #owned(11) <= 46, "a large army merges")
  end,

  ["units and heroes recover near a town hall"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    local hall = owned(0)[1]
    local near, far = CreateUnit(Player(0), "Obla", hall.x + 500, hall.y, 0), CreateUnit(Player(0), "Obla", hall.x + 3000, hall.y, 0)
    local foe = CreateUnit(Player(1), "Obla", hall.x + 500, hall.y, 0)
    local footman, soldier = CreateUnit(Player(0), "hfoo", hall.x, hall.y - 400, 0), CreateUnit(Player(11), "hfoo", hall.x, hall.y - 400, 0)
    near.life, far.life, foe.life, footman.life, soldier.life = 50, 50, 50, 50, 50
    advance(5.5); assert(near.life > 60 and near.mana > 20, "health and mana"); assert(footman.life > 60 and soldier.life > 60, "units and armies too")
    assert(far.life == 50 and foe.life == 50, "not far away, and not for enemies")
    advance(60); assert(near.life == 100 and near.mana == 200, "never above full")
    CreateUnit(Player(0), "uzg1", hall.x + 900, hall.y, 0) -- or the player is out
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
    advance(211); assert(#owned(11) == 2 and food() == before + 2, "a pair counts once")
    kill(owned(11)[1]); assert(food() == before + 2, "one left")
    for _, u in ipairs(owned(11)) do if u.life > 0 then kill(u) end end
    assert(food() == before, "back when both are dead")
  end,

  ["armies and creeps cast their spells"] = function()
    start(1, "Co-op against waves", { "Human" })
    train(0, "hsor"); advance(211)
    local caster = owned(11)[1]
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

  ["allied armies share a road to the king and never wait on it"] = function()
    start(2, "Co-op against waves", { "Human", "Undead" })
    train(0, "hfoo"); train(1, "uabo"); advance(211)
    local mine, theirs
    for _, a in ipairs(attackers) do if a.from == 0 then mine = a elseif a.from == 1 then theirs = a end end
    for i = 0, 2 do
      local x, y = mine.road[#mine.road - i], theirs.road[#theirs.road - i]
      assert(x[1] == y[1] and x[2] == y[2], "the same road to the same gate")
    end
    for step = 1, #mine.road - 1 do
      mine.unit.x, mine.unit.y = mine.road[step][1], mine.road[step][2]; advance(2.2)
      assert(not mine.road or mine.step > step, "walks on without the ally")
    end
  end,

  ["co-op armies march on the king"] = function()
    start(2, "Co-op against waves", { "Human", "Undead" })
    train(1, "uabo"); advance(211)
    local u, mine = owned(12)[1], nil
    for _, a in ipairs(attackers) do if a.unit == u then mine = a end end
    assert(u.order == 1 and mine.target == "king", "attacks the king")
    for _, spot in ipairs(mine.road) do u.x, u.y = spot[1], spot[2]; advance(2.2) end
    assert(not mine.road, "at the king's gate"); u.order = 0; advance(5); assert(u.order == 1, "keeps going when idle")
    assert(alliance["12-10"] == bj_ALLIANCE_UNALLIED and alliance["12-0"] == bj_ALLIANCE_ALLIED_VISION, "both players see them")
  end,

  ["race upgrades change damage"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    advance(1)
    local a, b = CreateUnit(Player(11), "hfoo", 0, 0, 0), CreateUnit(Player(1), "ogru", 0, 0, 0)
    a.maxLife, a.life, b.maxLife, b.life = 1000, 1000, 1000, 1000
    local random = 1.0
    impl.GetRandomReal = function() return random end
    local function has(id, name, level)
      for _, u in ipairs(RACIAL) do if u.power == name then research(id, u.id, level); advance(0.2) end end
    end
    local function reads(amount, want, name) assert(math.abs(amount - want) < 0.01, name .. ": " .. amount) end
    local function clean() techCount = {}; updatePowers(0); updatePowers(1); a.life, b.life = 1000, 1000; advance(5) end
    reads(hit(a, b, 100), 100, "nothing yet")
    local hero, king = CreateUnit(Player(0), "Hpal", 0, 0, 0), CreateUnit(Player(FOE), "Hpal", 0, 0, 0)
    HEROES.Hpal = true
    reads(hit(hero, b, 100), 110, "a hero hits 10% harder"); reads(hit(hero, b, 100, false), 100, "not with spells"); reads(hit(king, b, 100), 100, "nor does the enemy's")
    has(1, "stubborn", 3); b.life = 500; reads(hit(hero, b, 100), 86.9, "together with race upgrades"); clean()
    has(0, "brutal", 1); reads(hit(a, b, 100), 100, "no luck"); random = 0.0; reads(hit(a, b, 100), 200, "brutal"); reads(hit(a, b, 100, false), 100, "spell"); random = 1.0; clean()
    has(1, "stubborn", 3); reads(hit(a, b, 100), 100, "healthy"); b.life = 500; reads(hit(a, b, 100), 79, "stubborn"); clean()
    impl.GetFloatGameState = function() return 12.0 end
    has(0, "leech", 1); a.life = 500; hit(a, b, 100); reads(a.life, 520, "leech"); clean()
    has(0, "frenzy", 1); reads(hit(a, b, 100), 125, "frenzy"); reads(hit(b, a, 100), 100 * (1 + 0.25 / 3), "its price"); clean()
    has(0, "crush", 1); reads(hit(a, b, 100), 100, "first"); reads(hit(a, b, 100), 107, "crush"); reads(hit(b, a, 100), 93, "and weaker"); clean(); reads(hit(a, b, 100), 100, "over"); clean()
    has(0, "swarm", 3); armySize[0] = 20; reads(hit(a, b, 100), 114, "swarm"); armySize[0] = 90; reads(hit(a, b, 100), 130, "most"); clean()
    has(1, "barrier", 3); reads(hit(a, b, 100), 0, "barrier"); reads(hit(a, b, 100), 100, "down"); advance(7); reads(hit(a, b, 100), 0, "back"); clean()
    has(0, "light", 1); random = 0.0; a.life = 500; hit(a, b, 100); reads(a.life, 600, "light"); random = 1.0; clean()
    has(0, "flow", 1); for _ = 1, 3 do reads(hit(a, b, 100), 100, "flow") end reads(hit(a, b, 100), 140, "fourth"); clean()
    has(0, "bloodbath", 1); a.life = 500; b.life = 10; hit(a, b, 100); reads(a.life, 620, "bloodbath"); b.life = 1000; clean()
    has(0, "medics", 2); a.life = 500; advance(1); assert(a.life >= 514 and a.life <= 528, "medics"); clean()
    local hero = CreateUnit(Player(0), "Obla", 0, 0, 0); has(0, "frenzy", 3); reads(hit(hero, b, 100), 110, "heroes get only their own 10%")
  end,

  ["the third and fourth race upgrades"] = function()
    start(2, "Free for all", { "Human", "Orc" }); advance(1)
    local random = 1.0
    impl.GetRandomReal = function() return random end
    impl.GetFloatGameState = function() return 12.0 end
    local a, b, c
    local function unit(owner, x) local u = CreateUnit(Player(owner), "hfoo", x, 0, 0); u.maxLife, u.life = 1000, 1000; return u end
    -- Two of player 0, one of player 1, far from everything else, with these upgrades.
    local function set(id, name, level)
      for _, u in ipairs({ a, b, c }) do u.life = 0 end
      techCount = {}; updatePowers(0); updatePowers(1); random = 1.0
      a, b, c = unit(11, 90000), unit(12, 90050), unit(12, 90100)
      for _, u in ipairs(RACIAL) do if u.power == name then research(id, u.id, level); advance(0.2) end end
      assert(power(id, name) > 0, name)
    end
    local function reads(amount, want, name) assert(math.abs(amount - want) < 0.01, name .. ": " .. amount) end
    a, b, c = unit(11, 90000), unit(12, 90050), unit(12, 90100)
    set(1, "avenge", 2); kill(c, a); reads(hit(b, a, 100), 130, "avenge"); advance(7); reads(hit(b, a, 100), 100, "forgotten")
    set(0, "ambush", 1); reads(hit(a, b, 400), 520, "ambush"); reads(hit(a, b, 100), 100, "hurt")
    set(0, "regrowth", 2); local d = unit(11, 90020); a.life = 500; d.life = 0; kill(d, b); reads(a.life, 610, "regrowth"); reads(b.life, 1000, "not enemies")
    set(1, "burst", 3); a.maxLife = 200; a.life = 200; kill(b, a); advance(0.1); reads(a.life, 150, "burst, a quarter at most"); reads(c.life, 1000, "not friends")
    set(1, "boil", 2); random = 0.0; hit(a, b, 100); advance(0.1); reads(a.life, 840, "boil"); a.ranged = true; hit(a, b, 100); advance(0.1); reads(a.life, 840, "not ranged")
    set(0, "tide", 1); racialClock = 59.0; reads(hit(a, b, 100), 100, "low"); racialClock = 61.0; reads(hit(a, b, 100), 125, "high"); racialClock = 81.0; reads(hit(a, b, 100), 100, "out")
    set(0, "drown", 1); random = 0.0; reads(hit(a, b, 100), 350, "drown"); titanTypes.hfoo = true; reads(hit(a, b, 100), 100, "not titans"); titanTypes.hfoo = nil
    set(1, "playdead", 1); random = 0.0; reads(hit(a, b, 5000), 0, "fooled"); reads(b.life, 250, "up again"); random = 1.0; hit(a, b, 5000); assert(not isAlive(b), "dead")
    set(0, "bigfish", 1); reads(hit(a, b, 100), 100, "same"); b.maxLife = 2000; reads(hit(a, b, 100), 112, "bigger")
    set(1, "stored", 1); hit(a, b, 100); reads(hit(b, a, 100), 112, "stored"); reads(hit(b, a, 100), 100, "spent")
    set(0, "charge", 1); reads(hit(a, b, 100), 175, "charge"); reads(hit(a, b, 100), 100, "already fighting"); advance(4.5); reads(hit(a, b, 100), 175, "charges again")
    set(0, "gallop", 3); advance(1.1); reads(a.speed, 300 * 1.22, "stampede"); a.ranged = false; b.ranged = true; reads(hit(b, a, 100), 78, "hard to aim at"); b.ranged = false; reads(hit(b, a, 100), 100, "not for swords"); assert(not b.speed, "nobody else is faster")
    set(0, "quick", 1); advance(1.1); reads(a.cooldown * 100, 150 / 1.14, "restless claws"); assert(not b.cooldown, "nobody else attacks faster")
    set(0, "distance", 1); reads(hit(a, b, 100), 100, "close by"); b.x = a.x + 700; reads(hit(a, b, 100), 112, "from 700"); b.x = a.x + 3000; reads(hit(a, b, 100), 124, "at most")
    set(0, "repel", 1); a.ranged = true; b.x = a.x + 200; random = 0.0; reads(hit(a, b, 100), 112, "force bolts"); advance(0.5); reads(b.x, a.x + 400, "thrown back"); hit(a, b, 1); advance(0.5); reads(b.x, a.x + 400, "not again at once"); advance(2.5)
    blocked = function() return true end; hit(a, b, 1); advance(0.5); reads(b.x, a.x + 400, "a wall stops it"); blocked = false; advance(2.5)
    b.ranged = true; hit(a, b, 1); advance(0.5); reads(b.x, a.x + 400, "nor archers"); b.x = a.x + 700; reads(hit(a, b, 100), 100, "too far")
    set(0, "pierce", 2); a.ranged = true; b.x, c.x = a.x + 400, a.x + 600; hit(a, b, 100); advance(0.1); reads(c.life, 970, "the next one too"); c.x = a.x + 300; hit(a, b, 100); advance(0.1); reads(c.life, 970, "only behind")
    advance(1); c.x = a.x + 600; b.maxLife, b.life, c.maxLife, c.life = 100000, 100000, 100000, 100000
    for _ = 1, 100 do hit(a, b, 100) end advance(0.1); reads(c.life, 100000 - 30 * PIERCE_MOST, "a hundred arrows at once stay cheap")
    set(0, "cuts", 2); b.life = 1000; reads(hit(a, b, 100), 100, "first cut"); reads(hit(a, b, 100), 102, "second cut"); reads(hit(a, b, 100), 104, "third cut"); advance(4.5); reads(hit(a, b, 100), 100, "cuts close")
    b.life = 1000
    set(0, "bleed", 1); hit(a, b, 100); reads(b.life, 900, "a wound"); advance(2); assert(b.life < 900 and b.life > 885, "bleeds: " .. b.life); advance(4); reads(b.life, 885, "15 in all"); assert(#bleeding == 0, "closed")
    hit(a, c, 100); kill(c, a); advance(1); assert(#bleeding == 0, "the dead do not bleed")
    set(1, "wall", 3); reads(hit(a, b, 100), 94.5, "one friend beside him"); c.x = b.x + 900; advance(1.5); reads(hit(a, b, 100), 100, "alone")
    set(1, "plate", 3); reads(hit(a, b, 100), 86, "plate"); reads(hit(a, b, 20), 10, "half at least"); b.ranged = true; reads(hit(a, b, 100), 100, "not archers")
    set(0, "enchanted", 3); reads(hit(a, b, 100), 132.5, "good steel"); glowing[a] = racialClock + 1; reads(hit(a, b, 100), 165, "it glows"); a.ranged = true; reads(hit(a, b, 100), 100, "only swords")
    set(0, "spirits", 3); random = 0.0; hit(a, b, 100); advance(0.1); reads(c.life, 945, "the lightning jumps"); reads(b.life, 900, "not back")
    set(1, "wild", 1); hit(a, b, 750); advance(0.1); reads(b.life, 400, "wild shape"); reads(hit(b, a, 100), 125, "claws"); hit(a, b, 300); advance(0.1); reads(b.life, 100, "once in its life")
    set(0, "plague", 1); random = 0.0; hit(a, b, 100); kill(b, a); advance(0.1); assert(count(11, "uske") == 1 and count(12, "uske") == 0, "rises for the Scourge")
    set(1, "due", 1); hit(a, b, 600); assert(doomed[b] and b.cooldown < 1.35, "berserk"); heal(b, 100); reads(b.life, 400, "nothing heals him"); kill(a, b); assert(not doomed[b], "the due is paid"); heal(b, 100); reads(b.life, 500, "healed")
    set(0, "siren", 1); random = 0.0; hit(a, b, 100); random = 1.0; reads(hit(b, a, 100), 0, "charmed"); advance(0.1); reads(c.life, 900, "hits its friend"); advance(4.5); reads(hit(b, a, 100), 100, "the song is over")
    set(1, "burden", 2); reads(hit(a, b, 100), 75, "a friend carries some"); reads(c.life, 987.5, "half of it")
    set(0, "stances", 3); racialClock = 12.0; reads(hit(a, b, 100), 136, "fire"); racialClock = 18.0; reads(hit(a, b, 100), 100, "storm"); racialClock = 24.0; reads(hit(b, a, 100), 76, "earth")
    set(0, "kegs", 1); advance(5); a.life = 500; advance(1); assert(a.life >= 520 and a.life <= 540, "kegs: " .. a.life); hit(b, a, 10); local was = a.life; advance(1); assert(a.life >= was + 5 and a.life <= was + 10, "a sip in a fight")
    set(1, "thorns", 3); b.x = a.x; kill(b, a); advance(5); reads(a.life, 860, "thorns"); reads(c.life, 1000, "not friends"); assert(#thorns == 0, "withered")
    set(0, "nightmare", 1); for _ = 1, 5 do hit(a, b, 1) end random = 0.0; reads(hit(b, a, 100), 0, "strikes at shadows"); advance(4.5); reads(hit(b, a, 100), 100, "awake")
    set(0, "mark", 1); a.ranged = true; reads(hit(a, b, 100), 100, "the first arrow"); reads(hit(a, b, 100), 115, "lit up"); reads(hit(a, c, 100), 100, "one mark for a small army"); reads(hit(a, c, 100), 100, "still")
    set(0, "rush", 1); kill(b, a); assert(a.cooldown < 1.35, "killing spree")
    set(1, "stagger", 3); reads(hit(a, b, 400), 200, "stagger"); advance(3); assert(b.life < 750 and b.life > 600, "bit by bit"); advance(40); assert(math.abs(b.life - 600) < 0.1, "all of it: " .. b.life)
    b.life = 250; hit(a, b, 400); advance(40); assert(isAlive(b) and b.life >= 1, "never kills")
    -- The Bandits: b and c belong to player 1, a to player 0.
    set(1, "backstab", 1); reads(hit(b, a, 100), 100, "a fair fight"); hit(a, c, 1); reads(hit(b, a, 100), 120, "busy with c"); reads(hit(c, a, 100), 100, "not for c, who it looks at"); advance(4); reads(hit(b, a, 100), 100, "looks up again")
    set(1, "fingers", 1); reads(hit(a, b, 100), 100, "armed"); random = 0.0; hit(b, a, 10); random = 1.0; reads(hit(a, b, 100), 75, "robbed"); reads(hit(b, a, 100), 140, "with its own weapon"); advance(6); reads(hit(a, b, 100), 100, "found another"); reads(hit(b, a, 100), 100, "sold it")
    set(1, "poor", 1); b.life, c.life = 900, 300; hit(b, a, 100); advance(0.1); reads(c.life, 315, "to the poorest"); reads(b.life, 900, "not to the richer")
    set(1, "smoke", 1); reads(hit(a, b, 600), 600, "seen"); reads(hit(a, b, 100), 100, "below a third"); reads(hit(a, b, 100), 0, "gone"); advance(3); reads(hit(a, b, 50), 50, "back"); reads(hit(a, b, 50), 50, "only once")
  end,

  ["race upgrades at a death"] = function()
    start(2, "Free for all", { "Human", "Orc" })
    impl.GetRandomReal = function() return 0.0 end
    local function has(id, name, level)
      for _, u in ipairs(RACIAL) do if u.power == name then research(id, u.id, level); advance(0.2) end end
    end
    train(0, "hfoo"); advance(211)
    local u, friend = owned(11)[1], owned(11)[2]
    friend.x, friend.y = u.x, u.y
    techCount = {}; has(0, "legion", 1); friend.maxLife = 600
    local entry; for _, e in ipairs(attackers) do if e.unit == friend then entry = e end end
    kill(friend); advance(0.1)
    local risen; for _, s in ipairs(owned(11)) do if s.type == "uske" then risen = s end end
    assert(risen and risen.life == 300 and risen.damage[0] == 5, "half as strong")
    assert(attackers[#attackers].unit == risen and attackers[#attackers].target == entry.target, "marches on")
    kill(risen); advance(0.1); assert(count(11, "uske") == 0, "only once")
  end,

  ["Overflowing Eggs hatches a free unit"] = function()
    start(2, "Co-op against waves", { "Human", "Orc" })
    local function has(id, name, level)
      for _, u in ipairs(RACIAL) do if u.power == name then research(id, u.id, level); advance(0.2) end end
    end
    impl.GetRandomReal = function() return 0.0 end
    has(0, "eggs", 1); local before, food = income[0], state(0, PLAYER_STATE_RESOURCE_FOOD_USED) or 0
    train(0, "hfoo"); assert(#queued[0] == 2 and queued[0][2].free, "one free")
    assert(income[0] == before + (UNIT_GOLD.hfoo * 5 + 99) // 100 and state(0, PLAYER_STATE_RESOURCE_FOOD_USED) == food + 2, "no income or food")
    advance(211)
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

-- One test for each race, so they can run at the same time.
for n, r in ipairs(RACES) do
  TESTS["a computer player of the " .. r.name .. " builds, trains, researches and hires heroes"] = function() computerMatch(n, nil, (n - 1) % #BOT_STYLES + 1) end
end
return TESTS
