-- Nobody controls armies and creeps, so they use their spells by themselves (Matt). Spells the game can
-- repeat are switched to automatic. Units without the spell ignore the order.
AUTOCASTS = { "healon", "slowon", "innerfireon", "bloodluston", "curseon", "raisedeadon", "faeriefireon", "autodispelon", "frostarmoron",
  "webon", "spellstealon", "parasiteon", "unstableconcoctionon", "replenishlifeon", "replenishmanaon", "phaseshifton",
  "blackarrowon", "poisonarrows", "coldarrows", "flamingarrows" }

-- The script casts the rest. at: foe, friend, hurt (a wounded friend), self (no target), spot (the ground at
-- a foe), ward (the ground at the caster, for wounded friends). wait: seconds before the same unit gets it again.
SPELLS = {
  { id = "Aply", order = "polymorph", at = "foe", wait = 30, nonhero = true },
  { id = "ACcy", order = "cyclone", at = "foe", wait = 20, nonhero = true }, { id = "ACpy", order = "polymorph", at = "foe", wait = 30, nonhero = true },
  { id = "Aps2", order = "possession", at = "foe", wait = 10, nonhero = true },
  { id = "Acyc", order = "cyclone", at = "foe", wait = 20 }, { id = "Acny", order = "cyclone", at = "foe", wait = 20 },
  { id = "Acri", order = "cripple", at = "foe", wait = 30 }, { id = "ACcr", order = "cripple", at = "foe", wait = 30 },
  { id = "Aens", order = "ensnare", at = "foe", wait = 14 }, { id = "ANen", order = "ensnare", at = "foe", wait = 14 },
  { id = "ACen", order = "ensnare", at = "foe", wait = 14 },
  { id = "Apg2", order = "purge", at = "foe", wait = 15 }, { id = "Alsh", order = "lightningshield", at = "foe", wait = 20 },
  { id = "Amls", order = "magicleash", at = "foe", wait = 30 }, { id = "Adev", order = "devour", at = "foe", wait = 20, nonhero = true },
  { id = "Aam2", order = "antimagicshell", at = "friend", wait = 60 }, { id = "Aspl", order = "spiritlink", at = "friend", wait = 60 },
  { id = "Auhf", order = "unholyfrenzy", at = "friend", wait = 45 }, { id = "ACuf", order = "unholyfrenzy", at = "friend", wait = 45 },
  { id = "AChx", order = "hex", at = "foe", wait = 20, nonhero = true }, { id = "ACsl", order = "sleep", at = "foe", wait = 20, nonhero = true },
  { id = "Acdh", order = "drunkenhaze", at = "foe", wait = 12 }, { id = "ACsi", order = "silence", at = "spot", wait = 20 },
  { id = "ACbn", order = "banish", at = "foe", wait = 20, nonhero = true }, { id = "AChv", order = "healingwave", at = "hurt", wait = 9 },
  { id = "Arej", order = "rejuvination", at = "hurt", wait = 12 },
  { id = "Aenr", order = "entanglingroots", at = "foe", wait = 14, nonhero = true }, { id = "AChw", order = "healingward", at = "ward", wait = 25 },
  { id = "Ahwd", order = "healingward", at = "ward", wait = 25 }, { id = "Asta", order = "stasistrap", at = "spot", wait = 15 },
  { id = "ACcv", order = "carrionswarm", at = "spot", wait = 0 },
  -- Elite units (elites.js). Mana and cooldown decide how often.
  { id = "ACfn", order = "frostnova", at = "foe", wait = 3 }, { id = "ACcl", order = "chainlightning", at = "foe", wait = 3 },
  { id = "ACss", order = "shadowstrike", at = "foe", wait = 15 }, { id = "ACsh", order = "shockwave", at = "spot", wait = 0 },
  { id = "ACca", order = "carrionswarm", at = "spot", wait = 0 }, { id = "ACbc", order = "breathoffire", at = "spot", wait = 0 },
  { id = "ACtc", order = "creepthunderclap", at = "self", wait = 0, near = 250.0 },
  { id = "Aroa", order = "roar", at = "self", wait = 40 }, { id = "Absk", order = "berserk", at = "self", wait = 12 },
  { id = "Atau", order = "taunt", at = "self", wait = 15 }, { id = "ANta", order = "taunt", at = "self", wait = 15 },
  { id = "ANth", order = "Thornyshield", at = "self", wait = 30 }, { id = "ACim", order = "immolation", at = "self", wait = 60 },
}
CAST_EVERY = 2.0 -- how often each unit gets a turn
CAST_TURNS = 10 -- the units take turns in this many groups. All of them in one frame made the game stutter (Matt)
CAST_SEEN = 16 -- a caster looks at no more foes, and no more friends, than this
castTurn = 0

