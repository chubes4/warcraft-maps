-- Endless Gold. Players 0 to 7 are people. Player 8 owns the creeps and the enemy king.
-- Players 9 to 16 are empty slots that own the armies of players 0 to 7.
-- UNIT_GOLD and the unit lists come from objects.js. BASES, TREES, CENTER and KING_SPOT come from layout.js.

SLOTS = 8 -- slots for people
FOE = 8 -- owns the creeps and the enemy king
FIRST_WAVE = 210.0
WAVE_EVERY = 60.0
START_GOLD = 2500
START_LUMBER = 500
PICK_TIME = 30.0
LOOK_TIME = 4.0 -- how long you see a base before the question comes back
CREEP_XP = 0.65 -- extra hero experience on top of the normal amount: 1.5 times, and 10% more (Matt)
SUMMON_XP = 1.2 -- twice, and 10% more
MAX_ARMY_UNITS = 240 -- marching at once, shared by everyone still playing, at most 80 each
MAX_DEFENDERS = 160 -- more on top of that while enemies are in a base, shared the same way, at most 40 each
TREE_LIFE = 1000000.0
MEET_WAIT = 120.0 -- how long the first allied units at the meeting point wait for the rest of their round
MAX_WAVE_UNITS = 200 -- shared by everyone still playing, at most 100 each
BASE_INCOME = 100
INCOME_EVERY = 60.0
LUMBER_INCOME = 20 -- lumber paid on top, as a percentage of the gold (Matt)
WAVE_INCOME = 10 -- income grows this much each round
REST_RANGE = 1000.0 -- units this near a town hall of their side recover
REST_RATE = 0.03 -- part of their health and mana, every second
GATE_ALARM = 700.0 -- gates close when a ground enemy is this near
GATE_CLEAR = 900.0 -- and open again when none is this near, so they do not flap
GATE_WAIT = 4 -- half seconds a gate waits for friends to clear the doorway before it closes

RACES = {
  { name = "Human", key = "H", hall = "htow", worker = "hpea" },
  { name = "Orc", key = "O", hall = "ogre", worker = "opeo" },
  { name = "Night Elf", key = "N", hall = "etol", worker = "ewsp" },
  { name = "Undead", key = "U", hall = "unpl", worker = "uaco", blight = true },
  { name = "Blood Orc", key = "B", hall = "oBh1", worker = "oB00" },
  { name = "Naga", key = "A", hall = "oNh1", worker = "oN00" },
  { name = "Murloc", key = "M", hall = "oMh1", worker = "oM00" },
  { name = "Draenei", key = "D", hall = "oDh1", worker = "oD00" },
  { name = "Pandaren", key = "P", hall = "oPh1", worker = "oP00" },
}

mode = nil
race = {}
site = {}
income = {}
out = {}
seats = {} -- which hall of a double base each player has
company = {} -- "alone" or "together" for players who took a random base
mines = {}
wave = 0
attackers = {}
chooser = nil -- who picks the mode
nextRoad = {} -- which entrance each player's last attacker was sent to
fortRoads = {} -- the creeps' roads from the fortress to each player
meetings = {} -- co-op: when the armies of a round began to gather at the rally point, and whether they left
spawnMarks = {} -- circles and names where armies appear
armyTurn = {} -- which enemy entrance each army's last unit was sent to
armyUnits = {} -- price of every unit that marches on its own, by type
toldToWait = {} -- players who know that their army waits for the next round
titanSold = {} -- the titan behind each stand-in that altars sell
titansBought = {} -- how many titans each player has bought
queued = {} -- units each player has trained that still wait for the next round or for room
bounty = {} -- gold for killing a unit
meals = {} -- the food an army unit holds
spelled, castClock = {}, 0.0 -- when a unit may get the same spell again
king = nil
kingCasts = 0
guards = {}
fort = {} -- the king, his towers and his guards
gates = {}
isWall = {} -- unit types that are walls or gates
isGate = {}
started = false
fog = {} -- shows the map while bases are being picked
signs = {}
markers = {}
gameOver = false
roundDialog = nil
scoreboard = nil
scoreRows = {} -- the player on each row of the scoreboard
picture, spotlight = nil, nil -- the map picture shown while picking a base
menuOpening = {}
isTower = {} -- towers that attack
farmGold, farmsFree = {}, false -- the price of a farm upgrade by type, and whether the game forgets to charge it
menuSwap = {} -- the twin of each worker, which has the other build menu
watched = {} -- every hero a player summoned
isHall = {}
powers = {} -- what each player's race upgrades do now, by name
racialClock = 0.0
armySize = {} -- living army units of each player
soaked, numbed, barrier, unbroken, strikes = {}, {}, {}, {}, {} -- what race upgrades did to a unit
racialDamage = false -- damage by a race upgrade does not set off others

-- Helpers

-- Warcraft hides Lua errors, so show them on screen for playtests.
function safe(fn)
  return function()
    local ok, err = pcall(fn)
    if not ok then print("|cffff4040Script error:|r " .. tostring(err)) end
  end
end

function after(delay, fn)
  local t = CreateTimer()
  TimerStart(t, delay, false, safe(function()
    DestroyTimer(t)
    fn()
  end))
end

-- Each player's own hall in the base. Two co-op players can share a base.
function seat(id) return seats[id] or 1 end

function home(id)
  local spot = site[id].halls[seat(id)]
  return spot[1], spot[2]
end

function tell(id, text)
  DisplayTimedTextToPlayer(Player(id), 0.0, 0.0, 10.0, text)
end

function every(delay, fn)
  TimerStart(CreateTimer(), delay, true, safe(fn))
end

function say(text)
  DisplayTimedTextToForce(GetPlayersAll(), 12.0, text)
end

function isAlive(u)
  return GetUnitState(u, UNIT_STATE_LIFE) > 0.405
end

function isPlaying(id)
  return GetPlayerSlotState(Player(id)) == PLAYER_SLOT_STATE_PLAYING
    and GetPlayerController(Player(id)) == MAP_CONTROL_USER
end

