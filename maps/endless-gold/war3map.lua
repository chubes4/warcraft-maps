-- Endless Gold. Players 0 and 1 are humans. Player 2 owns the co-op enemy.
-- Players 3 and 4 are empty slots that own the units players 0 and 1 send in 1v1.
-- SENDS comes from objects.js.

FIRST_WAVE = 180.0
WAVE_EVERY = 60.0
START_GOLD = 1000
START_LUMBER = 500
PICK_TIME = 30.0
TREE_REGROW = 180.0
MAX_WAVE_UNITS = 100
BASE_INCOME = 100
INCOME_EVERY = 60.0
WAVE_INCOME = 10 -- co-op income grows this much each wave
SITE_RADIUS = 7000.0
CENTER_SPAWN = 1000.0

RACES = {
  { name = "Human", key = "H", hall = "htow", worker = "hpea" },
  { name = "Orc", key = "O", hall = "ogre", worker = "opeo" },
  { name = "Night Elf", key = "N", hall = "etol", worker = "ewsp" },
  { name = "Undead", key = "U", hall = "unpl", worker = "uaco", blight = true },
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

function checkBases()
  if gameOver then return end
  for _, id in ipairs(standing()) do
    if GetPlayerStructureCount(Player(id), true) == 0 then knockOut(id) end
  end
end

-- Map setup

treeSpots = {}

function growTree(x, y)
  local tree = CreateDestructable(FourCC("LTlt"), x, y, GetRandomReal(0.0, 360.0), GetRandomReal(0.9, 1.1), GetRandomInt(0, 9))
  treeSpots[tree] = { x = x, y = y }
  TriggerRegisterDeathEvent(treeFell, tree)
end

function regrow(tree)
  -- Wait if something is standing or built here.
  local spot, g = treeSpots[tree], CreateGroup()
  GroupEnumUnitsInRange(g, spot.x, spot.y, 192.0, nil)
  local blocked = FirstOfGroup(g) ~= nil
  DestroyGroup(g)
  if blocked then
    after(20.0, function() regrow(tree) end)
  else
    DestructableRestoreLife(tree, GetDestructableMaxLife(tree), true)
  end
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
    after(TREE_REGROW, function() regrow(tree) end)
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
    SetBlight(p, s.x, s.y, 1024.0, true)
  end
  for i = 1, mode == "co-op" and 2 or 1 do
    local x, y = sitePoint(s, 0.0, i == 1 and 960.0 or -960.0)
    mines[#mines + 1] = CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("ngol"), x, y, 270.0)
  end
  CreateUnit(p, FourCC(r.hall), s.x, s.y, 270.0)
  for i = 1, 5 do
    local x, y = sitePoint(s, (i - 3) * 72.0, 448.0)
    CreateUnit(p, FourCC(r.worker), x, y, 270.0)
  end
  SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, START_GOLD)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_LUMBER, START_LUMBER)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_HERO_TOKENS, 1) -- first hero is free
  SetCameraPositionForPlayer(p, s.x, s.y)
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
  BlzSetUnitMaxHP(u, math.floor(BlzGetUnitMaxHP(u) * hpFactor))
  SetUnitState(u, UNIT_STATE_LIFE, GetUnitState(u, UNIT_STATE_MAX_LIFE))
  BlzSetUnitBaseDamage(u, math.floor(BlzGetUnitBaseDamage(u, 0) * damageFactor), 0)
end

function growKing()
  if not isAlive(king) then return end
  BlzSetUnitMaxHP(king, BlzGetUnitMaxHP(king) + 150)
  SetUnitState(king, UNIT_STATE_LIFE, GetUnitState(king, UNIT_STATE_LIFE) + 150.0)
  BlzSetUnitBaseDamage(king, BlzGetUnitBaseDamage(king, 0) + 2, 0)
end

-- Ghouls first, then crypt fiends, abominations and frost wyrms join in.
function waveUnitType(n, i)
  if n >= 15 and i % 6 == 0 then return "ufro" end
  if n >= 9 and i % 3 == 0 then return "uabo" end
  if n >= 4 and i % 2 == 0 then return "ucry" end
  return "ugho"
end

function waveSize(n)
  return math.min(4 + math.floor(n * 0.75), 20)
end

function wavePower(n)
  return 1.0 + math.max(0, n - 8) * 0.06
end

function targetFor(id)
  if not out[id] and isPlaying(id) then return id end
  return standing()[1]
end

function findBuilding(id)
  local g, found = CreateGroup(), nil
  GroupEnumUnitsOfPlayer(g, Player(id), nil)
  local u = FirstOfGroup(g)
  while u and not found do
    if IsUnitType(u, UNIT_TYPE_STRUCTURE) and isAlive(u) then found = u end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

-- Every attacker marches from the center. n spreads a group out in rows of five.
function spawnPoint(id, n)
  local s = site[id]
  local out = CENTER_SPAWN - math.floor((n - 1) / 5) * 112.0
  local side = ((n - 1) % 5 - 2) * 112.0
  return s.ox * out - s.oy * side, s.oy * out + s.ox * side
end

function addAttacker(u, id)
  attackers[#attackers + 1] = { unit = u, target = id }
  IssuePointOrder(u, "attack", site[id].x, site[id].y)
end

-- Sends idle attackers at whatever is still standing.
function pushAttackers()
  if gameOver then return end
  local living = {}
  for _, a in ipairs(attackers) do
    if isAlive(a.unit) then
      living[#living + 1] = a
      if GetUnitCurrentOrder(a.unit) == 0 then
        local id = targetFor(a.target)
        local building = id and findBuilding(id)
        if building then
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
  for _, id in ipairs(standing()) do
    for i = 1, waveSize(wave) do
      if #attackers >= MAX_WAVE_UNITS then break end
      local x, y = spawnPoint(id, i)
      local u = CreateUnit(Player(2), FourCC(waveUnitType(wave, i)), x, y, 270.0)
      if wavePower(wave) > 1.0 then strengthen(u, wavePower(wave), wavePower(wave)) end
      addAttacker(u, id)
    end
    income[id] = income[id] + WAVE_INCOME
  end
  growKing()
  say("Wave " .. wave .. " is attacking!")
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
  MeleeStartingHeroLimit()
  SetFloatGameState(GAME_STATE_TIME_OF_DAY, 8.0)
  for _, id in ipairs(playing()) do createBase(id) end
  fillMines()
  every(30.0, fillMines)
  if mode == "co-op" then startCoop() else startVersus() end
  every(INCOME_EVERY, payIncome)
  every(5.0, pushAttackers)
  every(1.0, checkBases)
end

function chooseRaces()
  for _, id in ipairs(playing()) do
    ask(id, "Choose your race", RACES, function(choice)
      race[id] = choice
      chooseSite(id, 1)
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
