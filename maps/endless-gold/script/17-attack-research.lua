-- Attack research of every race, and tower damage. The game's own weapon upgrades add one more damage die a level, and a
-- die can always roll a 1: the most a unit can deal climbs and the least hardly moves (Chubes). So the research has no
-- effect of its own, and the script adds solid damage every second: an average roll of the die for each level, which moves
-- both numbers by the same amount, and ATTACK_EXTRA on top for units. Summoned units count too. Heroes do not.
-- A merged unit deals mergeWorth times the damage of one, dice included. Its own dice stay, so the rest is solid damage.
function forgeUnit(u, level, extra)
  local state, worth = forged[u] or {}, mergeWorth(merged[u] or 1)
  forged[u] = state
  for weapon = 0, 1 do
    local sides, now = BlzGetUnitDiceSides(u, weapon), BlzGetUnitBaseDamage(u, weapon)
    if sides > 0 then
      -- A different number than the one set here means a new form or a tower's next tier. That number is the new start.
      local w = state[weapon]
      if not w or w.set ~= now then w = { own = now }; state[weapon] = w end
      local damage = w.own + level * (sides + 1) // 2 + level * extra
      if worth > 1 then
        local dice = BlzGetUnitDiceNumber(u, weapon) * (sides + 1) / 2
        damage = math.floor((damage + dice) * worth - dice + 0.5)
      end
      w.set = math.min(1000000000, damage)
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
          -- The risen fallen already have half the damage they had alive. Other skeletons do not.
          elseif not IsUnitType(u, UNIT_TYPE_HERO) and not menuSwap[GetUnitTypeId(u)] and not risenFallen[u] then
            forgeUnit(u, level, ATTACK_EXTRA)
            gallop(u, id)
            hasten(u, "quick", power(id, "quick"))
          end
        end
        GroupRemoveUnit(g, u)
        u = FirstOfGroup(g)
      end
      DestroyGroup(g)
    end
  end
end

-- What a race's upgrades do for one of its units every second.
function tend(u, id, mine)
  local full = GetUnitState(u, UNIT_STATE_MAX_LIFE)
  if mine.medics and not IsUnitType(u, UNIT_TYPE_MECHANICAL) then heal(u, mine.medics * full) end
  if mine.kegs then heal(u, mine.kegs * full * (racialClock - (lastFight[u] or -KEG_REST) >= KEG_REST and 1 or 0.25)) end
  if mine.stances then hasten(u, "storm", stanceNow() == 0 and mine.stances or 0) end
  if (mine.schooling or mine.enchanted) and isCaster(u) then
    if mine.schooling then SetUnitState(u, UNIT_STATE_MANA, math.min(GetUnitState(u, UNIT_STATE_MAX_MANA), GetUnitState(u, UNIT_STATE_MANA) + mine.schooling * GetUnitState(u, UNIT_STATE_MAX_MANA))) end
    if mine.enchanted then for _, friend in ipairs(unitsNear(GetUnitX(u), GetUnitY(u), WIZARD_FAR, id)) do glowing[friend] = racialClock + 1.5 end end
  end
end

-- Every second: how large each army is, and what upgrades do all the time.
function tendArmies()
  if gameOver then return end
  for _, id in ipairs(standing()) do checkResearch(id) end
  forgeArmies()
  armySize = {}
  for _, a in ipairs(attackers) do if a.from and isAlive(a.unit) then armySize[a.from] = (armySize[a.from] or 0) + (merged[a.unit] or 1) end end
  for _, id in ipairs(standing()) do
    local mine = powers[id]
    if mine and (mine.medics or mine.kegs or mine.stances or mine.schooling or mine.enchanted) then
      for _, owner in ipairs({ id, FOE + 1 + id }) do
        local g = CreateGroup()
        GroupEnumUnitsOfPlayer(g, Player(owner), nil)
        local u = FirstOfGroup(g)
        while u do
          if isAlive(u) and powersOf(u) then tend(u, id, mine) end
          GroupRemoveUnit(g, u)
          u = FirstOfGroup(g)
        end
        DestroyGroup(g)
      end
    end
  end
  pricks()
end

function startRacial()
  powers, armySize, racialClock, forged, risenFallen = {}, {}, 0.0, {}, {}
  soaked, numbed, barrier, strikes = {}, {}, {}, {}
  avenging, stored, staggered, staggering = {}, {}, {}, {}
  beside, glowing, wild, doomed, berserk, charmed, plagued, afraid, sunlit, sunMarks = {}, {}, {}, {}, {}, {}, {}, {}, {}, {}
  busy, robbed, loot, smoked = {}, {}, {}, {}
  lastFight, thorns, plagueRisen, plagueCount = {}, {}, {}, {}
  lastAttack, galloping, wounds, bleeding = {}, {}, {}, {}
  hasty, cuts, repelled, pierced = {}, {}, {}, {}
  titanTypes = {}
  for _, titan in ipairs(TITANS) do titanTypes[FourCC(titan)] = true end
  -- Looked up on every hit, so the ids are worked out once.
  rockerTypes, rapidTypes = {}, {}
  for _, hero in ipairs(ROCKERS) do rockerTypes[FourCC(hero)] = true end
  for hero, part in pairs(RAPID_FIRE) do rapidTypes[FourCC(hero)] = part end -- the order does not matter
  local damaged = CreateTrigger()
  for id = 0, FOE + SLOTS do TriggerRegisterPlayerUnitEvent(damaged, Player(id), EVENT_PLAYER_UNIT_DAMAGED, nil) end
  TriggerAddAction(damaged, safe(function() onDamage() onLastDamage() end))
  soaking, undying, lit, rhythm, chained = {}, {}, {}, {}, {}
  every(0.5, function()
    racialClock = racialClock + 0.5
    if racialClock % TIDE_EVERY == 0 then tideComesIn() end
    feelBlows()
    bleedWounds()
    holdWounds()
  end)
  every(1.0, tendArmies, 0.55)
end

