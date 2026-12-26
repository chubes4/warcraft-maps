-- Armies. Every unit a player trains, apart from workers and heroes, marches on the enemy by itself.

-- From just outside the player's entrance to the enemy: through the middle of the map to the king's gate in co-op,
-- in versus to the middle, and on to an enemy's entrance unless the target is "center".
function armyRoad(id, target)
  local way, road = lanesOf(site[id])[1], {}
  for i = #way - 1, 1, -1 do road[#road + 1] = way[i] end
  if target == "king" then
    local lane = kingLanes()[1]
    for i = #lane - 1, 1, -1 do road[#road + 1] = lane[i] end
  elseif target ~= "center" then
    local there = takeTurn(armyTurn, id, lanesOf(site[target]))
    for i = 2, #there do road[#road + 1] = there[i] end
  end
  return road
end

-- Spawn marks: a circle and a name wherever units appear. Checked every second, because a player
-- whose ally is out gets the second entrance too.
function markSpawn(spot, text, owner)
  local x, y = spot[1], spot[2]
  local circle = AddSpecialEffect("buildings\\other\\CircleOfPower\\CircleOfPower.mdl", x, y)
  BlzSetSpecialEffectScale(circle, owner == FOE and 2.5 or 1.6)
  BlzSetSpecialEffectColorByPlayer(circle, Player(owner))
  local name = CreateTextTag()
  SetTextTagText(name, text, 0.032)
  SetTextTagPos(name, x - 14.0 * #text, y + 160.0, 60.0)
  if owner == FOE then SetTextTagColor(name, 255, 70, 50, 255) else SetTextTagColor(name, 255, 220, 0, 255) end
  SetTextTagPermanent(name, true)
  SetTextTagVisibility(name, true)
  return { circle = circle, name = name }
end

function updateSpawnMarks()
  for id = 0, SLOTS - 1 do
    local mark = spawnMarks[id]
    if mark and (out[id] or not isPlaying(id)) then
      DestroyEffect(mark.circle)
      DestroyTextTag(mark.name)
      spawnMarks[id] = nil
    end
  end
  for _, id in ipairs(standing()) do
    if not spawnMarks[id] then
      local lane = lanesOf(site[id])[1]
      local spot = lane[#lane - 1]
      spawnMarks[id] = markSpawn({ spot[1], spot[2] - 220.0 * (plot[id] - 1) }, GetPlayerName(Player(id)) .. "'s army", id)
      PingMinimapForPlayer(Player(id), spot[1], spot[2], 6.0)
    end
  end
end

-- A small ring of stones at every checkpoint of the roads in use, leaving out ones that nearly overlap.
function markCheckpoints()
  local marked = {}
  for _, id in ipairs(playing()) do
    local coop = mode == "co-op" -- in Free for all nobody walks to the fortress
    for _, road in ipairs(coop and creepRoads(id) or lanesOf(site[id])) do
      for i = coop and 2 or 1, #road - 2 do
        local free = true
        for _, spot in ipairs(marked) do
          local dx, dy = spot[1] - road[i][1], spot[2] - road[i][2]
          if dx * dx + dy * dy < 800.0 * 800.0 then free = false end
        end
        if free then
          marked[#marked + 1] = road[i]
          AddSpecialEffect("war3mapImported\\eg-mark.mdx", road[i][1], road[i][2])
        end
      end
    end
  end
end

-- Creeps come out below the ramps of the fortress.
function markCreepSpawns()
  for _, lane in ipairs(kingLanes()) do markSpawn(lane[1], "Enemy spawn", FOE) end
end

