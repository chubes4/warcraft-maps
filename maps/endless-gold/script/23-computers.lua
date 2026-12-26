-- Free for all, with any number of players

function startVersus()
  say((teams and "Players against computers: destroy every building of the computers to win together. " or "Destroy every enemy building to win. The last player standing wins. ") .. "The units you train raise your income and march to the middle every minute. Destroy the fountain there and hold it for 10 seconds, and you earn " .. MIDDLE_INCOME .. "% more income and your army goes on to the next base counterclockwise. The fountain also heals your side. Hire the Grateful Dead at the Kush Palace north of the arena in the middle, and buy legendary items in the same ring.")
end

-- Computer players (Chubes), enemies in Free for all. They play by the same prices and limits as people, and on Easy with the same income. Units are
-- trained and researched with normal orders. Buildings are paid for and then stand at once on spots from layout.js, because
-- a worker who gets stuck on the way would stop the whole base. What each race can buy comes from computers.js.

THINK_EVERY = 3.0
BOT_WORKERS = { 10, 14, 16 } -- by town hall tier
BOT_MINERS = 6 -- of those, on gold
BOT_DEBT = 700 -- what it spends on its base it then owes its army, and with more debt than this the army goes first
BOT_UPGRADES = 175 -- gold a round for upgrades, before new buildings, the third hero and titans
BOT_REVIVE = 0.1 -- the most of all its gold that it spends on dead heroes. Without a limit that was half of it once its attacks failed, and it stopped growing (Chubes)
BOT_LATE = 0.3 -- the share of its gold that it saves for its base from tier 3 on. Half before, and while it can buy a titan. The rest trains units, which raise its income as titans do
BOT_GEAR = 0.1 -- the share of all its gold that it spends on items for its heroes
-- How hard each one is comes from its slot in the lobby (Chubes), and works as in the normal game: Easy and Normal play by the same
-- income as people, and the workers of an Insane one bring in double gold. Income of the rounds is never doubled, or it snowballs.
-- slow: it thinks only every so many turns, so it is slower to spend, like Easy in the normal game.
-- guard: how large its home guard is. portal: whether its heroes take portals to defend (30-defense.lua).
-- tier3: the round from which it saves for a tier 3 town hall. upgrades: how much more of its gold may go there.
BOT_LEVELS = {
  easy = { name = "Easy", tier3 = 5, upgrades = 1.0, slow = 4, guard = 0.5 },
  normal = { name = "Normal", tier3 = 5, upgrades = 1.0, guard = 1.0, portal = true },
  insane = { name = "Insane", tier3 = 4, upgrades = 1.25, double = true, guard = 1.5, portal = true },
}
-- Every computer draws one of these when the match starts, and its own habits on top (Chubes: not the same strategy every game).
-- They cost nothing extra and give nothing extra, so a level stays as hard. debt: how far its base may go ahead of its army. upgrades: gold for
-- them, against the usual. gear: share for items. towers: how many at each town hall tier. tech: the round from which it leaves tier 1.
-- tier3: rounds later or sooner than usual. likes: the kind of upgrade it spends twice as much on. shop: whether the shop comes first at tier 2.
BOT_STYLES = {
  { name = "all-rounder", debt = 1.0, upgrades = 1.0, gear = 1.0, towers = { 2, 3, 5 }, tech = 1, tier3 = 0 },
  { name = "raider", debt = 0.6, upgrades = 1.0, gear = 1.0, towers = { 1, 2, 4 }, tech = 2, tier3 = 1, likes = "army" },
  { name = "climber", debt = 0.7, upgrades = 0.6, gear = 1.0, towers = { 2, 2, 4 }, tech = 0, tier3 = -1, likes = "gather" },
  { name = "fortress", debt = 1.2, upgrades = 1.0, gear = 0.8, towers = { 3, 5, 6 }, tech = 1, tier3 = 0, likes = "towers" },
  { name = "warlord", debt = 0.8, upgrades = 0.8, gear = 1.6, towers = { 2, 3, 5 }, tech = 1, tier3 = 0, shop = true },
  { name = "smith", debt = 1.0, upgrades = 1.4, gear = 0.8, towers = { 2, 3, 5 }, tech = 1, tier3 = 0, likes = "units" },
}
BOT_MOOD = { 5, 9 } -- rounds until it changes its favorite units

