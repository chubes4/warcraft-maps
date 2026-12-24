-- First Wave: smallest map that proves our build loads and plays.
-- Players 0 and 1 are humans on one team. Player 2 is the computer wave.

WAVE_DELAY = 15
WAVE_UNITS_PER_PLAYER = 4
HERO_LEVEL = 10
HERO_TYPES = { [0] = "Hpal", [1] = "Hmkg" }
WAVE_UNIT = "ugho"
STARTS = { [0] = { -512.0, -1536.0 }, [1] = { 512.0, -1536.0 }, [2] = { 0.0, 1792.0 } }

heroes = {}
waveUnits = {}
waveAlive = 0
waveSpawned = false
gameOver = false

-- Warcraft hides Lua errors, so show them on screen for playtests.
function safe(fn)
  return function()
    local ok, err = pcall(fn)
    if not ok then print("|cffff4040Script error:|r " .. tostring(err)) end
  end
end

function say(text)
  DisplayTimedTextToForce(GetPlayersAll(), 10.0, text)
end

function isAlive(u)
  return GetUnitState(u, UNIT_STATE_LIFE) > 0.405
end

function isPlaying(id)
  return GetPlayerSlotState(Player(id)) == PLAYER_SLOT_STATE_PLAYING
    and GetPlayerController(Player(id)) == MAP_CONTROL_USER
end

function endGame(won)
  if gameOver then return end
  gameOver = true
  for id = 0, 1 do
    if isPlaying(id) then
      if won then
        CustomVictoryBJ(Player(id), true, true)
      else
        CustomDefeatBJ(Player(id), "The wave got through.")
      end
    end
  end
end

function livingHero()
  for id = 0, 1 do
    if heroes[id] and isAlive(heroes[id]) then return heroes[id] end
  end
  return nil
end

function orderWave()
  local target = livingHero()
  if gameOver or not target then return end
  for _, u in ipairs(waveUnits) do
    if isAlive(u) then
      IssuePointOrder(u, "attack", GetUnitX(target), GetUnitY(target))
    end
  end
end

function spawnWave()
  local count = 0
  for id = 0, 1 do
    if isPlaying(id) then count = count + WAVE_UNITS_PER_PLAYER end
  end
  for i = 1, count do
    local x = STARTS[2][1] + ((i - 1) % 4) * 128.0 - 192.0
    local y = STARTS[2][2] - math.floor((i - 1) / 4) * 128.0
    waveUnits[i] = CreateUnit(Player(2), FourCC(WAVE_UNIT), x, y, 270.0)
  end
  waveAlive = count
  waveSpawned = true
  say("The wave is coming from the north!")
  orderWave()
  TimerStart(CreateTimer(), 5.0, true, safe(orderWave))
end

function onDeath()
  local dead = GetTriggerUnit()
  if GetOwningPlayer(dead) == Player(2) then
    waveAlive = waveAlive - 1
    if waveSpawned and waveAlive <= 0 then endGame(true) end
  elseif not livingHero() then
    endGame(false)
  end
end

function startGame()
  for id = 0, 1 do
    SetPlayerAllianceStateBJ(Player(id), Player(2), bj_ALLIANCE_UNALLIED)
    SetPlayerAllianceStateBJ(Player(2), Player(id), bj_ALLIANCE_UNALLIED)
    SetPlayerAllianceStateBJ(Player(id), Player(1 - id), bj_ALLIANCE_ALLIED_VISION)
    if isPlaying(id) then
      local x, y = STARTS[id][1], STARTS[id][2]
      heroes[id] = CreateUnit(Player(id), FourCC(HERO_TYPES[id]), x, y, 90.0)
      SetHeroLevel(heroes[id], HERO_LEVEL, false)
      SetCameraPositionForPlayer(Player(id), x, y)
      SelectUnitForPlayerSingle(heroes[id], Player(id))
    end
  end

  local deaths = CreateTrigger()
  TriggerRegisterAnyUnitEventBJ(deaths, EVENT_PLAYER_UNIT_DEATH)
  TriggerAddAction(deaths, safe(onDeath))

  local timer = CreateTimer()
  local dialog = CreateTimerDialog(timer)
  TimerDialogSetTitle(dialog, "Wave arrives in")
  TimerDialogDisplay(dialog, true)
  TimerStart(timer, WAVE_DELAY, false, safe(function()
    DestroyTimerDialog(dialog)
    spawnWave()
  end))
  say("Spend your hero's skill points. Kill the wave to win.")
end

function main()
  SetCameraBounds(
    -3328.0 + GetCameraMargin(CAMERA_MARGIN_LEFT), -3584.0 + GetCameraMargin(CAMERA_MARGIN_BOTTOM),
    3328.0 - GetCameraMargin(CAMERA_MARGIN_RIGHT), 3072.0 - GetCameraMargin(CAMERA_MARGIN_TOP),
    -3328.0 + GetCameraMargin(CAMERA_MARGIN_LEFT), 3072.0 - GetCameraMargin(CAMERA_MARGIN_TOP),
    3328.0 - GetCameraMargin(CAMERA_MARGIN_RIGHT), -3584.0 + GetCameraMargin(CAMERA_MARGIN_BOTTOM))
  SetDayNightModels(
    "Environment\\DNC\\DNCLordaeron\\DNCLordaeronTerrain\\DNCLordaeronTerrain.mdl",
    "Environment\\DNC\\DNCLordaeron\\DNCLordaeronUnit\\DNCLordaeronUnit.mdl")
  NewSoundEnvironment("Default")
  SetAmbientDaySound("LordaeronSummerDay")
  SetAmbientNightSound("LordaeronSummerNight")
  SetMapMusic("Music", true, 0)
  InitBlizzard()
  TimerStart(CreateTimer(), 0.0, false, safe(startGame))
end

function config()
  SetMapName("First Wave (test)")
  SetMapDescription("Load test. One hero each, one wave. Kill the wave to win.")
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