function playing()
  local ids = {}
  for id = 0, SLOTS - 1 do
    if isPlaying(id) then ids[#ids + 1] = id end
  end
  return ids
end

function standing()
  local ids = {}
  for _, id in ipairs(playing()) do
    if not out[id] then ids[#ids + 1] = id end
  end
  return ids
end

-- Winning and losing

function finish(winners)
  if gameOver then return end
  gameOver = true
  for _, id in ipairs(playing()) do
    if winners[id] then
      CustomVictoryBJ(Player(id), true, true)
    else
      CustomDefeatBJ(Player(id), "Your base has fallen.")
    end
  end
end

function knockOut(id)
  if not started or gameOver or out[id] then return end
  out[id] = true
  local left = standing()
  if #left == 0 then
    finish({})
  elseif mode == "versus" and #left == 1 then
    finish({ [left[1]] = true })
  else
    say(GetPlayerName(Player(id)) .. " has fallen!")
  end
end

-- Walls and gates alone do not keep a player alive.
function checkBases()
  if gameOver then return end
  for _, id in ipairs(standing()) do
    if not findBuilding(id) then knockOut(id) end
  end
end

-- Map setup

-- Trees never fall. They are not truly invulnerable, because workers must be able to hit them.
function growTree(x, y, kind, looks)
  local tree = CreateDestructable(FourCC(kind), x, y, GetRandomReal(0.0, 360.0), GetRandomReal(0.9, 1.1), GetRandomInt(0, looks - 1))
  SetDestructableMaxLife(tree, TREE_LIFE)
  SetDestructableLife(tree, TREE_LIFE)
  TriggerRegisterDeathEvent(treeFell, tree)
end

function createForests()
  treeFell = CreateTrigger()
  TriggerAddAction(treeFell, safe(function()
    local tree = GetTriggerDestructable()
    DestructableRestoreLife(tree, TREE_LIFE, false) -- something killed it outright, such as Force of Nature
    after(0.0, function() -- again once the death is over, in case the game refused
      if GetDestructableLife(tree) < 1.0 then DestructableRestoreLife(tree, TREE_LIFE, false) end
    end)
  end))
  -- A few rows at a time, so the game does not freeze.
  for first = 1, #TREES, 40 do
    after(first * 0.002, function()
      for i = first, math.min(first + 39, #TREES) do
        local row = TREES[i]
        for n = 0, row[3] - 1 do growTree(row[1] + n * 128.0, row[2], row[4], row[5]) end
      end
    end)
  end
end

function startSnow()
  for _, r in ipairs(SNOW) do
    local area = Rect(r[1], r[2], r[3], r[4])
    EnableWeatherEffect(AddWeatherEffect(area, FourCC("SNls")), true)
  end
end

function fillMines()
  for _, mine in ipairs(mines) do SetResourceAmount(mine, 1000000) end
end

function createBase(id)
  local p, r = Player(id), RACES[race[id]]
  local hx, hy = home(id)
  if r.blight then SetBlight(p, hx, hy, 1536.0, true) end
  local spot = site[id].mines[seat(id)][1]
  mines[#mines + 1] = CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("ngol"), spot[1], spot[2], 270.0)
  CreateUnit(p, FourCC(r.hall), hx, hy, 270.0)
  for i = 1, 6 do
    CreateUnit(p, FourCC(r.worker), hx + (i - 3.5) * 72.0, hy - 336.0, 270.0)
  end
  SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, START_GOLD)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_LUMBER, START_LUMBER)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_HERO_TOKENS, 1) -- first hero is free
  ResetToGameCameraForPlayer(p, 0.0)
  SetCameraPositionForPlayer(p, hx, hy)
end

-- Walls and gates

function onBuilt()
  finishBuilding(GetConstructedStructure())
end

function finishBuilding(u)
  local shape = isGate[GetUnitTypeId(u)]
  if shape then addGate(u, shape) end
end

function onUpgraded()
  local u = GetTriggerUnit()
  local shape = isGate[GetUnitTypeId(u)]
  if not shape then return end
  SetUnitVertexColor(u, 255, 255, 255, 0)
  for _, gate in ipairs(gates) do
    if gate.unit == u then
      RemoveDestructable(gate.door)
      gate.door = hangDoor(u, shape)
      gate.open = false
    end
  end
end

-- Blocks or frees the ground under a gate, in cells of 32. The door's own footprint did not stop
-- anyone in the first playtest. Whoever stands in the doorway is moved to the nearest free spot.
function blockDoorway(gate, blocked)
  local halfX, halfY = gate.wide and 112 or 16, gate.wide and 16 or 112
  for dx = -halfX, halfX, 32 do
    for dy = -halfY, halfY, 32 do
      SetTerrainPathable(gate.x + dx, gate.y + dy, PATHING_TYPE_WALKABILITY, not blocked)
    end
  end
  if not blocked then return end
  local g = CreateGroup()
  GroupEnumUnitsInRange(g, gate.x, gate.y, 160.0, nil)
  local u = FirstOfGroup(g)
  while u do
    local x, y = GetUnitX(u), GetUnitY(u)
    if isAlive(u) and not IsUnitType(u, UNIT_TYPE_FLYING) and not IsUnitType(u, UNIT_TYPE_STRUCTURE)
      and math.abs(x - gate.x) <= halfX + 16 and math.abs(y - gate.y) <= halfY + 16 then
      SetUnitPosition(u, x, y)
    end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
end

-- The building takes the hits. The gate on top of it is what players see open and close.
-- A door told to open in the moment it is made can play the wrong animation, so it starts
-- shut and the next moveGates opens it.
function hangDoor(u, shape)
  local door = CreateDestructable(FourCC(shape.door), GetUnitX(u), GetUnitY(u), shape.angle, 1.0, 0)
  SetDestructableInvulnerable(door, true)
  return door
end

function addGate(u, shape)
  SetUnitVertexColor(u, 255, 255, 255, 0)
  gates[#gates + 1] = { unit = u, door = hangDoor(u, shape), open = false, locked = false, waited = 0, x = GetUnitX(u), y = GetUnitY(u), wide = shape.wide }
end

function enemyNear(u, range) return nearestAttacker(u, range) ~= nil end

-- Any living ground enemy in range that is not a building.
function nearestAttacker(u, range)
  local g, found = CreateGroup(), nil
  GroupEnumUnitsInRange(g, GetUnitX(u), GetUnitY(u), range, nil)
  local other = FirstOfGroup(g)
  while other and not found do
    if isAlive(other) and IsUnitEnemy(other, GetOwningPlayer(u))
      and not IsUnitType(other, UNIT_TYPE_FLYING) and not IsUnitType(other, UNIT_TYPE_STRUCTURE) then found = other end
    GroupRemoveUnit(g, other)
    other = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

-- A friend on the way through. Closing on them would move them and cancel their order.
function friendInDoorway(gate)
  local halfX, halfY = gate.wide and 144 or 96, gate.wide and 96 or 144
  local g, found = CreateGroup(), false
  GroupEnumUnitsInRange(g, gate.x, gate.y, 200.0, nil)
  local u = FirstOfGroup(g)
  while u do
    if isAlive(u) and not IsUnitType(u, UNIT_TYPE_FLYING) and not IsUnitType(u, UNIT_TYPE_STRUCTURE)
      and not IsUnitEnemy(u, GetOwningPlayer(gate.unit))
      and math.abs(GetUnitX(u) - gate.x) <= halfX and math.abs(GetUnitY(u) - gate.y) <= halfY then found = true end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

function moveGates()
  local living = {}
  for _, gate in ipairs(gates) do
    if isAlive(gate.unit) then
      living[#living + 1] = gate
      SetUnitVertexColor(gate.unit, 255, 255, 255, 0) -- the game can reset this after building or upgrading
      local open = not gate.locked and not enemyNear(gate.unit, gate.open and GATE_ALARM or GATE_CLEAR)
      if gate.open and not open and gate.waited < GATE_WAIT and friendInDoorway(gate) then
        gate.waited = gate.waited + 1
        open = true
      elseif open == gate.open or not open then
        gate.waited = 0
      end
      if open ~= gate.open then
        gate.open = open
        ModifyGateBJ(open and bj_GATEOPERATION_OPEN or bj_GATEOPERATION_CLOSE, gate.door)
        blockDoorway(gate, not open)
      end
    else
      RemoveDestructable(gate.door)
      if not gate.open then blockDoorway(gate, false) end
    end
  end
  gates = living
end

function onLock()
  if GetSpellAbilityId() ~= FourCC("A0LK") then return end
  local u = GetTriggerUnit()
  for _, gate in ipairs(gates) do
    if gate.unit == u then
      gate.locked = not gate.locked
      tell(GetPlayerId(GetOwningPlayer(u)), gate.locked and "Gate locked." or "Gate unlocked.")
    end
  end
  moveGates()
end

-- José munches a mozzarella stick: a cheese explosion, pure joy, then mud butt all over the enemies (Chubes).
function onCheese()
  if GetSpellAbilityId() ~= FourCC(CHEESE_STICK) then return end
  local u = GetTriggerUnit()
  local x, y, n = GetUnitX(u), GetUnitY(u), math.max(1, GetUnitAbilityLevel(u, FourCC(CHEESE_STICK)))
  floatText(GetOwningPlayer(u), x, y, "MOZZARELLA!")
  local hit = {}
  local g = CreateGroup()
  GroupEnumUnitsInRange(g, x, y, CHEESE.range, nil)
  local other = FirstOfGroup(g)
  while other do
    if isAlive(other) and IsUnitEnemy(other, GetOwningPlayer(u)) and not IsUnitType(other, UNIT_TYPE_STRUCTURE) then hit[#hit + 1] = other end
    GroupRemoveUnit(g, other)
    other = FirstOfGroup(g)
  end
  DestroyGroup(g)
  local function splash(model, distance, count, scale, color, stay)
    for i = 1, count do
      local angle = i / count * 2.0 * math.pi
      local e = AddSpecialEffect(model, x + math.cos(angle) * distance, y + math.sin(angle) * distance)
      BlzSetSpecialEffectScale(e, scale)
      BlzSetSpecialEffectColor(e, color[1], color[2], color[3])
      if stay then after(stay, function() DestroyEffect(e) end) else DestroyEffect(e) end
    end
  end
  for ring = 0, 2 do splash("Abilities\\Spells\\Other\\AcidBomb\\BottleImpact.mdl", ring * 180.0, 1 + ring * 5, 2.5, { 255, 225, 90 }) end
  DestroyEffect(AddSpecialEffectTarget("Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl", u, "origin"))
  SetUnitState(u, UNIT_STATE_LIFE, math.min(GetUnitState(u, UNIT_STATE_MAX_LIFE), GetWidgetLife(u) + GetUnitState(u, UNIT_STATE_MAX_LIFE) * CHEESE.joy[n] / 100.0))
  local function hurt(amount)
    for _, enemy in ipairs(hit) do
      if isAlive(enemy) then UnitDamageTarget(u, enemy, amount, false, true, ATTACK_TYPE_NORMAL, DAMAGE_TYPE_MAGIC, WEAPON_TYPE_WHOKNOWS) end
    end
  end
  hurt(CHEESE.blast[n])
  splash("Abilities\\Spells\\Undead\\PlagueCloud\\PlagueCloudCaster.mdl", 260.0, 6, 1.4, { 120, 70, 25 }, CHEESE.seconds)
  for _, enemy in ipairs(hit) do
    if isAlive(enemy) then SetUnitMoveSpeed(enemy, GetUnitDefaultMoveSpeed(enemy) * 0.5) end
  end
  for second = 1, CHEESE.seconds do after(second, function() hurt(CHEESE.mud[n]) end) end
  after(CHEESE.seconds, function()
    for _, enemy in ipairs(hit) do
      if isAlive(enemy) then SetUnitMoveSpeed(enemy, GetUnitDefaultMoveSpeed(enemy)) end
    end
  end)
end

function nearestWall(u) return wallNear(GetUnitX(u), GetUnitY(u), 500.0, u) end

-- The enemy wall or gate of u that is closest to a spot.
function wallNear(x, y, range, u)
  local g, best, bestDistance = CreateGroup(), nil, 0.0
  GroupEnumUnitsInRange(g, x, y, range, nil)
  local other = FirstOfGroup(g)
  while other do
    if isWall[GetUnitTypeId(other)] and isAlive(other) and IsUnitEnemy(other, GetOwningPlayer(u)) then
      local dx, dy = GetUnitX(other) - x, GetUnitY(other) - y
      if not best or dx * dx + dy * dy < bestDistance then best, bestDistance = other, dx * dx + dy * dy end
    end
    GroupRemoveUnit(g, other)
    other = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return best
end

-- Gives every worker the repair level its owner has researched. Runs on a timer, so it also
-- covers new workers and Peasants coming back from being Militia.
function updateRepair()
  for _, id in ipairs(playing()) do
    local level = GetPlayerTechCount(Player(id), FourCC(REPAIR), true) + 1
    local g = CreateGroup()
    GroupEnumUnitsOfPlayer(g, Player(id), nil)
    local u = FirstOfGroup(g)
    while u do
      for _, name in ipairs(REPAIRS) do
        local ability = FourCC(name)
        local now = GetUnitAbilityLevel(u, ability)
        if now > 0 and now ~= level then SetUnitAbilityLevel(u, ability, level) end
      end
      GroupRemoveUnit(g, u)
      u = FirstOfGroup(g)
    end
    DestroyGroup(g)
  end
end

-- Range research lengthens a tower's attack. This makes it look for targets just as far.
function updateTowerRange()
  for _, id in ipairs(playing()) do
    local level = GetPlayerTechCount(Player(id), FourCC("R0TR"), true)
    if level > 0 then
      local g = CreateGroup()
      GroupEnumUnitsOfPlayer(g, Player(id), nil)
      local u = FirstOfGroup(g)
      while u do
        if isTower[GetUnitTypeId(u)] then SetUnitAcquireRange(u, GetUnitDefaultAcquireRange(u) + 50.0 * level) end
        GroupRemoveUnit(g, u)
        u = FirstOfGroup(g)
      end
      DestroyGroup(g)
    end
  end
end

-- One hero per town hall tier. The object data asks for this too. This is the safety net.
function heroLimit(id)
  local tier = 1
  for n, halls in ipairs(TIER_HALLS) do
    for _, hall in ipairs(halls) do
      if GetPlayerTechCount(Player(id), FourCC(hall), true) > 0 then tier = n + 1 end
    end
  end
  return tier
end

function limitHeroes(id)
  local isHero, heroes = false, 0
  for _, hero in ipairs(ALL_HEROES) do
    if GetTrainedUnitType() == FourCC(hero) then isHero = true end
    heroes = heroes + GetPlayerTechCount(Player(id), FourCC(hero), false)
  end
  if not isHero or heroes <= heroLimit(id) then return end
  cancelHero(id, heroes > 3 and "You already have three heroes." or "Your next hero needs a tier " .. heroes .. " town hall.")
end

-- A Random Hero turns into a hero this player does not have yet, wearing Boots of Speed (Matt).
function drawHero(id)
  local p, stand = Player(id), GetTrainedUnit()
  local x, y, facing = GetUnitX(stand), GetUnitY(stand), GetUnitFacing(stand)
  RemoveUnit(stand)
  local pool = {}
  for _, hero in ipairs(GetRandomInt(1, 1000) <= RANDOM_LEGEND and PALACE_HEROES or RACE_HEROES[race[id]]) do
    if GetPlayerTechCount(p, FourCC(hero), false) == 0 then pool[#pool + 1] = hero end
  end
  local u = CreateUnit(p, FourCC(pool[GetRandomInt(1, #pool)]), x, y, facing)
  UnitAddItemById(u, FourCC(BOOTS))
  watchHero(u)
  tell(id, "Your random hero: " .. GetUnitName(u) .. ", with Boots of Speed.")
end

function cancelHero(id, reason)
  local altar = GetTriggerUnit()
  after(0.0, function()
    IssueImmediateOrderById(altar, 851976) -- cancel, with a refund
    tell(id, reason)
  end)
end

-- The rock legends in the Kush Palace. The game asks for the town hall tier. A hero cannot be cancelled there, so the
-- safety net sends one too many away with a refund. They always cost gold, so a free first hero stays free for the altar.
function startPalace()
  for _, spot in ipairs(TAVERNS) do CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("n0TV"), spot[1], spot[2], 270.0) end
  local tokens = {}
  local function count()
    for _, id in ipairs(playing()) do tokens[id] = GetPlayerState(Player(id), PLAYER_STATE_RESOURCE_HERO_TOKENS) end
  end
  count()
  every(1.0, count)
  local sold = CreateTrigger()
  TriggerRegisterPlayerUnitEvent(sold, Player(PLAYER_NEUTRAL_PASSIVE), EVENT_PLAYER_UNIT_SELL, nil)
  TriggerAddAction(sold, safe(function()
    local u = GetSoldUnit()
    local isRocker = false
    for _, hero in ipairs(ROCKERS) do isRocker = isRocker or GetUnitTypeId(u) == FourCC(hero) end
    if not isRocker then return end
    local p = GetOwningPlayer(u)
    local id, heroes = GetPlayerId(p), 0
    for _, hero in ipairs(ALL_HEROES) do heroes = heroes + GetPlayerTechCount(p, FourCC(hero), false) end
    local gold, free = GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD), GetPlayerState(p, PLAYER_STATE_RESOURCE_HERO_TOKENS) < (tokens[id] or 0)
    if free then SetPlayerState(p, PLAYER_STATE_RESOURCE_HERO_TOKENS, tokens[id]) end
    local reason
    if heroes > heroLimit(id) then
      reason = heroes > 3 and "You already have three heroes." or "Your next hero needs a tier " .. heroes .. " town hall."
      if not free then SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, gold + ROCKER_GOLD) end
    elseif free and gold < ROCKER_GOLD then
      reason = "A rock legend costs " .. ROCKER_GOLD .. " gold."
    elseif free then
      SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, gold - ROCKER_GOLD)
    end
    if reason then
      RemoveUnit(u)
      return tell(id, reason)
    end
    watchHero(u)
  end))
end

-- Every dancing bear that Jerry summons has a color of its own.
BEAR_COLORS = { { 255, 70, 78 }, { 255, 150, 50 }, { 255, 222, 70 }, { 110, 220, 90 }, { 80, 155, 255 }, { 240, 115, 200 } }
function startBears()
  local summoned, n = CreateTrigger(), 0
  for _, id in ipairs(playing()) do TriggerRegisterPlayerUnitEvent(summoned, Player(id), EVENT_PLAYER_UNIT_SUMMON, nil) end
  TriggerAddAction(summoned, safe(function()
    local u = GetSummonedUnit()
    if GetUnitTypeId(u) ~= FourCC("n0DB") then return end
    n = n % #BEAR_COLORS + 1
    local c = BEAR_COLORS[n]
    SetUnitVertexColor(u, c[1], c[2], c[3], 255)
  end))
end

function watchHero(u)
  if IsUnitType(u, UNIT_TYPE_HERO) then watched[#watched + 1] = u end
end

function teachHeroes()
  for _, u in ipairs(watched) do growAura(u) end
end

-- An aura nobody learned gains a rank every ten hero levels, the last at level 50 (Matt).
function growAura(u)
  local rank = math.min(AURA_RANKS, 1 + math.floor(GetHeroLevel(u) / 10))
  for _, aura in ipairs(GROWING_AURAS) do
    local now = GetUnitAbilityLevel(u, FourCC(aura))
    if now > 0 and now ~= rank then SetUnitAbilityLevel(u, FourCC(aura), rank) end
  end
end

function startBuildings()
  for type, twin in pairs(MENU_SWAPS) do menuSwap[FourCC(type)] = FourCC(twin) end
  for _, id in ipairs(WALL_IDS) do isWall[FourCC(id)] = true end
  for _, id in ipairs(GATE_IDS) do
    isWall[FourCC(id)] = true
    local wide = id:sub(3, 3) == "G"
    isGate[FourCC(id)] = { door = "B" .. id:sub(2), angle = wide and 270.0 or 0.0, wide = wide }
  end
  for _, id in ipairs(playing()) do
    local built, upgraded, cast = CreateTrigger(), CreateTrigger(), CreateTrigger()
    TriggerRegisterPlayerUnitEvent(upgraded, Player(id), EVENT_PLAYER_UNIT_UPGRADE_FINISH, nil)
    TriggerAddAction(upgraded, safe(onUpgraded))
    TriggerRegisterPlayerUnitEvent(built, Player(id), EVENT_PLAYER_UNIT_CONSTRUCT_FINISH, nil)
    TriggerAddAction(built, safe(onBuilt))
    TriggerRegisterPlayerUnitEvent(cast, Player(id), EVENT_PLAYER_UNIT_SPELL_EFFECT, nil)
    TriggerAddAction(cast, safe(function()
      onLock()
      onCheese()
      swapMenu(id)
    end))
  end
  for type, price in pairs(FARM_GOLD) do farmGold[FourCC(type)] = price end
  testFarmPrice()
  for _, id in ipairs(playing()) do
    local begun, canceled = CreateTrigger(), CreateTrigger()
    TriggerRegisterPlayerUnitEvent(begun, Player(id), EVENT_PLAYER_UNIT_UPGRADE_START, nil)
    TriggerAddAction(begun, safe(function() chargeFarm(id, 1) end))
    TriggerRegisterPlayerUnitEvent(canceled, Player(id), EVENT_PLAYER_UNIT_UPGRADE_CANCEL, nil)
    TriggerAddAction(canceled, safe(function() chargeFarm(id, -1) end))
    local training = CreateTrigger()
    TriggerRegisterPlayerUnitEvent(training, Player(id), EVENT_PLAYER_UNIT_TRAIN_START, nil)
    TriggerAddAction(training, safe(function() limitHeroes(id) end))
  end
  every(0.5, moveGates)
  every(2.0, updateRepair)
  for _, id in ipairs(ATTACK_TOWERS) do isTower[FourCC(id)] = true end
  every(2.0, updateTowerRange)
  every(1.0, teachHeroes)
end

-- Every farm level has the same price. The game is said to charge an upgrade the difference between two buildings, which
-- would make these free, but Matt was asked for the full price in v0.45. So a farm of an army player tries it out.
-- If it was free, chargeFarm takes the gold.
function testFarmPrice()
  local p = Player(FOE + SLOTS) -- the army of the last player
  local gold = GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD)
  local farm = CreateUnit(p, FourCC("hhou"), VIEW.left + 256.0, VIEW.bottom + 256.0, 270.0)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, 10000)
  local ordered = IssueImmediateOrderById(farm, FourCC("hF02"))
  after(0.3, function()
    farmsFree = ordered == true and GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) == 10000
    RemoveUnit(farm)
    SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, gold)
  end)
end

function chargeFarm(id, sign)
  local price = farmGold[GetUnitTypeId(GetTriggerUnit())]
  if not farmsFree or not price then return end
  local p = Player(id)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, math.max(0, GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) - sign * price))
