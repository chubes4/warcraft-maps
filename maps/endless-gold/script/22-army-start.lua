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

-- A spell learned just now is switched on for the units already marching.
function switchOn(id)
  for _, a in ipairs(attackers) do
    if isAlive(a.unit) and GetOwningPlayer(a.unit) == Player(FOE + 1 + id) then autocast(a.unit) end
  end
end

-- What a unit's own upgrades used to add in plain numbers comes with the town hall (Chubes), for the player and their army.
function grantResearch(id)
  local tier, names = heroLimit(id), {}
  if freeTier[id] and freeTier[id] >= tier then return end
  for _, free in ipairs(FREE_RESEARCH[RACES[race[id]].name] or {}) do
    if free[2] <= tier and free[2] > (freeTier[id] or 0) then
      SetPlayerTechResearched(Player(id), FourCC(free[1]), 1)
      SetPlayerTechResearched(Player(FOE + 1 + id), FourCC(free[1]), 1)
      names[#names + 1] = GetObjectName(FourCC(free[1]))
    end
  end
  freeTier[id] = tier
  if tier > 1 and #names > 0 then DisplayTimedTextToPlayer(Player(id), 0.0, 0.0, 12.0, "|cffffcc00Your new town hall makes your units stronger:|r " .. table.concat(names, ", ")) end
end

-- Armies belong to an empty slot, so nobody can order them around. That slot gets its player's research.
-- Research reaches the army when it finishes (shareResearch). This catches any the game did not report, every second.
function checkResearch(id)
  grantResearch(id)
  shareSummons(id)
  local pair, missed = SCORE_RESEARCH[RACES[race[id]].name], false
  local techs = { pair[1], pair[2], "R0US" }
  for _, u in ipairs(RACIAL) do techs[#techs + 1] = u.id end
  for _, tech in ipairs(UNIT_RESEARCH[pair[1]:match("^R0(%u)W$")] or {}) do techs[#techs + 1] = tech end
  for _, name in ipairs(techs) do
    local tech, army = FourCC(name), Player(FOE + 1 + id)
    local level = GetPlayerTechCount(Player(id), tech, true)
    if GetPlayerTechCount(army, tech, true) ~= level then
      SetPlayerTechResearched(army, tech, level)
      missed = true
    end
  end
  if missed then updatePowers(id); switchOn(id) end
end

-- Summons have an attack and a defense upgrade of their own, at the level of their owner's. Heroes summon for the player and
-- the army summons for its slot, so both have it.
function shareSummons(id)
  for n, own in ipairs(SCORE_RESEARCH[RACES[race[id]].name]) do
    local tech, level = FourCC(SUMMON_RESEARCH[n]), GetPlayerTechCount(Player(id), FourCC(own), true)
    for _, owner in ipairs({ id, FOE + 1 + id }) do
      if GetPlayerTechCount(Player(owner), tech, true) ~= level then SetPlayerTechResearched(Player(owner), tech, level) end
    end
  end
end

function shareResearch(id)
  local tech = GetResearched()
  after(0.1, function()
    SetPlayerTechResearched(Player(FOE + 1 + id), tech, GetPlayerTechCount(Player(id), tech, true))
    shareSummons(id)
    updatePowers(id)
    switchOn(id)
  end)
end

function startArmies()
  armyUnits, armyTurn, freeTier, invasions = {}, {}, {}, {}
  for type, price in pairs(UNIT_GOLD) do armyUnits[FourCC(type)] = price end -- the order does not matter
  for _, r in ipairs(RACES) do armyUnits[FourCC(r.worker)] = nil end
  for _, hero in ipairs(ALL_HEROES) do armyUnits[FourCC(hero)] = nil end
  for _, titan in ipairs(TITANS) do
    for _, sale in ipairs(TITAN_SALES[titan]) do titanSold[FourCC(sale)] = titan end
  end
  for _, spell in ipairs(TITAN_SPELLS) do SPELLS[#SPELLS + 1] = spell end
  learnUnitSpells()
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
  if mode == "co-op" then markCreepSpawns() end
  markCheckpoints()
  SetBlight(Player(FOE), KING_SPOT[1], KING_SPOT[2], 3350.0, true)
  decorateFort()
  decorateMap()
  startArena()
  startPalace()
  startSummons()
  startFreeHeroes()
  SetPlayerTechResearched(Player(FOE), FourCC("Ruwb"), 1) -- his Crypt Fiends throw webs (Chubes)
end

