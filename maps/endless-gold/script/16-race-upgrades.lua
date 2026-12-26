-- Race upgrades (Chubes, Matt): four per race, in the forge. racial.js has their names, prices and values.
-- They work for units without control, units heroes summon, and everything else that is no hero, worker or building.

NUMB_TIME = 4.0
STRIKES = 4
HERO_DAMAGE = 1.1 -- attacks of players' heroes (Chubes)
SWARM_MOST = 0.4
RISEN = "uske"
RISEN_TIME = 40.0
AVENGE_TIME = 6.0
COMBINED_TIME = 3.0
FAR_SHOT = 400.0
QUAKE_CHANCE = 0.1
BOIL_CHANCE = 0.25
RAMPAGE_MOST = 10 -- kills
FOCUS_MOST = 5 -- attacks in a row
TIDE_EVERY, TIDE_TIME = 60.0, 20.0
DROWN = 0.25 -- of the full health
STORED_MOST = 0.25 -- of the full health
BURST_MOST = 0.25 -- of the target's full health
SPLASH_MOST = 12 -- enemies that one blast hits, so that big fights stay smooth
CHARGE_REST = 4.0 -- seconds without an attack
BLEED_TURNS = 8 -- half seconds
HASTE_REASONS = { "quick", "rush", "spell", "drums", "fastest", "talk", "nitrous", "boots" }
RUSH_TIME = 5.0
CUTS_MOST, CUTS_TIME = 15, 4.0
hasty, cuts = {}, {} -- by unit
SHOVE_STEPS = 6 -- of 0.04 seconds
SIGHT_FROM, SIGHT_MOST = 300.0, 8 -- hundreds of distance that count
REPEL_FAR, REPEL_REST = 150.0, 2.0
PIERCE_FAR = 350.0
PIERCE_MOST = 15 -- for each player in half a second, so that big fights stay smooth
pierced = {} -- by player: when, and how many since
FADE_FAR, FADE_REST = 300.0, 6.0
repelled, faded = {}, {} -- by unit, until when
titanTypes = {}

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

function isNight()
  local hour = GetFloatGameState(GAME_STATE_TIME_OF_DAY)
  return hour < 6.0 or hour >= 18.0
end

-- What the attacker's upgrades make of an attack.
function strike(source, target, amount, mine, id)
  local life, full = GetUnitState(target, UNIT_STATE_LIFE), GetUnitState(target, UNIT_STATE_MAX_LIFE)
  if mine.brutal and chance(mine.brutal) then amount = amount * 2 end
  if mine.rage and GetUnitState(source, UNIT_STATE_LIFE) < GetUnitState(source, UNIT_STATE_MAX_LIFE) / 2 then amount = amount * (1 + mine.rage) end
  if mine.elune then amount = amount * (1 + mine.elune * (isNight() and 2 or 1)) end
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
  if mine.ambush and life >= 0.9 * full and not IsUnitType(target, UNIT_TYPE_STRUCTURE) then amount = amount * (1 + mine.ambush) end
  if mine.combined then
    local ranged, last = IsUnitType(source, UNIT_TYPE_RANGED_ATTACKER), struck[target]
    if last and last.till > racialClock and last.ranged ~= ranged then amount = amount * (1 + mine.combined) end
    struck[target] = { till = racialClock + COMBINED_TIME, ranged = ranged }
  end
  if mine.farsight then
    local dx, dy = GetUnitX(source) - GetUnitX(target), GetUnitY(source) - GetUnitY(target)
    if dx * dx + dy * dy > FAR_SHOT * FAR_SHOT then amount = amount * (1 + mine.farsight) end
  end
  if mine.distance then
    local dx, dy = GetUnitX(source) - GetUnitX(target), GetUnitY(source) - GetUnitY(target)
    amount = amount * (1 + mine.distance * math.max(0, math.min(SIGHT_MOST, (math.sqrt(dx * dx + dy * dy) - SIGHT_FROM) / 100.0)))
  end
  if mine.rampage then amount = amount * (1 + mine.rampage * (rampage[source] or 0)) end
  if mine.charge then
    if racialClock - (lastAttack[source] or -CHARGE_REST) >= CHARGE_REST then amount = amount * (1 + mine.charge) end
    lastAttack[source] = racialClock
  end
  if mine.rundown and not IsUnitType(target, UNIT_TYPE_STRUCTURE) and GetUnitMoveSpeed(target) < GetUnitMoveSpeed(source) then amount = amount * (1 + mine.rundown) end
  if mine.cuts then
    local cut = cuts[target]
    if not cut or cut.till <= racialClock then cut = { deep = 0 }; cuts[target] = cut end
    amount = amount * (1 + mine.cuts * cut.deep)
    cut.deep, cut.till = math.min(CUTS_MOST, cut.deep + 1), racialClock + CUTS_TIME
  end
  if mine.tide and highTide() then amount = amount * (1 + mine.tide) end
  if mine.bigfish and full > GetUnitState(source, UNIT_STATE_MAX_LIFE) then amount = amount * (1 + mine.bigfish) end
  if mine.tiger then
    local f = focus[source]
    if not f or f.target ~= target then f = { target = target, hits = 0 }; focus[source] = f end
    amount = amount * (1 + mine.tiger * f.hits)
    f.hits = math.min(FOCUS_MOST - 1, f.hits + 1)
  end
  if mine.stored and stored[source] then
    amount = amount + stored[source]
    stored[source] = nil
  end
  if mine.drown and common(target) and chance(mine.drown) then
    amount = amount + DROWN * full
    flash("Abilities\\Spells\\Other\\CrushingWave\\CrushingWaveDamage.mdl", target)
  end
  if mine.reap and life < mine.reap * full and common(target) then
    amount = math.max(amount, life + 1)
    flash("Abilities\\Spells\\Undead\\DeathCoil\\DeathCoilSpecialArt.mdl", target)
  end
  return amount