end

-- The Defenses menu. A unit has one build list, so the button replaces the worker with a new one that has the other
-- list, on the same spot. Never do this with a form ability (Bear Form): the menu opens, but nothing gets built.
function swapMenu(id)
  local spell, worker = GetSpellAbilityId(), GetTriggerUnit()
  if spell ~= FourCC("A0DW") and spell ~= FourCC("A0DB") then return end
  after(0.0, function() -- once the button's own spell is over
    local type = menuSwap[GetUnitTypeId(worker)]
    if not type or not isAlive(worker) then return end
    local x, y, facing, life = GetUnitX(worker), GetUnitY(worker), GetUnitFacing(worker), GetUnitState(worker, UNIT_STATE_LIFE)
    local p = Player(id)
    local chosen = IsUnitSelected(worker, p)
    RemoveUnit(worker)
    local new = CreateUnit(p, type, x, y, facing)
    SetUnitX(new, x)
    SetUnitY(new, y)
    SetUnitState(new, UNIT_STATE_LIFE, life)
    updateRepair()
    if chosen and GetLocalPlayer() == p then SelectUnit(new, true) end
    if menuOpening[id] then return end -- several workers at once press the key once
    menuOpening[id] = true
    after(0.1, function()
      menuOpening[id] = nil
      if GetLocalPlayer() == p and IsUnitSelected(new, p) then ForceUIKey("B") end -- the Build button
    end)
  end)
end

-- Income

-- Gold text that floats up from a spot. Only one player sees it.
function floatText(p, x, y, text)
  local tag = CreateTextTag()
  SetTextTagText(tag, text, 0.024)
  SetTextTagPos(tag, x, y, 0.0)
  SetTextTagColor(tag, 255, 220, 0, 255)
  SetTextTagVelocity(tag, 0.0, 0.03)
  SetTextTagVisibility(tag, GetLocalPlayer() == p)
  SetTextTagPermanent(tag, false)
  SetTextTagLifespan(tag, 2.0)
end

-- The lumber that comes with a player's gold income, rounded down.
function goldIncome(id) return math.floor(income[id] * (1 + power(id, "treasury")) + 0.001) end
function lumberIncome(id) return goldIncome(id) * LUMBER_INCOME // 100 end

-- Everyone sees their own income in the title of the round timer.
function showIncome()
  if not roundDialog then return end
  for _, id in ipairs(playing()) do
    local title = "Round " .. (wave + 1) .. "  |cffffcc00+" .. goldIncome(id) .. " gold|r  |cff66cc66+" .. lumberIncome(id) .. " lumber|r"
    if GetLocalPlayer() == Player(id) then TimerDialogSetTitle(roundDialog, title) end
  end
end

function payIncome()
  if gameOver then return end
  for _, id in ipairs(standing()) do
    local p = Player(id)
    SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) + goldIncome(id))
    SetPlayerState(p, PLAYER_STATE_RESOURCE_LUMBER, GetPlayerState(p, PLAYER_STATE_RESOURCE_LUMBER) + lumberIncome(id))
    tell(id, "|cffffcc00+" .. goldIncome(id) .. " gold|r and |cff66cc66+" .. lumberIncome(id) .. " lumber|r income")
  end
end

-- The scoreboard (Matt). The game gives it a button that folds it up to its title, for each player alone.

-- Each race's weapon and armor research. Two kinds show as 3/1, in the order of these lists.
SCORE_RESEARCH = {
  Human = { { "Rhme", "Rhra" }, { "Rhar", "Rhla" } }, Orc = { { "Rome", "Rora" }, { "Roar" } },
  ["Night Elf"] = { { "Resm", "Resw" }, { "Rema", "Rerh" } }, Undead = { { "Rume", "Rura" }, { "Ruar", "Rucr" } },
  ["Blood Orc"] = { { "R0BW" }, { "R0BA" } }, Naga = { { "R0NW" }, { "R0NA" } }, Murloc = { { "R0MW" }, { "R0MA" } },
  Draenei = { { "R0DW" }, { "R0DA" } }, Pandaren = { { "R0PW" }, { "R0PA" } },
}
SCORE_COLUMNS = { { "Player", 0.09 }, { "Gold", 0.04 }, { "Lumber", 0.045 }, { "Food", 0.055 }, { "Weapons", 0.05 }, { "Armor", 0.045 }, { "Health", 0.04 }, { "Speed", 0.04 }, { "Heroes", 0.08 } }
SCORE_COLORS = { { 255, 3, 3 }, { 60, 110, 255 }, { 28, 230, 185 }, { 150, 70, 200 }, { 255, 252, 1 }, { 254, 138, 14 }, { 32, 192, 0 }, { 229, 91, 176 } } -- of players 1 to 8

function scoreCell(row, column, text, color)
  local item = MultiboardGetItem(scoreboard, row, column)
  MultiboardSetItemValue(item, text)
  if color then MultiboardSetItemValueColor(item, color[1], color[2], color[3], 255) end
  MultiboardReleaseItem(item)
end

function researchLevels(id, techs)
  local levels = {}
  for i, tech in ipairs(techs) do levels[i] = GetPlayerTechCount(Player(id), FourCC(tech), true) end
  return table.concat(levels, "/")
end