CARRY = 10 -- gold a worker brings, and CARRY_MORE for each level of Gold Gathering
CARRY_MORE = 5

function mined(id) return GetPlayerState(Player(id), PLAYER_STATE_GOLD_GATHERED) end

-- The game may double the gold of an Insane computer by itself. The first load that a worker brings tells, and then the script adds nothing.
function watchFirstLoad(id)
  local b, t = bots[id], CreateTimer()
  local before = purse(id)
  TimerStart(t, 0.1, true, function()
    local gold, load = purse(id), mined(id)
    if load > 0 then
      local carry = CARRY + CARRY_MORE * GetPlayerTechCount(Player(id), FourCC("R00G"), true)
      b.double = math.max(load, gold - before) < 2 * carry
      DestroyTimer(t)
    end
    before = gold
  end)
end

function lobbyLevel(id)
  local set = GetAIDifficulty(Player(id))
  return set == AI_DIFFICULTY_NEWBIE and BOT_LEVELS.easy or set == AI_DIFFICULTY_INSANE and BOT_LEVELS.insane or BOT_LEVELS.normal
end

-- A little more or less than usual, different for each computer.
function about(x) return x * GetRandomInt(85, 115) / 100 end

function newComputer(level, n)
  local style = BOT_STYLES[n or GetRandomInt(1, #BOT_STYLES)]
  return { level = level, style = style, upgrades = about(BOT_UPGRADES * level.upgrades * style.upgrades), owes = about(BOT_DEBT * style.debt),
    share = about(BOT_GEAR * style.gear), nerve = about(0.35), taste = {}, mood = 0, clock = 0.0, debt = 0, pot = 0, earned = 0, gear = 0, revived = 0, had = 0, mined = 0, spent = { army = 0, units = 0, towers = 0, base = 0, gather = 0 }, rest = {}, stands = {}, jobs = {}, heroes = {}, trees = {} }
end

function purse(id)
  return GetPlayerState(Player(id), PLAYER_STATE_RESOURCE_GOLD), GetPlayerState(Player(id), PLAYER_STATE_RESOURCE_LUMBER)
end

function pay(id, gold, lumber)
  local g, l = purse(id)
  SetPlayerState(Player(id), PLAYER_STATE_RESOURCE_GOLD, math.max(0, g - gold))
  SetPlayerState(Player(id), PLAYER_STATE_RESOURCE_LUMBER, math.max(0, l - lumber))
end

-- Puts a building on a free spot of a list, for towers the first one, and pays for it. False when all are taken.
function placeBuilding(id, type, list, spots)
  local b, cost, free = bots[id], COMPUTER_PRICES[type], {}
  for i, spot in ipairs(spots) do
    local place = list .. i
    if not b.stands[place] or GetUnitTypeId(b.stands[place]) == 0 or not isAlive(b.stands[place]) then free[#free + 1] = { place, spot } end
  end
  if #free == 0 then return false end
  local pick = free[list == "yard" and GetRandomInt(1, math.min(6, #free)) or 1] -- so that no two bases look the same
  pay(id, cost[1], cost[2])
  b.stands[pick[1]] = CreateUnit(Player(id), FourCC(type), pick[2][1], pick[2][2], 270.0)
  return true
end

-- What the altar asks of people: 40% of the hero's price, 10% more for each level, 700 at most. The script pays it for computers.
function revivePrice(u)
  local price = 550
  for id, gold in pairs(HERO_GOLD) do -- finds one, so the order does not matter
    if FourCC(id) == GetUnitTypeId(u) then price = gold end
  end
  return math.min(700, price * (3 + GetHeroLevel(u)) // 10)
end

-- Everything the player owns: its workers, and its buildings by type.
function survey(id)
  local own, g = { workers = {}, buildings = {} }, CreateGroup()
  local worker, seated = FourCC(RACES[race[id]].worker), GetPlayerController(Player(id)) == MAP_CONTROL_COMPUTER
  GroupEnumUnitsOfPlayer(g, Player(id), nil)
  local u = FirstOfGroup(g)
  while u do
    if isAlive(u) then
      local type = GetUnitTypeId(u)
      if IsUnitType(u, UNIT_TYPE_STRUCTURE) then
        own.buildings[type] = own.buildings[type] or {}
        table.insert(own.buildings[type], u)
      else
        if type == worker then own.workers[#own.workers + 1] = u end
        if seated then RemoveGuardPosition(u) end -- or the game walks it back to where it appeared
      end
    end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return own
end

-- The six trees closest to its town hall.
function findTrees(id)
  local near, x, y = {}, home(id)
  for _, t in ipairs(forest) do
    local away = (t.x - x) * (t.x - x) + (t.y - y) * (t.y - y)
    if away < 2560.0 * 2560.0 and inBase(site[id], t.x, t.y) then near[#near + 1] = { tree = t.tree, away = away, n = #near } end
  end
  table.sort(near, function(a, b) if a.away ~= b.away then return a.away < b.away end return a.n < b.n end)
  for i = 1, math.min(6, #near) do bots[id].trees[i] = near[i].tree end
end

function employ(id, workers)
  local b, miners, jobs = bots[id], 0, {}
  for _, u in ipairs(workers) do
    jobs[u] = b.jobs[u]
    if jobs[u] == "gold" then miners = miners + 1 end
  end
  for i, u in ipairs(workers) do
    local fresh = not jobs[u]
    if fresh then
      jobs[u] = miners < BOT_MINERS and "gold" or "lumber"
      if jobs[u] == "gold" then miners = miners + 1 end
    end
    if fresh or GetUnitCurrentOrder(u) == 0 then
      if jobs[u] == "gold" or #b.trees == 0 then
        IssueTargetOrder(u, "harvest", b.mine)
      else
        IssueTargetDestructableOrder(u, "harvest", b.trees[i % #b.trees + 1])
      end
    end
  end
  b.jobs = jobs
end

-- The next item for one of its heroes (Chubes), the cheapest first: { hero, n, item }. It buys only what its shop or the Legendary
-- Shop sells, for the same price as people, but the hero does not have to walk there, as with its buildings.
function nextItem(id, shop)
  local b, best = bots[id], nil
  for _, u in ipairs(watched) do
    if GetUnitTypeId(u) ~= 0 and GetPlayerId(GetOwningPlayer(u)) == id and isAlive(u) then
      local h = b.heroes[u] or { busy = 0.0, dead = 0.0 }
      b.heroes[u] = h
      h.gear = h.gear or {}
      local latest = {} -- the best its own shop has for each place, so that it skips what it would replace at once
      for n, g in ipairs(COMPUTER_GEAR) do if g.shop > 0 and g.shop <= shop then latest[g.place] = n end end
      local found = false
      for n, g in ipairs(COMPUTER_GEAR) do
        local has = h.gear[g.place]
        if not found and g.shop <= shop and n >= (latest[g.place] or 1) and (not has or n > has.n) then
          found = true
          if (has or UnitInventoryCount(u) < UnitInventorySize(u)) and (not best or g.gold < COMPUTER_GEAR[best.n].gold) then
            best = { hero = u, n = n, item = g.item or g.races and g.races[race[id]] or g.mains[mainAttribute(u)] }
          end
        end
      end
    end
  end
  return best
end

function mainAttribute(u)
  local str, agi, int = GetHeroStr(u, false), GetHeroAgi(u, false), GetHeroInt(u, false)
  return str >= agi and str >= int and "STR" or agi >= int and "AGI" or "INT"
end

function buyGear(id, pick)
  local b, g = bots[id], COMPUTER_GEAR[pick.n]
  if not isAlive(pick.hero) then return false end
  local gear = b.heroes[pick.hero].gear
  if gear[g.place] then RemoveItem(gear[g.place].item) end
  gear[g.place] = { n = pick.n, item = UnitAddItemById(pick.hero, FourCC(pick.item)) }
  pay(id, g.gold, 0)
  b.gear = b.gear + g.gold
  return true
end

-- Items have a share of its gold for themselves, so they never stop its base or its army. Returns the gold that is spent or put aside.
function shopForHeroes(id, own, gold)
  local b, shop = bots[id], 0
  for n, type in ipairs(COMPUTER_PLANS[race[id]].shops) do if own.buildings[FourCC(type)] then shop = n end end
  local pick = shop > 0 and nextItem(id, shop)
  if not pick then return 0 end
  local cost, share = COMPUTER_GEAR[pick.n].gold, b.earned * b.share - b.gear
  if share >= cost and gold >= cost and buyGear(id, pick) then return cost end
  return math.max(0, math.min(cost, share)) // 1
end

-- The next thing its base needs, with the price: { name, gold, lumber, run }. What failed is left alone for a while.
function nextGoal(id, own, tier)
  local b, plan, p = bots[id], COMPUTER_PLANS[race[id]], Player(id)
  local goal
  local function offer(name, gold, lumber, run, army)
    if not goal and (b.rest[name] or 0.0) <= b.clock then goal = { name = name, gold = gold, lumber = lumber, run = run, army = army } end
  end
  local function has(type) return (own.buildings[FourCC(type)] or {})[1] end
  local function order(u, type) return function() return IssueImmediateOrderById(u, FourCC(type)) end end
  local function building(type)
    if not has(type) then offer(type, COMPUTER_PRICES[type][1], COMPUTER_PRICES[type][2], function() return placeBuilding(id, type, "yard", site[id].yards) end) end
  end
  local towers = 0
  for i = 1, #site[id].guards do
    local u = b.stands["guard" .. i]
    if u and GetUnitTypeId(u) ~= 0 and isAlive(u) then towers = towers + 1 end
  end
  local function tower(n)
    local type = plan.towers[1]
    if towers < n then offer("tower", COMPUTER_PRICES[type][1], COMPUTER_PRICES[type][2], function() return placeBuilding(id, type, "guard", site[id].guards) end) end
  end
  local function hall(n)
    local u = has(plan.halls[n - 1])
    if tier < n and u then offer("tier", COMPUTER_PRICES[plan.halls[n]][1], COMPUTER_PRICES[plan.halls[n]][2], order(u, plan.halls[n])) end
  end
  -- Research for the army, for single units, better towers, research for towers and buildings, and gathering, whichever it has spent the least
  -- on so far (Chubes: it bought no upgrades for its base). Of those the cheapest one.
  local function upgrade()
    local best = {}
    local function weigh(kind, name, gold, lumber, u, type)
      local other = best[kind]
      if (b.rest[name] or 0.0) <= b.clock and (not other or gold + lumber < other.gold + other.lumber) then best[kind] = { name = name, gold = gold, lumber = lumber, u = u, type = type } end
    end
    for _, r in ipairs(plan.research) do
      local at, cost, level = has(r.at), COMPUTER_TECHS[r.id], GetPlayerTechCount(p, FourCC(r.id), true)
      if r.at == plan.halls[1] then at = has(plan.halls[tier]) end
      local halls = COMPUTER_TECH_TIERS[r.id]
      if at and level < cost[5] and tier >= (halls and halls[level + 1] or 1) then weigh(r.kind, r.id, cost[1] + cost[2] * level, cost[3] + cost[4] * level, at, r.id) end
    end
    for n = 1, math.min(tier, #plan.towers) - 1 do
      local u, next = has(plan.towers[n]), plan.towers[n + 1]
      if u then weigh("towers", next, COMPUTER_PRICES[next][1], COMPUTER_PRICES[next][2], u, next) end
    end
    local function weight(k) return b.spent[k] * (k == b.style.likes and 1 or 2) end
    local kind
    for _, k in ipairs({ "army", "units", "towers", "base", "gather" }) do
      if best[k] and (not kind or weight(k) < weight(kind)) then kind = k end
    end
    if kind and not goal then
      local pick = best[kind]
      offer(pick.name, pick.gold, pick.lumber, order(pick.u, pick.type))
      if goal then goal.kind = kind end
    end
  end
  local function shops()
    local shop = 0
    for n, type in ipairs(plan.shops) do if has(type) then shop = n end end
    if shop == 0 then building(plan.shops[1]) end
    if shop > 0 and shop < tier then
      local better = plan.shops[shop + 1]
      offer(better, COMPUTER_PRICES[better][1], COMPUTER_PRICES[better][2], order(has(plan.shops[shop]), better))
    end
  end
  building(plan.altar)
  building(plan.army[1].id)
  tower(b.style.towers[1])
  building(plan.forge)
  if tier < 2 and wave < b.style.tech then return goal end
  hall(2)
  if tier >= 2 then
    local altar, heroes = has(plan.altar), ownedHeroes(id)
    if altar and heroes == 1 then
      local pool = {}
      for _, hero in ipairs(plan.heroes) do if GetPlayerTechCount(p, FourCC(hero), false) == 0 then pool[#pool + 1] = hero end end
      if #pool > 0 then
        local hero = pool[GetRandomInt(1, #pool)]
        offer("hero", COMPUTER_PRICES[hero][1], COMPUTER_PRICES[hero][2], order(altar, hero))
      end
    end
    if b.style.shop and tier < 3 then shops() end
    -- Some upgrades every round, before it saves for the expensive things.
    if b.spent.army + b.spent.units + b.spent.towers + b.spent.base + b.spent.gather < b.upgrades * wave then upgrade() end
    if tier < 3 then shops() end
    if not b.order then -- in which it builds what is between its first and its last army building
      b.order = {}
      for i = 2, #plan.army - 1 do table.insert(b.order, GetRandomInt(1, #b.order + 1), plan.army[i].id) end
    end
    for _, type in ipairs(b.order) do building(type) end
    tower(b.style.towers[2])
    if wave >= b.level.tier3 + b.style.tier3 then hall(3) end
    if tier >= 3 then
      building(plan.army[#plan.army].id)
      if altar and heroes == 2 then -- the third hero comes from the Kush Palace, for the same price as for people
        offer("legend", ROCKER_GOLD, 0, function()
          local pool = {}
          for _, hero in ipairs(PALACE_HEROES) do if GetPlayerTechCount(p, FourCC(hero), false) == 0 then pool[#pool + 1] = hero end end
          if #pool == 0 then return false end
          pay(id, ROCKER_GOLD, 0)
          watchHero(CreateUnit(p, FourCC(pool[GetRandomInt(1, #pool)]), GetUnitX(altar), GetUnitY(altar) - 256.0, 270.0))
          return true
        end)
      end
      tower(b.style.towers[3])
      if altar and titansOpen[id] then
        local sales = TITAN_SALES[TITANS[race[id]]]
        local sale = sales[math.min(titansBought[id] + 1, #sales)]
        if armyUnits[FourCC(sale)] <= 2500 + goldIncome(id) * 5 then offer("titan", armyUnits[FourCC(sale)], 0, order(altar, sale), true) end
      end
    end
  end
  if tier >= 3 then shops() end -- a titan comes first
  upgrade()
  return goal
end

-- A unit its buildings can train now, by chance, so that it uses everything its race has, elite units too. It has favorites, up to four
-- times as likely as others, and new ones every few rounds.
function pickUnit(id, own, tier)
  local b, choices = bots[id], {}
  if wave >= b.mood then b.taste, b.mood = {}, wave + GetRandomInt(BOT_MOOD[1], BOT_MOOD[2]) end
  for _, a in ipairs(COMPUTER_PLANS[race[id]].army) do
    local at = (own.buildings[FourCC(a.id)] or {})[1]
    for _, type in ipairs(at and a.units or {}) do
      if (b.rest[type] or 0.0) <= b.clock and (COMPUTER_TIERS[type] or 1) <= tier then 
        b.taste[type] = b.taste[type] or GetRandomInt(1, 4)
        for _ = 1, b.taste[type] do choices[#choices + 1] = { type = type, at = at } end
      end
    end
  end
  return #choices > 0 and choices[GetRandomInt(1, #choices)] or nil
end

function think(id)
  if not findBuilding(id) then return end -- it has lost, and must not rebuild before checkBases sees that
  local b, plan, p = bots[id], COMPUTER_PLANS[race[id]], Player(id)
  b.clock = b.clock + THINK_EVERY
  if #b.trees == 0 then findTrees(id) end
  b.turn = (b.turn or 0) + 1
  if b.level.slow and b.turn % b.level.slow ~= 1 then return end
  local own, tier = survey(id), heroLimit(id)
  local function rested(name) return (b.rest[name] or 0.0) <= b.clock end
  local function leave(name, seconds) b.rest[name] = b.clock + seconds end
  employ(id, own.workers)
  -- A town hall comes before everything else.
  local hall
  for n = 1, 3 do hall = hall or (own.buildings[FourCC(plan.halls[n])] or {})[1] end
  local gold, lumber = purse(id)
  if b.double then
    local all = mined(id)
    gold = gold + all - b.mined
    b.mined = all
    SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, gold)
  end
  b.earned = b.earned + math.max(0, gold - b.had)
  b.pot = b.pot + math.floor(math.max(0, gold - b.had) * (tier >= 3 and not titansOpen[id] and BOT_LATE or 0.5))
  b.had = gold
  if not hall then
    if gold >= COMPUTER_PRICES[plan.halls[1]][1] then placeBuilding(id, plan.halls[1], "hall", { site[id].halls[1] }) end
    return
  end
  if #own.workers < BOT_WORKERS[tier] and gold >= 50 and IssueImmediateOrderById(hall, FourCC(RACES[race[id]].worker)) then gold = gold - 50 end
  if b.clock <= (b.wait or 0.0) then b.had = purse(id) return end
  -- The first hero is free.
  local altar = (own.buildings[FourCC(plan.altar)] or {})[1]
  b.altar = altar
  if altar and ownedHeroes(id) == 0 and rested("first") then
    IssueImmediateOrderById(altar, FourCC(plan.heroes[GetRandomInt(1, #plan.heroes)]))
    leave("first", 6.0)
  end
  -- Room for more units: farms grow first, because spots are few.
  local room = GetPlayerState(p, PLAYER_STATE_RESOURCE_FOOD_CAP) - GetPlayerState(p, PLAYER_STATE_RESOURCE_FOOD_USED)
  if room < 12 + 2 * wave and rested("farm") then
    local done, cost = false, COMPUTER_PRICES[plan.farms[1]][1]
    if gold < cost then
      if room < 4 then return end -- saves for it
    else
      for n = 1, #plan.farms - 1 do
        local farm = (own.buildings[FourCC(plan.farms[n])] or {})[1]
        if farm and not done and rested(plan.farms[n]) then
          done = IssueImmediateOrderById(farm, FourCC(plan.farms[n + 1]))
          if not done then leave(plan.farms[n], 15.0) end
        end
      end
      done = done or placeBuilding(id, plan.farms[1], "yard", site[id].yards)
      if not done then leave("farm", 30.0) end
      gold, lumber = purse(id)
    end
  end
  -- Its base and its army take turns. An army that has no room for more owes nothing.
  if #queued[id] >= 40 or room < 4 then b.debt = 0 end
  gold = gold - shopForHeroes(id, own, gold)
  local goal, keep = nextGoal(id, own, tier), 0
  if goal and (goal.army or b.debt <= b.owes) then
    if gold >= goal.gold and lumber >= goal.lumber then
      if goal.run() then
        b.debt = goal.army and math.max(0, b.debt - goal.gold) or b.debt + goal.gold
        b.pot = math.max(0, b.pot - goal.gold)
        if goal.kind then b.spent[goal.kind] = b.spent[goal.kind] + goal.gold end
        gold, lumber = gold - goal.gold, lumber - goal.lumber
      else
        leave(goal.name, 9.0)
      end
    elseif lumber >= goal.lumber then
      -- Saves half of what comes in, and the army gets the rest. For a better town hall it saves everything.
      keep = goal.name == "tier" and goal.gold or math.min(goal.gold, b.pot)
    end
  end
  -- It waits until it can pay for the unit it picked, or it would only ever train cheap ones.
  for _ = 1, 6 do
    b.want = b.want or pickUnit(id, own, tier)
    if not b.want or #queued[id] >= 40 then break end
    local type, at = b.want.type, b.want.at
    local cost = COMPUTER_PRICES[type]
    if gold - keep < cost[1] and isAlive(at) then break end
    if isAlive(at) and lumber >= cost[2] and IssueImmediateOrderById(at, FourCC(type)) then
      gold, lumber, b.debt = gold - cost[1], lumber - cost[2], math.max(0, b.debt - cost[1])
    else
      leave(type, 15.0) -- needs lumber, room or another building
    end
    b.want = nil
  end
  b.had = purse(id)
  b.pot = math.min(b.pot, b.had)
end

-- Its heroes defend the base and those next door, go home when they are hurt, and otherwise walk with the army. Dead ones come back at the altar
-- after the usual wait, for a part of their price.
function leadHeroes(id)
  local b, x, y = bots[id], home(id)
  local threat = invader(id) or neighborsFoe(id)
  -- The army unit closest to a hero, so that he does not run after the one that is furthest ahead.
  local function company(u)
    local front, away
    for _, a in ipairs(attackers) do
      if a.from == id and not a.risen and isAlive(a.unit) then
        local d = distanceTo(u, { GetUnitX(a.unit), GetUnitY(a.unit) })
        if not front or d < away then front, away = a.unit, d end
      end
    end
    return front
  end
  for _, u in ipairs(watched) do
    if GetUnitTypeId(u) ~= 0 and GetPlayerId(GetOwningPlayer(u)) == id then
      local h = b.heroes[u] or { busy = 0.0, dead = 0.0 }
      b.heroes[u] = h
      if not isAlive(u) then
        h.dead = h.dead + 2.0
        local altar = b.altar
        local cost = revivePrice(u)
        if h.dead >= math.min(90.0, 1.5 * GetHeroLevel(u)) and altar and isAlive(altar)
          and b.revived + cost <= b.earned * BOT_REVIVE and purse(id) >= cost and ReviveHero(u, GetUnitX(altar), GetUnitY(altar) - 256.0, true) then
          pay(id, cost, 0)
          b.revived = b.revived + cost
          h.dead, h.hurt = 0.0, false
        end
      else
        h.kit = h.kit or kitOf(u)
        if h.kit and GetHeroSkillPoints(u) > 0 then
          learnSpells(u, h.kit)
          h.casts = nil
        end
        if not h.casts then
          h.casts = castsOf(u)
        end
        h.busy = h.busy - 2.0
        local share = GetUnitState(u, UNIT_STATE_LIFE) / GetUnitState(u, UNIT_STATE_MAX_LIFE)
        h.hurt = share < b.nerve or (h.hurt and share < 0.9)
        if takePortal(id, u, h) then
          h.busy = 0.0
        elseif h.hurt then
          local hx, hy = home(h.host or id)
          IssuePointOrder(u, "move", hx, hy - 336.0)
        elseif h.busy <= 0.0 then
          local foes, friends = around(u, 700.0)
          if #foes > 0 then
            for _, spell in ipairs(h.casts) do
              if h.busy <= 0.0 and tryCast(u, spell, foes, friends) then h.busy = 4.0 end
            end
          end
          if h.busy <= 0.0 and (#foes == 0 or GetUnitCurrentOrder(u) == 0) then
            local goal = h.host and invasion(h.host).enemy or threat or company(u)
            if goal then
              IssuePointOrder(u, "attack", GetUnitX(goal), GetUnitY(goal))
            elseif distanceTo(u, { x, y }) > 900.0 then
              IssuePointOrder(u, "attack", x, y - 336.0)
            end
          end
        end
      end
    end
  end
end

function startComputers()
  local turn = 0
  local ids = {}
  for id = 0, SLOTS - 1 do if bots[id] then ids[#ids + 1] = id end end
  if #ids == 0 then return end
  -- They start to build one after another, so that their new models do not all load at once (Marty: lag at the beginning).
  for n, id in ipairs(ids) do bots[id].wait = THINK_EVERY * (n - 1) end
  for _, id in ipairs(ids) do if bots[id].level.double then watchFirstLoad(id) end end
  local function each(fn)
    for _, id in ipairs(ids) do if not gameOver and not out[id] then fn(id) end end
  end
  every(1.0, function() -- not all in the same second
    turn = turn + 1
    each(function(id) if (turn + id) % 3 == 0 then think(id) end end)
  end)
  every(2.0, function() each(leadHeroes) end)
end

