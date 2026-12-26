-- Tougher types join as rounds go on: two at first, eight by round 30.
WAVE_UNITS = { "ugho", "nska", "ucry", "nfel", "nnws", "nfov", "uabo", "ninf" }

function waveKind(n)
  if n % 10 == 7 then return "fortified" end
  if n % 10 == 0 then return "air" end
  return "normal"
end

function waveTypes(n)
  return math.min(2 + math.floor(n / 5), #WAVE_UNITS)
end

function waveUnitType(n, i)
  local kind = waveKind(n)
  if kind == "fortified" then return "n00F" end
  if kind == "air" then
    if n >= 20 and i % 5 == 0 then return "ufro" end
    return i % 2 == 0 and "nbdr" or "ugar"
  end
  return WAVE_UNITS[(i - 1) % waveTypes(n) + 1]
end

-- The round's units, sorted by type, so every entrance gets a mix.
function byType(n)
  local kinds, count = {}, {}
  for i = 1, waveSize(n) do
    local kind = waveUnitType(n, i)
    if not count[kind] then kinds[#kinds + 1] = kind end
    count[kind] = (count[kind] or 0) + 1
  end
  local list = {}
  for _, kind in ipairs(kinds) do
    for _ = 1, count[kind] do list[#list + 1] = kind end
  end
  return list
end

function waveSize(n)
  return math.min(5 + n, 20)
end

-- Late rounds stop getting more crowded (Chubes). Instead each creep counts for more, up to one and a half.
function wavePack(n)
  return math.min(5 + n, 30) / waveSize(n)
end

-- Compounds forever. The unit count stops at 30 so the game stays smooth.
function waveHealth(n) return compound(1.06, n - 1) end
function waveDamage(n) return compound(1.04, n - 1) end

-- from: whose army asks, nil for creeps.
function targetFor(id, from)
  if not out[id] and isPlaying(id) then return id end
  return nextFoe(from or id)
end

-- The next player who is still standing: in line, and in Free for all counterclockwise around the middle (Chubes).
function nextFoe(id)
  if mode ~= "co-op" and site[id] then
    local function angle(other) return Atan2(site[other].middle[2] - CENTER[2], site[other].middle[1] - CENTER[1]) end
    local best, least
    for other = 0, SLOTS - 1 do
      if not sameSide(other, id) and isPlaying(other) and not out[other] and site[other] then
        local turn = (angle(other) - angle(id)) % (2 * math.pi)
        if not best or turn < least then best, least = other, turn end
      end
    end
    return best
  end
  for step = 1, SLOTS - 1 do
    local other = (id + step) % SLOTS
    if isPlaying(other) and not out[other] then return other end
  end
end

-- Any building except walls and gates.
function findBuilding(id)
  local g, found = CreateGroup(), nil
  GroupEnumUnitsOfPlayer(g, Player(id), nil)
  local u = FirstOfGroup(g)
  while u and not found do
    if IsUnitType(u, UNIT_TYPE_STRUCTURE) and isAlive(u) and not isWall[GetUnitTypeId(u)] then found = u end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

-- The same, but the closest one to a unit.
function nearestBuilding(id, u)
  local g, best, away = CreateGroup(), nil, 0.0
  GroupEnumUnitsOfPlayer(g, Player(id), nil)
  local b = FirstOfGroup(g)
  while b do
    if IsUnitType(b, UNIT_TYPE_STRUCTURE) and isAlive(b) and not isWall[GetUnitTypeId(b)] then
      local d = distanceTo(u, { GetUnitX(b), GetUnitY(b) })
      if not best or d < away then best, away = b, d end
    end
    GroupRemoveUnit(g, b)
    b = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return best
end

-- Spreads a group out around a spot, six to a row.
function spread(spot, n)
  return spot[1] + ((n - 1) % 6 - 2.5) * 112.0, spot[2] + (2.5 - math.floor((n - 1) / 6) % 6) * 112.0
end

-- Entrances take turns, so each gets an equal share.
function takeTurn(turns, key, roads)
  turns[key] = (turns[key] or 0) % #roads + 1
  return roads[turns[key]]
end

