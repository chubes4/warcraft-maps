-- Endless Gold. Players 0 and 1 are humans. Player 2 owns the co-op enemy.

FIRST_WAVE = 180.0
WAVE_EVERY = 60.0
START_GOLD = 1000
START_LUMBER = 500
PICK_TIME = 30.0
TREE_REGROW = 180.0
MAX_WAVE_UNITS = 100
STARTS = { [0] = { -2688.0, -3200.0 }, [1] = { 2688.0, -3200.0 }, [2] = { 0.0, 3584.0 } }

RACES = {
  { name = "Human", key = "H", hall = "htow", worker = "hpea" },
  { name = "Orc", key = "O", hall = "ogre", worker = "opeo" },
  { name = "Night Elf", key = "N", hall = "etol", worker = "ewsp" },
  { name = "Undead", key = "U", hall = "unpl", worker = "uaco", blight = true },
}

mode = nil
race = {}
out = {}
mines = {}
wave = 0
waveUnits = {}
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

function growTree(x, y)
  local tree = CreateDestructable(FourCC("LTlt"), x, y, GetRandomReal(0.0, 360.0), GetRandomReal(0.9, 1.1), GetRandomInt(0, 9))
  local regrow
  regrow = function()
    -- Wait if something is standing or built here.
    local g = CreateGroup()
    GroupEnumUnitsInRange(g, x, y, 192.0, nil)
    local blocked = FirstOfGroup(g) ~= nil
    DestroyGroup(g)
    if blocked then
      after(20.0, regrow)
    else
      DestructableRestoreLife(tree, GetDestructableMaxLife(tree), true)
    end
  end
  local fell = CreateTrigger()
  TriggerRegisterDeathEvent(fell, tree)
  TriggerAddAction(fell, safe(function() after(TREE_REGROW, regrow) end))
end

function createResources()
  for id = 0, 1 do
    local x, y = STARTS[id][1], STARTS[id][2]
    local side = id == 0 and -1 or 1
    mines[id] = CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("ngol"), x + side * 896.0, y, 270.0)
    for row = 0, 9 do
      for col = -9, 9 do
        growTree(x + col * 128.0, y - 960.0 - row * 128.0)
      end
    end
  end
  fillMines()
  every(30.0, fillMines)
end

function fillMines()
  for id = 0, 1 do SetResourceAmount(mines[id], 1000000) end
end

function createBase(id)
  local p, r = Player(id), RACES[race[id]]
  local x, y = STARTS[id][1], STARTS[id][2]
  local side = id == 0 and -1 or 1
  if r.blight then
    SetBlight(p, x, y, 1024.0, true)
  end
  CreateUnit(p, FourCC(r.hall), x, y, 270.0)
  for i = 1, 5 do
    CreateUnit(p, FourCC(r.worker), x + side * 448.0, y + (i - 3) * 72.0, 270.0)
  end
  SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, START_GOLD)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_LUMBER, START_LUMBER)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_HERO_TOKENS, 1) -- first hero is free
  SetCameraPositionForPlayer(p, x, y)
end

-- Co-op

