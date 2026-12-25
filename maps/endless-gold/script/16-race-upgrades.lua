-- Race upgrades (Chubes, Matt): two per race, in the forge. racial.js has their names, prices and values.
-- They work for units without control, units heroes summon, and everything else that is no hero, worker or building.

NUMB_TIME = 4.0
STRIKES = 4
HERO_DAMAGE = 1.1 -- attacks of players' heroes (Chubes)
SWARM_MOST = 0.4
RISEN = "uske"
RISEN_TIME = 40.0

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

function marked(marks, u)
  local mark = marks[u]
  return mark and mark.till > racialClock and mark.value or 0
end

function isNight()
  local hour = GetFloatGameState(GAME_STATE_TIME_OF_DAY)
  return hour < 6.0 or hour >= 18.0
end

-- What the attacker's upgrades make of an attack.
function strike(source, amount, mine, id)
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
  return amount
end

-- What an attack sets off once its damage is known.
function afterStrike(source, target, amount, mine, id)
  local building = IsUnitType(target, UNIT_TYPE_STRUCTURE)
  if mine.crush then soaked[target] = { till = racialClock + NUMB_TIME, value = mine.crush } end
  if mine.numb then numbed[target] = { till = racialClock + NUMB_TIME, value = mine.numb } end
  if mine.leech and not building and isAlive(source) then
    heal(source, mine.leech * math.min(amount, GetUnitState(target, UNIT_STATE_LIFE)))
  end
  if mine.light and chance(mine.light) then
    flash("Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl", source)
    for _, u in ipairs(unitsNear(GetUnitX(source), GetUnitY(source), 300.0, id)) do heal(u, amount) end
  end
end

-- Heroes sold in the middle of the map deal more damage with every level, attacks and spells (Matt).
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
  if mine and attack then amount = strike(source, amount, mine, id) end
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
    if followers[u] or (not entry and owner == Player(id)) then follow(risen, followers[u] and followers[u].hero) end
    if not entry then return end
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
  if gameOver then return end
  local slayer = killer and IsUnitEnemy(u, GetOwningPlayer(killer)) and powersOf(killer)
  if slayer and slayer.bloodbath and isAlive(killer) and not IsUnitType(u, UNIT_TYPE_STRUCTURE) then
    heal(killer, slayer.bloodbath * GetUnitState(killer, UNIT_STATE_MAX_LIFE))
  end
  local mine, id = powersOf(u)
  if not mine then return end
  if GetUnitTypeId(u) ~= FourCC(RISEN) and not IsUnitType(u, UNIT_TYPE_FLYING) and not IsUnitType(u, UNIT_TYPE_MECHANICAL) and chance(mine.legion or 0) then
    raiseFallen(u, id)
  end
end