-- The levels of a player's heroes, in the order they came. Fallen ones are gray. Titans fight for the army and do not count.
function heroLevels(id)
  local levels = {}
  for _, u in ipairs(watched) do
    if GetOwningPlayer(u) == Player(id) and GetHeroLevel(u) > 0 then
      levels[#levels + 1] = isAlive(u) and "" .. GetHeroLevel(u) or "|cff808080" .. GetHeroLevel(u) .. "|r"
    end
  end
  return levels[1] and table.concat(levels, ", ") or "-"
end

function updateScores()
  MultiboardSetTitleText(scoreboard, wave == 0 and "Before round 1" or "Round " .. wave)
  for row, id in ipairs(scoreRows) do
    local values
    if out[id] or not isPlaying(id) then
      values = { "-", "-", "-", "-", "-", "-", "-", "out" }
    else
      local p, techs = Player(id), SCORE_RESEARCH[RACES[race[id]].name]
      values = {
        "+" .. goldIncome(id), "+" .. lumberIncome(id),
        GetPlayerState(p, PLAYER_STATE_RESOURCE_FOOD_USED) .. "/" .. GetPlayerState(p, PLAYER_STATE_RESOURCE_FOOD_CAP),
        researchLevels(id, techs[1]), researchLevels(id, techs[2]), researchLevels(id, { "R0UH" }), researchLevels(id, { "R0US" }), heroLevels(id),
      }
    end
    for column, text in ipairs(values) do scoreCell(row, column, text) end
  end
end

function startScores()
  scoreboard, scoreRows = CreateMultiboard(), playing()
  MultiboardSetColumnCount(scoreboard, #SCORE_COLUMNS)
  MultiboardSetRowCount(scoreboard, #scoreRows + 1)
  MultiboardSetItemsStyle(scoreboard, true, false) -- text, no icons
  for column, c in ipairs(SCORE_COLUMNS) do
    for row = 0, #scoreRows do
      local item = MultiboardGetItem(scoreboard, row, column - 1)
      MultiboardSetItemWidth(item, c[2])
      MultiboardReleaseItem(item)
    end
    scoreCell(0, column - 1, c[1], { 255, 204, 0 })
  end
  for row, id in ipairs(scoreRows) do scoreCell(row, 0, GetPlayerName(Player(id)), SCORE_COLORS[id + 1]) end
  updateScores()
  MultiboardDisplay(scoreboard, true)
  every(1.0, updateScores)
end

-- Co-op

FORT_SCALE = 25.0 / 21.0 -- the spots below were measured in a fortress of 21 tiles, and layout.js makes it 25
-- The fortress. Spots are counted from the king, in the middle of the keep. Eight towers stand from the
-- start: two at each gatehouse, three on the keep, and one on the terrace between the gates. Then one more every five rounds.
FORT_TOWERS = {
  { 256.0, -2496.0 }, { 1280.0, -2496.0 }, { -2496.0, 256.0 }, { -2496.0, 1280.0 },
  { -704.0, -704.0 }, { 704.0, -704.0 }, { -704.0, 704.0 }, { -1664.0, -1664.0 },
  { -448.0, -1856.0 }, { -1856.0, -448.0 }, { 1664.0, -1664.0 }, { -1664.0, 1664.0 },
  { 1856.0, 0.0 }, { 0.0, 1856.0 }, { 1664.0, 1664.0 }, { 1856.0, 896.0 },
}
-- Six guards from the start, one more every third round: type and post.
FORT_GUARDS = {
  { "uabo", 640.0, -2176.0 }, { "uabo", 896.0, -2176.0 }, { "uabo", -2176.0, 640.0 }, { "uabo", -2176.0, 896.0 },
  { "nbal", -128.0, -832.0 }, { "nbal", -832.0, -128.0 },
  { "unec", 768.0, -1920.0 }, { "unec", -1920.0, 768.0 }, { "ninf", 0.0, -1536.0 }, { "ninf", -1536.0, 0.0 },
  { "ucry", 512.0, -2048.0 }, { "ucry", -2048.0, 512.0 }, { "ufro", -256.0, -384.0 }, { "ninf", 256.0, -320.0 }, { "ninf", -320.0, 256.0 }, { "ufro", -384.0, 384.0 },
}

-- Obelisks along the rampart, torches at the ramps and what is left of earlier visitors.
function decorateFort()
  local function put(model, x, y, scale)
    BlzSetSpecialEffectScale(AddSpecialEffect(model, KING_SPOT[1] + x * FORT_SCALE, KING_SPOT[2] + y * FORT_SCALE), scale)
  end
  local props = "Doodads\\Icecrown\\Props\\"
  for i = -2, 2 do
    local along = i * 960.0
    put(props .. "IceCrownObelisk\\IceCrownObelisk" .. i % 3 .. ".mdl", along, 2496.0, 1.6)
    put(props .. "IceCrownObelisk\\IceCrownObelisk" .. (i + 1) % 3 .. ".mdl", 2496.0, along, 1.6)
  end
  for _, along in ipairs({ -1920.0, -960.0, -320.0, 1856.0 }) do
    put(props .. "IceCrownObelisk\\IceCrownObelisk0.mdl", along, -2496.0, 1.8)
    put(props .. "IceCrownObelisk\\IceCrownObelisk0.mdl", -2496.0, along, 1.8)
  end
  for _, along in ipairs({ 320.0, 1216.0 }) do -- beside the ramps outside
    put(props .. "IceTorch\\IceTorch.mdl", along, -3008.0, 1.6)
    put(props .. "IceTorch\\IceTorch.mdl", -3008.0, along, 1.6)
    put("Doodads\\LordaeronSummer\\Props\\ImpaledBody\\ImpaledBody0.mdl", along, -3328.0, 1.3)
    put("Doodads\\LordaeronSummer\\Props\\ImpaledBody\\ImpaledBody1.mdl", -3328.0, along, 1.3)
  end
  for _, along in ipairs({ -576.0, 320.0 }) do -- beside the ramps of the keep
    put(props .. "IceTorch\\IceTorch.mdl", along, -1216.0, 1.4)
    put(props .. "IceTorch\\IceTorch.mdl", -1216.0, along, 1.4)
  end
  put("Doodads\\LordaeronSummer\\Props\\SkullPile\\SkullPile0.mdl", 1280.0, -1280.0, 1.5)
  put("Doodads\\LordaeronSummer\\Props\\SkullPile\\SkullPile1.mdl", -1280.0, 1280.0, 1.5)
end

-- Only for looks (decorations.js): bears dance around the Kush Palace, and a stealie stands behind it.
function decorateMap()
  AddSpecialEffect("war3mapImported\\eg-stealie.mdx", CENTER[1], CENTER[2] + 832.0)
  AddSpecialEffect("war3mapImported\\eg-bears.mdx", CENTER[1], CENTER[2])
end

-- Remembers a unit's own health and damage, so it can grow from them every round.
function addToFort(type, x, y, gold)
  local u = CreateUnit(Player(FOE), FourCC(type), x, y, 270.0)
  local part = { unit = u, strength = IsUnitType(u, UNIT_TYPE_HERO) and GetHeroStr(u, false) or nil, health = BlzGetUnitMaxHP(u) * math.max(1.0, #playing() / 2.0), damage = BlzGetUnitBaseDamage(u, 0) }
  fort[#fort + 1] = part
  bounty[u] = gold
  growPart(part)
  return u
end

function addGuard(n)
  local type, x, y = FORT_GUARDS[n][1], KING_SPOT[1] + FORT_GUARDS[n][2] * FORT_SCALE, KING_SPOT[2] + FORT_GUARDS[n][3] * FORT_SCALE
  guards[#guards + 1] = { unit = addToFort(type, x, y, 20), x = x, y = y }
end

function addTower(n)
  addToFort("n0CT", KING_SPOT[1] + FORT_TOWERS[n][1] * FORT_SCALE, KING_SPOT[2] + FORT_TOWERS[n][2] * FORT_SCALE, 60)
end

function createKing()
  local x, y = KING_SPOT[1], KING_SPOT[2]
  king = addToFort("U00K", x, y, nil)
  guards = { { unit = king, x = x, y = y } }
  levelKing()
  every(5.0, kingCast)
  addToFort("n0CK", x + 512.0, y + 512.0, 150)
  for n = 1, 8 do addTower(n) end
  for n = 1, 6 do addGuard(n) end
  local died = CreateTrigger()
  TriggerRegisterDeathEvent(died, king)
  TriggerAddAction(died, safe(function()
    say("The enemy king is dead!")
    local winners = {}
    for _, id in ipairs(playing()) do winners[id] = true end
    finish(winners)
  end))
end

-- Stops players from luring the king out of his base.
function recallGuards()
  for _, g in ipairs(guards) do
    if isAlive(g.unit) then
      local dx, dy = GetUnitX(g.unit) - g.x, GetUnitY(g.unit) - g.y
      if dx * dx + dy * dy > 1000.0 * 1000.0 then
        IssuePointOrder(g.unit, "move", g.x, g.y)
      end
    end
  end
end

function strengthen(u, hpFactor, damageFactor)
  -- The game stores whole numbers up to about two billion.
  BlzSetUnitMaxHP(u, math.floor(math.min(BlzGetUnitMaxHP(u) * hpFactor, 1000000000.0)))
  SetUnitState(u, UNIT_STATE_LIFE, GetUnitState(u, UNIT_STATE_MAX_LIFE))
  for weapon = 0, 1 do -- some units use a second weapon for air or ground
    local damage = BlzGetUnitBaseDamage(u, weapon)
    if damage > 0 then
      BlzSetUnitBaseDamage(u, math.floor(math.min(damage * damageFactor, 1000000000.0)), weapon)
    end
  end
end

-- Health +5% and damage +3% a round, compounding, for the king, his towers and his guards.
-- Two players face the normal fortress. More players face a tougher one.
function growPart(part)
  local u = part.unit
  local gained = BlzGetUnitMaxHP(u)
  -- A hero gets 25 health per strength from the game, which setting the total would undo.
  local levels = part.strength and (GetHeroStr(u, false) - part.strength) * 25 or 0
  BlzSetUnitMaxHP(u, math.floor(math.min(part.health * 1.05 ^ wave + levels, 1000000000.0)))
  gained = BlzGetUnitMaxHP(u) - gained
  SetUnitState(u, UNIT_STATE_LIFE, GetUnitState(u, UNIT_STATE_LIFE) + gained)
  if part.damage > 0 then
    BlzSetUnitBaseDamage(u, math.floor(math.min(part.damage * 1.03 ^ wave, 1000000000.0)), 0)
  end
end

-- The king is a hero: at least level 1 plus the round, more if he earns it by killing.
function levelKing()
  if not isAlive(king) then return end
  local level = math.min(1 + wave, 100)
  if GetHeroLevel(king) < level then SetHeroLevel(king, level, wave > 0) end
  learnSpells(king, KING_SPELLS)
end

-- One point at a time into the hero's weakest spell that can be learned at this level.
function learnSpells(u, spells)
  local learned = true
  while learned and GetHeroSkillPoints(u) > 0 do
    local points, order = GetHeroSkillPoints(u), {}
    for i, spell in ipairs(spells) do
      order[i] = { id = FourCC(spell), rank = GetUnitAbilityLevel(u, FourCC(spell)) * 10 + i }
    end
    table.sort(order, function(a, b) return a.rank < b.rank end)
    learned = false
    for _, spell in ipairs(order) do
      if not learned then
        SelectHeroSkill(u, spell.id)
        learned = GetHeroSkillPoints(u) < points
      end
    end
  end
end

-- He throws Carrion Swarm at attackers near him, and an Inferno every fourth time.
function kingCast()
  if gameOver or not isAlive(king) then return end
  levelKing()
  local target = nearestAttacker(king, 700.0)
  if not target then return end
  kingCasts = kingCasts + 1
  local spell = kingCasts % 4 == 0 and "inferno" or "carrionswarm"
  if not IssuePointOrder(king, spell, GetUnitX(target), GetUnitY(target)) and spell == "inferno" then
    IssuePointOrder(king, "carrionswarm", GetUnitX(target), GetUnitY(target))
  end
end

function growFort()
  levelKing()
  local living = {}
  for _, part in ipairs(fort) do
    if isAlive(part.unit) then
      living[#living + 1] = part
      growPart(part)
    end
  end
  fort = living
  if wave % 5 == 0 and 8 + wave // 5 <= #FORT_TOWERS then
    addTower(8 + wave // 5)
    say("The enemy king builds another tower.")
  end
  if wave % 3 == 0 and 6 + wave // 3 <= #FORT_GUARDS then addGuard(6 + wave // 3) end
end

-- Tougher types join as rounds go on: two at first, eight by round 30.
WAVE_UNITS = { "ugho", "nska", "ucry", "nfel", "nnws", "nfov", "uabo", "ninf" }

function waveKind(n)
  if n % 10 == 7 then return "fortified" end
  if n % 10 == 0 then return "air" end
  return "normal"
end

function waveTypes(n)
  return math.min(2 + math.floor(n / 5), #WAVE_UNITS)
end

function waveUnitType(n, i)
  local kind = waveKind(n)
  if kind == "fortified" then return "n00F" end
  if kind == "air" then
    if n >= 20 and i % 5 == 0 then return "ufro" end
    return i % 2 == 0 and "nbdr" or "ugar"
  end
  return WAVE_UNITS[(i - 1) % waveTypes(n) + 1]
end

-- The round's units, sorted by type, so every entrance gets a mix.
function byType(n)
  local kinds, count = {}, {}
  for i = 1, waveSize(n) do
    local kind = waveUnitType(n, i)
    if not count[kind] then kinds[#kinds + 1] = kind end
    count[kind] = (count[kind] or 0) + 1
  end
  local list = {}
  for _, kind in ipairs(kinds) do
    for _ = 1, count[kind] do list[#list + 1] = kind end
  end
  return list
end

function waveSize(n)
  return math.min(5 + n, 30)
end

-- Compounds forever. The unit count stops at 30 so the game stays smooth.
function waveHealth(n) return 1.06 ^ (n - 1) end
function waveDamage(n) return 1.04 ^ (n - 1) end

function targetFor(id)
  if not out[id] and isPlaying(id) then return id end
  return nextFoe(id)
end

-- The next player in line who is still standing.
function nextFoe(id)
  for step = 1, SLOTS - 1 do
    local other = (id + step) % SLOTS
    if isPlaying(other) and not out[other] then return other end
  end
end

-- Any building except walls and gates.
function findBuilding(id)
  local g, found = CreateGroup(), nil
  GroupEnumUnitsOfPlayer(g, Player(id), nil)
  local u = FirstOfGroup(g)
  while u and not found do
    if IsUnitType(u, UNIT_TYPE_STRUCTURE) and isAlive(u) and not isWall[GetUnitTypeId(u)] then found = u end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

-- Spreads a group out around a spot, six to a row.
function spread(spot, n)
  return spot[1] + ((n - 1) % 6 - 2.5) * 112.0, spot[2] + (2.5 - math.floor((n - 1) / 6) % 6) * 112.0
end

-- Entrances take turns, so each gets an equal share.
function takeTurn(turns, key, roads)
  turns[key] = (turns[key] or 0) % #roads + 1
  return roads[turns[key]]
end

-- The roads between the fortress and the waypoint that everything passes. In versus that is the middle of the map. In
-- co-op it lies between the middle and the king, with a single road to him (Matt), so that everybody fights on one front.
function kingLanes()
  return mode == "co-op" and FRONT_LANE or KING_LANES
end

-- The roads from that waypoint to the entrances of a base.
function lanesOf(base)
  return mode == "co-op" and base.fronts or base.lanes
end

-- Creeps and armies share their roads, so they meet head on. Everything goes through one waypoint.
function creepRoads(id)
  if not fortRoads[id] then
    fortRoads[id] = {}
    -- One road for every gate of the fortress in use, so versus creeps still leave by both. A base has one entrance (Chubes).
    local lanes = lanesOf(site[id])
    for i = 1, math.max(#lanes, #kingLanes()) do
      local road, lane = {}, lanes[(i - 1) % #lanes + 1]
      for _, spot in ipairs(kingLanes()[(i - 1) % #kingLanes() + 1]) do road[#road + 1] = spot end
      for n = 2, #lane do road[#road + 1] = lane[n] end
      fortRoads[id][i] = road
    end
  end
  return fortRoads[id]
end

-- target is a player number, or "king" for armies in co-op. from is the player whose army it is, nil for creeps.
function addAttacker(u, target, road, from)
  local a = { unit = u, target = target, road = road, step = 1, from = from, x = 0.0, y = 0.0, still = 0, spells = spellsOf(u) }
  attackers[#attackers + 1] = a
  autocast(u)
  march(a)
end

-- Attack along the road to an entrance, and to the player's hall once inside.
function march(a)
  local spot = a.road and a.road[a.step]
  local x, y
  if not spot and a.target == "king" then spot = KING_SPOT end
  if spot then x, y = spot[1], spot[2] else x, y = home(a.goal or a.target) end
  IssuePointOrder(a.unit, "attack", x, y)
end

-- Flyers keep to the roads as well (Chubes). When a base has fallen, they leave it by its road to the middle of the
-- map and take the next player's road from there. The game finds such a way for ground units by itself.
function flyOn(a, id)
  local old = site[a.goal or a.target]
  a.goal, a.road, a.step = id, nil, 1
  if old == site[id] then return end
  local back, lane = lanesOf(old)[1], takeTurn(nextRoad, id, lanesOf(site[id]))
  a.road = {}
  for n = #back, 1, -1 do a.road[#a.road + 1] = back[n] end
  for n = 2, #lane do a.road[#a.road + 1] = lane[n] end
  for n = 2, #back do -- join it at the closest spot
    if distanceTo(a.unit, a.road[n]) < distanceTo(a.unit, a.road[a.step]) then a.step = n end
  end
end

function distanceTo(u, spot)
  local dx, dy = GetUnitX(u) - spot[1], GetUnitY(u) - spot[2]
  return math.sqrt(dx * dx + dy * dy)
end

-- Every second. Moves attackers on to the next part of their road. A closed off entrance would make
-- the game send them around to another one, so those who turn away break the wall instead.
-- Allied armies meet at the rally point and leave together (Matt), once everyone who marched with that round
-- is there or dead, or MEET_WAIT after the first one arrived. Whoever comes later walks on.
function waitsForAllies(a)
  if not a.round then return false end
  local meeting = meetings[a.round]
  if not meeting then
    meeting = { left = MEET_WAIT }
    meetings[a.round] = meeting
  end
  a.met = true
  return not meeting.gone
end

function holdMeetings()
  local coming = {}
  for _, a in ipairs(attackers) do
    if a.round and not a.met and isAlive(a.unit) then coming[a.round] = true end
  end
  for round, meeting in pairs(meetings) do
    meeting.left = meeting.left - 1.0
    if not coming[round] or meeting.left <= 0.0 then meeting.gone = true end
  end
end

function followRoads()
  if gameOver then return end
  holdMeetings()
  for _, a in ipairs(attackers) do
    if a.road and isAlive(a.unit) then
      local last = #a.road
      local away = distanceTo(a.unit, a.road[a.step])
      local close = GetUnitCurrentOrder(a.unit) == 0 and 900.0 or a.step == last and 300.0 or 450.0 -- a crowd can stop short
      if close < 900.0 and IsUnitType(a.unit, UNIT_TYPE_FLYING) then close = 250.0 end -- or they cut corners over trees and cliffs
      local meets = a.round and a.step == a.meet
      if meets then close = 1200.0 end -- a crowd
      if away < close and not (meets and waitsForAllies(a)) then
        a.step = a.step + 1
        if a.step > last then a.road = nil end
        march(a)
      elseif a.step == last and not a.breaking and distanceTo(a.unit, a.road[last - 1]) > 900.0 and away > 1100.0 then
        local wall = not IsUnitType(a.unit, UNIT_TYPE_FLYING) and wallNear(a.road[last - 1][1], a.road[last - 1][2], 2000.0, a.unit)
        if wall then
          a.breaking = true
          IssueTargetOrder(a.unit, "attack", wall)
        end
      end
    end
  end
end

-- Every 5 seconds. Attackers stuck at a wall break it. Idle ones go for whatever still stands.
function pushAttackers()
  if gameOver then return end
  local living = {}
  for _, a in ipairs(attackers) do
    if isAlive(a.unit) then
      living[#living + 1] = a
      local x, y = GetUnitX(a.unit), GetUnitY(a.unit)
      local dx, dy = x - a.x, y - a.y
      a.still = dx * dx + dy * dy < 64.0 * 64.0 and a.still + 1 or 0
      a.x, a.y = x, y
      local idle = GetUnitCurrentOrder(a.unit) == 0
      if idle or a.still >= 3 then
        local wall = not IsUnitType(a.unit, UNIT_TYPE_FLYING) and nearestWall(a.unit)
        local id = a.target ~= "king" and targetFor(a.target)
        if id and id ~= (a.goal or a.target) and IsUnitType(a.unit, UNIT_TYPE_FLYING) then
          flyOn(a, id)
        elseif id and id ~= a.target and not a.goal then
          a.road = nil -- that base has fallen
        end
        local building = idle and id and not a.road and findBuilding(id)
        if wall then
          IssueTargetOrder(a.unit, "attack", wall)
        elseif building then
          IssuePointOrder(a.unit, "attack", GetUnitX(building), GetUnitY(building))
        elseif idle and a.road then
          a.breaking = nil
          march(a)
        elseif idle and a.target == "king" then
          IssuePointOrder(a.unit, "attack", KING_SPOT[1], KING_SPOT[2])
        end
      end
    end
  end
  attackers = living
end

function spawnWave()
  if gameOver then return end
  wave = wave + 1
  pushAttackers()
  local slots, marching = {}, {}
  local most = math.min(100, MAX_WAVE_UNITS // math.max(1, #standing()))
  for _, a in ipairs(attackers) do
    if not a.from then marching[a.target] = (marching[a.target] or 0) + 1 end
  end
  releaseArmies(true)
  for _, id in ipairs(standing()) do
    for _, kind in ipairs(byType(wave)) do
      if (marching[id] or 0) >= most then break end
      marching[id] = (marching[id] or 0) + 1
      -- Creeps come out of the enemy base, at the start of the road to this entrance.
      local road = takeTurn(nextRoad, id, creepRoads(id))
      slots[road[1][1]] = (slots[road[1][1]] or 0) + 1
      local x, y = spread(road[1], slots[road[1][1]])
      local u = CreateUnit(Player(FOE), FourCC(kind), x, y, 270.0)
      strengthen(u, waveHealth(wave), waveDamage(wave))
      bounty[u] = creepBounty(wave)
      addAttacker(u, id, road)
    end
    income[id] = income[id] + WAVE_INCOME
  end
  if king then growFort() end
  say("Round " .. wave .. " is attacking!")
  local coming = waveKind(wave + 1)
  if coming == "air" then
    say("|cffffcc00Next round: flyers.|r Walls will not stop them. Build Arrow or Anti-Air Towers.")
  elseif coming == "fortified" then
    say("|cffffcc00Next round: fortified armor.|r Bring siege or chaos damage.")
  end
end

-- Both modes. Round 1 comes after three and a half minutes, then one every minute, together with the income.
function startRounds()
  local timer = CreateTimer()
  roundDialog = CreateTimerDialog(timer)
  showIncome()
  TimerDialogDisplay(roundDialog, true)
  local function tick()
    spawnWave()
    showIncome()
    if wave == 1 then TimerStart(timer, WAVE_EVERY, true, safe(tick)) end
  end
  TimerStart(timer, FIRST_WAVE, false, safe(tick))
end

function startCoop()
  createKing()
  every(3.0, recallGuards)
  say("Hold out against endless rounds. The units you train march on the enemy king by themselves. Kill him to win. Hire the Grateful Dead at the Kush Palace in the middle of the map, and buy legendary items next door. He grows stronger every round.")
end

-- Gold for kills

function creepBounty(n)
  return 3 + math.floor(n / 3)
end

-- Army units pay a tenth of their price on top.
function armyBounty(n, price)
  return creepBounty(n) + math.floor(price / 10)
end

-- Heroes near a kill get extra experience on top of what the game gives them. As in the normal game,
-- it is split between them, and kills by towers give none.
function addExperience(u, killer, id)
  if GetPlayerId(GetOwningPlayer(killer)) ~= id or IsUnitType(killer, UNIT_TYPE_STRUCTURE) then return end
  local xp, heroes, g = 25, {}, CreateGroup() -- the game's own amount per level
  for level = 2, GetUnitLevel(u) do xp = xp + 5 * level + 5 end
  GroupEnumUnitsInRange(g, GetUnitX(u), GetUnitY(u), 1200.0, nil)
  local hero = FirstOfGroup(g)
  while hero do
    if IsUnitType(hero, UNIT_TYPE_HERO) and GetOwningPlayer(hero) == Player(id) and isAlive(hero) then heroes[#heroes + 1] = hero end
    GroupRemoveUnit(g, hero)
    hero = FirstOfGroup(g)
  end
  DestroyGroup(g)
  local summoned = GetPlayerId(GetOwningPlayer(u)) > FOE
  local extra = (1 + (summoned and SUMMON_XP or CREEP_XP)) * (1 + power(id, "teaching")) - 1 -- the game gives the 1 itself
  for _, h in ipairs(heroes) do
    AddHeroXP(h, math.floor(xp * extra / #heroes + 0.5), true)
  end
end

function onKill()
  local u, killer = GetTriggerUnit(), GetKillingUnit()
  racialDeath(u, killer)
  freeFood(u)
  local gold = bounty[u]
  bounty[u] = nil
  if not gold or not killer or gameOver then return end
  local id = GetPlayerId(GetOwningPlayer(killer))
  if id > FOE then id = id - FOE - 1 end -- kills by an army pay its owner
  if id >= SLOTS or not IsUnitEnemy(u, Player(id)) then return end
  addExperience(u, killer, id)
  gold = gold + math.ceil(gold * power(id, "spoils"))
  local p = Player(id)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) + gold)
  floatText(p, GetUnitX(u), GetUnitY(u), "+" .. gold)
end

function startBounty()
  local died = CreateTrigger()
  for id = 0, FOE + SLOTS do TriggerRegisterPlayerUnitEvent(died, Player(id), EVENT_PLAYER_UNIT_DEATH, nil) end
  TriggerAddAction(died, safe(onKill))
end

-- Race upgrades (Chubes): three per race, in the forge. racial.js has their names, prices and values.
-- They work for units without control, units heroes summon, and everything else that is no hero, worker or building.

NUMB_TIME = 4.0
STRIKES = 4
SWARM_MOST = 0.4
RISEN = "uske"
RISEN_TIME = 40.0

function chance(share) return share > 0 and GetRandomReal(0.0, 1.0) < share end

-- The value of a player's race upgrade, 0 without it.
function power(id, name) return powers[id] and powers[id][name] or 0 end

function updatePowers(id)
  local now, any = {}, false
  for _, u in ipairs(RACIAL) do
    local level = GetPlayerTechCount(Player(id), FourCC(u.id), true)
    if level > 0 then now[u.power], any = u.values[math.min(level, #u.values)], true end
  end
  powers[id] = any and now or nil
  showIncome()
end

-- The upgrades that work for a unit, if any. An army has those of the player who trained it.
function powersOf(u)
  local id = GetPlayerId(GetOwningPlayer(u))
  if id > FOE and id <= FOE + SLOTS then id = id - FOE - 1 end
  if not powers[id] or IsUnitType(u, UNIT_TYPE_HERO) or IsUnitType(u, UNIT_TYPE_STRUCTURE) or menuSwap[GetUnitTypeId(u)] then return nil end
  return powers[id], id
end

function heal(u, amount)
  SetUnitState(u, UNIT_STATE_LIFE, math.min(GetUnitState(u, UNIT_STATE_MAX_LIFE), GetUnitState(u, UNIT_STATE_LIFE) + amount))
end

function flash(model, u)
  DestroyEffect(AddSpecialEffect(model, GetUnitX(u), GetUnitY(u)))
end

-- Living units around a spot, buildings not counted: the enemies of a player, or without one the units that player id
-- and their army own. Armies are allies of each other, also in versus, so they do not hurt one another.
function unitsNear(x, y, range, id, foesOf)
  local found, g = {}, CreateGroup()
  GroupEnumUnitsInRange(g, x, y, range, nil)
  local u = FirstOfGroup(g)
  while u do
    if isAlive(u) and not IsUnitType(u, UNIT_TYPE_STRUCTURE) then
      local owner = GetPlayerId(GetOwningPlayer(u))
      if foesOf then
        if IsUnitEnemy(u, foesOf) and owner <= FOE + SLOTS then found[#found + 1] = u end
      elseif (owner == id or owner == FOE + 1 + id) and not IsUnitType(u, UNIT_TYPE_HERO) then
        found[#found + 1] = u
      end
    end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

-- Damage that ignores armor, credited to a unit.
function hurt(source, target, amount)
  local before = racialDamage
  racialDamage = true
  UnitDamageTarget(source, target, amount, false, false, ATTACK_TYPE_CHAOS, DAMAGE_TYPE_UNIVERSAL, WEAPON_TYPE_WHOKNOWS)
  racialDamage = before
end

function marked(marks, u)
  local mark = marks[u]
  return mark and mark.till > racialClock and mark.value or 0
end

function isNight()
  local hour = GetFloatGameState(GAME_STATE_TIME_OF_DAY)
  return hour < 6.0 or hour >= 18.0
end

-- What the attacker's upgrades make of an attack.
function strike(source, amount, mine, id)
  if mine.brutal and chance(mine.brutal) then amount = amount * 2 end
  if mine.rage and GetUnitState(source, UNIT_STATE_LIFE) < GetUnitState(source, UNIT_STATE_MAX_LIFE) / 2 then amount = amount * (1 + mine.rage) end
  if mine.elune then amount = amount * (1 + mine.elune * (isNight() and 2 or 1)) end
  if mine.frenzy then amount = amount * (1 + mine.frenzy) end
  if mine.swarm then amount = amount * (1 + math.min(SWARM_MOST, mine.swarm * (armySize[id] or 0))) end
  if mine.flow then
    strikes[source] = (strikes[source] or 0) + 1
    if strikes[source] >= STRIKES then
      strikes[source] = nil
      amount = amount * (1 + mine.flow)
    end
  end
  return amount
end

-- What the target's upgrades make of damage.
function defend(target, source, amount, theirs, attack)
  if attack and theirs.dodge and chance(theirs.dodge) then return 0 end
  if attack and theirs.barrier and (barrier[target] or 0) <= racialClock then
    barrier[target] = racialClock + theirs.barrier
    return 0
  end
  if attack and theirs.shield and IsUnitType(source, UNIT_TYPE_RANGED_ATTACKER) then amount = amount * (1 - theirs.shield) end
  local life = GetUnitState(target, UNIT_STATE_LIFE)
  if theirs.brew and life > GetUnitState(target, UNIT_STATE_MAX_LIFE) / 2 then amount = amount * (1 - theirs.brew) end
  if theirs.frenzy then amount = amount * (1 + theirs.frenzy / 3) end
  return amount
end

-- What an attack sets off once its damage is known.
function afterStrike(source, target, amount, mine, id)
  local building = IsUnitType(target, UNIT_TYPE_STRUCTURE)
  if mine.crush then soaked[target] = { till = racialClock + NUMB_TIME, value = mine.crush } end
  if mine.numb then numbed[target] = { till = racialClock + NUMB_TIME, value = mine.numb } end
  if mine.leech and not building and isAlive(source) then
    heal(source, mine.leech * math.min(amount, GetUnitState(target, UNIT_STATE_LIFE)))
  end
  if mine.splash then
    for _, u in ipairs(unitsNear(GetUnitX(target), GetUnitY(target), 200.0, id, GetOwningPlayer(source))) do
      if u ~= target then hurt(source, u, amount * mine.splash) end
    end
  end
  if mine.light and chance(mine.light) then
    flash("Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl", source)
    for _, u in ipairs(unitsNear(GetUnitX(source), GetUnitY(source), 300.0, id, nil)) do heal(u, amount) end
  end
end

-- Runs just before damage counts, after armor.
function onDamage()
  if racialDamage or gameOver or next(powers) == nil then return end
  local source, target, amount = GetEventDamageSource(), BlzGetEventDamageTarget(), GetEventDamage()
  if not source or amount <= 0 or not IsUnitEnemy(target, GetOwningPlayer(source)) then return end
  local attack, old = BlzGetEventIsAttack(), amount
  local mine, id = powersOf(source)
  local theirs = powersOf(target)
  if mine and attack then amount = strike(source, amount, mine, id) end
  amount = amount * (1 + marked(soaked, target)) * (1 - marked(numbed, source))
  if theirs then
    amount = defend(target, source, amount, theirs, attack)
    if theirs.unbroken and not unbroken[target] and amount >= GetUnitState(target, UNIT_STATE_LIFE) - 0.405 then
      unbroken[target] = true
      amount = 0
      SetUnitState(target, UNIT_STATE_LIFE, GetUnitState(target, UNIT_STATE_MAX_LIFE) * theirs.unbroken)
      flash("Abilities\\Spells\\Human\\Resurrect\\ResurrectTarget.mdl", target)
    end
  end
  if amount ~= old then BlzSetEventDamage(amount) end
  if amount <= 0 or not attack then return end
  if mine then afterStrike(source, target, amount, mine, id) end
  if theirs and theirs.thorns and not IsUnitType(source, UNIT_TYPE_RANGED_ATTACKER) and not IsUnitType(source, UNIT_TYPE_STRUCTURE) then
    hurt(target, source, amount * theirs.thorns)
  end
end

-- A skeleton takes the place of a fallen unit and goes on along its road.
function raiseFallen(u, id)
  local entry
  for _, a in ipairs(attackers) do if a.unit == u then entry = a end end
  local owner, x, y, facing = GetOwningPlayer(u), GetUnitX(u), GetUnitY(u), GetUnitFacing(u)
  local life, damage = GetUnitState(u, UNIT_STATE_MAX_LIFE), BlzGetUnitBaseDamage(u, 0)
  after(0.0, function()
    if gameOver then return end
    local risen = CreateUnit(owner, FourCC(RISEN), x, y, facing)
    SetUnitColor(risen, GetPlayerColor(Player(id)))
    SetUnitUseFood(risen, false)
    BlzSetUnitMaxHP(risen, math.max(1, math.floor(life / 2)))
    SetUnitState(risen, UNIT_STATE_LIFE, GetUnitState(risen, UNIT_STATE_MAX_LIFE))
    BlzSetUnitBaseDamage(risen, math.max(1, math.floor(damage / 2)), 0)
    UnitApplyTimedLife(risen, FourCC("BTLF"), RISEN_TIME)
    flash("Abilities\\Spells\\Undead\\RaiseSkeletonWarrior\\RaiseSkeleton.mdl", risen)
    if not entry then return end
    local road
    if entry.road then
      road = {}
      for step = entry.step, #entry.road do road[#road + 1] = entry.road[step] end
      if #road < 2 then road = nil end -- as good as there
    end
    addAttacker(risen, entry.target, road, id)
    attackers[#attackers].risen = true
  end)
end

function racialDeath(u, killer)
  soaked[u], numbed[u], barrier[u], unbroken[u], strikes[u] = nil, nil, nil, nil, nil
  if gameOver then return end
  local slayer = killer and IsUnitEnemy(u, GetOwningPlayer(killer)) and powersOf(killer)
  if slayer and slayer.bloodbath and isAlive(killer) and not IsUnitType(u, UNIT_TYPE_STRUCTURE) then
    heal(killer, slayer.bloodbath * GetUnitState(killer, UNIT_STATE_MAX_LIFE))
  end
  local mine, id = powersOf(u)
  if not mine then return end
  local x, y, life = GetUnitX(u), GetUnitY(u), GetUnitState(u, UNIT_STATE_MAX_LIFE)
  if mine.gift then
    flash("Abilities\\Spells\\NightElf\\Rejuvenation\\RejuvenationTarget.mdl", u)
    for _, friend in ipairs(unitsNear(x, y, 400.0, id, nil)) do heal(friend, life * mine.gift) end
  end
  if mine.refund and meals[u] and meals[u].worth > 0 then
    local p, back = Player(id), math.floor(meals[u].worth * mine.refund + 0.5)
    SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) + back)
    floatText(p, x, y, "+" .. back)
  end
  if GetUnitTypeId(u) ~= FourCC(RISEN) and not IsUnitType(u, UNIT_TYPE_FLYING) and not IsUnitType(u, UNIT_TYPE_MECHANICAL) and chance(mine.legion or 0) then
    raiseFallen(u, id)
  end
  if mine.burst then
    flash("Objects\\Spawnmodels\\Undead\\UndeadLargeDeathExplode\\UndeadLargeDeathExplode.mdl", u)
    for _, foe in ipairs(unitsNear(x, y, 250.0, id, GetOwningPlayer(u))) do hurt(u, foe, life * mine.burst) end
  end
end

-- Every second: how large each army is, and the healing of Field Medics.
function tendArmies()
  if gameOver then return end
  armySize = {}
  for _, a in ipairs(attackers) do if a.from and isAlive(a.unit) then armySize[a.from] = (armySize[a.from] or 0) + 1 end end
  for _, id in ipairs(standing()) do
    local share = power(id, "medics")
    if share > 0 then
      for _, owner in ipairs({ id, FOE + 1 + id }) do
        local g = CreateGroup()
        GroupEnumUnitsOfPlayer(g, Player(owner), nil)
        local u = FirstOfGroup(g)
        while u do
          if isAlive(u) and powersOf(u) and not IsUnitType(u, UNIT_TYPE_MECHANICAL) then heal(u, share * GetUnitState(u, UNIT_STATE_MAX_LIFE)) end
          GroupRemoveUnit(g, u)
          u = FirstOfGroup(g)
        end
        DestroyGroup(g)
      end
    end
  end
end

function startRacial()
  powers, armySize, racialClock, racialDamage = {}, {}, 0.0, false
  soaked, numbed, barrier, unbroken, strikes = {}, {}, {}, {}, {}
  local damaged = CreateTrigger()
  for id = 0, FOE + SLOTS do TriggerRegisterPlayerUnitEvent(damaged, Player(id), EVENT_PLAYER_UNIT_DAMAGED, nil) end
  TriggerAddAction(damaged, safe(onDamage))
  every(0.5, function() racialClock = racialClock + 0.5 end)
  every(1.0, tendArmies)
end

-- Armies. Every unit a player trains, apart from workers and heroes, marches on the enemy by itself.

-- Players who still live in the same base.
function roommates(id)
  local ids = {}
  for _, other in ipairs(standing()) do if site[other] == site[id] then ids[#ids + 1] = other end end
  return ids
end

-- Which entrances a player's units appear at. Every base has a single one now (Chubes), so it is used for everything:
-- a player alone gets every unit twice there, two together one each. With more entrances they would be shared out,
-- as close to each player's own hall as possible.
function spawnEntrances(id)
  local base = site[id]
  local function gap(who, i)
    local hall, road = base.halls[seats[who]], lanesOf(base)[i]
    local dx, dy = hall[1] - road[#road - 1][1], hall[2] - road[#road - 1][2]
    return math.sqrt(dx * dx + dy * dy)
  end
  if #lanesOf(base) == 1 then return #roommates(id) > 1 and { 1 } or { 1, 1 } end
  local mate
  for _, other in ipairs(roommates(id)) do if other ~= id then mate = other end end
  local best, pick
  for i = 1, #lanesOf(base) do
    for j = 1, #lanesOf(base) do
      local cost = gap(id, i) + gap(mate or id, j)
      if i ~= j and (not best or cost < best) then best, pick = cost, { i, j } end
    end
  end
  return mate and { pick[1] } or pick
end

-- From just outside the player's entrance to the enemy: through the rally point to the king's gate in co-op,
-- through the middle of the map to one of the enemy's entrances in versus.
function armyRoad(id, entrance, target)
  local way, road = lanesOf(site[id])[entrance], {}
  for i = #way - 1, 1, -1 do road[#road + 1] = way[i] end
  if target == "king" then
    local lane = kingLanes()[1]
    for i = #lane - 1, 1, -1 do road[#road + 1] = lane[i] end
  else
    local there = takeTurn(armyTurn, id, lanesOf(site[target]))
    for i = 2, #there do road[#road + 1] = there[i] end
  end
  return road
end

-- Spawn marks: a circle and a name wherever units appear. Checked every second, because a player
-- whose ally is out gets the second entrance too.
function markSpawn(spot, text, owner)
  local x, y = spot[1], spot[2]
  local circle = AddSpecialEffect("buildings\\other\\CircleOfPower\\CircleOfPower.mdl", x, y)
  BlzSetSpecialEffectScale(circle, owner == FOE and 2.5 or 1.6)
  BlzSetSpecialEffectColorByPlayer(circle, Player(owner))
  local name = CreateTextTag()
  SetTextTagText(name, text, 0.032)
  SetTextTagPos(name, x - 14.0 * #text, y + 160.0, 60.0)
  if owner == FOE then SetTextTagColor(name, 255, 70, 50, 255) else SetTextTagColor(name, 255, 220, 0, 255) end
  SetTextTagPermanent(name, true)
  SetTextTagVisibility(name, true)
  return { circle = circle, name = name }
end

function updateSpawnMarks()
  local spots, order = {}, {}
  for _, id in ipairs(standing()) do
    local seen = {}
    for _, entrance in ipairs(spawnEntrances(id)) do
      local lane = lanesOf(site[id])[entrance]
      local spot = lane[#lane - 1]
      local place = spot[1] .. "," .. spot[2]
      if not seen[place] then
        seen[place] = true
        if not spots[place] then
          spots[place] = { spot = spot, owner = id, text = GetPlayerName(Player(id)) }
          order[#order + 1] = place
        else -- a base with one entrance, shared by two
          spots[place].text = spots[place].text .. " + " .. GetPlayerName(Player(id))
        end
      end
    end
  end
  for place, mark in pairs(spawnMarks) do
    if not spots[place] or spots[place].text ~= mark.text then
      DestroyEffect(mark.circle)
      DestroyTextTag(mark.name)
      spawnMarks[place] = nil
    end
  end
  for _, place in ipairs(order) do
    local s = spots[place]
    if not spawnMarks[place] then
      spawnMarks[place] = markSpawn(s.spot, s.text .. "'s army", s.owner)
      spawnMarks[place].text = s.text
      PingMinimapForPlayer(Player(s.owner), s.spot[1], s.spot[2], 6.0)
    end
  end
end

-- A small circle at every checkpoint of the roads in use, leaving out ones that nearly overlap.
function markCheckpoints()
  local marked = {}
  for _, id in ipairs(playing()) do
    for _, road in ipairs(creepRoads(id)) do
      for i = 2, #road - 2 do
        local free = true
        for _, spot in ipairs(marked) do
          local dx, dy = spot[1] - road[i][1], spot[2] - road[i][2]
          if dx * dx + dy * dy < 800.0 * 800.0 then free = false end
        end
        if free then
          marked[#marked + 1] = road[i]
          BlzSetSpecialEffectScale(AddSpecialEffect("buildings\\other\\CircleOfPower\\CircleOfPower.mdl", road[i][1], road[i][2]), 1.0)
        end
      end
    end
  end
end

-- Creeps come out below the ramps of the fortress.
function markCreepSpawns()
  for _, lane in ipairs(kingLanes()) do markSpawn(lane[1], "Enemy spawn", FOE) end
  if mode == "co-op" then markSpawn(FRONT_LANE[1][#FRONT_LANE[1]], "Allied armies meet here", playing()[1]) end
end

-- Every titan costs more than the last (Chubes). The altar shows only the stand-in with the next price, one at a
-- time, so that two in a row cannot have the same price. The last price stays.
function priceTitans(id)
  for _, titan in ipairs(TITANS) do
    local sales = TITAN_SALES[titan]
    local next = math.min(titansBought[id] + 1, #sales)
    for n, sale in ipairs(sales) do SetPlayerTechMaxAllowed(Player(id), FourCC(sale), n == next and 1 or 0) end
  end
end

-- Titans start at the level of the round and gain two levels every round they live through.
function raiseTitan(u, titan, level)
  if GetHeroLevel(u) < level then SetHeroLevel(u, math.min(level, 100), false) end
  learnSpells(u, TITAN_KITS[titan])
  growAura(u)
end

function raiseTitans()
  for _, a in ipairs(attackers) do
    if a.titan and isAlive(a.unit) then
      raiseTitan(a.unit, a.titan, GetHeroLevel(a.unit) + 2)
      a.spells = spellsOf(a.unit)
      autocast(a.unit)
    end
  end
end

function onTrained(id)
  local u = GetTrainedUnit()
  local type = GetUnitTypeId(u)
  local price = armyUnits[type]
  if not price or gameOver then return end
  local more = (price * ARMY_INCOME + 99) // 100 -- rounded up
  floatText(Player(id), GetUnitX(u), GetUnitY(u), "+" .. more .. " income")
  local food = GetUnitFoodUsed(u)
  RemoveUnit(u)
  useFood(id, food)
  income[id] = income[id] + more
  showIncome()
  local titan = titanSold[type]
  if titan then
    titansBought[id] = titansBought[id] + 1
    priceTitans(id)
  end
  queued[id][#queued[id] + 1] = { type = titan and FourCC(titan) or type, food = food, price = price, titan = titan }
  if not titan and chance(power(id, "eggs")) then
    queued[id][#queued[id] + 1] = { type = type, food = 0, price = price, free = true }
    floatText(Player(id), GetUnitX(u), GetUnitY(u) + 60.0, "Hatched twice!")
  end
  releaseArmy(id)
  if #queued[id] > 0 and not toldToWait[id] then
    toldToWait[id] = true
    tell(id, "Your army waits and marches together when the next round starts. If enemies enter your base, it comes out at once to defend.")
  end
end

-- Every second. Units and heroes near a town hall of their side, at any tier, get health and mana back.
function restUnits()
  if gameOver then return end
  local halls, resting = {}, {}
  for _, id in ipairs(standing()) do
    for _, owner in ipairs({ id, FOE + 1 + id }) do -- the player and their army
      local g = CreateGroup()
      GroupEnumUnitsOfPlayer(g, Player(owner), nil)
      local u = FirstOfGroup(g)
      while u do
        if isAlive(u) then
          if isHall[GetUnitTypeId(u)] then halls[#halls + 1] = u end
          if not IsUnitType(u, UNIT_TYPE_STRUCTURE) then resting[#resting + 1] = u end
        end
        GroupRemoveUnit(g, u)
        u = FirstOfGroup(g)
      end
      DestroyGroup(g)
    end
  end
  for _, u in ipairs(resting) do
    for _, hall in ipairs(halls) do
      if not IsUnitEnemy(hall, GetOwningPlayer(u)) and distanceTo(u, { GetUnitX(hall), GetUnitY(hall) }) <= REST_RANGE then
        local life, mana = GetUnitState(u, UNIT_STATE_MAX_LIFE), GetUnitState(u, UNIT_STATE_MAX_MANA)
        SetUnitState(u, UNIT_STATE_LIFE, math.min(life, GetUnitState(u, UNIT_STATE_LIFE) + life * REST_RATE))
        SetUnitState(u, UNIT_STATE_MANA, math.min(mana, GetUnitState(u, UNIT_STATE_MANA) + mana * REST_RATE))
        break
      end
    end
  end
end

-- True inside the wall of a base. Bases have all kinds of shapes, so each is a list of rectangles.
function inBase(base, x, y)
  for _, r in ipairs(base.rooms) do
    if x >= r[1] and y >= r[2] and x < r[3] and y < r[4] then return true end
  end
  return false
end

-- An enemy inside the player's base, buildings not counted.
function invader(id)
  local base, found = site[id], nil
  local x, y, w, h = base.middle[1], base.middle[2], base.half[1], base.half[2]
  local g = CreateGroup()
  GroupEnumUnitsInRange(g, x, y, math.sqrt(w * w + h * h), nil)
  local u = FirstOfGroup(g)
  while u do
    if not found and isAlive(u) and IsUnitEnemy(u, Player(id)) and not IsUnitType(u, UNIT_TYPE_STRUCTURE)
      and inBase(base, GetUnitX(u), GetUnitY(u)) then found = u end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

-- In front of the player's town hall, or of another building once that has fallen.
function musterSpot(id)
  local x, y = home(id)
  local g, best, bestDistance = CreateGroup(), nil, 0.0
  GroupEnumUnitsOfPlayer(g, Player(id), nil)
  local u = FirstOfGroup(g)
  while u do
    if IsUnitType(u, UNIT_TYPE_STRUCTURE) and isAlive(u) and not isWall[GetUnitTypeId(u)] then
      local away = distanceTo(u, { x, y })
      if not best or away < bestDistance then best, bestDistance = u, away end
    end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  if best then x, y = GetUnitX(best), GetUnitY(best) end
  return { x, y - 336.0 }
end

-- Trained units wait and march together with the next round, unless an enemy is inside the base (Chubes).
function releaseArmy(id, newRound)
  if gameOver or #queued[id] == 0 then return end
  local enemy = invader(id)
  if not newRound and not enemy then return end
  local target = mode == "co-op" and "king" or nextFoe(id)
  if not target then return end
  local room = math.min(80, MAX_ARMY_UNITS // math.max(1, #standing()))
  for _, a in ipairs(attackers) do if a.from == id and not a.risen and isAlive(a.unit) then room = room - 1 end end
  if enemy then room = room + math.min(40, MAX_DEFENDERS // math.max(1, #standing())) end -- an army far away does not keep defenders in
  local entrances = spawnEntrances(id)
  -- With enemies in the base, units appear at the town hall and fight them before they march (Chubes).
  local muster = enemy and musterSpot(id)
  local placed = 0
  while #queued[id] > 0 and room >= #entrances do
    local order = table.remove(queued[id], 1)
    -- Units come out at every entrance, a titan at one of them in turn.
    local ways = order.titan and { entrances[titansBought[id] % #entrances + 1] } or entrances
    local type, meal = order.type, { id = id, food = order.food, left = #ways, worth = (order.free or order.titan) and 0 or order.price / #ways }
    for _, entrance in ipairs(ways) do
      local road = armyRoad(id, entrance, target)
      local from = muster or road[1]
      if enemy then table.insert(road, 1, { GetUnitX(enemy), GetUnitY(enemy) }) end
      -- Outside they line up in rows. Allies who share a base get a half of the square each (Chubes: teams appear together).
      local x, y = from[1], from[2]
      if not muster then
        placed = placed + 1
        x, y = spread(from, placed)
        if #roommates(id) > 1 then
          local gate = lanesOf(site[id])[entrance]
          local dx, dy = gate[#gate][1] - from[1], gate[#gate][2] - from[2] -- toward the entrance
          local side = roommates(id)[1] == id and 420.0 or -420.0
          if math.abs(dx) > math.abs(dy) then y = y + side else x = x + side end
        end
      end
      local u = CreateUnit(Player(FOE + 1 + id), type, x, y, 270.0)
      SetUnitColor(u, GetPlayerColor(Player(id)))
      SetUnitUseFood(u, false) -- not from the army's own slot
      meals[u] = meal
      bounty[u] = armyBounty(wave, order.price)
      if order.titan then raiseTitan(u, order.titan, math.max(1, wave)) end
      addAttacker(u, target, road, id)
      attackers[#attackers].titan = order.titan
      if target == "king" then
        attackers[#attackers].meet = #lanesOf(site[id])[entrance] - 1 + (enemy and 1 or 0)
        attackers[#attackers].round = not enemy and wave or nil -- defenders do not hold up the others
      end
      room = room - 1
    end
  end
end

function releaseArmies(newRound)
  if newRound then raiseTitans() end
  for _, id in ipairs(standing()) do
    releaseArmy(id, newRound)
    if newRound and #queued[id] > 0 then tell(id, "Your army is at its limit. " .. #queued[id] .. " trainings wait for a later round.") end
  end
end

-- Nobody controls armies and creeps, so they use their spells by themselves (Matt). Spells the game can
-- repeat are switched to automatic. Units without the spell ignore the order.
AUTOCASTS = { "healon", "slowon", "innerfireon", "bloodluston", "curseon", "raisedeadon", "faeriefireon", "autodispelon", "frostarmoron",
  "webon", "spellstealon", "parasiteon", "unstableconcoctionon", "replenishlifeon", "replenishmanaon", "phaseshifton",
  "blackarrowon", "poisonarrows", "coldarrows" }

-- The script casts the rest. at: foe, friend, hurt (a wounded friend), self (no target), spot (the ground at
-- a foe), ward (the ground at the caster, for wounded friends). wait: seconds before the same unit gets it again.
SPELLS = {
  { id = "Aply", order = "polymorph", at = "foe", wait = 30, nonhero = true },
  { id = "Aps2", order = "possession", at = "foe", wait = 10, nonhero = true },
  { id = "Acyc", order = "cyclone", at = "foe", wait = 20 }, { id = "Acny", order = "cyclone", at = "foe", wait = 20 },
  { id = "Acri", order = "cripple", at = "foe", wait = 30 }, { id = "ACcr", order = "cripple", at = "foe", wait = 30 },
  { id = "Aens", order = "ensnare", at = "foe", wait = 14 }, { id = "ANen", order = "ensnare", at = "foe", wait = 14 },
  { id = "ACen", order = "ensnare", at = "foe", wait = 14 },
  { id = "Apg2", order = "purge", at = "foe", wait = 15 }, { id = "Alsh", order = "lightningshield", at = "foe", wait = 20 },
  { id = "Amls", order = "magicleash", at = "foe", wait = 30 }, { id = "Adev", order = "devour", at = "foe", wait = 20, nonhero = true },
  { id = "Aam2", order = "antimagicshell", at = "friend", wait = 60 }, { id = "Aspl", order = "spiritlink", at = "friend", wait = 60 },
  { id = "Auhf", order = "unholyfrenzy", at = "friend", wait = 45 }, { id = "ACuf", order = "unholyfrenzy", at = "friend", wait = 45 },
  { id = "Arej", order = "rejuvination", at = "hurt", wait = 12 },
  { id = "Ahwd", order = "healingward", at = "ward", wait = 25 }, { id = "Asta", order = "stasistrap", at = "spot", wait = 15 },
  { id = "ACcv", order = "carrionswarm", at = "spot", wait = 0 },
  -- Elite units (elites.js). Mana and cooldown decide how often.
  { id = "ACfn", order = "frostnova", at = "foe", wait = 3 }, { id = "ACcl", order = "chainlightning", at = "foe", wait = 3 },
  { id = "ACss", order = "shadowstrike", at = "foe", wait = 15 }, { id = "ACsh", order = "shockwave", at = "spot", wait = 0 },
  { id = "ACca", order = "carrionswarm", at = "spot", wait = 0 }, { id = "ACbc", order = "breathoffire", at = "spot", wait = 0 },
  { id = "ACtc", order = "creepthunderclap", at = "self", wait = 0, near = 250.0 },
  { id = "Aroa", order = "roar", at = "self", wait = 40 }, { id = "Absk", order = "berserk", at = "self", wait = 12 },
  { id = "Atau", order = "taunt", at = "self", wait = 15 }, { id = "ANta", order = "taunt", at = "self", wait = 15 },
  { id = "ANth", order = "Thornyshield", at = "self", wait = 30 }, { id = "ACim", order = "immolation", at = "self", wait = 60 },
}
CAST_EVERY = 2.0

function autocast(u)
  for _, order in ipairs(AUTOCASTS) do IssueImmediateOrder(u, order) end
end

function spellsOf(u)
  local known = {}
  for _, spell in ipairs(SPELLS) do
    if GetUnitAbilityLevel(u, FourCC(spell.id)) > 0 then known[#known + 1] = spell end
  end
  return #known > 0 and known or nil
end

-- Living foes and friends within reach of a caster. Buildings and units immune to magic are left out.
function around(u, range)
  local foes, friends, g = {}, {}, CreateGroup()
  local p = GetOwningPlayer(u)
  GroupEnumUnitsInRange(g, GetUnitX(u), GetUnitY(u), range, nil)
  local other = FirstOfGroup(g)
  while other do
    if isAlive(other) and not IsUnitType(other, UNIT_TYPE_STRUCTURE) and not IsUnitType(other, UNIT_TYPE_MAGIC_IMMUNE) then
      if IsUnitEnemy(other, p) then
        if IsUnitVisible(other, p) then foes[#foes + 1] = other end
      elseif GetOwningPlayer(other) == p then
        friends[#friends + 1] = other
      end
    end
    GroupRemoveUnit(g, other)
    other = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return foes, friends
end

function isHurt(u) return GetUnitState(u, UNIT_STATE_LIFE) < GetUnitState(u, UNIT_STATE_MAX_LIFE) * 0.7 end

-- True when the game took the order. It refuses without mana, during a cooldown, before the research is
-- done, and for targets the spell cannot hit.
function tryCast(u, spell, foes, friends)
  local function on(target, give)
    local key = spell.order
    local seen = spelled[target] or {}
    if (seen[key] or 0) > castClock or not give() then return false end
    seen[key] = castClock + spell.wait
    spelled[target] = seen
    return true
  end
  if spell.near and #around(u, spell.near) == 0 then return false end -- short reach
  if spell.at == "self" then return on(u, function() return IssueImmediateOrder(u, spell.order) end) end
  if spell.at == "spot" then
    return on(u, function() return IssuePointOrder(u, spell.order, GetUnitX(foes[1]), GetUnitY(foes[1])) end)
  end
  for _, target in ipairs(spell.at == "foe" and foes or friends) do
    if spell.at == "ward" then
      if isHurt(target) then return on(u, function() return IssuePointOrder(u, spell.order, GetUnitX(u), GetUnitY(u)) end) end
    elseif not (spell.nonhero and IsUnitType(target, UNIT_TYPE_HERO)) and (spell.at ~= "hurt" or isHurt(target)) then
      if on(target, function() return IssueTargetOrder(u, spell.order, target) end) then return true end
    end
  end
  return false
end

-- One spell per caster at a time, only with enemies near. Afterwards the unit marches on.
function castSpells()
  if gameOver then return end
  castClock = castClock + CAST_EVERY
  if castClock % 60.0 == 0 then -- forget units that are gone
    for u in pairs(spelled) do if not isAlive(u) then spelled[u] = nil end end
  end
  for _, a in ipairs(attackers) do
    if a.spells and isAlive(a.unit) then
      if a.casting and GetUnitCurrentOrder(a.unit) == 0 then march(a) end
      a.casting = nil
      local foes, friends = around(a.unit, 700.0)
      if #foes > 0 then
        for _, spell in ipairs(a.spells) do
          if tryCast(a.unit, spell, foes, friends) then a.casting = true break end
        end
      end
    end
  end
end

-- Food. An army belongs to another slot, so the script counts its food for the player who trained it (Matt).
-- Two units from one training share its food, which comes back when both are dead.
function useFood(id, amount)
  local p = Player(id)
  local used = GetPlayerState(p, PLAYER_STATE_RESOURCE_FOOD_USED)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_FOOD_USED, used + amount)
  if amount ~= 0 and GetPlayerState(p, PLAYER_STATE_RESOURCE_FOOD_USED) == used then -- the game refused, so take room away instead
    SetPlayerState(p, PLAYER_STATE_RESOURCE_FOOD_CAP, GetPlayerState(p, PLAYER_STATE_RESOURCE_FOOD_CAP) - amount)
  end
end

function freeFood(u)
  local meal = meals[u]
  if not meal then return end
  meals[u] = nil
  meal.left = meal.left - 1
  if meal.left == 0 then useFood(meal.id, -meal.food) end
end

-- Armies belong to an empty slot, so nobody can order them around. That slot gets its player's research.
function shareResearch(id)
  local tech = GetResearched()
  after(0.1, function()
    SetPlayerTechResearched(Player(FOE + 1 + id), tech, GetPlayerTechCount(Player(id), tech, true))
    updatePowers(id)
  end)
end

function startArmies()
  armyUnits, armyTurn = {}, {}
  for type, price in pairs(UNIT_GOLD) do armyUnits[FourCC(type)] = price end
  for _, r in ipairs(RACES) do armyUnits[FourCC(r.worker)] = nil end
  for _, hero in ipairs(ALL_HEROES) do armyUnits[FourCC(hero)] = nil end
  for _, titan in ipairs(TITANS) do
    for _, sale in ipairs(TITAN_SALES[titan]) do titanSold[FourCC(sale)] = titan end
  end
  for _, spell in ipairs(TITAN_SPELLS) do SPELLS[#SPELLS + 1] = spell end
  for _, id in ipairs(playing()) do
    local trained, researched = CreateTrigger(), CreateTrigger()
    TriggerRegisterPlayerUnitEvent(trained, Player(id), EVENT_PLAYER_UNIT_TRAIN_FINISH, nil)
    TriggerAddAction(trained, safe(function()
      if GetUnitTypeId(GetTrainedUnit()) == FourCC(RANDOM_HERO) then return drawHero(id) end
      watchHero(GetTrainedUnit())
      onTrained(id)
    end))
    TriggerRegisterPlayerUnitEvent(researched, Player(id), EVENT_PLAYER_UNIT_RESEARCH_FINISH, nil)
    TriggerAddAction(researched, safe(function() shareResearch(id) end))
  end
  every(1.0, function() releaseArmies(false) end)
  spawnMarks = {}
  updateSpawnMarks()
  every(1.0, updateSpawnMarks)
  markCreepSpawns()
  markCheckpoints()
  SetBlight(Player(FOE), KING_SPOT[1], KING_SPOT[2], 3600.0, true)
  decorateFort()
  decorateMap()
  CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("n0LS"), CENTER[1], CENTER[2], 270.0)
  CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("n0LI"), CENTER[1] - 832.0, CENTER[2], 270.0)
  CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("n0RC"), CENTER[1] + 832.0, CENTER[2], 270.0)
  startPalace()
  startBears()
end

-- 1v1

function startVersus()
  say("Destroy every enemy building to win. The last player standing wins. Creeps attack everyone every minute. The units you train march on the next player in line and raise your income. Hire the Grateful Dead at the Kush Palace in the middle of the map, and buy legendary items next door.")
end

-- Choosing mode, race and base

function ask(id, title, options, onPick)
  local dialog, done = DialogCreate(), false
  local function pick(choice, idle)
    if done then return end
    done = true
    if not isPlaying(id) then return end -- left with this dialog open
    DialogDisplay(Player(id), dialog, false)
    onPick(choice, idle)
  end
  DialogSetMessage(dialog, title)
  for i, option in ipairs(options) do
    local clicked = CreateTrigger()
    TriggerRegisterDialogButtonEvent(clicked, DialogAddButton(dialog, option.name, option.key and string.byte(option.key) or 0))
    TriggerAddAction(clicked, safe(function() pick(i) end))
  end
  DialogDisplay(Player(id), dialog, true)
  after(PICK_TIME, function() pick(1, true) end)
end

function beginMatch()
  if started or #playing() == 0 then return end
  for _, id in ipairs(playing()) do
    if not race[id] or not site[id] then return end
  end
  started = true
  hideBases()
  local function relate(a, b, state)
    SetPlayerAllianceStateBJ(Player(a), Player(b), state)
    SetPlayerAllianceStateBJ(Player(b), Player(a), state)
  end
  local friends, foes = bj_ALLIANCE_ALLIED_VISION, bj_ALLIANCE_UNALLIED
  local together = mode == "co-op"
  for id = 0, SLOTS - 1 do
    local army = FOE + 1 + id
    relate(id, FOE, foes)
    relate(army, FOE, together and foes or bj_ALLIANCE_ALLIED)
    for other = 0, SLOTS - 1 do
      relate(id, FOE + 1 + other, (together or other == id) and friends or foes)
      if other > id then
        relate(id, other, together and friends or foes)
        relate(army, FOE + 1 + other, bj_ALLIANCE_ALLIED)
      end
    end
    income[id] = BASE_INCOME
    queued[id] = {}
    SetPlayerState(Player(id), PLAYER_STATE_FOOD_CAP_CEILING, 100000)
  end
  startBuildings()
  startArmies()
  startBounty()
  startRacial()
  MeleeStartingHeroLimit()
  for _, id in ipairs(playing()) do
    for _, hero in ipairs(CUSTOM_HEROES) do SetPlayerTechMaxAllowed(Player(id), FourCC(hero), 1) end
    titansBought[id] = 0
    priceTitans(id)
  end
  SetFloatGameState(GAME_STATE_TIME_OF_DAY, 8.0)
  for _, id in ipairs(playing()) do createBase(id) end
  fillMines()
  every(30.0, fillMines)
  if mode == "co-op" then startCoop() else startVersus() end
  startRounds()
  startScores()
  every(INCOME_EVERY, payIncome)
  every(5.0, pushAttackers)
  every(1.0, followRoads)
  every(CAST_EVERY, castSpells)
  every(1.0, checkBases)
  isHall = {}
  for _, r in ipairs(RACES) do isHall[FourCC(r.hall)] = true end
  for _, tier in ipairs(TIER_HALLS) do for _, hall in ipairs(tier) do isHall[FourCC(hall)] = true end end
  every(1.0, restUnits)
end

function chooseRaces()
  showBases()
  for _, id in ipairs(playing()) do
    local options = {}
    for i, r in ipairs(RACES) do options[i] = r end
    options[#options + 1] = { name = "Random", key = "R" }
    ask(id, "Choose your race", options, function(choice)
      if choice > #RACES then
        choice = GetRandomInt(1, #RACES)
        tell(id, "Your random race: |cffffcc00" .. RACES[choice].name .. "|r.")
      end
      race[id] = choice
      chooseSite(id, 1)
    end)
  end
end

-- While bases are being picked, the whole map is visible and every base has its name above it.
-- Who has already taken a base.
function peopleIn(base)
  local ids = {}
  for id = 0, SLOTS - 1 do if site[id] == base then ids[#ids + 1] = id end end
  return ids
end

-- In co-op a base has room for two. In versus every base holds one player.
function seatsLeft(base)
  return (mode == "co-op" and #base.halls or 1) - #peopleIn(base)
end

-- The only place that gives out bases. The game runs clicks and timers one by one, in the same order on
-- every computer, so checking and taking in one go means two players can never get the same hall.
function takeSite(id, base)
  if started or site[id] or not isPlaying(id) or seatsLeft(base) < 1 then return false end
  local others = peopleIn(base)
  seats[id] = others[1] and seats[others[1]] == 1 and 2 or 1
  site[id] = base
  local text = GetPlayerName(Player(id)) .. " starts at " .. base.name
  if others[1] then text = text .. " with " .. GetPlayerName(Player(others[1])) end
  for _, other in ipairs(playing()) do
    if mode == "co-op" then tell(other, text .. ".") end
  end
  beginMatch()
  return true
end

-- Players who do not choose get a base of their own.
function takeEmptySite(id)
  for _, base in ipairs(BASES) do
    if #peopleIn(base) == 0 then return takeSite(id, base) end
  end
end

-- A random empty base, or together: a place beside a teammate. Those who asked for company come first, and
-- nobody is put with a player who chose to be random on their own. With no one to join, the next one joins here.
function takeRandomSite(id, together)
  local empty, waiting, alone = {}, {}, {}
  for _, base in ipairs(BASES) do
    local people = peopleIn(base)
    if #people == 0 then
      empty[#empty + 1] = base
    elseif seatsLeft(base) > 0 and company[people[1]] ~= "alone" then
      local list = company[people[1]] == "together" and waiting or alone
      list[#list + 1] = base
    end
  end
  local from = empty
  if together and #waiting > 0 then from = waiting elseif together and #alone > 0 then from = alone end
  local base = from[GetRandomInt(1, #from)]
  company[id] = together and "together" or "alone"
  preview(id, base)
  return takeSite(id, base)
end

function middleOf(base)
  local a, b = base.halls[1], base.halls[#base.halls]
  return (a[1] + b[1]) / 2, (a[2] + b[2]) / 2
end

function showBases()
  createPicture()
  for _, id in ipairs(playing()) do
    fog[#fog + 1] = CreateFogModifierRect(Player(id), FOG_OF_WAR_VISIBLE, bj_mapInitialPlayableArea, true, false)
    FogModifierStart(fog[#fog])
  end
  for i, base in ipairs(BASES) do
    do
      local x, y = middleOf(base)
      local sign = CreateTextTag()
      SetTextTagText(sign, i .. ". " .. base.name, 0.04)
      SetTextTagPos(sign, x - 300.0, y + 500.0, 150.0)
      SetTextTagColor(sign, 255, 220, 0, 255)
      SetTextTagPermanent(sign, true)
      SetTextTagVisibility(sign, true)
      signs[#signs + 1] = sign
    end
  end
end

-- The picture of the map, left of the menu, with the number of every base. Each player sees it while picking.
PICTURE = { left = 0.005, top = 0.52, size = 0.235 }

function onPicture(base)
  local x, y = middleOf(base)
  return PICTURE.left + (x / MAP_SIZE + 0.5) * PICTURE.size, PICTURE.top - (0.5 - y / MAP_SIZE) * PICTURE.size
end

function createPicture()
  local root = BlzGetOriginFrame(ORIGIN_FRAME_GAME_UI, 0)
  picture = BlzCreateFrameByType("BACKDROP", "MapPicture", root, "", 0)
  BlzFrameSetSize(picture, PICTURE.size, PICTURE.size)
  BlzFrameSetAbsPoint(picture, FRAMEPOINT_TOPLEFT, PICTURE.left, PICTURE.top)
  BlzFrameSetTexture(picture, "war3mapImported\\overview.blp", 0, true)
  spotlight = BlzCreateFrameByType("BACKDROP", "MapSpotlight", picture, "", 0)
  BlzFrameSetSize(spotlight, 0.022, 0.018)
  BlzFrameSetTexture(spotlight, "ReplaceableTextures\\TeamColor\\TeamColor00.blp", 0, true)
  BlzFrameSetVisible(spotlight, false)
  for i, base in ipairs(BASES) do
    local x, y = onPicture(base)
    local number = BlzCreateFrameByType("TEXT", "MapNumber", picture, "", i)
    BlzFrameSetSize(number, 0.03, 0.016)
    BlzFrameSetAbsPoint(number, FRAMEPOINT_CENTER, x, y)
    BlzFrameSetTextAlignment(number, TEXT_JUSTIFY_MIDDLE, TEXT_JUSTIFY_CENTER)
    BlzFrameSetText(number, "|cffffee66" .. i .. "|r")
    BlzFrameSetEnable(number, false) -- clicks go through it
  end
  BlzFrameSetVisible(picture, false)
end

-- Only changes what this player sees. base is the one to point out, if any.
function showPicture(id, base)
  if GetLocalPlayer() ~= Player(id) then return end
  BlzFrameSetVisible(picture, true)
  BlzFrameSetVisible(spotlight, base ~= nil)
  if base then
    local x, y = onPicture(base)
    BlzFrameSetAbsPoint(spotlight, FRAMEPOINT_CENTER, x, y)
  end
end

function clearMarkers(id)
  for _, marker in ipairs(markers[id] or {}) do DestroyEffect(marker) end
  markers[id] = {}
end

function hideBases()
  if picture then BlzFrameSetVisible(picture, false) end
  for _, f in ipairs(fog) do DestroyFogModifier(f) end
  for _, sign in ipairs(signs) do DestroyTextTag(sign) end
  for id = 0, SLOTS - 1 do clearMarkers(id) end
  fog, signs = {}, {}
end

function whereIs(base)
  local x, y = middleOf(base)
  local ns = y > CELL * 0.55 and "north" or y < -CELL * 0.55 and "south" or ""
  local ew = x > CELL * 0.55 and "east" or x < -CELL * 0.55 and "west" or ""
  if ns == "" and ew == "" then return "center" end
  return ns .. (ns ~= "" and ew ~= "" and "-" or "") .. ew
end

LEVELS = { "easy, narrow entrance", "medium, wider entrance", "hard, wide entrance" }

-- Flies the camera to a base and marks where halls (circles) and gold mines will stand.
function preview(id, base)
  local x, y = middleOf(base)
  clearMarkers(id)
  showPicture(id, base)
  for _, viewer in ipairs({ id }) do
    local p = Player(viewer)
    SetCameraFieldForPlayer(p, CAMERA_FIELD_TARGET_DISTANCE, math.min(6000.0, math.max(4000.0, math.max(base.half[1], base.half[2]) * 1.4)), 0.5)
    PanCameraToTimedForPlayer(p, x, y, 0.5)
    PingMinimapForPlayer(p, x, y, LOOK_TIME + 2.0)
    tell(viewer, "|cffffcc00" .. base.name .. "|r: " .. whereIs(base) .. " of the map, " .. base.region .. ", "
      .. LEVELS[base.level] .. ".")
    local function mark(spot, model)
      -- Only the viewer's game loads the model, so an opponent cannot see it.
      local path = GetLocalPlayer() == p and model or ""
      markers[id][#markers[id] + 1] = AddSpecialEffect(path, spot[1], spot[2])
    end
    for i = 1, mode == "co-op" and #base.halls or 1 do
      local hall = base.halls[i]
      mark(hall, "buildings\\other\\CircleOfPower\\CircleOfPower.mdl")
      mark(base.mines[i][1], "buildings\\other\\GoldMine\\GoldMine.mdl")
    end
  end
end

-- Every base is on offer in both modes, six per page, because more buttons may not fit on screen.
function chooseSite(id, page)
  showPicture(id)
  local options, pages = {}, math.ceil(#BASES / 6)
  for i = page * 6 - 5, math.min(page * 6, #BASES) do
    local base = BASES[i]
    if seatsLeft(base) > 0 then
      local ally = peopleIn(base)[1]
      local with = ally and ", join " .. GetPlayerName(Player(ally)) or ""
      options[#options + 1] = { name = base.name .. " (" .. i .. ", " .. whereIs(base) .. (base.big and ", big" or "") .. with .. ")", base = base }
    end
  end
  options[#options + 1] = { name = "Random", key = "R", random = "alone" }
  if mode == "co-op" and #playing() > 1 then options[#options + 1] = { name = "Random, build together", key = "T", random = "together" } end
  options[#options + 1] = { name = "More bases (" .. page .. " of " .. pages .. ")" }
  ask(id, "Choose a base to look at", options, function(choice, idle)
    if idle then return takeEmptySite(id) end
    local base, random = options[choice].base, options[choice].random
    if random then return takeRandomSite(id, random == "together") end
    if not base then return chooseSite(id, page % pages + 1) end
    if seatsLeft(base) < 1 then return siteFull(id, page, base) end
    preview(id, base)
    after(LOOK_TIME, function() confirmSite(id, page, base) end)
  end)
end

-- Someone else can fill a base while a player looks at it.
function siteFull(id, page, base)
  tell(id, base.name .. " was just taken. Pick another.")
  chooseSite(id, page)
end

function confirmSite(id, page, base)
  if not isPlaying(id) then return end
  if seatsLeft(base) < 1 then return siteFull(id, page, base) end
  ask(id, "Start at " .. base.name .. "?", { { name = "Take this base", key = "T" }, { name = "Look at another", key = "L" } }, function(choice, idle)
    if choice == 2 then
      chooseSite(id, page)
    elseif not takeSite(id, base) then
      if idle then takeEmptySite(id) else siteFull(id, page, base) end
    end
  end)
end

function chooseMode()
  local ids = playing()
  if #ids == 0 then return end
  chooser = ids[1]
  local modes = { { name = "Co-op against waves", key = "C", mode = "co-op" } }
  if #ids >= 2 then modes[2] = { name = #ids == 2 and "1v1" or "Versus, last one standing", key = "V", mode = "versus" } end
  if #ids >= 2 then say(GetPlayerName(Player(ids[1])) .. " is choosing the mode.") end
  ask(ids[1], "Choose a mode", modes, function(choice)
    mode = modes[choice].mode
    chooseRaces()
  end)
end

function watchLeavers()
  for id = 0, SLOTS - 1 do
    local left = CreateTrigger()
    TriggerRegisterPlayerEvent(left, Player(id), EVENT_PLAYER_LEAVE)
    TriggerAddAction(left, safe(function()
      say(GetPlayerName(Player(id)) .. " left the game.")
      if started then return knockOut(id) end
      site[id], seats[id], company[id] = nil, nil, nil -- free the place in the base
      clearMarkers(id)
      if mode then beginMatch() elseif id == chooser then chooseMode() end
    end))
  end
end

function main()
  SetCameraBounds(
    VIEW.left + GetCameraMargin(CAMERA_MARGIN_LEFT), VIEW.bottom + GetCameraMargin(CAMERA_MARGIN_BOTTOM),
    VIEW.right - GetCameraMargin(CAMERA_MARGIN_RIGHT), VIEW.top - GetCameraMargin(CAMERA_MARGIN_TOP),
    VIEW.left + GetCameraMargin(CAMERA_MARGIN_LEFT), VIEW.top - GetCameraMargin(CAMERA_MARGIN_TOP),
    VIEW.right - GetCameraMargin(CAMERA_MARGIN_RIGHT), VIEW.bottom + GetCameraMargin(CAMERA_MARGIN_BOTTOM))
  SetDayNightModels(
    "Environment\\DNC\\DNCLordaeron\\DNCLordaeronTerrain\\DNCLordaeronTerrain.mdl",
    "Environment\\DNC\\DNCLordaeron\\DNCLordaeronUnit\\DNCLordaeronUnit.mdl")
  NewSoundEnvironment("Default")
  SetAmbientDaySound("LordaeronSummerDay")
  SetAmbientNightSound("LordaeronSummerNight")
  SetMapMusic("Music", true, 0)
  InitBlizzard()
  safe(createForests)()
  safe(startSnow)()
  safe(watchLeavers)()
  after(1.0, chooseMode)
end

START_BASES = { [0] = 1, [1] = 4, [2] = 2, [3] = 10, [4] = 11, [5] = 6, [6] = 7, [7] = 12 }

function config()
  SetMapName("Endless Gold")
  SetMapDescription("Unlimited gold mines. Send armies at each other, or hold out together against endless waves and kill the enemy king.")
  SetPlayers(SLOTS + 1)
  SetTeams(2)
  SetGamePlacement(MAP_PLACEMENT_TEAMS_TOGETHER)
  for id = 0, FOE do
    local p = Player(id)
    local spot = START_BASES[id] and BASES[START_BASES[id]].halls[1] or KING_SPOT
    DefineStartLocation(id, spot[1], spot[2])
    SetPlayerStartLocation(p, id)
    ForcePlayerStartLocation(p, id)
    SetPlayerColor(p, ConvertPlayerColor(id))
    SetPlayerRacePreference(p, id == FOE and RACE_PREF_UNDEAD or RACE_PREF_HUMAN)
    SetPlayerRaceSelectable(p, false)
    SetPlayerController(p, id == FOE and MAP_CONTROL_COMPUTER or MAP_CONTROL_USER)
    SetPlayerTeam(p, id == FOE and 1 or 0)
  end
end
