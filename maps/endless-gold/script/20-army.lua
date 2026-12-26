-- Units that recover near a town hall or the fountain glow, so it can be seen (Chubes). A list, so
-- every computer ends the glows in the same order.
MEND_GLOW = "Abilities\\Spells\\NightElf\\Rejuvenation\\RejuvenationTarget.mdl"
mending, mendingOf = {}, {}

-- Gives back a part of a unit's health and mana, and lets it glow if it lacked any.
function recover(u, rate)
  local life, mana = GetUnitState(u, UNIT_STATE_MAX_LIFE), GetUnitState(u, UNIT_STATE_MAX_MANA)
  local hasLife, hasMana = GetUnitState(u, UNIT_STATE_LIFE), GetUnitState(u, UNIT_STATE_MANA)
  if hasLife >= life - 1.0 and hasMana >= mana - 1.0 then return end
  SetUnitState(u, UNIT_STATE_LIFE, math.min(life, hasLife + life * rate))
  SetUnitState(u, UNIT_STATE_MANA, math.min(mana, hasMana + mana * rate))
  local m = mendingOf[u]
  if not m then
    m = { unit = u, glow = AddSpecialEffectTarget(MEND_GLOW, u, "origin") }
    mending[#mending + 1], mendingOf[u] = m, m
  end
  m.left = 2
end

-- Every second. The glow ends within two seconds of the last recovery.
function fadeMending()
  local still = {}
  for _, m in ipairs(mending) do
    m.left = m.left - 1
    if m.left > 0 and isAlive(m.unit) then still[#still + 1] = m else
      DestroyEffect(m.glow)
      mendingOf[m.unit] = nil
    end
  end
  mending = still
end

-- Every second. Units and heroes near a town hall of their side, at any tier, get health and mana back.
function restUnits()
  fadeMending()
  if gameOver then return end
  local halls, resting = {}, {}
  for _, id in ipairs(standing()) do
    for _, owner in ipairs({ id, FOE + 1 + id }) do -- the player and their army
      local g = CreateGroup()
      GroupEnumUnitsOfPlayer(g, Player(owner), nil)
      local u = FirstOfGroup(g)
      while u do
        if isAlive(u) then
          if isHall[GetUnitTypeId(u)] then halls[#halls + 1] = { unit = u, x = GetUnitX(u), y = GetUnitY(u) } end
          if not IsUnitType(u, UNIT_TYPE_STRUCTURE) then resting[#resting + 1] = u end
        end
        GroupRemoveUnit(g, u)
        u = FirstOfGroup(g)
      end
      DestroyGroup(g)
    end
  end
  for _, u in ipairs(resting) do
    local x, y, owner = GetUnitX(u), GetUnitY(u), GetOwningPlayer(u)
    for _, hall in ipairs(halls) do
      local dx, dy = x - hall.x, y - hall.y
      if dx * dx + dy * dy <= REST_RANGE * REST_RANGE and not IsUnitEnemy(hall.unit, owner) then
        recover(u, REST_RATE)
        break
      end
    end
  end
end

-- True inside the wall of a base. Bases have all kinds of shapes, so each is a list of rectangles.
function inBase(base, x, y)
  for _, r in ipairs(base.rooms) do
    if x >= r[1] and y >= r[2] and x < r[3] and y < r[4] then return true end
  end
  return false
end

-- An enemy inside the player's base, buildings not counted, and how many there are. A merged unit counts as all it stands for.
function invader(id)
  local base, found, n = site[id], nil, 0
  local x, y, w, h = base.middle[1], base.middle[2], base.half[1], base.half[2]
  local g = CreateGroup()
  GroupEnumUnitsInRange(g, x, y, math.sqrt(w * w + h * h), nil)
  local u = FirstOfGroup(g)
  while u do
    if isAlive(u) and IsUnitEnemy(u, Player(id)) and not IsUnitType(u, UNIT_TYPE_STRUCTURE)
      and inBase(base, GetUnitX(u), GetUnitY(u)) then found, n = found or u, n + (packed[u] or 1) end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found, n
end

-- Allies help each other defend (Chubes): the one of the same side with the most enemies in their base, and one of those enemies.
-- A few enemies are left to the owner, so that one scout does not call everybody. Each base is looked at once every half second.
HELP_FROM = 5
invasions = {}
function allyInNeed(id)
  local ally, enemy, most = nil, nil, HELP_FROM - 1
  for _, other in ipairs(standing()) do
    if other ~= id and sameSide(other, id) and site[other] ~= site[id] then
      local known = invasion(other)
      if known.n > most and isAlive(known.enemy) then ally, enemy, most = other, known.enemy, known.n end
    end
  end
  return ally, enemy
end

-- An enemy in the base of an ally next door, for heroes, who have to walk there through the passage.
function neighborsFoe(id)
  local ally, enemy = allyInNeed(id)
  if not ally then return end
  for _, p in ipairs(PASSAGES) do
    local a, b = BASES[p.a], BASES[p.b]
    if a == site[id] and b == site[ally] or b == site[id] and a == site[ally] then return enemy end
  end
end

-- In front of the player's town hall, or of another building once that has fallen.
function musterSpot(id)
  local x, y = home(id)
  local g, best, bestDistance = CreateGroup(), nil, 0.0
  GroupEnumUnitsOfPlayer(g, Player(id), nil)
  local u = FirstOfGroup(g)
  while u do
    if IsUnitType(u, UNIT_TYPE_STRUCTURE) and isAlive(u) and not isWall[GetUnitTypeId(u)] then
      local away = distanceTo(u, { x, y })
      if not best or away < bestDistance then best, bestDistance = u, away end
    end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  if best then x, y = GetUnitX(best), GetUnitY(best) end
  return { x, y - 336.0 }
end

-- Trained units wait and march together with the next round, unless an enemy is inside the base (Chubes), or inside that
-- of an ally: then they come out there (Chubes).
function releaseArmy(id, newRound)
  if gameOver or #queued[id] == 0 then return end
  local enemy, inside = invader(id)
  local own, host = enemy, id
  if not enemy then
    local ally, foe = allyInNeed(id)
    if ally then host, enemy = ally, foe end
  end
  if not newRound and not enemy then return end
  local target = mode == "co-op" and "king" or nextFoe(id) and "center"
  if not target then return end
  local most, alive = math.min(80, MAX_ARMY_UNITS // math.max(1, #standing())), 0
  for _, a in ipairs(attackers) do if a.from == id and not a.risen and isAlive(a.unit) then alive = alive + 1 end end
  local room = math.min(most - alive, math.max(ALWAYS_ROOM, math.floor(most * CROWDED) - alive))
  if own then room = math.max(0, room) + math.min(40, MAX_DEFENDERS // math.max(1, #standing())) end -- an army far away does not keep defenders in
  local guard = holdBack(id, guardSize(id, newRound, own and inside))
  local groups, size = mergeArmy(id, room)
  for _, order in ipairs(guard) do table.insert(queued[id], order) end
  -- With enemies in the base, units appear at the town hall and fight them before they march (Chubes).
  local muster = enemy and musterSpot(host)
  if newRound then tellArmy(id, groups, size, muster or armyRoad(id, target)[1]) end
  local placed = 0
  for _, group in ipairs(groups) do
    for first = 1, #group.meals, group.titan and 1 or size do
      local stands = group.titan and 1 or math.min(size, #group.meals - first + 1)
      local road = armyRoad(host, target)
      local from = muster or road[1]
      if enemy then table.insert(road, 1, { GetUnitX(enemy), GetUnitY(enemy) }) end
      -- Outside they line up in rows.
      local x, y = from[1], from[2]
      if not muster then
        placed = placed + 1
        x, y = spread(from, placed)
      end
      local u = CreateUnit(Player(FOE + 1 + id), group.type, x, y, 270.0)
      SetUnitColor(u, GetPlayerColor(Player(id)))
      SetUnitUseFood(u, false) -- not from the army's own slot
      meals[u] = table.move(group.meals, first, first + stands - 1, 1, {})
      bounty[u] = armyBounty(wave, group.price) * stands
      if stands > 1 then mergeUnit(u, stands) end
      if group.titan then raiseTitan(u, group.titan, math.max(1, wave)) end
      addAttacker(u, target, road, id)
      attackers[#attackers].titan = group.titan
    end
  end
  if size > 1 then forgeArmies() end
end

-- What a player sends this round, and a signal on the minimap where it appears (Chubes), for their eyes only. It counts every unit, also merged ones.
function tellArmy(id, groups, size, spot)
  local all, kinds = 0, {}
  for _, group in ipairs(groups) do
    local n = group.titan and 1 or #group.meals
    all = all + n
    kinds[#kinds + 1] = n .. "x " .. GetObjectName(group.type)
  end
  if all == 0 then return end
  PingMinimapForPlayer(Player(id), spot[1], spot[2], 5.0)
  tell(id, "|cffffcc00You send " .. all .. (all == 1 and " unit" or " units") .. ":|r " .. table.concat(kinds, ", "))
  if size > 1 then tell(id, "Your army is large, so up to " .. size .. " units march as one. It fights as well as they would.") end
end

-- Takes waiting trainings and sorts them by type, in the order they were trained. Every unit comes twice, a titan once.
-- When they do not all fit, units of a type merge, so nobody waits and the roads stay clear (Chubes). Returns the groups and
-- how many units one stands for. Trainings stay in the queue only when there is no room for their type.
function mergeArmy(id, room)
  local groups, byType, waiting = {}, {}, {}
  for _, order in ipairs(queued[id]) do
    local group = not order.titan and byType[order.type]
    if not group and #groups < room then
      group = { type = order.type, titan = order.titan, price = order.price, meals = {} }
      groups[#groups + 1] = group
      if not order.titan then byType[order.type] = group end
    end
    if group then
      local copies = order.titan and 1 or 2
      local meal = { id = id, food = order.food, left = copies, worth = (order.free or order.titan) and 0 or order.price / copies }
      for _ = 1, copies do group.meals[#group.meals + 1] = meal end
    else
      waiting[#waiting + 1] = order
    end
  end
  queued[id] = waiting
  local size, units = 0, nil
  repeat
    size, units = size + 1, 0
    for _, group in ipairs(groups) do units = units + (group.titan and 1 or math.ceil(#group.meals / size)) end
  until units <= room or #groups == 0
  return groups, size
end

-- How much more health and damage one unit needs to win half of its fights against n of the same type (Matt). Not n times:
-- the n lose damage with each one that dies. They last 1 + 2 + ... + n times as long as one, so health times damage must be that.
-- In simulated fights it takes about 0.6% more for each unit after the first, because hits that kill waste damage
-- (`node scripts/balance.js merge`).
function mergeWorth(n) return math.sqrt(n * (n + 1) / 2) * (1 + 0.006 * (n - 1)) end

-- One unit for several. forgeUnit gives it the damage. It is larger and its name says how many it stands for.
function mergeUnit(u, stands)
  packed[u], merged[u] = stands, stands
  strengthen(u, mergeWorth(stands), 1.0)
  local size = BlzGetUnitRealField(u, UNIT_RF_SCALING_VALUE) * math.min(1.5, 1.0 + 0.1 * (stands - 1))
  SetUnitScale(u, size, size, size)
  BlzSetUnitName(u, GetUnitName(u) .. " x" .. stands)
end

function releaseArmies(newRound)
  if newRound then raiseTitans() end
  local late = 0.0
  for _, id in ipairs(standing()) do
    if newRound and bots[id] then -- one computer after another, or every army appears in the same frame (Marty: lag at the beginning)
      late = late + 0.25
      after(late, function() if not out[id] then releaseArmy(id, true); sendHeroes(id) end end)
    else
      releaseArmy(id, newRound)
      if newRound then sendHeroes(id) end
      if newRound and #queued[id] > 0 then tell(id, "Your army is at its limit. " .. #queued[id] .. " trainings wait for a later round.") end
    end
  end
end

