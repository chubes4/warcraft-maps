-- Race upgrades (Chubes, Matt): four per race, in the forge. racial.js has their names, prices and values.
-- They work for units without control, units heroes summon, and everything else that is no hero, worker or building.

NUMB_TIME = 4.0
STRIKES = 4
HERO_DAMAGE = 1.1 -- attacks of players' heroes (Chubes)
SWARM_MOST = 0.3
RISEN = "uske"
RISEN_TIME = 40.0
AVENGE_TIME = 6.0
BOIL_CHANCE = 0.25
TIDE_EVERY, TIDE_TIME = 60.0, 20.0
DROWN = 0.25 -- of the full health
STORED_MOST = 0.25 -- of the full health
BURST_MOST = 0.25 -- of the target's full health
SPLASH_MOST = 12 -- enemies that one blast hits, so that big fights stay smooth
CHARGE_REST = 4.0 -- seconds without an attack
BLEED_TURNS = 8 -- half seconds
HASTE_REASONS = { "quick", "rush", "spell", "drums", "fastest", "talk", "nitrous", "boots", "due", "storm" }
RUSH_TIME = 5.0
CUTS_MOST, CUTS_TIME = 15, 4.0
hasty, cuts = {}, {} -- by unit
SHOVE_STEPS = 6 -- of 0.04 seconds
SIGHT_FROM, SIGHT_MOST = 300.0, 8 -- hundreds of distance that count
REPEL_FAR, REPEL_REST, REPEL_NEAR, REPEL_CHANCE = 200.0, 2.0, 650.0, 0.3
PIERCE_FAR = 350.0
PIERCE_MOST = 15 -- for each player in half a second, so that big fights stay smooth
pierced = {} -- by player: when, and how many since
titanTypes = {}
WALL_MOST, BESIDE = 5, 250.0 -- friends that count for Shield Wall and Shared Burden, and how close they must be
BURDEN_MOST, BURDEN_FELT = 4, 0.5
WIZARD_FAR = 900.0
SPIRIT_CHANCE, SPIRIT_JUMPS, SPIRIT_FAR = 0.2, 3, 400.0
WILD_BELOW, WILD_DAMAGE = 0.3, 0.25
WILD_GROUND, WILD_AIR = "edcm", "ehip" -- it looks like a bear, or a hippogryph if it flies
PLAGUE_TIME, PLAGUE_MOST = 6.0, 25 -- skeletons at once for each player
DUE_BELOW = 0.5
CHARM_TIME = 4.0
STANCE_TIME = 6.0
KEG_REST = 4.0
THORN_TURNS, THORN_FAR, THORN_MOST, THORN_SHARE = 4, 225.0, 8, 0.2 -- seconds, and patches at once for each player
FEAR_HITS, FEAR_TIME = 5, 4.0
MARK_TIME, MARK_ARMY, MARK_BOWS = 5.0, 8, 6
BUSY_TIME = 3.0 -- how long after its last attack an enemy counts as busy with somebody
STEAL_CHANCE, STEAL_TIME, STOLEN = 0.25, 5.0, 0.25
SMOKE_BELOW = 1 / 3

function chance(share) return share > 0 and GetRandomReal(0.0, 1.0) < share end

-- The value of a player's race upgrade, 0 without it.
function power(id, name) return powers[id] and powers[id][name] or 0 end