end

-- What the target's upgrades make of damage.
function defend(target, source, amount, theirs, attack)
  if attack and theirs.dodge and chance(theirs.dodge) then return 0 end
  if attack and theirs.barrier and (barrier[target] or 0) <= racialClock then
    barrier[target] = racialClock + theirs.barrier
    return 0
  end
  if attack and theirs.shield and IsUnitType(source, UNIT_TYPE_RANGED_ATTACKER) then amount = amount * (1 - theirs.shield) end
  local life = GetUnitState(target, UNIT_STATE_LIFE)
  if theirs.brew and life > GetUnitState(target, UNIT_STATE_MAX_LIFE) / 2 then amount = amount * (1 - theirs.brew) end
  if theirs.frenzy then amount = amount * (1 + theirs.frenzy / 3) end
  local full = GetUnitState(target, UNIT_STATE_MAX_LIFE)
  if theirs.resonance then amount = math.min(amount, theirs.resonance * full) end
  if theirs.stored then stored[target] = math.min(STORED_MOST * full, (stored[target] or 0) + theirs.stored * amount) end
  if attack and theirs.boil and not IsUnitType(source, UNIT_TYPE_RANGED_ATTACKER) and chance(BOIL_CHANCE) then
    local back = theirs.boil * amount
    flash("Objects\\Spawnmodels\\Orc\\OrcSmallDeathExplode\\OrcSmallDeathExplode.mdl", target)
    after(0.0, function() if not gameOver then burn(target, source, back) end end) -- not inside this damage event
  end
  if attack and theirs.fade and (faded[target] or 0) <= racialClock and not IsUnitType(source, UNIT_TYPE_RANGED_ATTACKER) and chance(theirs.fade) then
    faded[target] = racialClock + FADE_REST
    flash("Abilities\\Spells\\NightElf\\Blink\\BlinkCaster.mdl", target)
    shove(target, GetUnitX(source), GetUnitY(source), FADE_FAR)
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
  return amount
end

-- What an attack sets off once its damage is known.
function afterStrike(source, target, amount, mine, id)
  local building = IsUnitType(target, UNIT_TYPE_STRUCTURE)
  if mine.crush then soaked[target] = { till = racialClock + NUMB_TIME, value = mine.crush } end
  if mine.numb then numbed[target] = { till = racialClock + NUMB_TIME, value = mine.numb } end
  if mine.bleed and not building then wound(source, target, mine.bleed * amount) end
  if mine.repel and common(target) and (repelled[target] or 0) <= racialClock and chance(mine.repel) then
    repelled[target] = racialClock + REPEL_REST
    shove(target, GetUnitX(source), GetUnitY(source), REPEL_FAR)
  end
  if mine.pierce and IsUnitType(source, UNIT_TYPE_RANGED_ATTACKER) then pierce(source, target, mine.pierce * amount) end
  if mine.echo and chance(mine.echo) then
    after(0.1, function() if not gameOver and isAlive(source) and isAlive(target) then burn(source, target, amount) end end) -- not inside this damage event
  end
  if mine.leech and not building and isAlive(source) then
    heal(source, mine.leech * math.min(amount, GetUnitState(target, UNIT_STATE_LIFE)))
  end
  if mine.quake and chance(QUAKE_CHANCE) then
    flash("Abilities\\Spells\\Orc\\WarStomp\\WarStompCaster.mdl", target)
    blast(source, GetUnitX(target), GetUnitY(target), 250.0, mine.quake * amount, target)
  end
  if mine.overkill and not building then
    local left = amount - GetUnitState(target, UNIT_STATE_LIFE)
    if left > 1 then blast(source, GetUnitX(target), GetUnitY(target), 250.0, mine.overkill * left, target, nil, 1) end
  end
  if mine.light and chance(mine.light) then
    flash("Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl", source)
    for _, u in ipairs(unitsNear(GetUnitX(source), GetUnitY(source), 300.0, id)) do heal(u, amount) end
  end
