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

