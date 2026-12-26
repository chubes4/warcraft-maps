-- The roads between the fortress and the middle of the map, which everything passes (Matt). In co-op only one gate of the
-- fortress is used, so that everybody fights on one front.
function kingLanes()
  return mode == "co-op" and FRONT_LANE or KING_LANES
end

-- The roads from that waypoint to the entrances of a base.
function lanesOf(base)
  return mode == "co-op" and base.fronts or base.lanes
end

-- Creeps and armies share their roads, so they meet head on. Everything goes through one waypoint.
function creepRoads(id)
  if not fortRoads[id] then
    fortRoads[id] = {}
    -- One road for every gate of the fortress in use. A base has one entrance (Chubes).
    local lanes = lanesOf(site[id])
    for i = 1, math.max(#lanes, #kingLanes()) do
      local road, lane = {}, lanes[(i - 1) % #lanes + 1]
      for _, spot in ipairs(kingLanes()[(i - 1) % #kingLanes() + 1]) do road[#road + 1] = spot end
      for n = 2, #lane do road[#road + 1] = lane[n] end
      fortRoads[id][i] = road
    end
  end
  return fortRoads[id]
end

lastTurn = 0 -- the group the last unit went to (castSpells)
PUSH_EVERY = 5.0 -- seconds until pushAttackers looks at the same unit again
PUSH_TURNS = 50 -- the units take turns in this many groups. All of them in one frame were 173000 calls to the game with 240 in the middle
pushTurn, lastPush = 0, 0 -- the group whose turn it is, and the one the last unit went to

-- target is a player number, or "king" for armies in co-op. from is the player whose army it is, nil for creeps.
function addAttacker(u, target, road, from)
  local a = { unit = u, target = target, road = road, step = 1, from = from, x = 0.0, y = 0.0, still = 0, spells = spellsOf(u) }
  attackers[#attackers + 1] = a
  lastTurn = lastTurn % CAST_TURNS + 1
  a.turn = lastTurn -- also without spells: titans get theirs later
  lastPush = lastPush % PUSH_TURNS + 1
  a.push = lastPush
  autocast(u)
  march(a)
end

-- Another enemy who still stands in the base of a player who is out.
function housemate(id, from)
  for _, other in ipairs(standing()) do if site[other] == site[id] and not sameSide(other, from) then return other end end
end

-- Free for all is a battle for the middle (Chubes). Every army marches there and fights for the fountain. Only while its
-- player controls it, whoever stands there goes on to the next base. Those already past the middle do not turn back.
function toMiddle(a)
  local back = lanesOf(site[a.target])[1]
  a.target, a.road, a.step, a.breaking = "center", {}, 1, nil
  for n = #back, 1, -1 do a.road[#a.road + 1] = back[n] end
  a.road = roadFrom(a.unit, a.road)
end

function fromMiddle(a, foe)
  a.target, a.road, a.step, a.breaking = foe, {}, 1, nil
  local lane = takeTurn(nextRoad, foe, lanesOf(site[foe]))
  for n = 2, #lane do a.road[#a.road + 1] = lane[n] end
end

-- An enemy player's hero or unit in the middle. Asked once for each player every half second.
DEFEND_RANGE = 1500.0
threats = {}
function middleThreat(id)
  local known = threats[id]
  if known and known.at == racialClock then return known.unit end
  known = { at = racialClock }
  threats[id] = known
  for _, u in ipairs(foesAround(Player(id), CENTER[1], CENTER[2], DEFEND_RANGE)) do
    local owner = GetPlayerId(GetOwningPlayer(u))
    if not known.unit and (owner < SLOTS or owner > FOE and owner <= FOE + SLOTS) and IsUnitVisible(u, Player(id)) then known.unit = u end
  end
  return known.unit
end

-- True when the unit got a new goal. Nobody leaves the middle while enemies are in it (Chubes).
function battleForMiddle(a)
  if a.home then return end -- it defends its base
  if a.target == "center" then
    local foe = controls(a.from) and (not a.road or distanceTo(a.unit, CENTER) < MIDDLE_RANGE) and not middleThreat(a.from) and nextFoe(a.from)
    if foe then fromMiddle(a, foe) end
    return foe
  elseif a.from and a.target ~= "king" and out[a.target] then
    local mate = housemate(a.target, a.from)
    if mate then a.target = mate else toMiddle(a) end
    return true
  end
end

-- Every 5 seconds, for those waiting in the middle. Enemies first, then the fountain.
function fightForMiddle(a, idle)
  if a.home then
    if idle then march(a) end
    return
  end
  if #around(a.unit, 700.0) > 0 then
    if idle then march(a) end
  elseif sameSide(holder, a.from) and middleThreat(a.from) then
    local foe = middleThreat(a.from)
    IssuePointOrder(a.unit, "attack", GetUnitX(foe), GetUnitY(foe))
  elseif fountain and not sameSide(holder, a.from) then
    IssueTargetOrder(a.unit, "attack", fountain)
  elseif idle and distanceTo(a.unit, CENTER) > MIDDLE_RANGE then
    march(a)
  end
end

-- What a unit summoned out there fights for in Free for all, and the road there: the base it is closest to, or the middle.
function closestGoal(u, id)
  local goal, away = "center", distanceTo(u, CENTER)
  for _, other in ipairs(standing()) do
    for _, lane in ipairs(lanesOf(site[other])) do
      for n = 2, #lane do
        local d = distanceTo(u, lane[n])
        if d < away then goal, away = other, d end
      end
    end
  end
  if goal == "center" or sameSide(goal, id) then return "center", roadFrom(u, armyRoad(id, "center")) end
  local road = {}
  for n = 2, #lanesOf(site[goal])[1] do road[#road + 1] = lanesOf(site[goal])[1][n] end
  return goal, roadFrom(u, road)
end

-- Attack along the road to an entrance, and to the closest building once inside.
function march(a)
  local spot = a.road and a.road[a.step]
  local x, y
  if not spot and a.target == "king" then spot = KING_SPOT end
  if not spot and a.home then spot = defendSpot(a.from) end
  if not spot and a.target == "center" then spot = CENTER end
  if spot then
    x, y = spot[1], spot[2]
  else
    local id = a.goal or a.target
    local building = nearestBuilding(id, a.unit)
    if building then x, y = GetUnitX(building), GetUnitY(building) else x, y = home(id) end
  end
  if not IssuePointOrder(a.unit, "attack", x, y) then IssuePointOrder(a.unit, "move", x, y) end -- some summons cannot attack
end

-- When a base has fallen, everyone on the way there or inside turns to the next player at once (Chubes): by its road to the
-- middle of the map, and from there by the next player's road. Flyers keep to the roads as well (Chubes).
function moveOn(a, id)
  local old = site[a.goal or a.target]
  a.goal, a.road, a.step, a.breaking = id, nil, 1, nil
  if old == site[id] then return end
  local back, lane = lanesOf(old)[1], takeTurn(nextRoad, id, lanesOf(site[id]))
  a.road = {}
  for n = #back, 1, -1 do a.road[#a.road + 1] = back[n] end
  for n = 2, #lane do a.road[#a.road + 1] = lane[n] end
  for n = 2, #back do -- join it at the closest spot
    if distanceTo(a.unit, a.road[n]) < distanceTo(a.unit, a.road[a.step]) then a.step = n end
  end
end

function distanceTo(u, spot)
  local dx, dy = GetUnitX(u) - spot[1], GetUnitY(u) - spot[2]
  return math.sqrt(dx * dx + dy * dy)
end

-- Every second. Moves attackers on to the next part of their road. A closed off entrance would make
-- the game send them around to another one, so those who turn away break the wall instead.
function followRoads()
  if gameOver then return end
  for _, a in ipairs(attackers) do
    local moved = mode ~= "co-op" and isAlive(a.unit) and battleForMiddle(a)
    local id = not moved and a.target ~= "king" and a.target ~= "center" and isAlive(a.unit) and targetFor(a.target, a.from)
    if moved then
      march(a)
    elseif id and id ~= (a.goal or a.target) then
      moveOn(a, id)
      march(a)
    elseif a.road and isAlive(a.unit) then
      local last = #a.road
      local away = distanceTo(a.unit, a.road[a.step])
      local close = GetUnitCurrentOrder(a.unit) == 0 and 900.0 or a.step == last and 300.0 or 450.0 -- a crowd can stop short
      if close < 900.0 and IsUnitType(a.unit, UNIT_TYPE_FLYING) then close = 250.0 end -- or they cut corners over trees and cliffs
      if away < close then
        a.step = a.step + 1
        if a.step > last then a.road = nil end
        march(a)
      elseif a.step == last and not a.breaking and distanceTo(a.unit, a.road[last - 1]) > 900.0 and away > 1100.0 then
        local wall = not IsUnitType(a.unit, UNIT_TYPE_FLYING) and wallNear(a.road[last - 1][1], a.road[last - 1][2], 2000.0, a.unit)
        if wall then
          a.breaking = true
          IssueTargetOrder(a.unit, "attack", wall)
        end
      end
    end
  end
end

function forgetFallen()
  local living = {}
  for _, a in ipairs(attackers) do if isAlive(a.unit) then living[#living + 1] = a end end
  attackers = living
end

-- Runs PUSH_TURNS times in PUSH_EVERY seconds, each time for another group of units.
function pushNext()
  if gameOver then return end
  pushTurn = pushTurn % PUSH_TURNS + 1
  if pushTurn == 1 then forgetFallen() end
  pushAttackers(pushTurn)
end

-- Attackers stuck at a wall break it. Idle ones go for whatever still stands. turn: only this group, or everyone without it.
function pushAttackers(turn)
  if gameOver then return end
  for _, a in ipairs(attackers) do
    if (not turn or a.push == turn) and isAlive(a.unit) then
      local x, y = GetUnitX(a.unit), GetUnitY(a.unit)
      local dx, dy = x - a.x, y - a.y
      a.still = dx * dx + dy * dy < 64.0 * 64.0 and a.still + 1 or 0
      a.x, a.y = x, y
      local idle = GetUnitCurrentOrder(a.unit) == 0
      if a.target == "center" and not a.road then
        if idle or a.still >= 1 then fightForMiddle(a, idle) end
      elseif idle or a.still >= 3 then
        local wall = not IsUnitType(a.unit, UNIT_TYPE_FLYING) and nearestWall(a.unit)
        local building = idle and a.target ~= "king" and not a.road and nearestBuilding(a.goal or a.target, a.unit)
        if wall then
          IssueTargetOrder(a.unit, "attack", wall)
        elseif building then
          -- Straight at it, so that no building in a corner is left (Chubes). With enemies near it first fights
          -- those on the way, but only once, or one it cannot hit would keep it walking up and down.
          local fight = a.prey ~= building and #around(a.unit, 700.0) > 0
          a.prey = building
          if fight or not IssueTargetOrder(a.unit, "attack", building) then
            IssuePointOrder(a.unit, "attack", GetUnitX(building), GetUnitY(building))
          end
        elseif idle and a.road then
          a.breaking = nil
          march(a)
        elseif idle and a.target == "king" then
          IssuePointOrder(a.unit, "attack", KING_SPOT[1], KING_SPOT[2])
        end
      end
    end
  end
end