function updatePowers(id)
  local now, any = {}, false
  for _, u in ipairs(RACIAL) do
    local level = GetPlayerTechCount(Player(id), FourCC(u.id), true)
    if level > 0 then now[u.power], any = u.values[math.min(level, #u.values)], true end
  end
  powers[id] = any and now or nil
  showIncome()
end

-- The upgrades that work for a unit, if any. An army has those of the player who trained it.
function powersOf(u)
  local id = GetPlayerId(GetOwningPlayer(u))
  if id > FOE and id <= FOE + SLOTS then id = id - FOE - 1 end
  if not powers[id] or IsUnitType(u, UNIT_TYPE_HERO) or IsUnitType(u, UNIT_TYPE_STRUCTURE) or menuSwap[GetUnitTypeId(u)] then return nil end
  return powers[id], id
end

function heal(u, amount)
  if doomed[u] then return end -- Mannoroth's Due
  SetUnitState(u, UNIT_STATE_LIFE, math.min(GetUnitState(u, UNIT_STATE_MAX_LIFE), GetUnitState(u, UNIT_STATE_LIFE) + amount))
end

function flash(model, u)
  DestroyEffect(AddSpecialEffect(model, GetUnitX(u), GetUnitY(u)))
end

-- Living units around a spot that a player and their army own, without heroes and buildings.
function unitsNear(x, y, range, id)
  local found, g = {}, CreateGroup()
  GroupEnumUnitsInRange(g, x, y, range, nil)
  local u = FirstOfGroup(g)
  while u do
    local owner = GetPlayerId(GetOwningPlayer(u))
    if (owner == id or owner == FOE + 1 + id) and isAlive(u) and not IsUnitType(u, UNIT_TYPE_STRUCTURE) and not IsUnitType(u, UNIT_TYPE_HERO) then
      found[#found + 1] = u
    end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

-- The friends beside a unit, looked up once a second at most, so that big fights stay smooth.
function company(u, id)
  local c = beside[u]
  if not c or c.till <= racialClock then
    c = { till = racialClock + 1.0 }
    for _, friend in ipairs(unitsNear(GetUnitX(u), GetUnitY(u), BESIDE, id)) do if friend ~= u then c[#c + 1] = friend end end
    beside[u] = c
  end
  return c
end

-- A unit and up to 5 friends beside it.
function pack(u)
  local _, id = powersOf(u)
  local found = { u }
  for _, friend in ipairs(company(u, id)) do if #found < 6 and isAlive(friend) then found[#found + 1] = friend end end
  return found
end

function closeBy(a, b) return distanceTo(a, { GetUnitX(b), GetUnitY(b) }) <= REPEL_NEAR end

function isCaster(u) return BlzGetUnitMaxMana(u) > 0 end

-- Wrath of the Spirits: lightning from enemy to enemy.
function chainSpirits(source, target, amount)
  after(0.0, function() -- not inside this damage event
    if gameOver then return end
    local x, y, left = GetUnitX(target), GetUnitY(target), SPIRIT_JUMPS
    for _, foe in ipairs(foesAround(GetOwningPlayer(source), x, y, SPIRIT_FAR)) do
      if left > 0 and foe ~= target then
        local toX, toY = GetUnitX(foe), GetUnitY(foe)
        local bolt = AddLightning("CLPB", true, x, y, toX, toY)
        after(0.4, function() DestroyLightning(bolt) end)
        burn(source, foe, amount)
        x, y, left = toX, toY, left - 1
      end
    end
  end)
end

-- Wild Shape, once in a unit's life. Only its looks change, so that orders, research and the scoreboard keep working.
function turnWild(u, share)
  wild[u] = true
  after(0.0, function()
    if gameOver or not isAlive(u) then return end
    BlzSetUnitSkin(u, FourCC(IsUnitType(u, UNIT_TYPE_FLYING) and WILD_AIR or WILD_GROUND))
    heal(u, share * GetUnitState(u, UNIT_STATE_MAX_LIFE))
    flash("Abilities\\Spells\\NightElf\\BattleRoar\\RoarCaster.mdl", u)
  end)
end

-- Mannoroth's Due. A list, because the order of a table with units as keys can differ between computers.
function goBerserk(u, share)
  doomed[u] = GetUnitState(u, UNIT_STATE_LIFE)
  berserk[#berserk + 1] = u
  hasten(u, "due", share)
  flash("Objects\\Spawnmodels\\Orc\\OrcSmallDeathExplode\\OrcSmallDeathExplode.mdl", u)
end

function payDue(u)
  if not doomed[u] then return end
  doomed[u] = nil
  if isAlive(u) then hasten(u, "due", 0) end
end

function holdWounds() -- what the game itself heals is taken back
  local still = {}
  for _, u in ipairs(berserk) do
    if doomed[u] and isAlive(u) then
      local life = GetUnitState(u, UNIT_STATE_LIFE)
      if life > doomed[u] then SetUnitState(u, UNIT_STATE_LIFE, doomed[u]) else doomed[u] = life end
      still[#still + 1] = u
    else
      doomed[u] = nil
    end
  end
  berserk = still
end

-- Siren's Song: the blow of a charmed unit lands on the nearest friend beside it instead.
function strikeFriend(u, amount)
  local song, owner = charmed[u], GetPlayerId(GetOwningPlayer(u))
  if owner > FOE and owner <= FOE + SLOTS then owner = owner - FOE - 1 end
  after(0.0, function() -- not inside this damage event
    if gameOver then return end
    local x, y, best, far = GetUnitX(u), GetUnitY(u), nil, nil
    for _, friend in ipairs(unitsNear(x, y, 600.0, owner)) do
      local dx, dy = GetUnitX(friend) - x, GetUnitY(friend) - y
      local away = dx * dx + dy * dy
      if friend ~= u and (not far or away < far) then best, far = friend, away end
    end
    if best then burn(isAlive(song.by) and song.by or u, best, amount) end
  end)
end

-- Give to the Poor: of a unit and the friends beside it, the one with the smallest share of its health.
function givePoor(source, id, amount)
  local best, least = nil, 1.0
  local function look(u)
    if not isAlive(u) then return end
    local share = GetUnitState(u, UNIT_STATE_LIFE) / GetUnitState(u, UNIT_STATE_MAX_LIFE)
    if share < least then best, least = u, share end
  end
  look(source)
  for _, friend in ipairs(company(source, id)) do look(friend) end
  if best then heal(best, amount) end
end

function stanceNow() return math.floor(racialClock / STANCE_TIME) % 3 end -- 0 storm, 1 earth, 2 fire

-- Blood of Agamaggan
function growThorns(u, x, y, id, amount)
  local mine = 0
  for _, t in ipairs(thorns) do if t.id == id then mine = mine + 1 end end
  if mine < THORN_MOST then thorns[#thorns + 1] = { unit = u, x = x, y = y, id = id, amount = amount / THORN_TURNS, turns = THORN_TURNS } end
end

function pricks()
  local still, now = {}, thorns
  thorns = still
  for _, t in ipairs(now) do
    t.turns = t.turns - 1
    if t.turns > 0 then still[#still + 1] = t end
    DestroyEffect(AddSpecialEffect("Abilities\\Spells\\NightElf\\EntanglingRoots\\EntanglingRootsTarget.mdl", t.x, t.y))
    for n, foe in ipairs(foesAround(Player(t.id), t.x, t.y, THORN_FAR)) do
      if n > SPLASH_MOST then break end
      if common(foe) then bend(foe, 0.5, 1.2) end
      burn(t.unit, foe, math.min(t.amount, THORN_SHARE / THORN_TURNS * GetUnitState(foe, UNIT_STATE_MAX_LIFE)))
    end
  end
end

-- Mark of the Sunwell
function markFoe(source, target, share, id)
  local live = {}
  for _, m in ipairs(sunMarks[id] or {}) do if m.till > racialClock and isAlive(m.unit) then live[#live + 1] = m end end
  sunMarks[id] = live
  if #live >= 1 + (armySize[id] or 0) // MARK_ARMY then return end
  local m = { unit = target, till = racialClock + MARK_TIME, value = share, id = id }
  live[#live + 1], sunlit[target] = m, m
  flash("Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl", target)
  after(0.0, function() -- not inside this damage event
    if gameOver or not isAlive(target) then return end
    local bows = 0
    for _, u in ipairs(unitsNear(GetUnitX(source), GetUnitY(source), 400.0, id)) do
      -- Casters stay out of it, or they would break off their spells.
      if bows < MARK_BOWS and IsUnitType(u, UNIT_TYPE_RANGED_ATTACKER) and not isCaster(u) and not followers[u] then
        bows = bows + 1
        IssueTargetOrder(u, "attack", target)
      end
    end
  end)
end

-- Damages enemies around a spot, after the event it comes from. The share is how much of its own full health each can lose at most.
function blast(source, x, y, range, amount, except, share, most)
  local owner = GetOwningPlayer(source)
  after(0.0, function()
    if gameOver then return end
    local found, g = {}, CreateGroup()
    GroupEnumUnitsInRange(g, x, y, range, nil)
    local u = FirstOfGroup(g)
    while u do
      if #found < (most or SPLASH_MOST) and u ~= except and isAlive(u) and IsUnitEnemy(u, owner) and not IsUnitType(u, UNIT_TYPE_STRUCTURE) then found[#found + 1] = u end
      GroupRemoveUnit(g, u)
      u = FirstOfGroup(g)
    end
    DestroyGroup(g)
    for _, foe in ipairs(found) do burn(source, foe, share and math.min(amount, share * GetUnitState(foe, UNIT_STATE_MAX_LIFE)) or amount) end
  end)
end

function burn(source, target, amount)
  if isAlive(target) then UnitDamageTarget(source, target, amount, false, true, ATTACK_TYPE_NORMAL, DAMAGE_TYPE_MAGIC, WEAPON_TYPE_WHOKNOWS) end
end

-- Neither heroes, titans nor buildings: what can be killed at once or drowned.
function common(u)
  return not IsUnitType(u, UNIT_TYPE_HERO) and not IsUnitType(u, UNIT_TYPE_STRUCTURE) and not titanTypes[GetUnitTypeId(u)]
end

-- The part of a blow that a staggering unit feels later: a tenth of what is left, twice a second. A list, because the order of
-- a table with units as keys can differ between computers.
function feelBlows()
  local still = {}
  for _, u in ipairs(staggering) do
    local left = staggered[u]
    if left and isAlive(u) then
      local now = left < 5 and left or left / 10
      SetUnitState(u, UNIT_STATE_LIFE, math.max(math.min(1.0, GetUnitState(u, UNIT_STATE_LIFE)), GetUnitState(u, UNIT_STATE_LIFE) - now))
      if left > now then staggered[u] = left - now; still[#still + 1] = u else staggered[u] = nil end
    else
      staggered[u] = nil
    end
  end
  staggering = still
end

-- Barbed Quills. A new wound joins what is left of the old one. A list, for the same reason as above.
function wound(source, target, amount)
  local w = wounds[target]
  if not w then
    w = { unit = target, left = 0.0 }
    wounds[target] = w
    bleeding[#bleeding + 1] = w
  end
  w.source, w.left, w.turns = source, w.left + amount, BLEED_TURNS
end

function bleedWounds()
  local still, now = {}, bleeding
  bleeding = still -- wounds made meanwhile go on the new list
  for _, w in ipairs(now) do
    if w.turns > 0 and isAlive(w.unit) then
      local part = w.left / w.turns
      w.left, w.turns = w.left - part, w.turns - 1
      still[#still + 1] = w
      burn(w.source, w.unit, part)
    elseif wounds[w.unit] == w then
      wounds[w.unit] = nil
    end
  end
end

-- How fast a unit is when nothing slows it.
function ownSpeed(u) return GetUnitDefaultMoveSpeed(u) * (1 + (galloping[u] or 0)) end

-- Stampede. Set once for each level, so that slowing spells keep working.
function gallop(u, id)
  local share = power(id, "gallop")
  if share == (galloping[u] or 0) or GetUnitDefaultMoveSpeed(u) <= 0 then return end
  galloping[u] = share
  SetUnitMoveSpeed(u, ownSpeed(u))
end

-- Attack speed. Each reason has its own share and they add up. What the game does itself, by research and auras, comes on top.
function pace(u)
  local h = hasty[u]
  if not h then return end
  local sum = 0
  for _, reason in ipairs(HASTE_REASONS) do sum = sum + (h[reason] or 0) end
  BlzSetUnitAttackCooldown(u, h.own / (1 + sum), 0)
end

-- share 0 ends it. With seconds it ends by itself, unless a newer one took its place.
function hasten(u, reason, share, seconds)
  local h = hasty[u]
  if not h then
    if share == 0 then return end
    h = { own = BlzGetUnitAttackCooldown(u, 0), turn = {} }
    hasty[u] = h
  end
  if h[reason] == share and not seconds then return end
  h[reason], h.turn[reason] = share, (h.turn[reason] or 0) + 1
  pace(u)
  local turn = h.turn[reason]
  if seconds then
    after(seconds, function()
      if hasty[u] == h and h.turn[reason] == turn then h[reason] = 0; if isAlive(u) then pace(u) end end
    end)
  end
end

-- Throws a unit away from a spot. Walls, trees and cliffs stop it, unless it flies.
function shove(u, x, y, far)
  if IsUnitType(u, UNIT_TYPE_STRUCTURE) then return end
  local dx, dy = GetUnitX(u) - x, GetUnitY(u) - y
  local long = math.sqrt(dx * dx + dy * dy)
  if long < 1.0 then dx, dy, long = 1.0, 0.0, 1.0 end
  dx, dy = dx / long * far / SHOVE_STEPS, dy / long * far / SHOVE_STEPS
  local stopped = false
  for step = 1, SHOVE_STEPS do
    after(step * 0.04, function()
      if stopped or gameOver or not isAlive(u) then return end
      local toX, toY = GetUnitX(u) + dx, GetUnitY(u) + dy
      -- true means blocked. Half way too, so that nobody skips over a thin wall.
      if IsTerrainPathable(toX, toY, PATHING_TYPE_FLYABILITY) or not IsUnitType(u, UNIT_TYPE_FLYING)
        and (IsTerrainPathable(toX, toY, PATHING_TYPE_WALKABILITY) or IsTerrainPathable(toX - dx / 2, toY - dy / 2, PATHING_TYPE_WALKABILITY)) then
        stopped = true
        return
      end
      SetUnitX(u, toX)
      SetUnitY(u, toY)
    end)
  end
end

-- Threading Shots: the nearest enemy behind the target, seen from the attacker.
function pierce(source, target, amount)
  local x, y, p = GetUnitX(target), GetUnitY(target), GetOwningPlayer(source)
  local dx, dy = x - GetUnitX(source), y - GetUnitY(source)
  local long = math.sqrt(dx * dx + dy * dy)
  if long < 1.0 then return end
  local id = GetPlayerId(p)
  local count = pierced[id]
  if not count or count.at ~= racialClock then count = { at = racialClock, n = 0 }; pierced[id] = count end
  if count.n >= PIERCE_MOST then return end
  count.n = count.n + 1
  after(0.0, function() -- not inside this damage event
    if gameOver then return end
    local best, far = nil, nil
    for _, foe in ipairs(foesAround(p, x, y, PIERCE_FAR)) do
      local fx, fy = GetUnitX(foe) - x, GetUnitY(foe) - y
      local along, beside = (fx * dx + fy * dy) / long, math.abs(fx * dy - fy * dx) / long
      if foe ~= target and along > 0 and beside < 100.0 and (not far or along < far) then best, far = foe, along end
    end
    if best then burn(source, best, amount) end
  end)
end

function highTide() return racialClock >= TIDE_EVERY and racialClock % TIDE_EVERY < TIDE_TIME end

function tideComesIn()
  local shown = {}
  for _, a in ipairs(attackers) do
    local id = a.from
    if id and power(id, "tide") > 0 and (shown[id] or 0) < 12 and isAlive(a.unit) then
      shown[id] = (shown[id] or 0) + 1
      flash("Abilities\\Spells\\Other\\CrushingWave\\CrushingWaveDamage.mdl", a.unit)
    end
  end
end

function marked(marks, u)
  local mark = marks[u]
  return mark and mark.till > racialClock and mark.value or 0
end

-- What the attacker's upgrades make of an attack.
function strike(source, target, amount, mine, id)
  local life, full = GetUnitState(target, UNIT_STATE_LIFE), GetUnitState(target, UNIT_STATE_MAX_LIFE)
  if mine.brutal and chance(mine.brutal) then amount = amount * 2 end
  if mine.enchanted and not IsUnitType(source, UNIT_TYPE_RANGED_ATTACKER) then amount = amount * (1 + mine.enchanted * ((glowing[source] or 0) > racialClock and 1 or 0.5)) end
  if wild[source] then amount = amount * (1 + WILD_DAMAGE) end
  if mine.stances and stanceNow() == 2 then amount = amount * (1 + mine.stances) end
  local lit = mine.mark and sunlit[target]
  if lit and lit.till > racialClock and lit.id == id then amount = amount * (1 + lit.value) end
  if mine.repel and IsUnitType(source, UNIT_TYPE_RANGED_ATTACKER) and closeBy(source, target) then amount = amount * (1 + mine.repel) end
  if mine.frenzy then amount = amount * (1 + mine.frenzy) end
  if mine.swarm then amount = amount * (1 + math.min(SWARM_MOST, mine.swarm * (armySize[id] or 0))) end
  if mine.flow then
    strikes[source] = (strikes[source] or 0) + 1
    if strikes[source] >= STRIKES then
      strikes[source] = nil
      amount = amount * (1 + mine.flow)
    end
  end
  if mine.avenge then amount = amount * (1 + marked(avenging, source)) end
  if mine.ambush and life > full * 2 / 3 and not IsUnitType(target, UNIT_TYPE_STRUCTURE) then amount = amount * (1 + mine.ambush) end
  if mine.distance then
    local dx, dy = GetUnitX(source) - GetUnitX(target), GetUnitY(source) - GetUnitY(target)
    amount = amount * (1 + mine.distance * math.max(0, math.min(SIGHT_MOST, (math.sqrt(dx * dx + dy * dy) - SIGHT_FROM) / 100.0)))
  end
  if mine.charge then
    if racialClock - (lastAttack[source] or -CHARGE_REST) >= CHARGE_REST then amount = amount * (1 + mine.charge) end
    lastAttack[source] = racialClock
  end
  if mine.cuts then
    local cut = cuts[target]
    if not cut or cut.till <= racialClock then cut = { deep = 0 }; cuts[target] = cut end
    amount = amount * (1 + mine.cuts * cut.deep)
    cut.deep, cut.till = math.min(CUTS_MOST, cut.deep + 1), racialClock + CUTS_TIME
  end
  if mine.backstab and not IsUnitType(target, UNIT_TYPE_STRUCTURE) then
    local fight = busy[target]
    if fight and fight.till > racialClock and fight.with ~= source then amount = amount * (1 + mine.backstab) end
  end
  if mine.fingers then amount = amount * (1 + marked(loot, source)) end
  if mine.tide and highTide() then amount = amount * (1 + mine.tide) end
  if mine.bigfish and full / mergeWorth(merged[target] or 1) > GetUnitState(source, UNIT_STATE_MAX_LIFE) / mergeWorth(merged[source] or 1) then amount = amount * (1 + mine.bigfish) end
  if mine.stored and stored[source] then
    amount = amount + stored[source]
    stored[source] = nil
  end
  if mine.drown and common(target) and chance(mine.drown) then
    amount = amount + DROWN * full
    flash("Abilities\\Spells\\Other\\CrushingWave\\CrushingWaveDamage.mdl", target)
  end
  return amount
end

-- What the target's upgrades make of damage.
function defend(target, source, amount, theirs, attack, id)
  if attack and marked(smoked, target) > 0 then return 0 end
  if attack and theirs.barrier and (barrier[target] or 0) <= racialClock then
    barrier[target] = racialClock + theirs.barrier
    return 0
  end
  local life = GetUnitState(target, UNIT_STATE_LIFE)
  if attack and theirs.gallop and IsUnitType(source, UNIT_TYPE_RANGED_ATTACKER) then amount = amount * (1 - theirs.gallop) end
  if theirs.wall then amount = amount * (1 - theirs.wall * math.min(WALL_MOST, #company(target, id))) end
  if theirs.stances and stanceNow() == 1 then amount = amount * (1 - theirs.stances / 1.5) end
  if theirs.frenzy then amount = amount * (1 + theirs.frenzy / 3) end
  local full = GetUnitState(target, UNIT_STATE_MAX_LIFE)
  if attack and theirs.plate and not IsUnitType(target, UNIT_TYPE_RANGED_ATTACKER) then amount = math.max(amount / 2, amount - theirs.plate * full) end
  if theirs.stubborn then amount = amount * (1 - theirs.stubborn * (1 - life / full)) end
  if theirs.burden then
    local carriers = {}
    for _, friend in ipairs(company(target, id)) do if #carriers < BURDEN_MOST and isAlive(friend) and GetUnitState(friend, UNIT_STATE_LIFE) > 1.0 then carriers[#carriers + 1] = friend end end
    if #carriers > 0 then
      local part = theirs.burden * amount / #carriers
      amount = amount * (1 - theirs.burden)
      part = part * BURDEN_FELT
      for _, friend in ipairs(carriers) do SetUnitState(friend, UNIT_STATE_LIFE, math.max(1.0, GetUnitState(friend, UNIT_STATE_LIFE) - part)) end
    end
  end
  if theirs.stored then stored[target] = math.min(STORED_MOST * full, (stored[target] or 0) + theirs.stored * amount) end
  if attack and theirs.boil and not IsUnitType(source, UNIT_TYPE_RANGED_ATTACKER) and chance(BOIL_CHANCE) then
    local back = theirs.boil * amount
    flash("Objects\\Spawnmodels\\Orc\\OrcSmallDeathExplode\\OrcSmallDeathExplode.mdl", target)
    after(0.0, function() if not gameOver then burn(target, source, back) end end) -- not inside this damage event
  end
  local deadly = life - amount <= 0.405
  if deadly and theirs.playdead and chance(theirs.playdead) then
    SetUnitState(target, UNIT_STATE_LIFE, math.max(1, full / 4))
    flash("Abilities\\Spells\\Other\\CrushingWave\\CrushingWaveDamage.mdl", target)
    return 0
  end
  if theirs.stagger then
    local later = theirs.stagger * amount
    if not staggered[target] then staggering[#staggering + 1] = target end
    staggered[target] = (staggered[target] or 0) + later
    amount = amount - later
  end
  local rest = life - amount
  if rest > 0.405 then
    if theirs.wild and not wild[target] and rest < WILD_BELOW * full and not IsUnitType(target, UNIT_TYPE_MECHANICAL) then turnWild(target, theirs.wild) end
    if theirs.due and not doomed[target] and rest < DUE_BELOW * full then goBerserk(target, theirs.due) end
    if theirs.smoke and not smoked[target] and rest < SMOKE_BELOW * full then
      smoked[target] = { till = racialClock + theirs.smoke, value = 1 }
      flash("Abilities\\Spells\\Human\\CloudOfFog\\CloudOfFog.mdl", target)
    end
  end
  return amount
end

-- What an attack sets off once its damage is known.
function afterStrike(source, target, amount, mine, id)
  local building = IsUnitType(target, UNIT_TYPE_STRUCTURE)
  if mine.crush then
    soaked[target] = { till = racialClock + NUMB_TIME, value = mine.crush }
    numbed[target] = soaked[target]
  end
  if mine.siren and common(target) and marked(charmed, target) == 0 and chance(mine.siren) then
    charmed[target] = { till = racialClock + CHARM_TIME, value = 1, by = source }
    flash("Abilities\\Spells\\Other\\Charm\\CharmTarget.mdl", target)
  end
  if mine.plague and common(target) then plagued[target] = { till = racialClock + PLAGUE_TIME, value = mine.plague, id = id, by = source } end
  if mine.nightmare and not building then
    local f = afraid[target]
    if not f or f.till <= racialClock then f = { hits = 0 }; afraid[target] = f end
    f.hits, f.till, f.value = f.hits + 1, racialClock + FEAR_TIME, mine.nightmare
  end
  if mine.spirits and chance(SPIRIT_CHANCE) then chainSpirits(source, target, mine.spirits * amount) end
  if mine.mark and not building and IsUnitType(source, UNIT_TYPE_RANGED_ATTACKER) and not (sunlit[target] and sunlit[target].till > racialClock) then markFoe(source, target, mine.mark, id) end
  if mine.fingers and common(target) and marked(robbed, target) == 0 and chance(STEAL_CHANCE) then
    robbed[target] = { till = racialClock + STEAL_TIME, value = STOLEN }
    loot[source] = { till = racialClock + STEAL_TIME, value = mine.fingers }
    flash("UI\\Feedback\\GoldCredit\\GoldCredit.mdl", source)
  end
  if mine.poor and not building then givePoor(source, id, mine.poor * math.min(amount, GetUnitState(target, UNIT_STATE_LIFE))) end
  if mine.bleed and not building then wound(source, target, mine.bleed * amount) end
  if mine.repel and not IsUnitType(target, UNIT_TYPE_RANGED_ATTACKER) and IsUnitType(source, UNIT_TYPE_RANGED_ATTACKER) and common(target) and closeBy(source, target) and (repelled[target] or 0) <= racialClock and chance(REPEL_CHANCE) then
    repelled[target] = racialClock + REPEL_REST
    bend(target, 0.5, 2.0)
    shove(target, GetUnitX(source), GetUnitY(source), REPEL_FAR)
  end
  if mine.pierce and IsUnitType(source, UNIT_TYPE_RANGED_ATTACKER) then pierce(source, target, mine.pierce * amount) end
  if mine.leech and not building and isAlive(source) then
    heal(source, mine.leech * math.min(amount, GetUnitState(target, UNIT_STATE_LIFE)))
  end
  if mine.light and chance(mine.light) then
    flash("Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl", source)
    for _, u in ipairs(unitsNear(GetUnitX(source), GetUnitY(source), 300.0, id)) do heal(u, amount) end
  end
end

-- Heroes sold in the middle of the map deal more damage with every level, attacks and spells (Matt).
function rapidFire(u) -- Machine Gun Trey (Chubes): many weak shots
  return rapidTypes[GetUnitTypeId(u)] or 1.0
end

function rockerDamage(u)
  if not IsUnitType(u, UNIT_TYPE_HERO) then return 1.0 end
  return rockerTypes[GetUnitTypeId(u)] and 1.0 + math.min(ROCKER_DAMAGE.most, ROCKER_DAMAGE.each * GetHeroLevel(u)) or 1.0
end

-- Runs just before damage counts, after armor.
function onDamage()
  if gameOver then return end
  local source, target, amount = GetEventDamageSource(), BlzGetEventDamageTarget(), GetEventDamage()
  if not source or amount <= 0 or not IsUnitEnemy(target, GetOwningPlayer(source)) then return end
  local attack, old = BlzGetEventIsAttack(), amount
  if attack and IsUnitType(source, UNIT_TYPE_HERO) and GetPlayerId(GetOwningPlayer(source)) < SLOTS then amount = amount * HERO_DAMAGE end
  amount = amount * rockerDamage(source)
  if attack then amount = amount * rapidFire(source) end
  if attack and coldOne[source] then amount = amount * (1 + coldOne[source].more) end
  if attack and goldeneye[source] then
    local shot = amount
    after(0.0, function() if goldeneye[source] then shootThrough(source, target, shot) end end) -- not inside this damage event
  end
  if next(powers) == nil then
    if amount ~= old then BlzSetEventDamage(amount) end
    return
  end
  local mine, id = powersOf(source)
  local theirs, whose = powersOf(target)
  if attack and marked(charmed, source) > 0 then
    BlzSetEventDamage(0.0)
    return strikeFriend(source, amount)
  end
  local fear = attack and afraid[source]
  if fear and fear.hits >= FEAR_HITS and chance(marked(afraid, source)) then return BlzSetEventDamage(0.0) end
  if mine and mine.kegs then lastFight[source] = racialClock end
  if theirs and theirs.kegs then lastFight[target] = racialClock end
  if attack and theirs and theirs.backstab then busy[source] = { with = target, till = racialClock + BUSY_TIME } end
  if mine and attack then amount = strike(source, target, amount, mine, id) end
  amount = amount * (1 + marked(soaked, target)) * (1 - marked(numbed, source))
  if attack then amount = amount * (1 - marked(robbed, source)) end
  if theirs then
    amount = defend(target, source, amount, theirs, attack, whose)
  end
  if amount ~= old then BlzSetEventDamage(amount) end
  if amount <= 0 or not attack then return end
  if mine then afterStrike(source, target, amount, mine, id) end
end

-- A skeleton takes the place of a fallen unit and goes on along its road.
-- by: the unit whose plague did it. Then the skeleton follows that one's road, for its owner.
function raiseFallen(u, id, by)
  local entry
  for _, a in ipairs(attackers) do if a.unit == (by or u) then entry = a end end
  local owner, x, y, facing = GetOwningPlayer(by or u), GetUnitX(u), GetUnitY(u), GetUnitFacing(u)
  local life, damage = GetUnitState(u, UNIT_STATE_MAX_LIFE), BlzGetUnitBaseDamage(u, 0)
  after(0.0, function()
    if gameOver then return end
    local risen = CreateUnit(owner, FourCC(RISEN), x, y, facing)
    risenFallen[risen] = true
    after(RISEN_TIME + 5.0, function() risenFallen[risen] = nil end)
    SetUnitColor(risen, GetPlayerColor(Player(id)))
    SetUnitUseFood(risen, false)
    BlzSetUnitMaxHP(risen, math.max(1, math.floor(life / 2)))
    SetUnitState(risen, UNIT_STATE_LIFE, GetUnitState(risen, UNIT_STATE_MAX_LIFE))
    BlzSetUnitBaseDamage(risen, math.max(1, math.floor(damage / 2)), 0)
    if by then plagueRisen[risen], plagueCount[id] = id, (plagueCount[id] or 0) + 1 end
    UnitApplyTimedLife(risen, FourCC("BTLF"), RISEN_TIME)
    flash("Abilities\\Spells\\Undead\\RaiseSkeletonWarrior\\RaiseSkeleton.mdl", risen)
    if not entry then return enlist(risen) end
    local road
    if entry.road then
      road = {}
      for step = entry.step, #entry.road do road[#road + 1] = entry.road[step] end
      if #road < 2 then road = nil end -- as good as there
    end
    addAttacker(risen, entry.target, road, id)
    attackers[#attackers].risen = true
  end)
end

function racialDeath(u, killer)
  soaked[u], numbed[u], barrier[u], strikes[u] = nil, nil, nil, nil
  lastAttack[u], galloping[u], wounds[u] = nil, nil, nil
  hasty[u], cuts[u], repelled[u], avenging[u], stored[u] = nil, nil, nil, nil, nil
  busy[u], robbed[u], loot[u], smoked[u] = nil, nil, nil, nil
  local plague = marked(plagued, u) > 0 and plagued[u]
  beside[u], glowing[u], wild[u], doomed[u], charmed[u], plagued[u], afraid[u], sunlit[u], lastFight[u] = nil, nil, nil, nil, nil, nil, nil, nil, nil
  if plagueRisen[u] then plagueCount[plagueRisen[u]] = plagueCount[plagueRisen[u]] - 1; plagueRisen[u] = nil end
  if gameOver then return end
  if plague and common(u) and GetUnitTypeId(u) ~= FourCC(RISEN) and not IsUnitType(u, UNIT_TYPE_FLYING) and not IsUnitType(u, UNIT_TYPE_MECHANICAL)
    and (plagueCount[plague.id] or 0) < PLAGUE_MOST and chance(plague.value) then raiseFallen(u, plague.id, plague.by) end
  local slayer = killer and IsUnitEnemy(u, GetOwningPlayer(killer)) and powersOf(killer)
  if slayer and slayer.rush and isAlive(killer) then 
    for _, u in ipairs(pack(killer)) do hasten(u, "rush", slayer.rush, RUSH_TIME) end
  end
  if killer then payDue(killer) end -- before Bloodbath, which heals
  if slayer and slayer.bloodbath and isAlive(killer) and not IsUnitType(u, UNIT_TYPE_STRUCTURE) then
    for _, u in ipairs(pack(killer)) do heal(u, slayer.bloodbath * GetUnitState(u, UNIT_STATE_MAX_LIFE)) end
  end
  local mine, id = powersOf(u)
  if not mine then return end
  local x, y, full = GetUnitX(u), GetUnitY(u), GetUnitState(u, UNIT_STATE_MAX_LIFE)
  if mine.avenge then
    for _, friend in ipairs(unitsNear(x, y, 500.0, id)) do avenging[friend] = { till = racialClock + AVENGE_TIME, value = mine.avenge } end
  end
  if mine.regrowth then
    for _, friend in ipairs(unitsNear(x, y, 500.0, id)) do heal(friend, mine.regrowth * full) end
  end
  if mine.thorns then growThorns(u, x, y, id, mine.thorns * full) end
  if mine.burst then
    flash("Objects\\Spawnmodels\\Undead\\UndeadLargeDeathExplode\\UndeadLargeDeathExplode.mdl", u)
    blast(u, x, y, 250.0, mine.burst * full, nil, BURST_MOST)
  end
  if GetUnitTypeId(u) ~= FourCC(RISEN) and not IsUnitType(u, UNIT_TYPE_FLYING) and not IsUnitType(u, UNIT_TYPE_MECHANICAL) and chance(mine.legion or 0) then
    raiseFallen(u, id)
  end
end