-- Spells that a unit learns by research (unit-research.js) are copies, and are cast like the one they were copied from.
function learnUnitSpells()
  for _, new in ipairs(UNIT_SPELLS) do
    for i = 1, #SPELLS do
      local old = SPELLS[i]
      if old.id == new.like then
        SPELLS[#SPELLS + 1] = { id = new.id, order = old.order, at = old.at, wait = old.wait, near = old.near, nonhero = old.nonhero }
        break
      end
    end
  end
end

function autocast(u)
  for _, order in ipairs(AUTOCASTS) do IssueImmediateOrder(u, order) end
end

function spellsOf(u)
  local known = {}
  for _, spell in ipairs(SPELLS) do
    if GetUnitAbilityLevel(u, FourCC(spell.id)) > 0 then known[#known + 1] = spell end
  end
  return #known > 0 and known or nil
end

-- Some living foes and friends within reach of a caster. Buildings and units immune to magic are left out.
-- In a big fight every caster has a hundred units around it, so this asks the game as little as it can.
function around(u, range)
  local foes, friends, g = {}, {}, CreateGroup()
  local p = GetOwningPlayer(u)
  GroupEnumUnitsInRange(g, GetUnitX(u), GetUnitY(u), range, nil)
  local other = FirstOfGroup(g)
  while other and (#foes < CAST_SEEN or #friends < CAST_SEEN) do
    local list
    if GetOwningPlayer(other) == p then list = friends elseif IsUnitEnemy(other, p) then list = foes end
    if list and #list < CAST_SEEN and isAlive(other) and not IsUnitType(other, UNIT_TYPE_STRUCTURE)
      and not IsUnitType(other, UNIT_TYPE_MAGIC_IMMUNE) and (list == friends or IsUnitVisible(other, p)) then list[#list + 1] = other end
    GroupRemoveUnit(g, other)
    other = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return foes, friends
end

function isHurt(u) return GetUnitState(u, UNIT_STATE_LIFE) < GetUnitState(u, UNIT_STATE_MAX_LIFE) * 0.7 end

-- True when the game took the order. It refuses without mana, during a cooldown, before the research is
-- done, and for targets the spell cannot hit.
function tryCast(u, spell, foes, friends)
  local function on(target, give)
    local key = spell.order
    local seen = spelled[target] or {}
    if (seen[key] or 0) > castClock or not give() then return false end
    seen[key] = castClock + spell.wait
    spelled[target] = seen
    return true
  end
  if spell.near and #around(u, spell.near) == 0 then return false end -- short reach
  if spell.at == "hurtself" then return isHurt(u) and on(u, function() return IssueImmediateOrder(u, spell.order) end) end -- only heals the caster
  if spell.at == "self" then return on(u, function() return IssueImmediateOrder(u, spell.order) end) end
  if spell.at == "spot" then
    return on(u, function() return IssuePointOrder(u, spell.order, GetUnitX(foes[1]), GetUnitY(foes[1])) end)
  end
  for _, target in ipairs(spell.at == "foe" and foes or friends) do
    if spell.at == "ward" then
      if isHurt(target) then return on(u, function() return IssuePointOrder(u, spell.order, GetUnitX(u), GetUnitY(u)) end) end
    elseif not (spell.nonhero and IsUnitType(target, UNIT_TYPE_HERO)) and (spell.at ~= "hurt" or isHurt(target)) then
      if on(target, function() return IssueTargetOrder(u, spell.order, target) end) then return true end
    end
  end
  return false
end

-- One spell per caster at a time, only with enemies near. Afterwards the unit marches on. Runs CAST_TURNS times in
-- CAST_EVERY seconds, each time for another group of units.
function castSpells()
  if gameOver then return end
  castTurn = castTurn % CAST_TURNS + 1
  if castTurn == 1 then castClock = castClock + CAST_EVERY end
  if castTurn == 1 and castClock % 60.0 == 0 then -- forget units that are gone
    for u in pairs(spelled) do if not isAlive(u) then spelled[u] = nil end end -- the order does not matter
  end
  for _, a in ipairs(attackers) do
    if a.spells and a.turn == castTurn and isAlive(a.unit) then
      if a.casting and GetUnitCurrentOrder(a.unit) == 0 then march(a) end
      a.casting = nil
      local foes, friends = around(a.unit, 700.0)
      if #foes > 0 and castClock >= (a.rest or 0.0) then
        for _, spell in ipairs(a.spells) do
          if tryCast(a.unit, spell, foes, friends) then
            a.casting = true
            if a.hero then a.rest = castClock + 4.0 end -- time to finish a longer spell, as heroes of computers get
            break
          end
        end
      end
    end
  end
  for n, u in ipairs(following) do
    local f = followers[u]
    if n % CAST_TURNS + 1 == castTurn and f and f.spells and isAlive(u) then
      local foes, friends = around(u, 700.0)
      if #foes > 0 then
        command(function()
          for _, spell in ipairs(f.spells) do if tryCast(u, spell, foes, friends) then break end end
        end)
      end
    end
  end
end

