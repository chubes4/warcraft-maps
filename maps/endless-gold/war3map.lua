-- Endless Gold. Players 0 and 1 are humans. Player 2 owns the co-op enemy.
-- Players 3 and 4 are empty slots that own the units players 0 and 1 send in 1v1.
-- SENDS and the unit lists in capitals come from objects.js.

FIRST_WAVE = 180.0
WAVE_EVERY = 60.0
START_GOLD = 1000
START_LUMBER = 500
PICK_TIME = 30.0
TREE_LIFE = 1000000.0
MAX_WAVE_UNITS = 100
BASE_INCOME = 100
INCOME_EVERY = 60.0
WAVE_INCOME = 10 -- co-op income grows this much each wave
SITE_RADIUS = 7000.0
CENTER_SPAWN = 1400.0
GATE_ALARM = 700.0 -- gates close when a ground enemy is this near

RACES = {
  { name = "Human", key = "H", hall = "htow", worker = "hpea" },
  { name = "Orc", key = "O", hall = "ogre", worker = "opeo" },
  { name = "Night Elf", key = "N", hall = "etol", worker = "ewsp" },
  { name = "Undead", key = "U", hall = "unpl", worker = "uaco", blight = true },
  { name = "Blood Orc", key = "B", hall = "ogre", worker = "oB00", blood = true },
}

mode = nil
race = {}
site = {}
income = {}
out = {}
mines = {}
wave = 0
attackers = {}
king = nil
guards = {}
gates = {}
isWall = {} -- unit types that are walls or gates
isGate = {}
started = false
gameOver = false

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

-- The 12 base sites sit around the map like the hours on a clock.
function siteAt(hour)
  local angle = math.rad(90 - 30 * hour)
  local ox, oy = math.cos(angle), math.sin(angle) -- points away from the center
  return {
    hour = hour, ox = ox, oy = oy,
    x = math.floor(ox * SITE_RADIUS / 128.0 + 0.5) * 128.0,
    y = math.floor(oy * SITE_RADIUS / 128.0 + 0.5) * 128.0,
  }
end

-- A point measured from a site: "out" away from the center, "side" along the ring.
function sitePoint(s, out, side)
  return s.x + s.ox * out - s.oy * side, s.y + s.oy * out + s.ox * side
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
  for id = 0, 1 do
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
  if mode == "1v1" then
    finish({ [1 - id] = true })
  elseif #left == 0 then
    finish({})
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
function growTree(x, y)
  local tree = CreateDestructable(FourCC("LTlt"), x, y, GetRandomReal(0.0, 360.0), GetRandomReal(0.9, 1.1), GetRandomInt(0, 9))
  SetDestructableMaxLife(tree, TREE_LIFE)
  SetDestructableLife(tree, TREE_LIFE)
  TriggerRegisterDeathEvent(treeFell, tree)
end

function plantForest(hour)
  local s = siteAt(hour)
  for col = -15, 15 do
    for row = -15, 15 do
      local dx, dy = col * 128.0, row * 128.0
      local out, side = dx * s.ox + dy * s.oy, dy * s.ox - dx * s.oy
      if out >= 900.0 and out <= 1800.0 and math.abs(side) <= 1088.0 then
        growTree(s.x + dx, s.y + dy)
      end
    end
  end
end

function createForests()
  treeFell = CreateTrigger()
  TriggerAddAction(treeFell, safe(function()
    local tree = GetTriggerDestructable()
    DestructableRestoreLife(tree, TREE_LIFE, false) -- something killed it outright, such as Force of Nature
  end))
  -- One site at a time, so the game does not freeze.
  for hour = 1, 12 do after(hour * 0.05, function() plantForest(hour) end) end
end

function fillMines()
  for _, mine in ipairs(mines) do SetResourceAmount(mine, 1000000) end
end

