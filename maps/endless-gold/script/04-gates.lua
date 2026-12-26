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

-- No buildings in the way. Runs under the loading screen.
function clearPassages()
  for _, p in ipairs(PASSAGES) do
    for _, r in ipairs(p.rooms) do
      for x = r[1] + 16.0, r[3], 32.0 do
        for y = r[2] + 16.0, r[4], 32.0 do SetTerrainPathable(x, y, PATHING_TYPE_BUILDABILITY, false) end
      end
    end
  end
end

-- Passages between neighboring bases (Chubes). Each has a gate that nobody owns or can attack: two doors side by side.
-- It is open while friends live on both sides, and shut otherwise, also next to an empty base.
function startPassages()
  for _, p in ipairs(PASSAGES) do
    p.open, p.parts = false, {}
    for i, off in ipairs({ -128.0, 128.0 }) do
      local part = { x = p.across and p.x or p.x + off, y = p.across and p.y + off or p.y, wide = not p.across }
      part.door = CreateDestructable(FourCC(part.wide and "BHG3" or "BHT3"), part.x, part.y, part.wide and 270.0 or 0.0, 1.0, 0)
      SetDestructableInvulnerable(part.door, true)
      blockDoorway(part, true)
      p.parts[i] = part
    end
  end
  movePassages()
  every(1.0, movePassages)
end

function friendsLiveIn(a, b)
  local found = false
  for _, id in ipairs(standing()) do
    for _, other in ipairs(standing()) do
      if site[id] == BASES[a] and site[other] == BASES[b] then
        if mode ~= "co-op" and not sameSide(id, other) then return false end
        found = true
      end
    end
  end
  return found
end

function movePassages()
  for _, p in ipairs(PASSAGES) do
    local open = friendsLiveIn(p.a, p.b)
    if open ~= p.open then
      p.open = open
      for _, part in ipairs(p.parts) do
        ModifyGateBJ(open and bj_GATEOPERATION_OPEN or bj_GATEOPERATION_CLOSE, part.door)
        blockDoorway(part, not open)
      end
    end
  end
end
