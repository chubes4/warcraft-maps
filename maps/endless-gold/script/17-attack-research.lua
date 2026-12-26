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
  avenging, struck, rampage, focus, stored, staggered, staggering = {}, {}, {}, {}, {}, {}, {}
  lastAttack, galloping, wounds, bleeding = {}, {}, {}, {}
  hasty, cuts, repelled, faded, pierced = {}, {}, {}, {}, {}
  titanTypes = {}
  for _, titan in ipairs(TITANS) do titanTypes[FourCC(titan)] = true end
  -- Looked up on every hit, so the ids are worked out once.
  rockerTypes, rapidTypes = {}, {}
  for _, hero in ipairs(ROCKERS) do rockerTypes[FourCC(hero)] = true end
  for hero, part in pairs(RAPID_FIRE) do rapidTypes[FourCC(hero)] = part end -- the order does not matter
  local damaged = CreateTrigger()
  for id = 0, FOE + SLOTS do TriggerRegisterPlayerUnitEvent(damaged, Player(id), EVENT_PLAYER_UNIT_DAMAGED, nil) end
  TriggerAddAction(damaged, safe(function() onDamage() onLastDamage() end))
  soaking, undying, lit, rhythm = {}, {}, {}, {}
  every(0.5, function()
    racialClock = racialClock + 0.5
    if racialClock % TIDE_EVERY == 0 then tideComesIn() end
    feelBlows()
    bleedWounds()
  end)
  every(1.0, tendArmies, 0.55)
end

