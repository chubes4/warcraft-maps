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
    -- One road for every gate of the fortress in use, so versus creeps still leave by both. A base has one entrance (Chubes).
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

-- target is a player number, or "king" for armies in co-op. from is the player whose army it is, nil for creeps.
function addAttacker(u, target, road, from)
  local a = { unit = u, target = target, road = road, step = 1, from = from, x = 0.0, y = 0.0, still = 0, spells = spellsOf(u) }
  attackers[#attackers + 1] = a
  autocast(u)
  march(a)
end

-- Attack along the road to an entrance, and to the player's hall once inside.
function march(a)
  local spot = a.road and a.road[a.step]
  local x, y
  if not spot and a.target == "king" then spot = KING_SPOT end
  if spot then x, y = spot[1], spot[2] else x, y = home(a.goal or a.target) end
  if not IssuePointOrder(a.unit, "attack", x, y) then IssuePointOrder(a.unit, "move", x, y) end -- some summons cannot attack
end

-- Flyers keep to the roads as well (Chubes). When a base has fallen, they leave it by its road to the middle of the
-- map and take the next player's road from there. The game finds such a way for ground units by itself.
function flyOn(a, id)
  local old = site[a.goal or a.target]
  a.goal, a.road, a.step = id, nil, 1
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
    if a.road and isAlive(a.unit) then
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

-- Every 5 seconds. Attackers stuck at a wall break it. Idle ones go for whatever still stands.
function pushAttackers()
  if gameOver then return end
  local living = {}
  for _, a in ipairs(attackers) do
    if isAlive(a.unit) then
      living[#living + 1] = a
      local x, y = GetUnitX(a.unit), GetUnitY(a.unit)
      local dx, dy = x - a.x, y - a.y
      a.still = dx * dx + dy * dy < 64.0 * 64.0 and a.still + 1 or 0
      a.x, a.y = x, y
      local idle = GetUnitCurrentOrder(a.unit) == 0
      if idle or a.still >= 3 then
        local wall = not IsUnitType(a.unit, UNIT_TYPE_FLYING) and nearestWall(a.unit)
        local id = a.target ~= "king" and targetFor(a.target)
        if id and id ~= (a.goal or a.target) and IsUnitType(a.unit, UNIT_TYPE_FLYING) then
          flyOn(a, id)
        elseif id and id ~= a.target and not a.goal then
          a.road = nil -- that base has fallen
        end
        local building = idle and id and not a.road and findBuilding(id)
        if wall then
          IssueTargetOrder(a.unit, "attack", wall)
        elseif building then
          IssuePointOrder(a.unit, "attack", GetUnitX(building), GetUnitY(building))
        elseif idle and a.road then
          a.breaking = nil
          march(a)
        elseif idle and a.target == "king" then
          IssuePointOrder(a.unit, "attack", KING_SPOT[1], KING_SPOT[2])
        end
      end
    end
  end
  attackers = living
end