function createBase(id)
  local p, r, s = Player(id), RACES[race[id]], site[id]
  if r.blight then
    SetBlight(p, s.x, s.y, 1536.0, true)
  end
  -- Two players on one site sit side by side. seat is -1, 0 or 1.
  local seat = mode == "co-op" and #playing() == 2 and id * 2 - 1 or 0
  local home = seat * 448.0
  local spots = { { 0.0, 960.0 } }
  if mode == "co-op" then
    spots = seat == 0 and { { 0.0, 960.0 }, { 0.0, -960.0 } }
      or { { 128.0, seat * 1440.0 }, { -704.0, seat * 1216.0 } }
  end
  for _, spot in ipairs(spots) do
    local x, y = sitePoint(s, spot[1], spot[2])
    mines[#mines + 1] = CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("ngol"), x, y, 270.0)
  end
  local hx, hy = sitePoint(s, 0.0, home)
  tintBlood(CreateUnit(p, FourCC(r.hall), hx, hy, 270.0), id)
  for i = 1, 6 do
    local x, y = sitePoint(s, 448.0, home + (i - 3.5) * 72.0)
    CreateUnit(p, FourCC(i <= 5 and r.worker or "h00B"), x, y, 270.0)
  end
  SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, START_GOLD)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_LUMBER, START_LUMBER)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_HERO_TOKENS, 1) -- first hero is free
  SetCameraPositionForPlayer(p, hx, hy)
end

-- Blood Orcs use the Orc buildings, so tint theirs and hide the other race's units.
function tintBlood(building, id)
  if RACES[race[id]].blood then SetUnitVertexColor(building, 255, 130, 130, 255) end
end

function limitUnits(id)
  local p, blood = Player(id), RACES[race[id]].blood
  for _, unit in ipairs(blood and ORC_ONLY or BLOOD_ONLY) do
    SetPlayerTechMaxAllowed(p, FourCC(unit), 0)
  end
  if blood then
    for _, hero in ipairs(BLOOD_HEROES) do SetPlayerTechMaxAllowed(p, FourCC(hero), 1) end
  end
end

-- Walls and gates

function onBuilt(id)
  local u = GetConstructedStructure()
  local kind = GetUnitTypeId(u)
  if isGate[kind] then
    addGate(u, isGate[kind])
  elseif not isWall[kind] then
    tintBlood(u, id)
  end
end

-- An upgrade resets a building's color.
function onUpgraded(id)
  local u = GetTriggerUnit()
  if isGate[GetUnitTypeId(u)] then
    SetUnitVertexColor(u, 255, 255, 255, 0)
  elseif not isWall[GetUnitTypeId(u)] then
    tintBlood(u, id)
  end
end

-- The building takes the hits. The gate on top of it does the blocking.
function addGate(u, shape)
  local door = CreateDestructable(FourCC(shape.door), GetUnitX(u), GetUnitY(u), shape.angle, 0.9, 0)
  SetDestructableInvulnerable(door, true)
  SetUnitVertexColor(u, 255, 255, 255, 0)
  ModifyGateBJ(bj_GATEOPERATION_OPEN, door)
  gates[#gates + 1] = { unit = u, door = door, open = true, locked = false }
end

function enemyNear(u, range)
  local g, found = CreateGroup(), false
  GroupEnumUnitsInRange(g, GetUnitX(u), GetUnitY(u), range, nil)
  local other = FirstOfGroup(g)
  while other and not found do
    found = isAlive(other) and IsUnitEnemy(other, GetOwningPlayer(u))
      and not IsUnitType(other, UNIT_TYPE_FLYING) and not IsUnitType(other, UNIT_TYPE_STRUCTURE)
    GroupRemoveUnit(g, other)
    other = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

function moveGates()
  local living = {}
  for _, gate in ipairs(gates) do
    if isAlive(gate.unit) then
      living[#living + 1] = gate
      local open = not gate.locked and not enemyNear(gate.unit, GATE_ALARM)
      if open ~= gate.open then
        gate.open = open
        ModifyGateBJ(open and bj_GATEOPERATION_OPEN or bj_GATEOPERATION_CLOSE, gate.door)
      end
    else
      RemoveDestructable(gate.door)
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

function nearestWall(u)
  local g, best, bestDistance = CreateGroup(), nil, 0.0
  local x, y = GetUnitX(u), GetUnitY(u)
  GroupEnumUnitsInRange(g, x, y, 500.0, nil)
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

function startBuildings()
  for _, id in ipairs(WALL_IDS) do isWall[FourCC(id)] = true end
  for i, id in ipairs(GATE_IDS) do
    isWall[FourCC(id)] = true
    isGate[FourCC(id)] = i <= 3 and { door = "LTg1", angle = 270.0 } or { door = "LTg3", angle = 0.0 }
  end
  for _, id in ipairs(playing()) do
    local built, upgraded, cast = CreateTrigger(), CreateTrigger(), CreateTrigger()
    TriggerRegisterPlayerUnitEvent(upgraded, Player(id), EVENT_PLAYER_UNIT_UPGRADE_FINISH, nil)
    TriggerAddAction(upgraded, safe(function() onUpgraded(id) end))
    TriggerRegisterPlayerUnitEvent(built, Player(id), EVENT_PLAYER_UNIT_CONSTRUCT_FINISH, nil)
    TriggerAddAction(built, safe(function() onBuilt(id) end))
    TriggerRegisterPlayerUnitEvent(cast, Player(id), EVENT_PLAYER_UNIT_SPELL_EFFECT, nil)
    TriggerAddAction(cast, safe(onLock))
  end
  every(0.5, moveGates)
end

-- Income

function payIncome()
  if gameOver then return end
  for _, id in ipairs(standing()) do
    local p = Player(id)
    SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) + income[id])
    tell(id, "|cffffcc00+" .. income[id] .. " gold|r income")
  end
