-- Endless Gold. Players 0 to 7 are people, or computer players in Free for all. Player 8 owns the creeps and the enemy king.
-- Players 9 to 16 are empty slots that own the armies of players 0 to 7.
-- UNIT_GOLD and the unit lists come from objects.js. BASES, TREES, CENTER and KING_SPOT come from layout.js.

SLOTS = 8 -- slots for people
FOE = 8 -- owns the creeps and the enemy king
FIRST_WAVE = 210.0
WAVE_EVERY = 60.0
START_GOLD = 2500
START_LUMBER = 500
PICK_TIME = 60.0
CREEP_XP = 0.65 -- extra hero experience on top of the normal amount: 1.5 times, and 10% more (Matt)
SUMMON_XP = 1.2 -- twice, and 10% more
MAX_ARMY_UNITS = 240 -- marching at once, shared by everyone still playing, at most 80 each
CROWDED = 0.5 -- above this part of the limit, waiting units join into fewer, stronger ones
ALWAYS_ROOM = 10 -- units that still come out every round above that, until the limit
MAX_DEFENDERS = 160 -- more on top of that while enemies are in a base, shared the same way, at most 40 each
TREE_LIFE = 1000000.0
MAX_WAVE_UNITS = 200 -- shared by everyone still playing, at most 100 each
BASE_INCOME = 100
INCOME_EVERY = 60.0
GOLD_INCOME = 90 -- percent of the income paid in gold (Matt)
LUMBER_INCOME = 30 -- and percent paid in lumber (Matt)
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
mines = {}
wave = 0
attackers = {}
chooser = nil -- who picks the mode
nextRoad = {} -- which entrance each player's last attacker was sent to
fortRoads = {} -- the creeps' roads from the fortress to each player
spawnMarks = {} -- circles and names where armies appear
armyTurn = {} -- which enemy entrance each army's last unit was sent to
armyUnits = {} -- price of every unit that marches on its own, by type
toldToWait = {} -- players who know that their army waits for the next round
titanSold = {} -- the titan behind each stand-in that altars sell
titansBought = {} -- how many titans each player has bought
titansOpen = {} -- whether each player can buy a titan now
titanOut = {} -- whether each player has a titan, waiting or marching
titanRest = {} -- seconds until each player can buy one again
TITAN_REST = 120 -- after a titan dies
queued = {} -- units each player has trained that still wait for the next round or for room
bounty = {} -- gold for killing a unit
meals = {} -- the food an army unit holds: a list, one for each training in it
packed = {} -- how many normal units one unit stands for, when that is more than one
trainingHero = {} -- altars that train a hero now, by player
spelled, castClock = {}, 0.0 -- when a unit may get the same spell again
king = nil
kingCasts = 0
fury = 0 -- how often the enemy king's base was provoked
provoked = {}
fortTowers = {} -- by their place in FORT_TOWERS
guards = {}
fort = {} -- the king, his towers and his guards
gates = {}
isWall = {} -- unit types that are walls or gates
isGate = {}
started = false
gameOver = false
roundDialog = nil
scoreboard = nil
scoreRows = {} -- the player on each row of the scoreboard
menuOpening = {}
isTower = {} -- towers that attack
farmGold, farmsFree = {}, false -- the price of a farm upgrade by type, and whether the game forgets to charge it
menuSwap = {} -- the twin of each worker, which has the other build menu
watched = {} -- every hero a player summoned
followers = {} -- units that players' heroes called, by unit: whose they are, the hero, and the spells the script casts
following = {} -- the same units in the order they came. Looping over followers itself could differ between computers and split the game
commanding = false -- true while the script gives followers orders, so that it can tell them from a player's
lateAgility = {} -- by hero: the extra agility it already got
isHall = {}
powers = {} -- what each player's race upgrades do now, by name
racialClock = 0.0
armySize = {} -- living army units of each player
soaked, numbed, barrier, strikes = {}, {}, {}, {} -- what race upgrades did to a unit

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

function home(id)
  local spot = site[id].halls[1]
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

-- A computer player (Chubes): bots[id] is what it remembers. It may sit in a slot nobody took.
bots = {}

function isPlaying(id)
  return bots[id] ~= nil or isPerson(id)
end

function isPerson(id)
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

