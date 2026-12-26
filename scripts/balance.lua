-- The battles of balance.js. Two armies far away from everything, owned by the armies of players 1 and 2.
local X = 90000.0
local seed = 1
local function roll() seed = (seed * 48271) % 2147483647; return seed / 2147483647 end

HUMANS = 2
impl.GetRandomReal = function(a, b) return a + (b - a) * roll() end
impl.GetUnitDefaultMoveSpeed = function(u) return u.pace or 300.0 end
impl.BlzGetUnitMaxMana = function(u) return u.fullMana or 0 end
local plainState = impl.GetUnitState
impl.GetUnitState = function(u, s) if s == UNIT_STATE_MAX_MANA then return u.fullMana or 0 end return plainState(u, s) end

-- What each kind of attack does to each kind of armor in the game.
local TYPES = {
  normal = { medium = 1.5, fort = 0.7 }, pierce = { small = 2.0, medium = 0.75, none = 1.5, fort = 0.35 },
  siege = { medium = 0.5, none = 1.5, fort = 1.5 }, magic = { small = 1.25, medium = 0.75, large = 2.0, fort = 0.35 },
}
local ready = false
local function open(phase)
  if not ready then
    config(); main(); advance(1); click(0, "Free for all"); click(0, "Human"); click(1, "Orc"); advance(1)
    ready = true
  end
  units, attackers = {}, {} -- only the battle
  techCount = {}
  for _, t in ipairs({ "beside", "glowing", "wild", "doomed", "berserk", "charmed", "plagued", "afraid", "sunlit", "sunMarks", "lastFight", "thorns", "plagueRisen", "plagueCount",
    "soaked", "numbed", "barrier", "strikes", "avenging", "stored", "staggered", "staggering", "lastAttack", "galloping", "wounds", "bleeding", "hasty", "cuts", "repelled", "pierced", "bent", "forged", "busy", "robbed", "loot", "smoked" }) do G[t] = {} end
  racialClock = phase
  wave = 0
end
enlist = function() end -- skeletons only fight here
checkBases = function() end
followRoads, pushAttackers = function() end, function() end

