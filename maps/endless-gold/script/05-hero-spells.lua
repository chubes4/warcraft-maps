-- José munches a mozzarella stick: a cheese explosion, pure joy, then mud butt all over the enemies (Chubes).
-- Living enemies of p around a spot, buildings not counted.
function foesAround(p, x, y, range, buildings) -- buildings: these too
  local found, g = {}, CreateGroup()
  GroupEnumUnitsInRange(g, x, y, range, nil)
  local u = FirstOfGroup(g)
  while u do
    if isAlive(u) and IsUnitEnemy(u, p) and (buildings or not IsUnitType(u, UNIT_TYPE_STRUCTURE)) then found[#found + 1] = u end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

-- Geddy Lee's four spells (Matt). The numbers come from GEDDY in kits.js.
YYZ = "-.---.----.." -- Morse code: -.-- -.-- --..
CYGNUS_SECONDS, CYGNUS_PULL, CYGNUS_CORE = 6, 40.0, 90.0 -- the pull is per quarter second

function onGeddy()
  local id, u = GetSpellAbilityId(), GetTriggerUnit()
  local p = GetOwningPlayer(u)
  local function levelOf(spell) return math.max(1, GetUnitAbilityLevel(u, FourCC(spell.id))) end
  local function hurt(foe, amount)
    if isAlive(foe) then UnitDamageTarget(u, foe, amount, false, true, ATTACK_TYPE_NORMAL, DAMAGE_TYPE_MAGIC, WEAPON_TYPE_WHOKNOWS) end
  end
  local function flash(model, x, y, scale)
    local e = AddSpecialEffect(model, x, y)
    BlzSetSpecialEffectScale(e, scale)
    DestroyEffect(e)
  end

  if id == FourCC(GEDDY.limelight.id) then
    local spell, n, x, y = GEDDY.limelight, levelOf(GEDDY.limelight), GetSpellTargetX(), GetSpellTargetY()
    flash("Abilities\\Spells\\Human\\Resurrect\\ResurrectTarget.mdl", x, y, 2.5)
    for i = 1, 6 do
      local angle = i / 3.0 * math.pi
      flash("Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl", x + math.cos(angle) * spell.area[n] * 0.6, y + math.sin(angle) * spell.area[n] * 0.6, 1.5)
    end
    for _, foe in ipairs(foesAround(p, x, y, spell.area[n])) do hurt(foe, spell.damage[n]) end

  elseif id == FourCC(GEDDY.yyz.id) then
    local spell, n, at = GEDDY.yyz, levelOf(GEDDY.yyz), 0.0
    floatText(p, GetUnitX(u), GetUnitY(u), "-.--  -.--  --..")
    for i = 1, #YYZ do
      local dash = YYZ:sub(i, i) == "-"
      at = at + (dash and 0.5 or 0.25)
      after(at, function()
        if not isAlive(u) then return end
        local foes = foesAround(p, GetUnitX(u), GetUnitY(u), spell.area[n])
        if #foes == 0 then return end
        local foe = foes[GetRandomInt(1, #foes)]
        flash("Abilities\\Spells\\Other\\Monsoon\\MonsoonBoltTarget.mdl", GetUnitX(foe), GetUnitY(foe), dash and 1.3 or 0.8)
        hurt(foe, spell.damage[n] * (dash and 2.0 or 1.0))
      end)
    end

  elseif id == FourCC(GEDDY.sawyer.id) then
    local spell, foe = GEDDY.sawyer, GetSpellTargetUnit()
    if not foe then return end
    local weak = GetWidgetLife(foe) < GetUnitState(foe, UNIT_STATE_MAX_LIFE) * 0.5
    flash("Abilities\\Spells\\Human\\Thunderclap\\ThunderClapCaster.mdl", GetUnitX(foe), GetUnitY(foe), weak and 1.0 or 0.7)
    hurt(foe, spell.damage[levelOf(spell)] * (weak and 1.5 or 1.0))

  elseif id == FourCC(GEDDY.cygnus.id) then
    local spell, n, x, y = GEDDY.cygnus, levelOf(GEDDY.cygnus), GetSpellTargetX(), GetSpellTargetY()
    local range = spell.area[n]
    local hole = AddSpecialEffect("Abilities\\Spells\\Undead\\DarkSummoning\\DarkSummonTarget.mdl", x, y)
    BlzSetSpecialEffectScale(hole, 2.5)
    BlzSetSpecialEffectColor(hole, 90, 50, 160)
    for tick = 1, CYGNUS_SECONDS * 4 do
      after(tick * 0.25, function()
        for _, foe in ipairs(foesAround(p, x, y, range)) do
          -- SetUnitPosition keeps them off walls and trees, but they forget their orders. pushAttackers sends them on.
          local dx, dy = x - GetUnitX(foe), y - GetUnitY(foe)
          local away = math.sqrt(dx * dx + dy * dy)
          if away > CYGNUS_CORE and not IsUnitType(foe, UNIT_TYPE_HERO) then
            SetUnitPosition(foe, GetUnitX(foe) + dx / away * CYGNUS_PULL, GetUnitY(foe) + dy / away * CYGNUS_PULL)
          end
          if tick % 4 == 0 then hurt(foe, spell.damage[n]) end
        end
      end)
    end
    after(CYGNUS_SECONDS + 0.1, function()
      DestroyEffect(hole)
      flash("Abilities\\Spells\\Human\\Thunderclap\\ThunderClapCaster.mdl", x, y, 2.5)
      for _, foe in ipairs(foesAround(p, x, y, range)) do hurt(foe, spell.blast[n]) end
    end)
  end
end

function onCheese()
  if GetSpellAbilityId() ~= FourCC(CHEESE_STICK) then return end
  local u = GetTriggerUnit()
  local x, y, n = GetUnitX(u), GetUnitY(u), math.max(1, GetUnitAbilityLevel(u, FourCC(CHEESE_STICK)))
  floatText(GetOwningPlayer(u), x, y, "MOZZARELLA!")
  local hit = {}
  local g = CreateGroup()
  GroupEnumUnitsInRange(g, x, y, CHEESE.range, nil)
  local other = FirstOfGroup(g)
  while other do
    if isAlive(other) and IsUnitEnemy(other, GetOwningPlayer(u)) and not IsUnitType(other, UNIT_TYPE_STRUCTURE) then hit[#hit + 1] = other end
    GroupRemoveUnit(g, other)
    other = FirstOfGroup(g)
  end
  DestroyGroup(g)
  local function splash(model, distance, count, scale, color, stay)
    for i = 1, count do
      local angle = i / count * 2.0 * math.pi
      local e = AddSpecialEffect(model, x + math.cos(angle) * distance, y + math.sin(angle) * distance)
      BlzSetSpecialEffectScale(e, scale)
      BlzSetSpecialEffectColor(e, color[1], color[2], color[3])
      if stay then after(stay, function() DestroyEffect(e) end) else DestroyEffect(e) end
    end
  end
  for ring = 0, 2 do splash("Abilities\\Spells\\Other\\AcidBomb\\BottleImpact.mdl", ring * 180.0, 1 + ring * 5, 2.5, { 255, 225, 90 }) end
  DestroyEffect(AddSpecialEffectTarget("Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl", u, "origin"))
  SetUnitState(u, UNIT_STATE_LIFE, math.min(GetUnitState(u, UNIT_STATE_MAX_LIFE), GetWidgetLife(u) + GetUnitState(u, UNIT_STATE_MAX_LIFE) * CHEESE.joy[n] / 100.0))
  local function hurt(amount)
    for _, enemy in ipairs(hit) do
      if isAlive(enemy) then UnitDamageTarget(u, enemy, amount, false, true, ATTACK_TYPE_NORMAL, DAMAGE_TYPE_MAGIC, WEAPON_TYPE_WHOKNOWS) end
    end
  end
  hurt(CHEESE.blast[n])
  splash("Abilities\\Spells\\Undead\\PlagueCloud\\PlagueCloudCaster.mdl", 260.0, 6, 1.4, { 120, 70, 25 }, CHEESE.seconds)
  for _, enemy in ipairs(hit) do
    if isAlive(enemy) then SetUnitMoveSpeed(enemy, ownSpeed(enemy) * 0.5) end
  end
  for second = 1, CHEESE.seconds do after(second, function() hurt(CHEESE.mud[n]) end) end
  after(CHEESE.seconds, function()
    for _, enemy in ipairs(hit) do
      if isAlive(enemy) then SetUnitMoveSpeed(enemy, ownSpeed(enemy)) end
    end
  end)
end

-- What the spells of James Bond and the Big Fella share.
function spellDamage(u, foe, amount)
  if isAlive(foe) then UnitDamageTarget(u, foe, amount, false, true, ATTACK_TYPE_NORMAL, DAMAGE_TYPE_MAGIC, WEAPON_TYPE_WHOKNOWS) end
end
function boom(model, x, y, scale)
  local e = AddSpecialEffect(model, x, y)
  BlzSetSpecialEffectScale(e, scale)
  DestroyEffect(e)
end
-- Pauses like a stun does: orders are kept. Stuns count, so two at once end one after the other.
function stun(foe, spell)
  if not isAlive(foe) then return end
  BlzPauseUnitEx(foe, true)
  local star = AddSpecialEffectTarget("Abilities\\Spells\\Human\\Thunderclap\\ThunderclapTarget.mdl", foe, "overhead")
  after(IsUnitType(foe, UNIT_TYPE_HERO) and spell.heroStun or spell.stun, function()
    BlzPauseUnitEx(foe, false)
    DestroyEffect(star)
  end)
end
function slam(u, spell, n, x, y)
  boom("Abilities\\Spells\\Orc\\WarStomp\\WarStompCaster.mdl", x, y, spell.area[n] / 300.0)
  for _, foe in ipairs(foesAround(GetOwningPlayer(u), x, y, spell.area[n])) do
    spellDamage(u, foe, spell.damage[n])
    stun(foe, spell)
  end
end

-- James Bond's four spells (Matt). The numbers come from BOND in kits.js.
goldeneye, coldOne = {}, {} -- unit: until when, and how strong
function onBond()
  local id, u = GetSpellAbilityId(), GetTriggerUnit()
  local function levelOf(spell) return math.max(1, GetUnitAbilityLevel(u, FourCC(spell.id))) end
  if id == FourCC(BOND.licence.id) then
    local spell, foe = BOND.licence, GetSpellTargetUnit()
    if not foe then return end
    boom("Abilities\\Weapons\\Rifle\\RifleImpact.mdl", GetUnitX(foe), GetUnitY(foe), 2.5)
    spellDamage(u, foe, spell.damage[levelOf(spell)])
    if not isAlive(foe) then
      floatText(GetOwningPlayer(u), GetUnitX(u), GetUnitY(u), "Licence renewed")
      after(0.1, function() BlzEndUnitAbilityCooldown(u, FourCC(spell.id)) end) -- the cooldown starts right after this event
    end

  elseif id == FourCC(BOND.martini.id) then
    local spell, n, x, y = BOND.martini, levelOf(BOND.martini), GetSpellTargetX(), GetSpellTargetY()
    boom("Abilities\\Spells\\Other\\AcidBomb\\BottleImpact.mdl", x, y, 3.0)
    boom("Abilities\\Spells\\Human\\FlakCannons\\FlakTarget.mdl", x, y, 3.0)
    for _, foe in ipairs(foesAround(GetOwningPlayer(u), x, y, spell.area[n])) do
      spellDamage(u, foe, spell.damage[n])
      stun(foe, spell)
    end

  elseif id == FourCC(BOND.goldeneye.id) then
    local spell, n = BOND.goldeneye, levelOf(BOND.goldeneye)
    local mine = { share = spell.damage[n] / 100.0, area = spell.area[n] }
    local glow = AddSpecialEffectTarget("Abilities\\Spells\\Items\\AIhe\\AIheTarget.mdl", u, "origin")
    goldeneye[u] = mine
    after(spell.seconds, function()
      DestroyEffect(glow)
      if goldeneye[u] == mine then goldeneye[u] = nil end
    end)

  elseif id == FourCC(BOND.skyfall.id) then
    local spell, n, x, y, p = BOND.skyfall, levelOf(BOND.skyfall), GetSpellTargetX(), GetSpellTargetY(), GetOwningPlayer(u)
    for wave = 1, spell.waves do
      after(wave * 0.5, function()
        for i = 1, 4 do
          local angle, far = (i / 2.0 + wave / 7.0) * math.pi, spell.area[n] * (0.25 + 0.6 * (wave * i % 3) / 2.0)
          boom("Objects\\Spawnmodels\\Other\\NeutralBuildingExplosion\\NeutralBuildingExplosion.mdl", x + math.cos(angle) * far, y + math.sin(angle) * far, 0.8)
        end
        for _, foe in ipairs(foesAround(p, x, y, spell.area[n])) do spellDamage(u, foe, spell.damage[n]) end
      end)
    end
  end
end

-- The Big Fella's beers and body slams (Matt). The numbers come from FELLA in kits.js.
LEAP_STEPS = 12 -- of 0.05 seconds
function onFella()
  local id, u = GetSpellAbilityId(), GetTriggerUnit()
  local function levelOf(spell) return math.max(1, GetUnitAbilityLevel(u, FourCC(spell.id))) end
  if id == FourCC(FELLA.bodyslam.id) then
    local spell, n, x, y = FELLA.bodyslam, levelOf(FELLA.bodyslam), GetSpellTargetX(), GetSpellTargetY()
    local fromX, fromY = GetUnitX(u), GetUnitY(u)
    UnitAddAbility(u, FourCC("Amrf")) -- lets a unit on foot leave the ground
    UnitRemoveAbility(u, FourCC("Amrf"))
    after(0.05, function() -- the spell has to be over first
      if not isAlive(u) then return end
      BlzPauseUnitEx(u, true)
      SetUnitFlyHeight(u, 320.0, 1100.0)
      for step = 1, LEAP_STEPS do
        after(step * 0.05, function()
          local part = step / LEAP_STEPS
          if isAlive(u) then
            if step == LEAP_STEPS // 2 then SetUnitFlyHeight(u, 0.0, 1100.0) end
            if step < LEAP_STEPS then
              SetUnitX(u, fromX + (x - fromX) * part)
              SetUnitY(u, fromY + (y - fromY) * part)
              return
            end
            SetUnitPosition(u, x, y) -- finds room when somebody stands there
          end
          if step == LEAP_STEPS then
            BlzPauseUnitEx(u, false)
            SetUnitFlyHeight(u, 0.0, 0.0)
            if isAlive(u) then slam(u, spell, n, GetUnitX(u), GetUnitY(u)) end
          end
        end)
      end
    end)

  elseif id == FourCC(FELLA.coldone.id) then
    local spell, n = FELLA.coldone, levelOf(FELLA.coldone)
    local mine = { more = spell.damage[n] / 100.0 }
    DestroyEffect(AddSpecialEffectTarget("Abilities\\Spells\\Items\\AIhe\\AIheTarget.mdl", u, "origin"))
    SetUnitState(u, UNIT_STATE_LIFE, math.min(GetUnitState(u, UNIT_STATE_MAX_LIFE), GetWidgetLife(u) + spell.heal[n]))
    coldOne[u] = mine
    after(spell.seconds, function() if coldOne[u] == mine then coldOne[u] = nil end end)

  elseif id == FourCC(FELLA.lastcall.id) then
    local spell, n = FELLA.lastcall, levelOf(FELLA.lastcall)
    floatText(GetOwningPlayer(u), GetUnitX(u), GetUnitY(u), "LAST CALL!")
    for flop = 1, spell.waves do
      after(flop * 1.0, function()
        if isAlive(u) then slam(u, spell, n, GetUnitX(u), GetUnitY(u)) end
      end)
    end
  end
end

-- Goldeneye: a shot goes on into everyone around its target.
function shootThrough(source, target, amount)
  local mine = goldeneye[source]
  local bonus = rockerDamage(source) -- it comes on top of spell damage again
  for _, foe in ipairs(foesAround(GetOwningPlayer(source), GetUnitX(target), GetUnitY(target), mine.area)) do
    if foe ~= target then UnitDamageTarget(source, foe, amount * mine.share / bonus, false, true, ATTACK_TYPE_NORMAL, DAMAGE_TYPE_MAGIC, WEAPON_TYPE_WHOKNOWS) end
  end
end

-- Holy Light on an undead enemy also hurts the undead around it (Chubes). The game hurts the target itself.
function onHolyLight()
  if GetSpellAbilityId() ~= FourCC("AHhb") then return end
  local u, target = GetTriggerUnit(), GetSpellTargetUnit()
  if not target or not IsUnitEnemy(target, GetOwningPlayer(u)) then return end
  local hit, g = {}, CreateGroup()
  GroupEnumUnitsInRange(g, GetUnitX(target), GetUnitY(target), HOLY_LIGHT.range, nil)
  local other = FirstOfGroup(g)
  while other do
    if other ~= target and isAlive(other) and IsUnitType(other, UNIT_TYPE_UNDEAD) and not IsUnitType(other, UNIT_TYPE_STRUCTURE)
      and IsUnitEnemy(other, GetOwningPlayer(u)) then hit[#hit + 1] = other end
    GroupRemoveUnit(g, other)
    other = FirstOfGroup(g)
  end
  DestroyGroup(g)
  local amount = HOLY_LIGHT.damage * math.max(1, GetUnitAbilityLevel(u, FourCC("AHhb")))
  for _, enemy in ipairs(hit) do
    DestroyEffect(AddSpecialEffectTarget("Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl", enemy, "origin"))
    UnitDamageTarget(u, enemy, amount, false, true, ATTACK_TYPE_NORMAL, DAMAGE_TYPE_MAGIC, WEAPON_TYPE_WHOKNOWS)
  end
end