end

-- Heroes sold in the middle of the map deal more damage with every level, attacks and spells (Matt).
function rapidFire(u) -- Machine Gun Trey (Chubes): many weak shots
  local type = GetUnitTypeId(u)
  for hero, part in pairs(RAPID_FIRE) do if type == FourCC(hero) then return part end end -- the order does not matter
  return 1.0
end

function rockerDamage(u)
  if not IsUnitType(u, UNIT_TYPE_HERO) then return 1.0 end
  local type = GetUnitTypeId(u)
  for _, hero in ipairs(ROCKERS) do
    if type == FourCC(hero) then return 1.0 + math.min(ROCKER_DAMAGE.most, ROCKER_DAMAGE.each * GetHeroLevel(u)) end
  end
  return 1.0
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
  local theirs = powersOf(target)
  if mine and attack then amount = strike(source, target, amount, mine, id) end
  amount = amount * (1 + marked(soaked, target)) * (1 - marked(numbed, source))
  if theirs then
    amount = defend(target, source, amount, theirs, attack)
  end
  if amount ~= old then BlzSetEventDamage(amount) end
  if amount <= 0 or not attack then return end
  if mine then afterStrike(source, target, amount, mine, id) end
end

-- A skeleton takes the place of a fallen unit and goes on along its road.
function raiseFallen(u, id)
  local entry
  for _, a in ipairs(attackers) do if a.unit == u then entry = a end end
  local owner, x, y, facing = GetOwningPlayer(u), GetUnitX(u), GetUnitY(u), GetUnitFacing(u)
  local life, damage = GetUnitState(u, UNIT_STATE_MAX_LIFE), BlzGetUnitBaseDamage(u, 0)
  after(0.0, function()
    if gameOver then return end
    local risen = CreateUnit(owner, FourCC(RISEN), x, y, facing)
    SetUnitColor(risen, GetPlayerColor(Player(id)))
    SetUnitUseFood(risen, false)
    BlzSetUnitMaxHP(risen, math.max(1, math.floor(life / 2)))
    SetUnitState(risen, UNIT_STATE_LIFE, GetUnitState(risen, UNIT_STATE_MAX_LIFE))
    BlzSetUnitBaseDamage(risen, math.max(1, math.floor(damage / 2)), 0)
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
  hasty[u], cuts[u], repelled[u], faded[u] = nil, nil, nil, nil
  avenging[u], struck[u], rampage[u], focus[u], stored[u] = nil, nil, nil, nil, nil
  if gameOver then return end
  local slayer = killer and IsUnitEnemy(u, GetOwningPlayer(killer)) and powersOf(killer)
  if slayer and slayer.rush and isAlive(killer) then hasten(killer, "rush", slayer.rush, RUSH_TIME) end
  if slayer and slayer.bloodbath and isAlive(killer) and not IsUnitType(u, UNIT_TYPE_STRUCTURE) then
    heal(killer, slayer.bloodbath * GetUnitState(killer, UNIT_STATE_MAX_LIFE))
  end
  if slayer and slayer.rampage and isAlive(killer) then rampage[killer] = math.min(RAMPAGE_MOST, (rampage[killer] or 0) + 1) end
  local mine, id = powersOf(u)
  if not mine then return end
  local x, y, full = GetUnitX(u), GetUnitY(u), GetUnitState(u, UNIT_STATE_MAX_LIFE)
  if mine.avenge then
    for _, friend in ipairs(unitsNear(x, y, 500.0, id)) do avenging[friend] = { till = racialClock + AVENGE_TIME, value = mine.avenge } end
  end
  if mine.burst then
    flash("Objects\\Spawnmodels\\Undead\\UndeadLargeDeathExplode\\UndeadLargeDeathExplode.mdl", u)
    blast(u, x, y, 250.0, mine.burst * full, nil, BURST_MOST)
  end
  if GetUnitTypeId(u) ~= FourCC(RISEN) and not IsUnitType(u, UNIT_TYPE_FLYING) and not IsUnitType(u, UNIT_TYPE_MECHANICAL) and chance(mine.legion or 0) then
    raiseFallen(u, id)
  end
end

