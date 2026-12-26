-- Choosing mode, race and base

-- Returns a function that closes the menu. untimed: the caller decides when time is up.
function ask(id, title, options, onPick, untimed)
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
  if not untimed then after(PICK_TIME, function() pick(1, true) end) end
  return function()
    done = true
    DialogDisplay(Player(id), dialog, false)
  end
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
  for _, id in ipairs(playing()) do if mode == "versus" then side[id] = not teams and id or bots[id] and "computers" or "people" end end
  for id = 0, SLOTS - 1 do
    local army = FOE + 1 + id
    relate(id, FOE, foes)
    relate(army, FOE, foes) -- armies fight the creeps they meet, in both modes (Matt)
    for other = 0, SLOTS - 1 do
      relate(id, FOE + 1 + other, (together or other == id or sameSide(id, other)) and friends or foes)
      if other > id then
        local allies = together or sameSide(id, other)
        relate(id, other, allies and friends or foes)
        relate(army, FOE + 1 + other, allies and bj_ALLIANCE_ALLIED or foes) -- armies that meet on the road fight (Matt)
      end
    end
    income[id] = BASE_INCOME
    queued[id] = {}
    SetPlayerState(Player(id), PLAYER_STATE_FOOD_CAP_CEILING, 100000)
  end
  -- One step that fails must not keep the others, and the bases, from appearing.
  for _, step in ipairs({ startPassages, startBuildings, startArmies, startBounty, startRacial }) do safe(step)() end
  MeleeStartingHeroLimit()
  watched, trainingHero = {}, {}
  -- The game's own limit of three heroes is off: it seemed to count a titan (Chubes). limitHeroes does it.
  for _, id in ipairs(playing()) do SetPlayerTechMaxAllowed(Player(id), FourCC("HERO"), -1) end
  for _, id in ipairs(playing()) do
    for _, hero in ipairs(TAVERN_HEROES) do SetPlayerTechMaxAllowed(Player(id), FourCC(hero), 1) end
    for _, hero in ipairs(CUSTOM_HEROES) do SetPlayerTechMaxAllowed(Player(id), FourCC(hero), 1) end
    SetPlayerTechMaxAllowed(Player(id), FourCC(RANDOM_HERO), 1)
    titansBought[id], titanOut[id], titanRest[id] = 0, 0, 0
    priceTitans(id)
  end
  every(1.0, checkTitans)
  SetFloatGameState(GAME_STATE_TIME_OF_DAY, 8.0)
  for _, id in ipairs(playing()) do safe(function() createBase(id) end)() end
  fillMines()
  every(30.0, fillMines)
  if mode == "co-op" then startCoop() else startVersus() end
  startRounds()
  startScores()
  startComputers()
  every(INCOME_EVERY, payIncome)
  every(PUSH_EVERY / PUSH_TURNS, function() command(pushNext) end) -- command, because heroes in the army are still the player's
  every(1.0, function() command(followRoads) end)
  every(CAST_EVERY / CAST_TURNS, function() command(castSpells) end)
  every(1.0, checkBases)
  every(1.0, function() command(recallArmies) end, 0.4)
  isHall = {}
  for _, r in ipairs(RACES) do isHall[FourCC(r.hall)] = true end
  for _, tier in ipairs(TIER_HALLS) do for _, hall in ipairs(tier) do isHall[FourCC(hall)] = true end end
  every(1.0, restUnits, 0.3)
end

-- Two pages, because Random was button 13 and did nothing (Chubes). A menu is said to handle 12.
RACES_A_PAGE = 7

tookRandom = {} -- players who picked Random