end

-- Co-op

function createKing()
  local enemy, x, y = Player(2), 0.0, 0.0
  king = CreateUnit(enemy, FourCC("n00K"), x, y, 270.0)
  guards = { { unit = king, x = x, y = y } }
  for i = -1, 1 do
    local gx, gy = x + i * 256.0, y - 320.0
    guards[#guards + 1] = { unit = CreateUnit(enemy, FourCC("uabo"), gx, gy, 270.0), x = gx, y = gy }
  end
  for _, spot in ipairs({ { -576.0, -576.0 }, { 576.0, -576.0 }, { -576.0, 576.0 }, { 576.0, 576.0 } }) do
    CreateUnit(enemy, FourCC("uzg1"), x + spot[1], y + spot[2], 270.0)
  end
  local died = CreateTrigger()
  TriggerRegisterDeathEvent(died, king)
  TriggerAddAction(died, safe(function()
    say("The enemy king is dead!")
    finish({ [0] = true, [1] = true })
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

function growKing()
  if not isAlive(king) then return end
  BlzSetUnitMaxHP(king, BlzGetUnitMaxHP(king) + 150)
  SetUnitState(king, UNIT_STATE_LIFE, GetUnitState(king, UNIT_STATE_LIFE) + 150.0)
  BlzSetUnitBaseDamage(king, BlzGetUnitBaseDamage(king, 0) + 2, 0)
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

function waveSize(n)
  return math.min(5 + n, 30)
end

-- Compounds forever. The unit count stops at 30 so the game stays smooth.
function waveHealth(n) return 1.06 ^ (n - 1) end
function waveDamage(n) return 1.04 ^ (n - 1) end

function targetFor(id)
  if not out[id] and isPlaying(id) then return id end
  return standing()[1]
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

-- Every attacker marches from the center. n spreads a group out in rows of ten.
function spawnPoint(id, n)
  local s = site[id]
  local out = CENTER_SPAWN - math.floor((n - 1) / 10) * 112.0
  local side = ((n - 1) % 10 - 4.5) * 112.0
  return s.ox * out - s.oy * side, s.oy * out + s.ox * side
end

function addAttacker(u, id)
  attackers[#attackers + 1] = { unit = u, target = id, x = 0.0, y = 0.0, still = 0 }
  IssuePointOrder(u, "attack", site[id].x, site[id].y)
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
        local id = targetFor(a.target)
        local building = idle and id and findBuilding(id)
        if wall then
          IssueTargetOrder(a.unit, "attack", wall)
        elseif building then
          IssuePointOrder(a.unit, "attack", GetUnitX(building), GetUnitY(building))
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
  local slot = 0
  for _, id in ipairs(standing()) do
    for i = 1, waveSize(wave) do
      if #attackers >= MAX_WAVE_UNITS then break end
      slot = slot + 1
      local x, y = spawnPoint(id, slot)
      local u = CreateUnit(Player(2), FourCC(waveUnitType(wave, i)), x, y, 270.0)
      strengthen(u, waveHealth(wave), waveDamage(wave))
      addAttacker(u, id)
    end
    income[id] = income[id] + WAVE_INCOME
  end
  growKing()
  say("Wave " .. wave .. " is attacking!")
  local coming = waveKind(wave + 1)
  if coming == "air" then
    say("|cffffcc00Next wave: flyers.|r Walls will not stop them. Build Arrow or Anti-Air Towers.")
  elseif coming == "fortified" then
    say("|cffffcc00Next wave: fortified armor.|r Bring siege or chaos damage.")
  end
end

function startCoop()
  createKing()
  local timer = CreateTimer()
  local dialog = CreateTimerDialog(timer)
  TimerDialogSetTitle(dialog, "Wave 1")
  TimerDialogDisplay(dialog, true)
  local function tick()
    spawnWave()
    TimerDialogSetTitle(dialog, "Wave " .. (wave + 1))
    if wave == 1 then TimerStart(timer, WAVE_EVERY, true, safe(tick)) end
  end
  TimerStart(timer, FIRST_WAVE, false, safe(tick))
  every(3.0, recallGuards)
  say("Hold out against endless waves. To win, march to the center and kill the enemy king. He grows stronger every wave.")
end

-- 1v1

function onSend(id)
  local u = GetTrainedUnit()
  local gain = sendIncome[GetUnitTypeId(u)]
  if not gain or gameOver then return end
  local target = 1 - id
  local x, y = spawnPoint(target, GetRandomInt(1, 10))
  SetUnitOwner(u, Player(3 + id), false) -- keeps the sender's color
  SetUnitPosition(u, x, y)
  addAttacker(u, target)
  income[id] = income[id] + gain
end

function startVersus()
  sendIncome = {}
  for _, s in ipairs(SENDS) do sendIncome[FourCC(s.id)] = s.income end
  for id = 0, 1 do
    local trained = CreateTrigger()
    TriggerRegisterPlayerUnitEvent(trained, Player(id), EVENT_PLAYER_UNIT_TRAIN_FINISH, nil)
    TriggerAddAction(trained, safe(function() onSend(id) end))
  end
  -- Marks the neutral site where sends appear.
  CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("ncp3"), 0.0, 0.0, 270.0)
  local timer = CreateTimer()
  local dialog = CreateTimerDialog(timer)
  TimerDialogSetTitle(dialog, "Next income")
  TimerDialogDisplay(dialog, true)
  TimerStart(timer, INCOME_EVERY, true, nil)
  say("Destroy every enemy building to win. Build a War Camp to send units and raise your income.")
end

-- Choosing mode, race and base

function ask(id, title, options, onPick)
  local dialog, done = DialogCreate(), false
  local function pick(choice)
    if done then return end
    done = true
    DialogDisplay(Player(id), dialog, false)
    onPick(choice)
  end
  DialogSetMessage(dialog, title)
  for i, option in ipairs(options) do
    local clicked = CreateTrigger()
    TriggerRegisterDialogButtonEvent(clicked, DialogAddButton(dialog, option.name, option.key and string.byte(option.key) or 0))
    TriggerAddAction(clicked, safe(function() pick(i) end))
  end
  DialogDisplay(Player(id), dialog, true)
  after(PICK_TIME, function() pick(1) end)
end

function beginMatch()
  if started then return end
  for _, id in ipairs(playing()) do
    if not race[id] or not site[id] then return end
  end
  started = true
  local function relate(a, b, state)
    SetPlayerAllianceStateBJ(Player(a), Player(b), state)
    SetPlayerAllianceStateBJ(Player(b), Player(a), state)
  end
  relate(0, 1, mode == "co-op" and bj_ALLIANCE_ALLIED_VISION or bj_ALLIANCE_UNALLIED)
  relate(3, 4, bj_ALLIANCE_ALLIED) -- sends pass each other on the road
  for id = 0, 1 do
    relate(id, 2, bj_ALLIANCE_UNALLIED)
    relate(id, 3 + id, bj_ALLIANCE_ALLIED_VISION)
    relate(id, 4 - id, bj_ALLIANCE_UNALLIED)
    income[id] = BASE_INCOME
    if mode == "co-op" then SetPlayerTechMaxAllowed(Player(id), FourCC("oC01"), 0) end
  end
  startBuildings()
  MeleeStartingHeroLimit()
  for _, id in ipairs(playing()) do limitUnits(id) end -- after the line above, which sets hero limits
  SetFloatGameState(GAME_STATE_TIME_OF_DAY, 8.0)
  for _, id in ipairs(playing()) do createBase(id) end
  fillMines()
  every(30.0, fillMines)
  if mode == "co-op" then startCoop() else startVersus() end
  every(INCOME_EVERY, payIncome)
  every(5.0, pushAttackers)
  every(1.0, checkBases)
end

-- In co-op both players share the base the host picks.
function chooseRaces()
  local host = playing()[1]
  for _, id in ipairs(playing()) do
    ask(id, "Choose your race", RACES, function(choice)
      race[id] = choice
      if mode == "1v1" or id == host then
        chooseSite(id, 1)
      else
        if not site[id] then tell(id, GetPlayerName(Player(host)) .. " is choosing your shared base.") end
        beginMatch()
      end
    end)
  end
end

-- Six sites per page, because twelve buttons may not fit on screen.
function chooseSite(id, page)
  local options = {}
  for hour = page * 6 - 5, page * 6 do
    if not (site[1 - id] and site[1 - id].hour == hour) then
      options[#options + 1] = { name = hour .. " o'clock", hour = hour }
    end
  end
  options[#options + 1] = { name = "More bases" }
  ask(id, "Choose your base", options, function(choice)
    local hour = options[choice].hour
    if not hour then
      chooseSite(id, 3 - page)
    elseif site[1 - id] and site[1 - id].hour == hour then
      tell(id, "That base was just taken. Pick another.")
      chooseSite(id, page)
    else
      site[id] = siteAt(hour)
      if mode == "co-op" then site[1 - id] = site[id] end
      beginMatch()
    end
  end)
end

function chooseMode()
  local ids = playing()
  local modes = { { name = "Co-op against waves", key = "C", mode = "co-op" } }
  if #ids == 2 then modes[2] = { name = "1v1", key = "V", mode = "1v1" } end
  if #ids == 2 then say(GetPlayerName(Player(ids[1])) .. " is choosing the mode.") end
  ask(ids[1], "Choose a mode", modes, function(choice)
    mode = modes[choice].mode
    chooseRaces()
  end)
end

function watchLeavers()
  for id = 0, 1 do
    local left = CreateTrigger()
    TriggerRegisterPlayerEvent(left, Player(id), EVENT_PLAYER_LEAVE)
    TriggerAddAction(left, safe(function()
      say(GetPlayerName(Player(id)) .. " left the game.")
      if started then knockOut(id) elseif mode then beginMatch() end
    end))
  end
end

function main()
  SetCameraBounds(
    -9472.0 + GetCameraMargin(CAMERA_MARGIN_LEFT), -9728.0 + GetCameraMargin(CAMERA_MARGIN_BOTTOM),
    9472.0 - GetCameraMargin(CAMERA_MARGIN_RIGHT), 9216.0 - GetCameraMargin(CAMERA_MARGIN_TOP),
    -9472.0 + GetCameraMargin(CAMERA_MARGIN_LEFT), 9216.0 - GetCameraMargin(CAMERA_MARGIN_TOP),
    9472.0 - GetCameraMargin(CAMERA_MARGIN_RIGHT), -9728.0 + GetCameraMargin(CAMERA_MARGIN_BOTTOM))
  SetDayNightModels(
    "Environment\\DNC\\DNCLordaeron\\DNCLordaeronTerrain\\DNCLordaeronTerrain.mdl",
    "Environment\\DNC\\DNCLordaeron\\DNCLordaeronUnit\\DNCLordaeronUnit.mdl")
  NewSoundEnvironment("Default")
  SetAmbientDaySound("LordaeronSummerDay")
  SetAmbientNightSound("LordaeronSummerNight")
  SetMapMusic("Music", true, 0)
  InitBlizzard()
  safe(createForests)()
  safe(watchLeavers)()
  after(1.0, chooseMode)
end

START_HOURS = { [0] = 8, [1] = 4 }

function config()
  SetMapName("Endless Gold")
  SetMapDescription("Unlimited gold mines. Send armies at each other, or hold out together against endless waves and kill the enemy king.")
  SetPlayers(3)
  SetTeams(2)
  SetGamePlacement(MAP_PLACEMENT_TEAMS_TOGETHER)
  for id = 0, 2 do
    local p = Player(id)
    local s = START_HOURS[id] and siteAt(START_HOURS[id]) or { x = 0.0, y = 0.0 }
    DefineStartLocation(id, s.x, s.y)
    SetPlayerStartLocation(p, id)
    ForcePlayerStartLocation(p, id)
    SetPlayerColor(p, ConvertPlayerColor(id))
    SetPlayerRacePreference(p, id == 2 and RACE_PREF_UNDEAD or RACE_PREF_HUMAN)
    SetPlayerRaceSelectable(p, false)
    SetPlayerController(p, id == 2 and MAP_CONTROL_COMPUTER or MAP_CONTROL_USER)
    SetPlayerTeam(p, id == 2 and 1 or 0)
  end
end