function people()
  local ids = {}
  for id = 0, SLOTS - 1 do
    if isPerson(id) then ids[#ids + 1] = id end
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
  for _, id in ipairs(people()) do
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
  local left, person = standing(), false
  for _, other in ipairs(left) do person = person or not bots[other] end
  if not person then -- computer players do not play on by themselves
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
  forest[#forest + 1] = { tree = tree, x = x, y = y }
end

forest = {} -- every tree and where it stands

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
  local spot = site[id].mines[1][1]
  mines[#mines + 1] = CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("ngol"), spot[1], spot[2], 270.0)
  if bots[id] then bots[id].mine = mines[#mines] end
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
-- Living enemies of p around a spot, buildings not counted.
function foesAround(p, x, y, range)
  local found, g = {}, CreateGroup()
  GroupEnumUnitsInRange(g, x, y, range, nil)
  local u = FirstOfGroup(g)
  while u do
    if isAlive(u) and IsUnitEnemy(u, p) and not IsUnitType(u, UNIT_TYPE_STRUCTURE) then found[#found + 1] = u end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

-- Geddy Lee's four spells (Matt). The numbers come from GEDDY in kits.js.
YYZ = "-.---.----.." -- Morse code: -.-- -.-- --..
CYGNUS_SECONDS, CYGNUS_PULL, CYGNUS_CORE = 6, 40.0, 90.0 -- the pull is per quarter second

function onGeddy()
  local id, u = GetSpellAbilityId(), GetTriggerUnit()
  local p = GetOwningPlayer(u)
  local function levelOf(spell) return math.max(1, GetUnitAbilityLevel(u, FourCC(spell.id))) end
  local function hurt(foe, amount)
    if isAlive(foe) then UnitDamageTarget(u, foe, amount, false, true, ATTACK_TYPE_NORMAL, DAMAGE_TYPE_MAGIC, WEAPON_TYPE_WHOKNOWS) end
  end
  local function flash(model, x, y, scale)
    local e = AddSpecialEffect(model, x, y)
    BlzSetSpecialEffectScale(e, scale)
    DestroyEffect(e)
  end

  if id == FourCC(GEDDY.limelight.id) then
    local spell, n, x, y = GEDDY.limelight, levelOf(GEDDY.limelight), GetSpellTargetX(), GetSpellTargetY()
    flash("Abilities\\Spells\\Human\\Resurrect\\ResurrectTarget.mdl", x, y, 2.5)
    for i = 1, 6 do
      local angle = i / 3.0 * math.pi
      flash("Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl", x + math.cos(angle) * spell.area[n] * 0.6, y + math.sin(angle) * spell.area[n] * 0.6, 1.5)
    end
    for _, foe in ipairs(foesAround(p, x, y, spell.area[n])) do hurt(foe, spell.damage[n]) end

  elseif id == FourCC(GEDDY.yyz.id) then
    local spell, n, at = GEDDY.yyz, levelOf(GEDDY.yyz), 0.0
    floatText(p, GetUnitX(u), GetUnitY(u), "-.--  -.--  --..")
    for i = 1, #YYZ do
      local dash = YYZ:sub(i, i) == "-"
      at = at + (dash and 0.5 or 0.25)
      after(at, function()
        if not isAlive(u) then return end
        local foes = foesAround(p, GetUnitX(u), GetUnitY(u), spell.area[n])
        if #foes == 0 then return end
        local foe = foes[GetRandomInt(1, #foes)]
        flash("Abilities\\Spells\\Other\\Monsoon\\MonsoonBoltTarget.mdl", GetUnitX(foe), GetUnitY(foe), dash and 1.3 or 0.8)
        hurt(foe, spell.damage[n] * (dash and 2.0 or 1.0))
      end)
    end

  elseif id == FourCC(GEDDY.sawyer.id) then
    local spell, foe = GEDDY.sawyer, GetSpellTargetUnit()
    if not foe then return end
    local weak = GetWidgetLife(foe) < GetUnitState(foe, UNIT_STATE_MAX_LIFE) * 0.5
    flash("Abilities\\Spells\\Human\\Thunderclap\\ThunderClapCaster.mdl", GetUnitX(foe), GetUnitY(foe), weak and 1.0 or 0.7)
    hurt(foe, spell.damage[levelOf(spell)] * (weak and 1.5 or 1.0))

  elseif id == FourCC(GEDDY.cygnus.id) then
    local spell, n, x, y = GEDDY.cygnus, levelOf(GEDDY.cygnus), GetSpellTargetX(), GetSpellTargetY()
    local range = spell.area[n]
    local hole = AddSpecialEffect("Abilities\\Spells\\Undead\\DarkSummoning\\DarkSummonTarget.mdl", x, y)
    BlzSetSpecialEffectScale(hole, 2.5)
    BlzSetSpecialEffectColor(hole, 90, 50, 160)
    for tick = 1, CYGNUS_SECONDS * 4 do
      after(tick * 0.25, function()
        for _, foe in ipairs(foesAround(p, x, y, range)) do
          -- SetUnitPosition keeps them off walls and trees, but they forget their orders. pushAttackers sends them on.
          local dx, dy = x - GetUnitX(foe), y - GetUnitY(foe)
          local away = math.sqrt(dx * dx + dy * dy)
          if away > CYGNUS_CORE and not IsUnitType(foe, UNIT_TYPE_HERO) then
            SetUnitPosition(foe, GetUnitX(foe) + dx / away * CYGNUS_PULL, GetUnitY(foe) + dy / away * CYGNUS_PULL)
          end
          if tick % 4 == 0 then hurt(foe, spell.damage[n]) end
        end
      end)
    end
    after(CYGNUS_SECONDS + 0.1, function()
      DestroyEffect(hole)
      flash("Abilities\\Spells\\Human\\Thunderclap\\ThunderClapCaster.mdl", x, y, 2.5)
      for _, foe in ipairs(foesAround(p, x, y, range)) do hurt(foe, spell.blast[n]) end
    end)
  end
end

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

-- What the spells of James Bond and the Big Fella share.
function spellDamage(u, foe, amount)
  if isAlive(foe) then UnitDamageTarget(u, foe, amount, false, true, ATTACK_TYPE_NORMAL, DAMAGE_TYPE_MAGIC, WEAPON_TYPE_WHOKNOWS) end
end
function boom(model, x, y, scale)
  local e = AddSpecialEffect(model, x, y)
  BlzSetSpecialEffectScale(e, scale)
  DestroyEffect(e)
end
-- Pauses like a stun does: orders are kept. Stuns count, so two at once end one after the other.
function stun(foe, spell)
  if not isAlive(foe) then return end
  BlzPauseUnitEx(foe, true)
  local star = AddSpecialEffectTarget("Abilities\\Spells\\Human\\Thunderclap\\ThunderclapTarget.mdl", foe, "overhead")
  after(IsUnitType(foe, UNIT_TYPE_HERO) and spell.heroStun or spell.stun, function()
    BlzPauseUnitEx(foe, false)
    DestroyEffect(star)
  end)
end
function slam(u, spell, n, x, y)
  boom("Abilities\\Spells\\Orc\\WarStomp\\WarStompCaster.mdl", x, y, spell.area[n] / 300.0)
  for _, foe in ipairs(foesAround(GetOwningPlayer(u), x, y, spell.area[n])) do
    spellDamage(u, foe, spell.damage[n])
    stun(foe, spell)
  end
end

-- James Bond's four spells (Matt). The numbers come from BOND in kits.js.
goldeneye, coldOne = {}, {} -- unit: until when, and how strong
function onBond()
  local id, u = GetSpellAbilityId(), GetTriggerUnit()
  local function levelOf(spell) return math.max(1, GetUnitAbilityLevel(u, FourCC(spell.id))) end
  if id == FourCC(BOND.licence.id) then
    local spell, foe = BOND.licence, GetSpellTargetUnit()
    if not foe then return end
    boom("Abilities\\Weapons\\Rifle\\RifleImpact.mdl", GetUnitX(foe), GetUnitY(foe), 2.5)
    spellDamage(u, foe, spell.damage[levelOf(spell)])
    if not isAlive(foe) then
      floatText(GetOwningPlayer(u), GetUnitX(u), GetUnitY(u), "Licence renewed")
      after(0.1, function() BlzEndUnitAbilityCooldown(u, FourCC(spell.id)) end) -- the cooldown starts right after this event
    end

  elseif id == FourCC(BOND.martini.id) then
    local spell, n, x, y = BOND.martini, levelOf(BOND.martini), GetSpellTargetX(), GetSpellTargetY()
    boom("Abilities\\Spells\\Other\\AcidBomb\\BottleImpact.mdl", x, y, 3.0)
    boom("Abilities\\Spells\\Human\\FlakCannons\\FlakTarget.mdl", x, y, 3.0)
    for _, foe in ipairs(foesAround(GetOwningPlayer(u), x, y, spell.area[n])) do
      spellDamage(u, foe, spell.damage[n])
      stun(foe, spell)
    end

  elseif id == FourCC(BOND.goldeneye.id) then
    local spell, n = BOND.goldeneye, levelOf(BOND.goldeneye)
    local mine = { share = spell.damage[n] / 100.0, area = spell.area[n] }
    local glow = AddSpecialEffectTarget("Abilities\\Spells\\Items\\AIhe\\AIheTarget.mdl", u, "origin")
    goldeneye[u] = mine
    after(spell.seconds, function()
      DestroyEffect(glow)
      if goldeneye[u] == mine then goldeneye[u] = nil end
    end)

  elseif id == FourCC(BOND.skyfall.id) then
    local spell, n, x, y, p = BOND.skyfall, levelOf(BOND.skyfall), GetSpellTargetX(), GetSpellTargetY(), GetOwningPlayer(u)
    for wave = 1, spell.waves do
      after(wave * 0.5, function()
        for i = 1, 4 do
          local angle, far = (i / 2.0 + wave / 7.0) * math.pi, spell.area[n] * (0.25 + 0.6 * (wave * i % 3) / 2.0)
          boom("Objects\\Spawnmodels\\Other\\NeutralBuildingExplosion\\NeutralBuildingExplosion.mdl", x + math.cos(angle) * far, y + math.sin(angle) * far, 0.8)
        end
        for _, foe in ipairs(foesAround(p, x, y, spell.area[n])) do spellDamage(u, foe, spell.damage[n]) end
      end)
    end
  end
end

-- The Big Fella's beers and body slams (Matt). The numbers come from FELLA in kits.js.
LEAP_STEPS = 12 -- of 0.05 seconds
function onFella()
  local id, u = GetSpellAbilityId(), GetTriggerUnit()
  local function levelOf(spell) return math.max(1, GetUnitAbilityLevel(u, FourCC(spell.id))) end
  if id == FourCC(FELLA.bodyslam.id) then
    local spell, n, x, y = FELLA.bodyslam, levelOf(FELLA.bodyslam), GetSpellTargetX(), GetSpellTargetY()
    local fromX, fromY = GetUnitX(u), GetUnitY(u)
    UnitAddAbility(u, FourCC("Amrf")) -- lets a unit on foot leave the ground
    UnitRemoveAbility(u, FourCC("Amrf"))
    after(0.05, function() -- the spell has to be over first
      if not isAlive(u) then return end
      BlzPauseUnitEx(u, true)
      SetUnitFlyHeight(u, 320.0, 1100.0)
      for step = 1, LEAP_STEPS do
        after(step * 0.05, function()
          local part = step / LEAP_STEPS
          if isAlive(u) then
            if step == LEAP_STEPS // 2 then SetUnitFlyHeight(u, 0.0, 1100.0) end
            if step < LEAP_STEPS then
              SetUnitX(u, fromX + (x - fromX) * part)
              SetUnitY(u, fromY + (y - fromY) * part)
              return
            end
            SetUnitPosition(u, x, y) -- finds room when somebody stands there
          end
          if step == LEAP_STEPS then
            BlzPauseUnitEx(u, false)
            SetUnitFlyHeight(u, 0.0, 0.0)
            if isAlive(u) then slam(u, spell, n, GetUnitX(u), GetUnitY(u)) end
          end
        end)
      end
    end)

  elseif id == FourCC(FELLA.coldone.id) then
    local spell, n = FELLA.coldone, levelOf(FELLA.coldone)
    local mine = { more = spell.damage[n] / 100.0 }
    DestroyEffect(AddSpecialEffectTarget("Abilities\\Spells\\Items\\AIhe\\AIheTarget.mdl", u, "origin"))
    SetUnitState(u, UNIT_STATE_LIFE, math.min(GetUnitState(u, UNIT_STATE_MAX_LIFE), GetWidgetLife(u) + spell.heal[n]))
    coldOne[u] = mine
    after(spell.seconds, function() if coldOne[u] == mine then coldOne[u] = nil end end)

  elseif id == FourCC(FELLA.lastcall.id) then
    local spell, n = FELLA.lastcall, levelOf(FELLA.lastcall)
    floatText(GetOwningPlayer(u), GetUnitX(u), GetUnitY(u), "LAST CALL!")
    for flop = 1, spell.waves do
      after(flop * 1.0, function()
        if isAlive(u) then slam(u, spell, n, GetUnitX(u), GetUnitY(u)) end
      end)
    end
  end
end

-- Goldeneye: a shot goes on into everyone around its target.
function shootThrough(source, target, amount)
  local mine = goldeneye[source]
  local bonus = rockerDamage(source) -- it comes on top of spell damage again
  for _, foe in ipairs(foesAround(GetOwningPlayer(source), GetUnitX(target), GetUnitY(target), mine.area)) do
    if foe ~= target then UnitDamageTarget(source, foe, amount * mine.share / bonus, false, true, ATTACK_TYPE_NORMAL, DAMAGE_TYPE_MAGIC, WEAPON_TYPE_WHOKNOWS) end
  end
end

-- Holy Light on an undead enemy also hurts the undead around it (Chubes). The game hurts the target itself.
function onHolyLight()
  if GetSpellAbilityId() ~= FourCC("AHhb") then return end
  local u, target = GetTriggerUnit(), GetSpellTargetUnit()
  if not target or not IsUnitEnemy(target, GetOwningPlayer(u)) then return end
  local hit, g = {}, CreateGroup()
  GroupEnumUnitsInRange(g, GetUnitX(target), GetUnitY(target), HOLY_LIGHT.range, nil)
  local other = FirstOfGroup(g)
  while other do
    if other ~= target and isAlive(other) and IsUnitType(other, UNIT_TYPE_UNDEAD) and not IsUnitType(other, UNIT_TYPE_STRUCTURE)
      and IsUnitEnemy(other, GetOwningPlayer(u)) then hit[#hit + 1] = other end
    GroupRemoveUnit(g, other)
    other = FirstOfGroup(g)
  end
  DestroyGroup(g)
  local amount = HOLY_LIGHT.damage * math.max(1, GetUnitAbilityLevel(u, FourCC("AHhb")))
  for _, enemy in ipairs(hit) do
    DestroyEffect(AddSpecialEffectTarget("Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl", enemy, "origin"))
    UnitDamageTarget(u, enemy, amount, false, true, ATTACK_TYPE_NORMAL, DAMAGE_TYPE_MAGIC, WEAPON_TYPE_WHOKNOWS)
  end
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

-- Only the player's own heroes count. Titans, summons and stand-ins never do (Chubes), so this does not ask the game.
function ownedHeroes(id)
  local n = 0
  for _, u in ipairs(watched) do
    if GetUnitTypeId(u) ~= 0 and GetPlayerId(GetOwningPlayer(u)) == id then n = n + 1 end
  end
  for altar in pairs(trainingHero[id] or {}) do -- only counts, so the order does not matter
    if isAlive(altar) then n = n + 1 end
  end
  return n
end

function limitHeroes(id)
  local isHero = false
  for _, hero in ipairs(ALL_HEROES) do
    if GetTrainedUnitType() == FourCC(hero) then isHero = true end
  end
  if not isHero then return end
  trainingHero[id] = trainingHero[id] or {}
  trainingHero[id][GetTriggerUnit()] = true
  local heroes = ownedHeroes(id)
  if heroes <= heroLimit(id) then return end
  cancelHero(id, heroes > 3 and "You already have three heroes." or "Your next hero needs a tier " .. heroes .. " town hall.")
end

-- A Random Hero turns into a hero this player does not have yet, wearing Boots of Speed (Matt). Once per player: then it leaves
-- the altar (Chubes). The limit of one from the start hides it while it is in training, and canceling brings it back.
function drawHero(id)
  local p, stand = Player(id), GetTrainedUnit()
  local x, y, facing = GetUnitX(stand), GetUnitY(stand), GetUnitFacing(stand)
  RemoveUnit(stand)
  SetPlayerTechMaxAllowed(p, FourCC(RANDOM_HERO), 0)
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
    local id = GetPlayerId(p)
    local heroes = ownedHeroes(id) + 1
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
function startSummons()
  followers, following, commanding = {}, {}, false
  local summoned, n = CreateTrigger(), 0
  for _, id in ipairs(playing()) do TriggerRegisterPlayerUnitEvent(summoned, Player(id), EVENT_PLAYER_UNIT_SUMMON, nil) end
  TriggerAddAction(summoned, safe(function()
    local u = GetSummonedUnit()
    follow(u, GetSummoningUnit())
    if GetUnitTypeId(u) ~= FourCC("n0DB") then return end
    n = n % #BEAR_COLORS + 1
    local c = BEAR_COLORS[n]
    SetUnitVertexColor(u, c[1], c[2], c[3], 255)
  end))
  local ordered = CreateTrigger()
  for _, id in ipairs(playing()) do
    for _, event in ipairs({ EVENT_PLAYER_UNIT_ISSUED_ORDER, EVENT_PLAYER_UNIT_ISSUED_POINT_ORDER, EVENT_PLAYER_UNIT_ISSUED_TARGET_ORDER }) do
      TriggerRegisterPlayerUnitEvent(ordered, Player(id), event, nil)
    end
  end
  TriggerAddAction(ordered, safe(function()
    local u = GetTriggerUnit()
    local f = followers[u]
    if commanding or not f or f.correcting then return end
    f.correcting = true
    after(0.0, function() -- the player's order only starts after this event
      f.correcting = nil
      if isAlive(u) then callBack(u, f) end
    end)
  end))
  every(1.0, leadFollowers)
end

-- Nobody controls what heroes summon (Chubes). It stays with its hero and fights by itself, and an order from the player is
-- replaced at once. It still belongs to the player: in versus the armies' slots are allied with the creeps and each other.
-- Buildings stay as they are, and locusts already have a mind of their own.
FOLLOW_NEAR, FOLLOW_FAR = 600.0, 1500.0

function follow(u, hero)
  if IsUnitType(u, UNIT_TYPE_STRUCTURE) or GetUnitAbilityLevel(u, FourCC("Aloc")) > 0 then return end
  if not followers[u] then following[#following + 1] = u end
  followers[u] = { id = GetPlayerId(GetOwningPlayer(u)), hero = hero, spells = spellsOf(u) }
  command(function() autocast(u) end)
end

function command(fn)
  local before = commanding
  commanding = true
  local ok, problem = pcall(fn)
  commanding = before
  if not ok then error(problem, 0) end
end

-- The hero that called it, or else the closest living one of the same player.
function leaderOf(u, f)
  if f.hero and isAlive(f.hero) and IsUnitType(f.hero, UNIT_TYPE_HERO) then return f.hero end
  local best, away
  for _, hero in ipairs(watched) do
    if isAlive(hero) and GetPlayerId(GetOwningPlayer(hero)) == f.id then
      local d = distanceTo(u, { GetUnitX(hero), GetUnitY(hero) })
      if not best or d < away then best, away = hero, d end
    end
  end
  return best
end

-- To its hero, attacking whatever is on the way. Without a living hero it fights where it stands.
function callBack(u, f, order)
  local hero = leaderOf(u, f) or u
  command(function()
    local x, y = GetUnitX(hero), GetUnitY(hero)
    if not IssuePointOrder(u, order or "attack", x, y) then IssuePointOrder(u, "move", x, y) end -- owls cannot attack
  end)
end

function leadFollowers()
  if gameOver then return end
  local living = {}
  for _, u in ipairs(following) do
    local f = followers[u]
    if not isAlive(u) then
      followers[u] = nil
    else
      living[#living + 1] = u
      local hero = leaderOf(u, f)
      local away = hero and distanceTo(u, { GetUnitX(hero), GetUnitY(hero) }) or 0.0
      if away > FOLLOW_FAR then
        callBack(u, f, "move") -- the hero left the fight
      elseif away > FOLLOW_NEAR then
        if #around(u, 700.0) == 0 then callBack(u, f) end
      elseif hero and GetUnitCurrentOrder(u) == 0 and GetUnitCurrentOrder(hero) ~= 0 then
        callBack(u, f)
      end
    end
  end
  following = living
end

function watchHero(u)
  if IsUnitType(u, UNIT_TYPE_HERO) then watched[#watched + 1] = u end
end

function teachHeroes()
  for _, u in ipairs(watched) do
    growAura(u)
    growLate(u)
  end
end

-- José's agility grows rapidly after level 50 (Matt), on top of his normal growth.
function growLate(u)
  for hero, late in pairs(LATE_AGILITY) do
    if GetUnitTypeId(u) == FourCC(hero) then
      local due, got = math.max(0, GetHeroLevel(u) - late.after) * late.each, lateAgility[u] or 0
      if due > got then
        SetHeroAgi(u, GetHeroAgi(u, false) + due - got, true)
        lateAgility[u] = due
      end
    end
  end
end

-- The range half of James Bond's aura: research for his player and for the army that fights for that player (Matt).
function shareSights(id, rank)
  for _, p in ipairs({ Player(id), Player(FOE + 1 + id) }) do
    if GetPlayerTechCount(p, FourCC(BOND_RANGE), true) < rank then SetPlayerTechResearched(p, FourCC(BOND_RANGE), rank) end
  end
end

-- An aura nobody learned gains a rank every ten hero levels, the last at level 50 (Matt).
function growAura(u)
  local rank = math.min(AURA_RANKS, 1 + math.floor(GetHeroLevel(u) / 10))
  for _, aura in ipairs(GROWING_AURAS) do
    local now = GetUnitAbilityLevel(u, FourCC(aura))
    if now > 0 and now ~= rank then SetUnitAbilityLevel(u, FourCC(aura), rank) end
    if now > 0 and aura == BOND_AURA then shareSights(GetPlayerId(GetOwningPlayer(u)), rank) end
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
      onHolyLight()
      onGeddy()
      onBond()
      onFella()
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
    local stopped = CreateTrigger()
    TriggerRegisterPlayerUnitEvent(stopped, Player(id), EVENT_PLAYER_UNIT_TRAIN_CANCEL, nil)
    TriggerAddAction(stopped, safe(function() if trainingHero[id] then trainingHero[id][GetTriggerUnit()] = nil end end))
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

-- What a player's income pays in gold and in lumber, rounded down.
function goldIncome(id) return income[id] * GOLD_INCOME // 100 end
function lumberIncome(id) return income[id] * LUMBER_INCOME // 100 end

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

-- Each race's attack and defense research.
SCORE_RESEARCH = {
  Human = { "Rhme", "Rhar" }, Orc = { "Rome", "Roar" }, ["Night Elf"] = { "Resm", "Rema" }, Undead = { "Rume", "Ruar" },
  ["Blood Orc"] = { "R0BW", "R0BA" }, Naga = { "R0NW", "R0NA" }, Murloc = { "R0MW", "R0MA" }, Draenei = { "R0DW", "R0DA" }, Pandaren = { "R0PW", "R0PA" },
}
SCORE_COLUMNS = { { "Player", 0.09 }, { "Gold", 0.04 }, { "Lumber", 0.045 }, { "Food", 0.055 }, { "Attack", 0.05 }, { "Defense", 0.055 }, { "Agility", 0.05 }, { "Heroes", 0.08 } }
SCORE_COLORS = { { 255, 3, 3 }, { 60, 110, 255 }, { 28, 230, 185 }, { 150, 70, 200 }, { 255, 252, 1 }, { 254, 138, 14 }, { 32, 192, 0 }, { 229, 91, 176 } } -- of players 1 to 8

function scoreCell(row, column, text, color)
  local item = MultiboardGetItem(scoreboard, row, column)
  MultiboardSetItemValue(item, text)
  if color then MultiboardSetItemValueColor(item, color[1], color[2], color[3], 255) end
  MultiboardReleaseItem(item)
end

function researchLevel(id, tech) return "" .. GetPlayerTechCount(Player(id), FourCC(tech), true) end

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
      values = { "-", "-", "-", "-", "-", "-", "out" }
    else
      local p, techs = Player(id), SCORE_RESEARCH[RACES[race[id]].name]
      values = {
        "+" .. goldIncome(id), "+" .. lumberIncome(id),
        GetPlayerState(p, PLAYER_STATE_RESOURCE_FOOD_USED) .. "/" .. GetPlayerState(p, PLAYER_STATE_RESOURCE_FOOD_CAP),
        researchLevel(id, techs[1]), researchLevel(id, techs[2]), researchLevel(id, "R0US"), heroLevels(id),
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

FORT_SCALE = 23.0 / 21.0 -- the spots below were measured in a fortress of 21 tiles, and layout.js makes it 23
-- The fortress. Spots are counted from the king, in the middle of the keep. Eight towers stand from the
-- start: two at each gatehouse, three on the keep, and one on the terrace between the gates. Then one more every five rounds.
FORT_TOWERS = {
  { 256.0, -2496.0 }, { 1280.0, -2496.0 }, { -2496.0, 256.0 }, { -2496.0, 1280.0 },
  { -704.0, -704.0 }, { 704.0, -704.0 }, { -704.0, 704.0 }, { -1664.0, -1664.0 },
  { -448.0, -1856.0 }, { -1856.0, -448.0 }, { 1664.0, -1664.0 }, { -1664.0, 1664.0 },
  { 1856.0, 0.0 }, { 0.0, 1856.0 }, { 1664.0, 1664.0 }, { 1856.0, 896.0 },
}
-- Six anti-air towers from the start (Chubes): two beside the king, four around the terrace.
FORT_AIR_TOWERS = {
  { 704.0, 0.0 }, { 0.0, 704.0 }, { -1152.0, -1856.0 }, { -1856.0, -1152.0 }, { 1856.0, -640.0 }, { -640.0, 1856.0 },
}
FORT_REACH = 3350.0 -- enemies this close to the king, along x and y, are in his base: walls, gates and the ramps outside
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

-- Only for looks (decorations.js): bears dance around the Kush Palace, a stealie stands behind it and a giant shroom beside that.
function decorateMap()
  AddSpecialEffect("war3mapImported\\eg-stealie.mdx", CENTER[1], CENTER[2] + 832.0)
  AddSpecialEffect("war3mapImported\\eg-bears.mdx", CENTER[1], CENTER[2])
  AddSpecialEffect("war3mapImported\\eg-shroom.mdx", CENTER[1] - 736.0, CENTER[2] + 704.0)
end

-- Remembers a unit's own health and damage, so it can grow from them every round.
function addToFort(type, x, y, gold)
  local u = CreateUnit(Player(FOE), FourCC(type), x, y, 270.0)
  local part = { unit = u, strength = IsUnitType(u, UNIT_TYPE_HERO) and GetHeroStr(u, false) or nil, health = BlzGetUnitMaxHP(u) * math.max(1.0, #playing() / 2.0), damage = BlzGetUnitBaseDamage(u, 0) }
  fort[#fort + 1] = part
  bounty[u] = gold
  growPart(part)
  BlzSetUnitArmor(u, BlzGetUnitArmor(u) + FURY_ARMOR * fury)
  return u
end

function addGuard(n)
  local type, x, y = FORT_GUARDS[n][1], KING_SPOT[1] + FORT_GUARDS[n][2] * FORT_SCALE, KING_SPOT[2] + FORT_GUARDS[n][3] * FORT_SCALE
  local u = addToFort(type, x, y, 20)
  guards[#guards + 1] = { unit = u, x = x, y = y }
  IssueImmediateOrder(u, "webon")
end

function addTower(n)
  fortTowers[n] = addToFort("n0CT", KING_SPOT[1] + FORT_TOWERS[n][1] * FORT_SCALE, KING_SPOT[2] + FORT_TOWERS[n][2] * FORT_SCALE, 60)
end

function createKing()
  local x, y = KING_SPOT[1], KING_SPOT[2]
  king = addToFort("U00K", x, y, nil)
  guards = { { unit = king, x = x, y = y } }
  levelKing()
  every(5.0, kingCast)
  citadel = addToFort("n0CK", x + 512.0, y + 512.0, 150)
  for n = 1, 8 do addTower(n) end
  for _, spot in ipairs(FORT_AIR_TOWERS) do addToFort("n0CA", x + spot[1] * FORT_SCALE, y + spot[2] * FORT_SCALE, 60) end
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

-- The fortress is a hornet's nest (Chubes): every loss that hurts makes everything in it stronger for good, and sends
-- a big wave at once. Five things do, once each: two towers down at the gates, on the terrace or on the keep, the Black
-- Citadel destroyed, and the king at half health.
FURY_HEALTH, FURY_DAMAGE, FURY_ARMOR, FURY_LEVELS = 1.25, 1.2, 3.0, 5
FURY_CREEPS = 1.1 -- health and damage of all later creeps
SWARM_UNITS, SWARM_HEALTH, SWARM_DAMAGE = 120, 1.5, 1.25 -- units shared by everyone, on top of MAX_WAVE_UNITS
TOWER_TIERS = {
  { name = "The gate towers have fallen!", 1, 2, 3, 4 },
  { name = "The terrace towers have fallen!", 8, 9, 10, 11, 12, 13, 14, 15, 16 },
  { name = "The towers of the keep have fallen!", 5, 6, 7 },
}

function watchFort()
  if gameOver or not isAlive(king) then return end
  for i, tier in ipairs(TOWER_TIERS) do
    local built, lost = 0, 0
    for _, n in ipairs(tier) do
      if fortTowers[n] then
        built = built + 1
        if not isAlive(fortTowers[n]) then lost = lost + 1 end
      end
    end
    if lost >= math.min(2, built) then provoke(i, tier.name) end
  end
  if not isAlive(citadel) then provoke("citadel", "The Black Citadel has fallen!") end
  if GetUnitState(king, UNIT_STATE_LIFE) < GetUnitState(king, UNIT_STATE_MAX_LIFE) / 2 then provoke("king", "The enemy king is wounded!") end
end

function provoke(cause, news)
  if provoked[cause] then return end
  provoked[cause] = true
  fury = fury + 1
  levelKing()
  for _, part in ipairs(fort) do
    if isAlive(part.unit) then
      growPart(part)
      BlzSetUnitArmor(part.unit, BlzGetUnitArmor(part.unit) + FURY_ARMOR)
    end
  end
  say("|cffff4040" .. news .. " The enemy grows stronger for good, and a swarm is coming!|r")
  sendSwarm()
end

-- Half again as many as a normal round and tougher, out of the fortress along the roads of the creeps.
function sendSwarm()
  local slots, n = { enemy = fortInvader() }, math.max(1, wave)
  local size = math.min(waveSize(n) * 3 // 2, SWARM_UNITS // math.max(1, #standing()))
  for _, id in ipairs(standing()) do
    for i = 1, size do sendCreep(id, WAVE_UNITS[(i - 1) % waveTypes(n) + 1], slots, SWARM_HEALTH, SWARM_DAMAGE) end
  end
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
  BlzSetUnitMaxHP(u, math.floor(math.min(part.health * 1.05 ^ wave * FURY_HEALTH ^ fury + levels, 1000000000.0)))
  gained = BlzGetUnitMaxHP(u) - gained
  SetUnitState(u, UNIT_STATE_LIFE, GetUnitState(u, UNIT_STATE_LIFE) + gained)
  if part.damage > 0 then
    BlzSetUnitBaseDamage(u, math.floor(math.min(part.damage * 1.03 ^ wave * FURY_DAMAGE ^ fury, 1000000000.0)), 0)
  end
end

-- The king is a hero: at least level 1 plus the round and what fury adds, more if he earns it by killing.
function levelKing()
  if not isAlive(king) then return end
  local level = math.min(1 + wave + FURY_LEVELS * fury, 100)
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
  return math.min(5 + n, 20)
end

-- Late rounds stop getting more crowded (Chubes). Instead each creep counts for more, up to one and a half.
function wavePack(n)
  return math.min(5 + n, 30) / waveSize(n)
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

-- The roads between the fortress and the middle of the map, which everything passes (Matt). In co-op only one gate of the
-- fortress is used, so that everybody fights on one front.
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
function followRoads()
  if gameOver then return end
  for _, a in ipairs(attackers) do
    if a.road and isAlive(a.unit) then
      local last = #a.road
      local away = distanceTo(a.unit, a.road[a.step])
      local close = GetUnitCurrentOrder(a.unit) == 0 and 900.0 or a.step == last and 300.0 or 450.0 -- a crowd can stop short
      if close < 900.0 and IsUnitType(a.unit, UNIT_TYPE_FLYING) then close = 250.0 end -- or they cut corners over trees and cliffs
      if away < close then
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

-- A player's or army's unit inside the king's base, buildings not counted.
function fortInvader()
  if not king or not isAlive(king) then return end
  local g, found = CreateGroup(), nil
  GroupEnumUnitsInRange(g, KING_SPOT[1], KING_SPOT[2], FORT_REACH * 1.5, nil)
  local u = FirstOfGroup(g)
  while u do
    if not found and isAlive(u) and IsUnitEnemy(u, Player(FOE)) and not IsUnitType(u, UNIT_TYPE_STRUCTURE)
      and math.abs(GetUnitX(u) - KING_SPOT[1]) <= FORT_REACH and math.abs(GetUnitY(u) - KING_SPOT[2]) <= FORT_REACH then found = u end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

-- Creeps come out of the enemy base, at the start of the road to this entrance. With enemies inside (slots.enemy), they
-- appear in front of the king and fight those before they march, as the players' armies do (Chubes).
function sendCreep(id, kind, slots, health, damage)
  local road, n = takeTurn(nextRoad, id, creepRoads(id)), math.max(1, wave)
  slots[road[1][1]] = (slots[road[1][1]] or 0) + 1
  local x, y = spread(road[1], slots[road[1][1]])
  if slots.enemy then
    slots.inside = (slots.inside or 0) + 1
    x, y = spread({ KING_SPOT[1], KING_SPOT[2] - 336.0 }, slots.inside)
    road = { { GetUnitX(slots.enemy), GetUnitY(slots.enemy) }, table.unpack(road) }
  end
  local u = CreateUnit(Player(FOE), FourCC(kind), x, y, 270.0)
  strengthen(u, waveHealth(n) * wavePack(n) * health * FURY_CREEPS ^ fury, waveDamage(n) * wavePack(n) * damage * FURY_CREEPS ^ fury)
  bounty[u] = math.floor(creepBounty(n) * wavePack(n))
  packed[u] = wavePack(n)
  addAttacker(u, id, road)
end

function spawnWave()
  if gameOver then return end
  wave = wave + 1
  pushAttackers()
  local slots, marching = { enemy = fortInvader() }, {}
  local most = math.min(100, MAX_WAVE_UNITS // math.max(1, #standing()))
  for _, a in ipairs(attackers) do
    if not a.from then marching[a.target] = (marching[a.target] or 0) + 1 end
  end
  releaseArmies(true)
  for _, id in ipairs(standing()) do
    for _, kind in ipairs(byType(wave)) do
      if (marching[id] or 0) >= most then break end
      marching[id] = (marching[id] or 0) + 1
      sendCreep(id, kind, slots, 1.0, 1.0)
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
  every(1.0, watchFort)
  say("Hold out against endless rounds. The units you train march on the enemy king by themselves. Kill him to win. Hire the Grateful Dead at the Kush Palace in the middle of the map, and buy legendary items next door. He grows stronger every round, and every time you break a part of his base.")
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
function addExperience(u, killer, id, stands)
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
  local extra = stands * (1 + (summoned and SUMMON_XP or CREEP_XP)) - 1 -- the game gives the 1 itself
  for _, h in ipairs(heroes) do
    AddHeroXP(h, math.floor(xp * extra / #heroes + 0.5), true)
  end
end

function onKill()
  local u, killer = GetTriggerUnit(), GetKillingUnit()
  racialDeath(u, killer)
  freeFood(u)
  local gold, stands = bounty[u], packed[u] or 1
  bounty[u], packed[u] = nil, nil
  if not gold or not killer or gameOver then return end
  local id = GetPlayerId(GetOwningPlayer(killer))
  if id > FOE then id = id - FOE - 1 end -- kills by an army pay its owner
  if id >= SLOTS or not IsUnitEnemy(u, Player(id)) then return end
  addExperience(u, killer, id, stands)
  local p = Player(id)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) + gold)
  floatText(p, GetUnitX(u), GetUnitY(u), "+" .. gold)
end

function startBounty()
  local died = CreateTrigger()
  for id = 0, FOE + SLOTS do TriggerRegisterPlayerUnitEvent(died, Player(id), EVENT_PLAYER_UNIT_DEATH, nil) end
  TriggerAddAction(died, safe(onKill))
end

-- Race upgrades (Chubes, Matt): two per race, in the forge. racial.js has their names, prices and values.
-- They work for units without control, units heroes summon, and everything else that is no hero, worker or building.

NUMB_TIME = 4.0
STRIKES = 4
HERO_DAMAGE = 1.1 -- attacks of players' heroes (Chubes)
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

-- Living units around a spot that a player and their army own, without heroes and buildings.
function unitsNear(x, y, range, id)
  local found, g = {}, CreateGroup()
  GroupEnumUnitsInRange(g, x, y, range, nil)
  local u = FirstOfGroup(g)
  while u do
    local owner = GetPlayerId(GetOwningPlayer(u))
    if (owner == id or owner == FOE + 1 + id) and isAlive(u) and not IsUnitType(u, UNIT_TYPE_STRUCTURE) and not IsUnitType(u, UNIT_TYPE_HERO) then
      found[#found + 1] = u
    end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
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
  if mine.light and chance(mine.light) then
    flash("Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl", source)
    for _, u in ipairs(unitsNear(GetUnitX(source), GetUnitY(source), 300.0, id)) do heal(u, amount) end
  end
end

-- Heroes sold in the middle of the map deal more damage with every level, attacks and spells (Matt).
function rockerDamage(u)
  if not IsUnitType(u, UNIT_TYPE_HERO) then return 1.0 end
  local type = GetUnitTypeId(u)
  for _, hero in ipairs(ROCKERS) do
    if type == FourCC(hero) then return 1.0 + math.min(ROCKER_DAMAGE.most, ROCKER_DAMAGE.each * GetHeroLevel(u)) end
  end
  return 1.0
end

-- Runs just before damage counts, after armor.
function onDamage()
  if gameOver then return end
  local source, target, amount = GetEventDamageSource(), BlzGetEventDamageTarget(), GetEventDamage()
  if not source or amount <= 0 or not IsUnitEnemy(target, GetOwningPlayer(source)) then return end
  local attack, old = BlzGetEventIsAttack(), amount
  if attack and IsUnitType(source, UNIT_TYPE_HERO) and GetPlayerId(GetOwningPlayer(source)) < SLOTS then amount = amount * HERO_DAMAGE end
  amount = amount * rockerDamage(source)
  if attack and coldOne[source] then amount = amount * (1 + coldOne[source].more) end
  if attack and goldeneye[source] then
    local shot = amount
    after(0.0, function() if goldeneye[source] then shootThrough(source, target, shot) end end) -- not inside this damage event
  end
  if next(powers) == nil then
    if amount ~= old then BlzSetEventDamage(amount) end
    return
  end
  local mine, id = powersOf(source)
  local theirs = powersOf(target)
  if mine and attack then amount = strike(source, amount, mine, id) end
  amount = amount * (1 + marked(soaked, target)) * (1 - marked(numbed, source))
  if theirs then
    amount = defend(target, source, amount, theirs, attack)
  end
  if amount ~= old then BlzSetEventDamage(amount) end
  if amount <= 0 or not attack then return end
  if mine then afterStrike(source, target, amount, mine, id) end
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
    if followers[u] or (not entry and owner == Player(id)) then follow(risen, followers[u] and followers[u].hero) end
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
  soaked[u], numbed[u], barrier[u], strikes[u] = nil, nil, nil, nil
  if gameOver then return end
  local slayer = killer and IsUnitEnemy(u, GetOwningPlayer(killer)) and powersOf(killer)
  if slayer and slayer.bloodbath and isAlive(killer) and not IsUnitType(u, UNIT_TYPE_STRUCTURE) then
    heal(killer, slayer.bloodbath * GetUnitState(killer, UNIT_STATE_MAX_LIFE))
  end
  local mine, id = powersOf(u)
  if not mine then return end
  if GetUnitTypeId(u) ~= FourCC(RISEN) and not IsUnitType(u, UNIT_TYPE_FLYING) and not IsUnitType(u, UNIT_TYPE_MECHANICAL) and chance(mine.legion or 0) then
    raiseFallen(u, id)
  end
end

-- Attack research of every race, and tower damage. The game's own weapon upgrades add one more damage die a level, and a
-- die can always roll a 1: the most a unit can deal climbs and the least hardly moves (Chubes). So the research has no
-- effect of its own, and the script adds solid damage every second: an average roll of the die for each level, which moves
-- both numbers by the same amount, and ATTACK_EXTRA on top for units. Summoned units count too. Heroes do not.
-- A unit that stands for several (packed) gets the damage of all of them.
function forgeUnit(u, level, extra)
  local stands, state = packed[u] or 1, forged[u] or {}
  forged[u] = state
  for weapon = 0, 1 do
    local sides, now = BlzGetUnitDiceSides(u, weapon), BlzGetUnitBaseDamage(u, weapon)
    if sides > 0 then
      -- A different number than the one set here means a new form or a tower's next tier. That number is the new start.
      local w = state[weapon]
      if not w or w.set ~= now then w = { own = now }; state[weapon] = w end
      local dice = (stands - 1) * (sides + 1) // 2 -- the rolls of the others
      w.set = math.min(1000000000, w.own * stands + dice + stands * (level * (sides + 1) // 2 + level * extra))
      if w.set ~= now then BlzSetUnitBaseDamage(u, w.set, weapon) end
    end
  end
end

function forgeArmies()
  local known = forged
  forged = {}
  for _, id in ipairs(standing()) do
    local level = GetPlayerTechCount(Player(id), FourCC(SCORE_RESEARCH[RACES[race[id]].name][1]), true)
    local towers = GetPlayerTechCount(Player(id), FourCC("R0TD"), true)
    for _, owner in ipairs({ id, FOE + 1 + id }) do
      local g = CreateGroup()
      GroupEnumUnitsOfPlayer(g, Player(owner), nil)
      local u = FirstOfGroup(g)
      while u do
        if isAlive(u) then
          forged[u] = known[u]
          if IsUnitType(u, UNIT_TYPE_STRUCTURE) then
            if isTower[GetUnitTypeId(u)] then forgeUnit(u, towers, 0) end
          -- Risen units already have half the damage of the fallen one.
          elseif not IsUnitType(u, UNIT_TYPE_HERO) and not menuSwap[GetUnitTypeId(u)] and GetUnitTypeId(u) ~= FourCC(RISEN) then
            forgeUnit(u, level, ATTACK_EXTRA)
          end
        end
        GroupRemoveUnit(g, u)
        u = FirstOfGroup(g)
      end
      DestroyGroup(g)
    end
  end
end

-- Every second: how large each army is, and the healing of Field Medics.
function tendArmies()
  if gameOver then return end
  for _, id in ipairs(standing()) do checkResearch(id) end
  forgeArmies()
  armySize = {}
  for _, a in ipairs(attackers) do if a.from and isAlive(a.unit) then armySize[a.from] = (armySize[a.from] or 0) + (packed[a.unit] or 1) end end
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
  powers, armySize, racialClock, forged = {}, {}, 0.0, {}
  soaked, numbed, barrier, strikes = {}, {}, {}, {}
  local damaged = CreateTrigger()
  for id = 0, FOE + SLOTS do TriggerRegisterPlayerUnitEvent(damaged, Player(id), EVENT_PLAYER_UNIT_DAMAGED, nil) end
  TriggerAddAction(damaged, safe(onDamage))
  every(0.5, function() racialClock = racialClock + 0.5 end)
  every(1.0, tendArmies)
end

-- Armies. Every unit a player trains, apart from workers and heroes, marches on the enemy by itself.

-- From just outside the player's entrance to the enemy: through the middle of the map to the king's gate in co-op,
-- through the middle of the map to one of the enemy's entrances in versus.
function armyRoad(id, target)
  local way, road = lanesOf(site[id])[1], {}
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
  for id, mark in pairs(spawnMarks) do
    if out[id] or not isPlaying(id) then
      DestroyEffect(mark.circle)
      DestroyTextTag(mark.name)
      spawnMarks[id] = nil
    end
  end
  for _, id in ipairs(standing()) do
    if not spawnMarks[id] then
      local lane = lanesOf(site[id])[1]
      local spot = lane[#lane - 1]
      spawnMarks[id] = markSpawn(spot, GetPlayerName(Player(id)) .. "'s army", id)
      PingMinimapForPlayer(Player(id), spot[1], spot[2], 6.0)
    end
  end
end

-- A small ring of stones at every checkpoint of the roads in use, leaving out ones that nearly overlap.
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
          AddSpecialEffect("war3mapImported\\eg-mark.mdx", road[i][1], road[i][2])
        end
      end
    end
  end
end

-- Creeps come out below the ramps of the fortress.
function markCreepSpawns()
  for _, lane in ipairs(kingLanes()) do markSpawn(lane[1], "Enemy spawn", FOE) end
end

-- One titan at a time (Chubes): bought and waiting for the round, or alive.
function hasTitan(id)
  for _, order in ipairs(queued[id]) do if order.titan then return true end end
  for _, a in ipairs(attackers) do if a.titan and a.from == id and isAlive(a.unit) then return true end end
  return false
end

function canBuyTitan(id)
  return heroLimit(id) >= 3 and titanRest[id] <= 0 and not hasTitan(id)
end

-- Every titan costs more than the last (Chubes). The altar shows only the stand-in with the next price, one at a
-- time, so that two in a row cannot have the same price. The last price stays. Without a tier 3 town hall it shows none
-- (Chubes): the stand-ins ask for one in the object data too, but that was not enough in a playtest.
function priceTitans(id)
  titansOpen[id] = canBuyTitan(id)
  for _, titan in ipairs(TITANS) do
    local sales = TITAN_SALES[titan]
    local next = math.min(titansBought[id] + 1, #sales)
    for n, sale in ipairs(sales) do SetPlayerTechMaxAllowed(Player(id), FourCC(sale), titansOpen[id] and n == next and 1 or 0) end
  end
end

-- Every second: a tier 3 town hall was finished or lost, a titan died, or the wait after that is over.
function checkTitans()
  if gameOver then return end
  for _, id in ipairs(playing()) do
    local out = hasTitan(id)
    if titanOut[id] and not out then
      titanRest[id] = TITAN_REST
      tell(id, "Your titan has fallen. You can summon another in " .. TITAN_REST // 60 .. " minutes.")
    elseif titanRest[id] > 0 then
      titanRest[id] = titanRest[id] - 1
      if titanRest[id] == 0 and heroLimit(id) >= 3 then tell(id, "You can summon a titan again.") end
    end
    titanOut[id] = out
    if titansOpen[id] ~= canBuyTitan(id) then priceTitans(id) end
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
    titanOut[id] = true
  end
  queued[id][#queued[id] + 1] = { type = titan and FourCC(titan) or type, food = food, price = price, titan = titan }
  if titan then priceTitans(id) end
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
  local most, alive = math.min(80, MAX_ARMY_UNITS // math.max(1, #standing())), 0
  for _, a in ipairs(attackers) do if a.from == id and not a.risen and isAlive(a.unit) then alive = alive + 1 end end
  local room = math.min(most - alive, math.max(ALWAYS_ROOM, math.floor(most * CROWDED) - alive))
  if enemy then room = math.max(0, room) + math.min(40, MAX_DEFENDERS // math.max(1, #standing())) end -- an army far away does not keep defenders in
  local groups, size = packArmy(id, room)
  if size > 1 and newRound then tell(id, "Your army is large, so it marches as fewer, stronger units. Each one counts for up to " .. size .. ".") end
  -- With enemies in the base, units appear at the town hall and fight them before they march (Chubes).
  local muster = enemy and musterSpot(id)
  local placed = 0
  for _, group in ipairs(groups) do
    for first = 1, #group.meals, group.titan and 1 or size do
      local stands = group.titan and 1 or math.min(size, #group.meals - first + 1)
      local road = armyRoad(id, target)
      local from = muster or road[1]
      if enemy then table.insert(road, 1, { GetUnitX(enemy), GetUnitY(enemy) }) end
      -- Outside they line up in rows.
      local x, y = from[1], from[2]
      if not muster then
        placed = placed + 1
        x, y = spread(from, placed)
      end
      local u = CreateUnit(Player(FOE + 1 + id), group.type, x, y, 270.0)
      SetUnitColor(u, GetPlayerColor(Player(id)))
      SetUnitUseFood(u, false) -- not from the army's own slot
      meals[u] = table.move(group.meals, first, first + stands - 1, 1, {})
      bounty[u] = armyBounty(wave, group.price) * stands
      if stands > 1 then packUnit(u, stands) end
      if group.titan then raiseTitan(u, group.titan, math.max(1, wave)) end
      addAttacker(u, target, road, id)
      attackers[#attackers].titan = group.titan
    end
  end
  if size > 1 then forgeArmies() end
end

-- Takes waiting trainings and sorts them by type, in the order they were trained. Every unit comes twice, a titan once.
-- When they do not all fit, each unit stands for several of its type, so nobody waits and the map stays readable (Chubes).
-- Returns the groups and how many units one stands for. Trainings stay in the queue only when there is no room for their type.
function packArmy(id, room)
  local groups, byType, waiting = {}, {}, {}
  for _, order in ipairs(queued[id]) do
    local group = not order.titan and byType[order.type]
    if not group and #groups < room then
      group = { type = order.type, titan = order.titan, price = order.price, meals = {} }
      groups[#groups + 1] = group
      if not order.titan then byType[order.type] = group end
    end
    if group then
      local copies = order.titan and 1 or 2
      local meal = { id = id, food = order.food, left = copies, worth = (order.free or order.titan) and 0 or order.price / copies }
      for _ = 1, copies do group.meals[#group.meals + 1] = meal end
    else
      waiting[#waiting + 1] = order
    end
  end
  queued[id] = waiting
  local size, units = 0, nil
  repeat
    size, units = size + 1, 0
    for _, group in ipairs(groups) do units = units + (group.titan and 1 or math.ceil(#group.meals / size)) end
  until units <= room or #groups == 0
  return groups, size
end

-- One unit with the health of several. forgeArmies gives it their damage.
function packUnit(u, stands)
  packed[u] = stands
  strengthen(u, stands, 1.0)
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
  for _, u in ipairs(following) do
    local f = followers[u]
    if f and f.spells and isAlive(u) then
      local foes, friends = around(u, 700.0)
      if #foes > 0 then
        command(function()
          for _, spell in ipairs(f.spells) do if tryCast(u, spell, foes, friends) then break end end
        end)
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
  for _, meal in ipairs(meals[u] or {}) do
    meal.left = meal.left - 1
    if meal.left == 0 then useFood(meal.id, -meal.food) end
  end
  meals[u] = nil
end

-- Armies belong to an empty slot, so nobody can order them around. That slot gets its player's research.
-- Research reaches the army when it finishes (shareResearch). This catches any the game did not report, every second.
function checkResearch(id)
  local pair, missed = SCORE_RESEARCH[RACES[race[id]].name], false
  local techs = { pair[1], pair[2], "R0US" }
  for _, u in ipairs(RACIAL) do techs[#techs + 1] = u.id end
  for _, name in ipairs(techs) do
    local tech, army = FourCC(name), Player(FOE + 1 + id)
    local level = GetPlayerTechCount(Player(id), tech, true)
    if GetPlayerTechCount(army, tech, true) ~= level then
      SetPlayerTechResearched(army, tech, level)
      missed = true
    end
  end
  if missed then updatePowers(id) end
end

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
      if trainingHero[id] then trainingHero[id][GetTriggerUnit()] = nil end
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
  SetBlight(Player(FOE), KING_SPOT[1], KING_SPOT[2], 3350.0, true)
  decorateFort()
  decorateMap()
  CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("n0LS"), CENTER[1], CENTER[2], 270.0)
  CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("n0LI"), CENTER[1] - 832.0, CENTER[2], 270.0)
  CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("n0RC"), CENTER[1] + 832.0, CENTER[2], 270.0)
  startPalace()
  startSummons()
  SetPlayerTechResearched(Player(FOE), FourCC("Ruwb"), 1) -- his Crypt Fiends throw webs (Chubes)
end

-- Free for all, with any number of players

function startVersus()
  say("Destroy every enemy building to win. The last player standing wins. Creeps attack everyone every minute. The units you train march on the next player in line and raise your income. Hire the Grateful Dead at the Kush Palace in the middle of the map, and buy legendary items next door.")
end

-- Computer players (Chubes), enemies in Free for all. They play by the same prices, income and limits as people. Units are
-- trained and researched with normal orders. Buildings are paid for and then stand at once on spots from layout.js, because
-- a worker who gets stuck on the way would stop the whole base. What each race can buy comes from computers.js.

THINK_EVERY = 3.0
BOT_WORKERS = { 10, 14, 16 } -- by town hall tier
BOT_MINERS = 6 -- of those, on gold
BOT_DEBT = 700 -- what it spends on its base it then owes its army, and with more debt than this the army goes first

function newComputer()
  return { clock = 0.0, debt = 0, rest = {}, stands = {}, jobs = {}, heroes = {}, trees = {} }
end

function purse(id)
  return GetPlayerState(Player(id), PLAYER_STATE_RESOURCE_GOLD), GetPlayerState(Player(id), PLAYER_STATE_RESOURCE_LUMBER)
end

function pay(id, gold, lumber)
  local g, l = purse(id)
  SetPlayerState(Player(id), PLAYER_STATE_RESOURCE_GOLD, math.max(0, g - gold))
  SetPlayerState(Player(id), PLAYER_STATE_RESOURCE_LUMBER, math.max(0, l - lumber))
end

-- Puts a building on the first free spot of a list and pays for it. False when all are taken.
function placeBuilding(id, type, list, spots)
  local b, cost = bots[id], COMPUTER_PRICES[type]
  for i, spot in ipairs(spots) do
    local place = list .. i
    if not b.stands[place] or GetUnitTypeId(b.stands[place]) == 0 or not isAlive(b.stands[place]) then
      pay(id, cost[1], cost[2])
      b.stands[place] = CreateUnit(Player(id), FourCC(type), spot[1], spot[2], 270.0)
      return true
    end
  end
  return false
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
    local away = (t.x - x) ^ 2 + (t.y - y) ^ 2
    if away < 2560.0 ^ 2 and inBase(site[id], t.x, t.y) then near[#near + 1] = { tree = t.tree, away = away, n = #near } end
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
  building(plan.altar)
  building(plan.army[1].id)
  tower(1)
  building(plan.forge)
  if tier < 2 and wave < 1 then return goal end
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
    for i = 2, #plan.army - 1 do building(plan.army[i].id) end
    tower(2)
    if wave >= 5 then hall(3) end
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
      tower(4)
      if altar and titansOpen[id] then
        local sales = TITAN_SALES[TITANS[race[id]]]
        local sale = sales[math.min(titansBought[id] + 1, #sales)]
        if armyUnits[FourCC(sale)] <= 2500 + goldIncome(id) * 5 then offer("titan", armyUnits[FourCC(sale)], 0, order(altar, sale), true) end
      end
    end
  end
  -- Then whatever costs least: the next level of a research or of a tower.
  local best
  local function weigh(name, gold, lumber, u, type)
    if (b.rest[name] or 0.0) <= b.clock and (not best or gold + lumber < best.gold + best.lumber) then best = { name = name, gold = gold, lumber = lumber, u = u, type = type } end
  end
  for _, r in ipairs(plan.research) do
    local at, cost, level = has(r.at), COMPUTER_TECHS[r.id], GetPlayerTechCount(p, FourCC(r.id), true)
    if r.at == plan.halls[1] then at = has(plan.halls[tier]) end
    if at and level < cost[5] then weigh(r.id, cost[1] + cost[2] * level, cost[3] + cost[4] * level, at, r.id) end
  end
  for n = 1, math.min(tier, #plan.towers - 1) do
    local u, next = has(plan.towers[n]), plan.towers[n + 1]
    if u then weigh(next, COMPUTER_PRICES[next][1], COMPUTER_PRICES[next][2], u, next) end
  end
  if best then offer(best.name, best.gold, best.lumber, order(best.u, best.type)) end
  return goal
end

function think(id)
  local b, plan, p = bots[id], COMPUTER_PLANS[race[id]], Player(id)
  b.clock = b.clock + THINK_EVERY
  if #b.trees == 0 then findTrees(id) end
  local own, tier = survey(id), heroLimit(id)
  local function rested(name) return (b.rest[name] or 0.0) <= b.clock end
  local function leave(name, seconds) b.rest[name] = b.clock + seconds end
  employ(id, own.workers)
  -- A town hall comes before everything else.
  local hall
  for n = 1, 3 do hall = hall or (own.buildings[FourCC(plan.halls[n])] or {})[1] end
  local gold, lumber = purse(id)
  if not hall then
    if gold >= COMPUTER_PRICES[plan.halls[1]][1] then placeBuilding(id, plan.halls[1], "hall", { site[id].halls[1] }) end
    return
  end
  if #own.workers < BOT_WORKERS[tier] and gold >= 50 and IssueImmediateOrderById(hall, FourCC(RACES[race[id]].worker)) then gold = gold - 50 end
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
  if #queued[id] >= 40 then b.debt = 0 end
  local goal, keep = nextGoal(id, own, tier), 0
  if goal and (goal.army or b.debt <= BOT_DEBT) then
    if gold >= goal.gold and lumber >= goal.lumber then
      if goal.run() then
        b.debt = goal.army and math.max(0, b.debt - goal.gold) or b.debt + goal.gold
        gold, lumber = purse(id)
      else
        leave(goal.name, 9.0)
      end
    elseif lumber >= goal.lumber then
      keep = goal.gold -- saves
    end
  end
  for _, a in ipairs(plan.army) do
    for _, u in ipairs(own.buildings[FourCC(a.id)] or {}) do
      local type = a.units[GetRandomInt(1, #a.units)]
      local cost = COMPUTER_PRICES[type]
      if #queued[id] < 40 and rested(type) and gold - keep >= cost[1] and lumber >= cost[2] then
        if IssueImmediateOrderById(u, FourCC(type)) then
          gold, lumber, b.debt = gold - cost[1], lumber - cost[2], math.max(0, b.debt - cost[1])
        else
          leave(type, 15.0) -- needs a higher town hall, or room
        end
      end
    end
  end
end

-- Its heroes defend the base, go home when they are hurt, and otherwise walk with the army. Dead ones come back at the altar
-- after the usual wait, for a part of their price.
function leadHeroes(id)
  local b, x, y = bots[id], home(id)
  local threat, front = invader(id), nil
  for _, a in ipairs(attackers) do
    if not front and a.from == id and isAlive(a.unit) then front = a.unit end
  end
  for _, u in ipairs(watched) do
    if GetUnitTypeId(u) ~= 0 and GetPlayerId(GetOwningPlayer(u)) == id then
      local h = b.heroes[u] or { busy = 0.0, dead = 0.0 }
      b.heroes[u] = h
      if not isAlive(u) then
        h.dead = h.dead + 2.0
        local altar = b.altar
        local cost = math.min(1000, 200 + 30 * GetHeroLevel(u))
        if h.dead >= math.min(90.0, 1.5 * GetHeroLevel(u)) and altar and isAlive(altar)
          and purse(id) >= cost and ReviveHero(u, GetUnitX(altar), GetUnitY(altar) - 256.0, true) then
          pay(id, cost, 0)
          h.dead, h.hurt = 0.0, false
        end
      else
        for type, kit in pairs(HERO_KITS) do -- finds one, so the order does not matter
          if not h.kit and FourCC(type) == GetUnitTypeId(u) then h.kit = kit end
        end
        if h.kit and GetHeroSkillPoints(u) > 0 then
          learnSpells(u, h.kit)
          h.casts = nil
        end
        if not h.casts then
          h.casts = {}
          for _, spell in ipairs(HERO_CASTS) do if GetUnitAbilityLevel(u, FourCC(spell.id)) > 0 then h.casts[#h.casts + 1] = spell end end
        end
        h.busy = h.busy - 2.0
        local share = GetUnitState(u, UNIT_STATE_LIFE) / GetUnitState(u, UNIT_STATE_MAX_LIFE)
        h.hurt = share < 0.35 or (h.hurt and share < 0.9)
        if h.hurt then
          IssuePointOrder(u, "move", x, y - 336.0)
        elseif h.busy <= 0.0 then
          local foes, friends = around(u, 700.0)
          if #foes > 0 then
            for _, spell in ipairs(h.casts) do
              if h.busy <= 0.0 and tryCast(u, spell, foes, friends) then h.busy = 4.0 end
            end
          end
          local goal = threat or front
          if h.busy <= 0.0 and (#foes == 0 or GetUnitCurrentOrder(u) == 0) then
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
  local function each(fn)
    for _, id in ipairs(ids) do if not gameOver and not out[id] then fn(id) end end
  end
  every(1.0, function() -- not all in the same second
    turn = turn + 1
    each(function(id) if (turn + id) % 3 == 0 then think(id) end end)
  end)
  every(2.0, function() each(leadHeroes) end)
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
  if started or #people() == 0 then return end
  for _, id in ipairs(playing()) do
    if not race[id] then return end
  end
  started = true
  dealBases()
  local function relate(a, b, state)
    SetPlayerAllianceStateBJ(Player(a), Player(b), state)
    SetPlayerAllianceStateBJ(Player(b), Player(a), state)
  end
  local friends, foes = bj_ALLIANCE_ALLIED_VISION, bj_ALLIANCE_UNALLIED
  local together = mode == "co-op"
  for id = 0, SLOTS - 1 do
    local army = FOE + 1 + id
    relate(id, FOE, foes)
    relate(army, FOE, foes) -- armies fight the creeps they meet, in both modes (Matt)
    for other = 0, SLOTS - 1 do
      relate(id, FOE + 1 + other, (together or other == id) and friends or foes)
      if other > id then
        relate(id, other, together and friends or foes)
        relate(army, FOE + 1 + other, together and bj_ALLIANCE_ALLIED or foes) -- armies that meet on the road fight (Matt)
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
  watched, trainingHero = {}, {}
  -- The game's own limit of three heroes is off: it seemed to count a titan (Chubes). limitHeroes does it.
  for _, id in ipairs(playing()) do SetPlayerTechMaxAllowed(Player(id), FourCC("HERO"), -1) end
  for _, id in ipairs(playing()) do
    for _, hero in ipairs(CUSTOM_HEROES) do SetPlayerTechMaxAllowed(Player(id), FourCC(hero), 1) end
    SetPlayerTechMaxAllowed(Player(id), FourCC(RANDOM_HERO), 1)
    titansBought[id], titanOut[id], titanRest[id] = 0, false, 0
    priceTitans(id)
  end
  every(1.0, checkTitans)
  SetFloatGameState(GAME_STATE_TIME_OF_DAY, 8.0)
  for _, id in ipairs(playing()) do createBase(id) end
  fillMines()
  every(30.0, fillMines)
  if mode == "co-op" then startCoop() else startVersus() end
  startRounds()
  startScores()
  startComputers()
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
  for _, id in ipairs(people()) do
    local options = {}
    for i, r in ipairs(RACES) do options[i] = r end
    options[#options + 1] = { name = "Random", key = "R" }
    ask(id, "Choose your race", options, function(choice, idle)
      if idle then say(GetPlayerName(Player(id)) .. " did not pick a race in time and plays |cffffcc00" .. RACES[choice].name .. "|r.") end
      if choice > #RACES then
        choice = GetRandomInt(1, #RACES)
        tell(id, "Your random race: |cffffcc00" .. RACES[choice].name .. "|r.")
      end
      race[id] = choice
      beginMatch()
    end)
  end
end

-- The game gives every computer the same random numbers, so all of them deal the same bases.
function randomBase(free) return GetRandomInt(1, #free) end

-- Everyone starts in a random base of their own (Chubes). Only allies hear who is where.
function dealBases()
  local free = {}
  for i, base in ipairs(BASES) do free[i] = base end
  for _, id in ipairs(playing()) do
    local base = table.remove(free, randomBase(free, id))
    site[id] = base
    for _, other in ipairs(playing()) do
      if other == id then
        tell(id, "You start at |cffffcc00" .. base.name .. "|r.")
      elseif mode == "co-op" then
        tell(other, GetPlayerName(Player(id)) .. " starts at " .. base.name .. ".")
      end
    end
  end
end

function chooseMode()
  local ids = people()
  if #ids == 0 then return end
  chooser = ids[1]
  local modes = { { name = "Co-op against waves", key = "C", mode = "co-op" }, { name = "Free for all", key = "F", mode = "versus" } }
  if #ids >= 2 then say(GetPlayerName(Player(ids[1])) .. " is choosing the mode.") end
  ask(ids[1], "Choose a mode", modes, function(choice)
    if modes[choice].mode == "versus" then return chooseComputers() end
    mode = "co-op"
    if #seatedComputers() > 0 then say("Computer players only join Free for all.") end
    chooseRaces()
  end)
end

-- Computer players that the host put in the lobby.
function seatedComputers()
  local ids = {}
  for id = 0, SLOTS - 1 do
    if GetPlayerSlotState(Player(id)) == PLAYER_SLOT_STATE_PLAYING and GetPlayerController(Player(id)) == MAP_CONTROL_COMPUTER then ids[#ids + 1] = id end
  end
  return ids
end

-- Free for all can have computer players (Chubes): those from the lobby, and more in slots that nobody took.
function chooseComputers()
  local seated, free = seatedComputers(), {}
  for id = 0, SLOTS - 1 do
    if GetPlayerSlotState(Player(id)) == PLAYER_SLOT_STATE_EMPTY then free[#free + 1] = id end
  end
  local function begin(more)
    mode = "versus"
    for n = 1, more do seated[#seated + 1] = free[n] end
    for n, id in ipairs(seated) do
      bots[id] = newComputer()
      race[id] = GetRandomInt(1, #RACES)
      SetPlayerName(Player(id), "Computer " .. n .. " (" .. RACES[race[id]].name .. ")")
    end
    chooseRaces()
  end
  local options, least = {}, (#people() + #seated >= 2) and 0 or 1
  for n = least, #free do
    options[#options + 1] = { name = (n == 0 and "No" or n) .. (#seated > 0 and " more" or "") .. " computer player" .. (n == 1 and "" or "s"), key = "" .. n }
  end
  if #options <= 1 then return begin(least > #free and 0 or least) end
  ask(chooser, "Fill empty slots", options, function(choice) begin(least + choice - 1) end)
end

function watchLeavers()
  for id = 0, SLOTS - 1 do
    local left = CreateTrigger()
    TriggerRegisterPlayerEvent(left, Player(id), EVENT_PLAYER_LEAVE)
    TriggerAddAction(left, safe(function()
      say(GetPlayerName(Player(id)) .. " left the game.")
      if started then return knockOut(id) end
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

START_BASES = { [0] = 1, [1] = 4, [2] = 2, [3] = 10, [4] = 8, [5] = 6, [6] = 7, [7] = 9 }

function config()
  SetMapName("Endless Gold")
  SetMapDescription("Unlimited gold mines and nine races. You lead the heroes and build the towers and walls; the units you train march on the enemy by themselves. Co-op: survive the waves and kill the enemy king. Free for all: be the last one standing.")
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