local function deploy(side, list, more)
  local ranks = {}
  for n, t in ipairs(list) do
    local u = CreateUnit(Player(FOE + 1 + side), "hfoo", 0.0, 0.0, 0.0)
    local far = t.range > 150
    ranks[far] = (ranks[far] or 0) + 1
    local k = ranks[far] - 1
    local depth = (far and 450.0 or 200.0) + 70.0 * (k // 12)
    u.x, u.y = X + (side == 0 and -depth or depth), (k % 12 - 5.5) * 75.0 + roll() * 30.0
    u.maxLife = math.floor(t.hp * more); u.life = u.maxLife
    u.damage[0] = math.floor(t.dmg * more)
    u.armored, u.hurts, u.cooldown, u.range, u.pace, u.speed = t.armor, t.dmg * more, t.cd, t.range, t.speed, t.speed
    u.atk, u.def = t.atk, t.def
    u.ranged, u.fullMana, u.mana, u.next = far, t.mana, t.mana / 2, roll() * t.cd
  end
end

-- From -1 to 1: the share of its health that the winner has left, counted for the first army.
local function fight(a, upsA, moreA, b, upsB, moreB, n)
  seed = 7919 * n + 13
  for _ = 1, 5 do roll() end
  open(TIDE_EVERY * (1 + n % 6 / 6)) -- another moment of the tide each time
  for side, ups in ipairs({ upsA, upsB }) do for _, up in ipairs(ups) do techCount[(side - 1) .. up[1]] = up[2] end; updatePowers(side - 1) end
  deploy(0, a, moreA); deploy(1, b, moreB)
  local total = { [0] = 0, [1] = 0 }
  for _, u in ipairs(units) do total[u.owner.id - FOE - 1] = total[u.owner.id - FOE - 1] + u.life end
  local clock, STEP = 0.0, 0.1
  local function sides()
    local s = { [0] = {}, [1] = {} }
    for _, u in ipairs(units) do
      if not u.hurts then u.hurts, u.armored, u.pace, u.next, u.cooldown = u.damage[0], 0, 270.0, clock + 0.5, 1.35 end -- a skeleton
      local id = u.owner.id - FOE - 1; if s[id] and u.life > 0.405 then s[id][#s[id] + 1] = u end end
    return s
  end
  local s = sides()
  while #s[0] > 0 and #s[1] > 0 and clock < 150.0 do
    armySize = { [0] = #s[0], [1] = #s[1] }
    local crowd = {}
    for turn = 1, math.max(#s[0], #s[1]) do for side = 0, 1 do
      local u = s[side][turn]
      if u and u.life > 0.405 then
        local range = u.range or 100.0
        local target = u.victim and u.victim.life > 0.405 and u.victim or nil
        if not target or clock >= (u.look or 0.0) then
          local forced = u.order == 1 and target
          if not forced then
            u.order = 0
            local best, far
            for _, foe in ipairs(s[1 - side]) do if foe.life > 0.405 then
              local d = (foe.x - u.x) ^ 2 + (foe.y - u.y) ^ 2
              if range < 150.0 and (crowd[foe] or 0) >= 6 and u.victim ~= foe then d = d + 600.0 ^ 2 end
              if not far or d < far then best, far = foe, d end
            end end
            target = best
          end
          u.victim, u.look = target, clock + 1.0
        end
        if target then
          if range < 150.0 then crowd[target] = (crowd[target] or 0) + 1 end
          local dx, dy = target.x - u.x, target.y - u.y
          local away = math.sqrt(dx * dx + dy * dy)
          if away > range + 30.0 then
            local go = math.min(away - range, (u.speed or u.pace) * STEP)
            u.x, u.y = u.x + dx / away * go, u.y + dy / away * go
          elseif clock >= u.next then
            u.next = clock + u.cooldown
            local function after(t, amount) return amount * ((TYPES[u.atk] or {})[t.def] or 1.0) / (1 + 0.06 * t.armored) end
            hit(u, target, after(target, u.hurts * (0.9 + 0.2 * roll())), true)
          end
          if (u.fullMana or 0) > 0 and u.life > 0.405 then
            u.mana = math.min(u.fullMana, u.mana + 0.8 * STEP)
            if u.mana >= 75 and clock >= (u.cast or 1.0) and target.life > 0.405 and away < 800.0 then u.mana, u.cast = u.mana - 75, clock + 6.0; hit(u, target, 60 * (u.maxLife / 300) ^ 0.5, false) end
          end
        end
      end
    end end
    advance(STEP); clock = clock + STEP
    s = sides()
  end
  local left = { [0] = 0, [1] = 0 }
  for id = 0, 1 do for _, u in ipairs(s[id]) do left[id] = left[id] + math.max(0, u.life) end end
  return left[0] / total[0] - left[1] / total[1]
end

function duel(a, upsA, b, upsB, n) return fight(a, upsA, 1.0, b, upsB, 1.0, n) end

-- Both health and damage of the plain army grow by the root, so 0.2 means 20% more strength in all.
function worth(list, ups, n, more)
  local low, high = 0.7, 3.5
  for step = 1, 8 do
    local mid = math.sqrt(low * high)
    if fight(more, ups, 1.0, list, {}, math.sqrt(mid), n * 10 + step) > 0 then low = mid else high = mid end
  end
  return math.sqrt(low * high) - 1
end

-- One unit for every n of the same type, with health and damage times `by`, against all of them. Returns how many of the fights
-- the merged ones win, and how much of its health the winner has left, counted for the merged ones.
function merging(t, n, merged, by, first, fights)
  local few, many, wins, all = {}, {}, 0, 0.0
  local strong = setmetatable({ hp = t.hp * by, dmg = t.dmg * by }, { __index = t })
  for k = 1, merged do few[k] = strong end
  for k = 1, merged * n do many[k] = t end
  for seed = first, first + fights - 1 do
    local left -- they take turns at being player 1
    if seed % 2 == 0 then left = fight(few, {}, 1.0, many, {}, 1.0, seed) else left = -fight(many, {}, 1.0, few, {}, 1.0, seed) end
    if left > 0 then wins = wins + 1 end
    all = all + left
  end
  return wins, all / fights
end

-- The `by` with which both sides win half.
function fairMerge(t, n, merged, fights)
  local low, high = 1.0, n * 1.3
  for step = 1, 9 do
    local mid = (low + high) / 2
    if merging(t, n, merged, mid, step * 100, fights) * 2 > fights then high = mid else low = mid end
  end
  return (low + high) / 2
end