function chooseRaces()
  tookRandom = {}
  for _, id in ipairs(people()) do
    local close
    local function pick(choice, idle)
      if race[id] then return end
      if idle then say(GetPlayerName(Player(id)) .. " did not pick a race in time and plays |cffffcc00" .. RACES[choice].name .. "|r.") end
      if choice == 0 then
        choice, tookRandom[id] = GetRandomInt(1, #RACES), true
        tell(id, "Your random race: |cffffcc00" .. RACES[choice].name .. "|r. You start with " .. RANDOM_GOLD .. " extra gold.")
      end
      race[id] = choice
      loadRace(choice)
      beginMatch()
      if started then return end
      local waiting = {} -- so that a pick never looks like it did nothing
      for _, other in ipairs(playing()) do if not race[other] then waiting[#waiting + 1] = GetPlayerName(Player(other)) end end
      tell(id, "You play |cffffcc00" .. RACES[choice].name .. "|r. Waiting for " .. table.concat(waiting, ", ") .. ".")
    end
    local function page(first)
      local options, last = {}, math.min(first + RACES_A_PAGE - 1, #RACES)
      if first == 1 then options[1] = { name = "Random (+" .. RANDOM_GOLD .. " gold)", key = "R", race = 0 } end
      for i = first, last do options[#options + 1] = { name = RACES[i].name, key = RACES[i].key, race = i } end
      options[#options + 1] = last < #RACES and { name = "More races", page = last + 1 } or { name = "Back", page = 1 }
      close = ask(id, "Choose your race", options, function(n)
        if options[n].page then page(options[n].page) else pick(options[n].race) end
      end, true)
    end
    page(1)
    after(PICK_TIME, function() -- one clock for all pages
      if race[id] or not isPlaying(id) then return end
      close()
      pick(1, true)
    end)
  end
end

-- The game gives every computer the same random numbers, so all of them deal the same bases.
function randomBase(free) return GetRandomInt(1, #free) end

-- Everyone starts in a random base of their own (Chubes). Only allies hear who is where. In Players vs computers, people start
-- together (Chubes): two in a base, which has two places for a town hall and a mine for each, and the next two in the base beside it, through an open passage.
function dealBases()
  local free, shared = {}, {}
  plot = {}
  if teams then
    local big = {}
    -- No passage leads from the last base to the first, so the row of shared bases must not go past the end.
    local last = #BASES + 1 - (#people() + 1) // 2
    for i, base in ipairs(BASES) do if base.big and i <= last then big[#big + 1] = i end end
    if #big == 0 then big[1] = 1 end
    local first = big[randomBase(big)]
    for n, id in ipairs(people()) do
      local i = first + (n - 1) // 2
      site[id], plot[id], shared[i] = BASES[i], (n - 1) % 2 + 1, true
    end
  end
  for i, base in ipairs(BASES) do if not shared[i] then free[#free + 1] = base end end
  for _, id in ipairs(playing()) do
    if not plot[id] then site[id], plot[id] = table.remove(free, randomBase(free, id)), 1 end
    local base = site[id]
    for _, other in ipairs(playing()) do
      if other == id then
        tell(id, "You start at |cffffcc00" .. base.name .. "|r.")
      elseif mode == "co-op" or teams and not bots[id] and not bots[other] then
        tell(other, GetPlayerName(Player(id)) .. " starts at " .. base.name .. ".")
      end
    end
  end
end

function chooseMode()
  local ids = people()
  if #ids == 0 then return end
  chooser = ids[1]
  local modes = { { name = "Co-op against waves", key = "C", mode = "co-op" } }
  if #ids + #seatedComputers() >= 2 then
    modes[2] = { name = "Free for all", key = "F", mode = "versus" }
  else
    say("For Free for all, add players or computers in the lobby.")
  end
  if #ids + #seatedComputers() >= 3 and #seatedComputers() > 0 then
    modes[3] = { name = "Players vs computers", key = "P", mode = "versus", teams = true }
  end
  if #ids >= 2 then say(GetPlayerName(Player(ids[1])) .. " is choosing the mode.") end
  ask(ids[1], "Choose a mode", modes, function(choice)
    mode, teams = modes[choice].mode, modes[choice].teams or false
    if mode == "versus" then
      seatComputers()
    elseif #seatedComputers() > 0 then
      say("Computer players only join Free for all and Players vs computers.")
    end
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

-- The only computer players are those from the lobby (Chubes). A slot nobody took has no base.
function seatComputers()
  for n, id in ipairs(seatedComputers()) do
    bots[id] = newComputer(lobbyLevel(id))
    race[id] = GetRandomInt(1, #RACES)
    loadRace(race[id])
    SetPlayerName(Player(id), "Computer " .. n .. " (" .. RACES[race[id]].name .. ", " .. bots[id].level.name .. ")")
  end
end

function watchLeavers()
  for id = 0, SLOTS - 1 do
    local left = CreateTrigger()
    TriggerRegisterPlayerEvent(left, Player(id), EVENT_PLAYER_LEAVE)
    TriggerAddAction(left, safe(function()
      departed[id] = true
      say(GetPlayerName(Player(id)) .. " left the game.")
      if started then return knockOut(id) end
      if mode then beginMatch() elseif id == chooser then chooseMode() end
    end))
  end
end

-- Every second until the match starts, so that nobody waits for a player who is gone, whatever the game told us about it.
function watchStart()
  if started then return end
  if mode then beginMatch() elseif chooser and not isPerson(chooser) then chooseMode() end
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
  timed("game", InitBlizzard)
  for id = 0, FOE do SetPlayerColor(Player(id), ConvertPlayerColor(id)) end -- the lobby lets people change it
  SetPlayerName(Player(FOE), "The Wave")
  timed("trees", safe(createForests))
  safe(startSnow)()
  -- These were part of the start of the match, on top of everything else that appears then (Marty: lag at the beginning).
  SetBlight(Player(FOE), KING_SPOT[1], KING_SPOT[2], 3350.0, true)
  safe(decorateFort)()
  safe(decorateMap)()
  safe(clearPassages)()
  safe(watchLeavers)()
  after(2.0, function() loadSlowly(LOAD_ALWAYS) end)
  after(3.0, tellTimes)
  after(1.0, chooseMode)
  every(1.0, watchStart, 1.5)
end

START_BASES = { [0] = 1, [1] = 4, [2] = 2, [3] = 10, [4] = 8, [5] = 6, [6] = 7, [7] = 9, [8] = 3, [9] = 5 }

function config()
  SetMapName("Endless Gold")
  SetMapDescription("Unlimited gold mines and thirteen races. You lead the heroes and build the towers and walls; the units you train march on the enemy by themselves. Co-op: survive the waves and kill the enemy king. Free for all: be the last one standing. Players vs computers: all people together against the computers in the lobby.")
  -- The enemy is not in the lobby, or its slot shows as open (Chubes). Like the armies, it only owns units.
  SetPlayers(SLOTS)
  SetTeams(1)
  SetGamePlacement(MAP_PLACEMENT_TEAMS_TOGETHER)
  for id = 0, SLOTS - 1 do
    local p = Player(id)
    local spot = BASES[START_BASES[id]].halls[1]
    DefineStartLocation(id, spot[1], spot[2])
    SetPlayerStartLocation(p, id)
    ForcePlayerStartLocation(p, id)
    SetPlayerColor(p, ConvertPlayerColor(id))
    SetPlayerRacePreference(p, RACE_PREF_HUMAN)
    SetPlayerRaceSelectable(p, false)
    SetPlayerController(p, MAP_CONTROL_USER)
    SetPlayerTeam(p, 0)
  end
end