function createKing()
  local enemy, x, y = Player(2), STARTS[2][1], STARTS[2][2]
  king = CreateUnit(enemy, FourCC("n00K"), x, y, 270.0)
  guards = { { unit = king, x = x, y = y } }
  for i = -1, 1 do
    local gx, gy = x + i * 256.0, y - 320.0
    guards[#guards + 1] = { unit = CreateUnit(enemy, FourCC("uabo"), gx, gy, 270.0), x = gx, y = gy }
  end
  for _, spot in ipairs({ { -704.0, -384.0 }, { 704.0, -384.0 }, { -704.0, 384.0 }, { 704.0, 384.0 } }) do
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

function pushWave()
  if gameOver then return end
  local living = {}
  for _, w in ipairs(waveUnits) do
    if isAlive(w.unit) then
      living[#living + 1] = w
      if GetUnitCurrentOrder(w.unit) == 0 then
        local id = targetFor(w.target)
        local building = id and findBuilding(id)
        if building then
          IssuePointOrder(w.unit, "attack", GetUnitX(building), GetUnitY(building))
        end
      end
    end
  end
  waveUnits = living
end

function spawnWave()
  if gameOver then return end
  wave = wave + 1
  pushWave()
  for _, id in ipairs(standing()) do
    local side = id == 0 and -1 or 1
    for i = 1, waveSize(wave) do
      if #waveUnits >= MAX_WAVE_UNITS then break end
      local x = side * (256.0 + ((i - 1) % 5) * 112.0)
      local y = STARTS[2][2] - 768.0 - math.floor((i - 1) / 5) * 112.0
      local u = CreateUnit(Player(2), FourCC(waveUnitType(wave, i)), x, y, 270.0)
      if wavePower(wave) > 1.0 then strengthen(u, wavePower(wave), wavePower(wave)) end
      waveUnits[#waveUnits + 1] = { unit = u, target = id }
      IssuePointOrder(u, "attack", STARTS[id][1], STARTS[id][2])
    end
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
  every(5.0, pushWave)
  every(3.0, recallGuards)
  say("Hold out against endless waves. To win, march north and kill the enemy king. He grows stronger every wave.")
end

-- Choosing mode and race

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
    TriggerRegisterDialogButtonEvent(clicked, DialogAddButton(dialog, option.name, string.byte(option.key)))
    TriggerAddAction(clicked, safe(function() pick(i) end))
  end
  DialogDisplay(Player(id), dialog, true)
  after(PICK_TIME, function() pick(1) end)
end

function beginMatch()
  if started then return end
  for _, id in ipairs(playing()) do
    if not race[id] then return end
  end
  started = true
  local ally = mode == "co-op" and bj_ALLIANCE_ALLIED_VISION or bj_ALLIANCE_UNALLIED
  for id = 0, 1 do
    SetPlayerAllianceStateBJ(Player(id), Player(1 - id), ally)
    SetPlayerAllianceStateBJ(Player(id), Player(2), bj_ALLIANCE_UNALLIED)
    SetPlayerAllianceStateBJ(Player(2), Player(id), bj_ALLIANCE_UNALLIED)
  end
  MeleeStartingHeroLimit()
  SetFloatGameState(GAME_STATE_TIME_OF_DAY, 8.0)
  for _, id in ipairs(playing()) do createBase(id) end
  if mode == "co-op" then
    startCoop()
  else
    say("Destroy every enemy building to win.")
  end
  every(1.0, checkBases)
end

function chooseRaces()
  for _, id in ipairs(playing()) do
    ask(id, "Choose your race", RACES, function(choice)
      race[id] = choice
      beginMatch()
    end)
  end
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
    -5376.0 + GetCameraMargin(CAMERA_MARGIN_LEFT), -5632.0 + GetCameraMargin(CAMERA_MARGIN_BOTTOM),
    5376.0 - GetCameraMargin(CAMERA_MARGIN_RIGHT), 5120.0 - GetCameraMargin(CAMERA_MARGIN_TOP),
    -5376.0 + GetCameraMargin(CAMERA_MARGIN_LEFT), 5120.0 - GetCameraMargin(CAMERA_MARGIN_TOP),
    5376.0 - GetCameraMargin(CAMERA_MARGIN_RIGHT), -5632.0 + GetCameraMargin(CAMERA_MARGIN_BOTTOM))
  SetDayNightModels(
    "Environment\\DNC\\DNCLordaeron\\DNCLordaeronTerrain\\DNCLordaeronTerrain.mdl",
    "Environment\\DNC\\DNCLordaeron\\DNCLordaeronUnit\\DNCLordaeronUnit.mdl")
  NewSoundEnvironment("Default")
  SetAmbientDaySound("LordaeronSummerDay")
  SetAmbientNightSound("LordaeronSummerNight")
  SetMapMusic("Music", true, 0)
  InitBlizzard()
  safe(createResources)()
  safe(watchLeavers)()
  after(0.5, chooseMode)
end

function config()
  SetMapName("Endless Gold")
  SetMapDescription("Unlimited gold mines. Fight each other, or hold out together against endless waves and kill the enemy king.")
  SetPlayers(3)
  SetTeams(2)
  SetGamePlacement(MAP_PLACEMENT_TEAMS_TOGETHER)
  for id = 0, 2 do
    local p = Player(id)
    DefineStartLocation(id, STARTS[id][1], STARTS[id][2])
    SetPlayerStartLocation(p, id)
    ForcePlayerStartLocation(p, id)
    SetPlayerColor(p, ConvertPlayerColor(id))
    SetPlayerRacePreference(p, id == 2 and RACE_PREF_UNDEAD or RACE_PREF_HUMAN)
    SetPlayerRaceSelectable(p, false)
    SetPlayerController(p, id == 2 and MAP_CONTROL_COMPUTER or MAP_CONTROL_USER)
    SetPlayerTeam(p, id == 2 and 1 or 0)
  end
end
