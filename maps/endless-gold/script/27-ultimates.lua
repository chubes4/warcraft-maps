-- Alex Lifeson's spells and the ultimates that are more than a summon (Matt), and Jerry's guitar solo (Chubes).
-- The numbers come from ultimates.js, as HERO_SPELLS.
soaking, undying, lit, rhythm, chained = {}, {}, {}, {}, {} -- unit: the effect it has now
RHYTHM_EVERY = 0.5 -- the shared damage is dealt this often, all at once

-- Living friends of a player around a spot, their army and allies too. Buildings are not counted.
function friendsAround(p, x, y, range)
  local found, g = {}, CreateGroup()
  GroupEnumUnitsInRange(g, x, y, range, nil)
  local u = FirstOfGroup(g)
  while u do
    if isAlive(u) and (GetOwningPlayer(u) == p or IsUnitAlly(u, p)) and not IsUnitType(u, UNIT_TYPE_STRUCTURE) then found[#found + 1] = u end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

-- Gives units an effect for a while. The last one counts.
function give(list, units, effect, seconds, model, where)
  for _, u in ipairs(units) do
    local glow = AddSpecialEffectTarget(model, u, where)
    list[u] = effect
    after(seconds, function()
      DestroyEffect(glow)
      if list[u] == effect then list[u] = nil end
    end)
  end
end

function hold(foe, seconds, heroSeconds) stun(foe, { stun = seconds, heroStun = heroSeconds }) end

-- What every spell gets: the hero, his player, the spell's numbers, its level, and where it was aimed.
ULTIMATE = {}

function ULTIMATE.bytor(u, p, s, n, _, _, foe)
  if not foe then return end
  boom("Abilities\\Spells\\Orc\\FeralSpirit\\feralspirittarget.mdl", GetUnitX(foe), GetUnitY(foe), 1.3)
  spellDamage(u, foe, s.damage[n])
  hold(foe, s.stun, s.heroStun)
end

function ULTIMATE.heart(u, p, s, n)
  for _, friend in ipairs(friendsAround(p, GetUnitX(u), GetUnitY(u), s.area[n])) do
    flash("Abilities\\Spells\\Human\\Heal\\HealTarget.mdl", friend)
    heal(friend, s.heal[n])
  end
end

function ULTIMATE.working(u, p, s, n)
  give(soaking, { u }, s.soak[n] / 100.0, s.seconds, "Abilities\\Spells\\Human\\Defend\\DefendCaster.mdl", "origin")
end

SUITE = { "I. Overture", "II. The Temples of Syrinx", "III. Discovery", "IV. Presentation", "V. Oracle: The Dream", "VI. Soliloquy", "VII. Grand Finale" }
function ULTIMATE.suite(u, p, s, n)
  for part, title in ipairs(SUITE) do
    after(part * 1.0, function()
      if not isAlive(u) then return end
      local x, y, last = GetUnitX(u), GetUnitY(u), part == #SUITE
      floatText(p, x, y, title)
      if part == 3 then
        for _, friend in ipairs(friendsAround(p, x, y, s.area[n])) do
          flash("Abilities\\Spells\\Human\\Resurrect\\ResurrectTarget.mdl", friend)
          heal(friend, s.heal[n])
        end
        return
      end
      boom("Abilities\\Spells\\Human\\Thunderclap\\ThunderClapCaster.mdl", x, y, last and 3.0 or 2.0)
      for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do
        spellDamage(u, foe, s.damage[n] * (last and 3.0 or 1.0))
        if part == 2 or last then hold(foe, s.stun, s.heroStun) end
      end
    end)
  end
end

-- Jerry's guitar solo: spellbinds his enemies, and every Deadhead around him makes it stronger (Chubes).
function ULTIMATE.dew(u, p, s, n)
  local x, y = GetUnitX(u), GetUnitY(u)
  floatText(p, x, y, "Morning Dew")
  for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do hold(foe, s.stun, s.heroStun) end
  for second = 1, s.seconds do
    after(second * 1.0, function()
      if not isAlive(u) then return end
      x, y = GetUnitX(u), GetUnitY(u)
      local heads = math.max(0, #friendsAround(p, x, y, s.area[n]) - 1) -- without himself. No limit (Chubes)
      boom("Abilities\\Spells\\Other\\Silence\\SilenceAreaBirth.mdl", x, y, 1.0 + math.min(1.5, heads / 40.0))
      if second % 2 == 0 and heads > 0 then floatText(p, x, y, heads .. (heads == 1 and " Deadhead" or " Deadheads")) end
      for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do spellDamage(u, foe, s.damage[n] * (1.0 + heads * s.more / 100.0)) end
    end)
  end
end

function ULTIMATE.bites(u, p, s, n)
  local x, y = GetUnitX(u), GetUnitY(u)
  local bites = s.waves[n]
  SetUnitInvulnerable(u, true)
  for bite = 1, bites do
    after(bite * 0.25, function()
      if isAlive(u) then
        local foes = foesAround(p, x, y, s.area[n])
        if #foes > 0 then
          local foe = foes[GetRandomInt(1, #foes)]
          SetUnitPosition(u, GetUnitX(foe) - 60.0, GetUnitY(foe))
          flash("Objects\\Spawnmodels\\Human\\HumanBlood\\HumanBloodFootman.mdl", foe)
          spellDamage(u, foe, s.damage[n])
        end
      end
      if bite == bites then SetUnitInvulnerable(u, false) end
    end)
  end
end

function ULTIMATE.naaru(u, p, s, n)
  give(undying, friendsAround(p, GetUnitX(u), GetUnitY(u), s.area[n]), {}, s.seconds[n], "Abilities\\Spells\\Human\\DivineShield\\DivineShieldTarget.mdl", "origin")
end

function ULTIMATE.serpent(u, p, s, n)
  for second = 1, s.waves do
    after(second * 1.0, function()
      if not isAlive(u) then return end
      local x, y = GetUnitX(u), GetUnitY(u)
      for i = 0, 3 do
        local angle = second * 0.7 + i * 0.4
        local e = AddSpecialEffect("Abilities\\Spells\\Other\\BreathOfFire\\BreathOfFireTarget.mdl", x + Cos(angle) * 350.0, y + Sin(angle) * 350.0)
        BlzSetSpecialEffectColor(e, 60, 255, 140)
        DestroyEffect(e)
      end
      for _, friend in ipairs(friendsAround(p, x, y, s.area[n])) do
        flash("Abilities\\Spells\\Human\\Heal\\HealTarget.mdl", friend)
        heal(friend, s.heal[n])
      end
      for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do spellDamage(u, foe, s.damage[n]) end
    end)
  end
end

-- Phil's Unbroken Chain (Chubes). onLastDamage takes the shared half off a hit and adds it to the chain, and twice a second the
-- chain spreads that over its links. Shared damage never kills.
function chainHit(chain, amount)
  local shared = amount * chain.half
  local swallowed = shared * chain.swallow
  chain.stored, chain.took = chain.stored + swallowed, chain.took + shared - swallowed
  return amount - shared
end

function ULTIMATE.chain(u, p, s, n)
  local chain, band, bolts = { more = s.more[n] / 100.0, half = s.half, swallow = s.swallow[n] / 100.0, stored = 0.0, took = 0.0 }, { u }, {}
  chained[u] = chain
  local function close() -- the dead and those who are gone leave, friends who came close join
    local x, y, still, others, far = GetUnitX(u), GetUnitY(u), {}, {}, {}
    local function distance(friend) local dx, dy = GetUnitX(friend) - x, GetUnitY(friend) - y; return dx * dx + dy * dy end
    for _, friend in ipairs(band) do
      if chained[friend] == chain then
        if isAlive(friend) and distance(friend) <= 4.0 * s.area[n] * s.area[n] then still[#still + 1] = friend else chained[friend] = nil end
      end
    end
    band = still
    for i, friend in ipairs(friendsAround(p, x, y, s.area[n])) do
      if not chained[friend] then
        others[#others + 1] = friend
        far[friend] = { IsUnitType(friend, UNIT_TYPE_HERO) and 0 or 1, distance(friend), i }
      end
    end
    table.sort(others, function(a, b)
      for i = 1, 3 do if far[a][i] ~= far[b][i] then return far[a][i] < far[b][i] end end
      return false
    end)
    for _, friend in ipairs(others) do
      band[#band + 1] = friend
      chained[friend] = chain
      flash("Abilities\\Spells\\Orc\\SpiritLink\\SpiritLinkTarget.mdl", friend)
    end
  end
  local function draw()
    for i = 1, math.max(#bolts, math.min(s.bolts, #band - 1)) do
      local a, b = band[i], band[i + 1]
      if not b then
        DestroyLightning(bolts[i])
        bolts[i] = nil
      elseif bolts[i] then
        MoveLightning(bolts[i], true, GetUnitX(a), GetUnitY(a), GetUnitX(b), GetUnitY(b))
      else
        bolts[i] = AddLightning("SPLK", true, GetUnitX(a), GetUnitY(a), GetUnitX(b), GetUnitY(b))
      end
    end
  end
  local function spread()
    local each = chain.took / #band
    chain.took = 0.0
    if each <= 0.0 then return end
    for _, friend in ipairs(band) do
      local life = GetWidgetLife(friend)
      if isAlive(friend) and life > 1.0 then SetUnitState(friend, UNIT_STATE_LIFE, math.max(1.0, life - each)) end
    end
  end
  local function finish(note)
    for _, friend in ipairs(band) do if chained[friend] == chain then chained[friend] = nil end end
    for _, bolt in ipairs(bolts) do DestroyLightning(bolt) end
    if not note or chain.stored <= 0.0 then return end
    local met, damage = {}, math.min(chain.stored, s.note[n])
    for i, friend in ipairs(band) do
      local x, y = GetUnitX(friend), GetUnitY(friend)
      if i <= s.bolts then boom("Abilities\\Spells\\Orc\\WarStomp\\WarStompCaster.mdl", x, y, 1.4) end
      for _, foe in ipairs(foesAround(p, x, y, s.around)) do
        if not met[foe] then
          met[foe] = true
          spellDamage(u, foe, damage)
        end
      end
    end
  end
  local function play(tick)
    if gameOver or not isAlive(u) then return finish(false) end
    if tick % 5 == 0 then spread(); close() end
    if tick == s.seconds * 10 then return finish(true) end
    draw()
    after(0.1, function() play(tick + 1) end)
  end
  close()
  floatText(p, GetUnitX(u), GetUnitY(u), "Unbroken Chain")
  play(1)
end

-- Phil's Box of Rain (Chubes): a gentle missile. The model floats by itself, so only its place changes here.
function ULTIMATE.rainbox(u, p, s, n, x, y)
  local atX, atY = GetUnitX(u), GetUnitY(u)
  local angle = Atan2(y - atY, x - atX)
  local dx, dy = Cos(angle) * s.speed * 0.05, Sin(angle) * s.speed * 0.05
  local box, last = AddSpecialEffect("war3mapImported\\eg-box-of-rain.mdx", atX, atY), math.floor(s.seconds * 20)
  floatText(p, atX, atY, "It's just a box of rain")
  local function drift(step)
    if gameOver then return DestroyEffect(box) end
    atX, atY = atX + dx, atY + dy
    BlzSetSpecialEffectX(box, atX)
    BlzSetSpecialEffectY(box, atY)
    if step % 10 == 0 then
      boom("Abilities\\Spells\\Other\\CrushingWave\\CrushingWaveDamage.mdl", atX, atY, 1.2)
      for _, foe in ipairs(foesAround(p, atX, atY, s.area[n], true)) do
        local part = GetRandomInt(0, 100)
        if part > 50 then flash("Abilities\\Spells\\Other\\AcidBomb\\BottleImpact.mdl", foe) end
        spellDamage(u, foe, s.damage[n] * part / 100.0 / (foe == king and s.king or 1))
        if isAlive(foe) and not IsUnitType(foe, UNIT_TYPE_STRUCTURE) then bend(foe, 1.0 - s.slow, 0.7) end
      end
    end
    if step == last then return DestroyEffect(box) end
    after(0.05, function() drift(step + 1) end)
  end
  after(0.05, function() drift(1) end)
end

-- Bobby's cowboy songs.
-- The Dire Wolf (Chubes): one big wolf that joins the army, like everything heroes summon.
function ULTIMATE.direwolf(u, p, s, n)
  local x, y = GetUnitX(u), GetUnitY(u)
  floatText(p, x, y, "Don't murder me!")
  local wolf = CreateUnit(p, FourCC("n0DW"), x, y, GetUnitFacing(u))
  -- Setting the total undoes what Unit Defense added to it.
  local defense = GetPlayerTechCount(p, FourCC(SUMMON_RESEARCH[2]), true)
  BlzSetUnitMaxHP(wolf, math.floor(s.health[n] * (1 + DEFENSE_HEALTH * defense) + 0.5))
  SetUnitState(wolf, UNIT_STATE_LIFE, GetUnitState(wolf, UNIT_STATE_MAX_LIFE))
  BlzSetUnitBaseDamage(wolf, math.floor(s.bite[n]), 0)
  UnitApplyTimedLife(wolf, FourCC("BTLF"), s.seconds)
  flash("Abilities\\Spells\\Orc\\FeralSpirit\\feralspirittarget.mdl", wolf)
  enlist(wolf, u)
end

function ULTIMATE.rain(u, p, s, n, x, y)
  for second = 1, s.waves do
    after(second * 1.0, function()
      for i = 1, 5 do
        local angle = i / 2.5 * math.pi + second
        boom("Abilities\\Spells\\Human\\Blizzard\\BlizzardTarget.mdl", x + Cos(angle) * s.area[n] * 0.6, y + Sin(angle) * s.area[n] * 0.6, 1.2)
      end
      for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do
        spellDamage(u, foe, s.damage[n])
        if isAlive(foe) then
          bend(foe, 1.0 - s.slow, 1.2)
          if second == s.waves then
            flash("Abilities\\Spells\\Undead\\FrostNova\\FrostNovaTarget.mdl", foe)
            hold(foe, s.stun, s.heroStun)
          end
        end
      end
    end)
  end
end

function ULTIMATE.uncle(u, p, s, n)
  for shot = 1, s.waves do
    after(shot * 0.15, function()
      if not isAlive(u) then return end
      local x, y = GetUnitX(u), GetUnitY(u)
      local foes, far = foesAround(p, x, y, s.area[n]), {}
      if #foes == 0 then return end
      for i, foe in ipairs(foes) do
        local dx, dy = GetUnitX(foe) - x, GetUnitY(foe) - y
        far[foe] = { dx * dx + dy * dy, i }
      end
      table.sort(foes, function(a, b) if far[a][1] ~= far[b][1] then return far[a][1] < far[b][1] end return far[a][2] < far[b][2] end)
      local foe = foes[(shot - 1) % math.min(#foes, s.waves) + 1]
      flash("Abilities\\Weapons\\Rifle\\RifleImpact.mdl", foe)
      spellDamage(u, foe, s.damage[n])
      if not isAlive(foe) then
        SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) + s.gold)
        floatText(p, GetUnitX(foe), GetUnitY(foe), "+" .. s.gold)
      end
    end)
  end
end

-- The Terrapin Station Suite (Chubes): a freight train from freight-train.js. The rails appear first, then the locomotive
-- comes out behind him, and each boxcar TRAIN_GAP steps after the one before. A step is 0.04 seconds.
TRAIN_STEPS, TRAIN_STEP, TRAIN_GAP, TRAIN_BEHIND, TRAIN_SCALE = 60, 46.0, 7, 700.0, 1.3
function ULTIMATE.terrapin(u, p, s, n, x, y)
  local angle = Atan2(y - GetUnitY(u), x - GetUnitX(u))
  local ax, ay = Cos(angle), Sin(angle)
  local fromX, fromY = GetUnitX(u) - ax * TRAIN_BEHIND, GetUnitY(u) - ay * TRAIN_BEHIND
  local long, rails = TRAIN_STEPS * TRAIN_STEP, {}
  local function put(model, atX, atY)
    local e = AddSpecialEffect(model, atX, atY)
    BlzSetSpecialEffectScale(e, TRAIN_SCALE)
    BlzSetSpecialEffectYaw(e, angle)
    return e
  end
  for far = 0, math.floor(long / (256.0 * TRAIN_SCALE)) do
    rails[#rails + 1] = put("war3mapImported\\eg-track.mdx", fromX + ax * far * 256.0 * TRAIN_SCALE, fromY + ay * far * 256.0 * TRAIN_SCALE)
  end
  floatText(p, GetUnitX(u), GetUnitY(u), "Terrapin Station!")
  local function run(car, foe, atX, atY)
    spellDamage(u, foe, (car == 0 and s.damage[n] or s.car[n]) / (foe == king and s.king or 1))
    if car > 0 or not isAlive(foe) or foe == king or IsUnitType(foe, UNIT_TYPE_STRUCTURE) then return end
    hold(foe, s.stun, s.heroStun)
    -- Off the track, to the side the foe stands on, and a little forward.
    local side = ax * (GetUnitY(foe) - atY) - ay * (GetUnitX(foe) - atX) < 0 and -1.0 or 1.0
    shove(foe, GetUnitX(foe) - (ax * 0.4 - ay * side) * 100.0, GetUnitY(foe) - (ay * 0.4 + ax * side) * 100.0, s.push)
  end
  for car = 0, s.cars do
    local model, met = nil, {}
    for step = 0, TRAIN_STEPS do
      after(0.5 + (car * TRAIN_GAP + step) * 0.04, function()
        local atX, atY = fromX + ax * TRAIN_STEP * step, fromY + ay * TRAIN_STEP * step
        if step == 0 then model = put(car == 0 and "war3mapImported\\eg-locomotive.mdx" or "war3mapImported\\eg-boxcar.mdx", atX, atY) end
        BlzSetSpecialEffectX(model, atX)
        BlzSetSpecialEffectY(model, atY)
        if car == 0 and step % 5 == 0 then boom("Abilities\\Spells\\Orc\\WarStomp\\WarStompCaster.mdl", atX, atY, 1.2) end
        if step % 2 == 0 then
          for _, foe in ipairs(foesAround(p, atX, atY, s.area[n], true)) do
            if not met[foe] then
              met[foe] = true
              run(car, foe, atX, atY)
            end
          end
        end
        if step < TRAIN_STEPS then return end
        DestroyEffect(model)
        if car == s.cars then for _, rail in ipairs(rails) do DestroyEffect(rail) end end
      end)
    end
  end
end

function ULTIMATE.lovelight(u, p, s, n)
  floatText(p, GetUnitX(u), GetUnitY(u), "Turn it on!")
  give(lit, friendsAround(p, GetUnitX(u), GetUnitY(u), s.area[n]), { more = s.more[n] / 100.0, heal = s.heal[n] / 100.0 }, s.seconds, "Abilities\\Spells\\Orc\\Bloodlust\\BloodlustTarget.mdl", "overhead")
end

-- Trey says the words of You Enjoy Myself, then he and every enemy at the spot jump on trampolines (Chubes).
YEM, YEM_WORD = { "Boy!", "Man!", "God!", "Shit!" }, 0.35 -- seconds for each word
BOUNCE = 0.8 -- seconds in the air
TRAMPOLINE = "war3mapImported\\eg-trampoline.mdx"
function trampoline(u, times, land, done)
  local ground, mat = GetUnitDefaultFlyHeight(u), nil
  if not IsUnitType(u, UNIT_TYPE_FLYING) then
    UnitAddAbility(u, FourCC("Amrf")) -- lets a unit on foot leave the ground
    UnitRemoveAbility(u, FourCC("Amrf"))
    mat = AddSpecialEffect(TRAMPOLINE, GetUnitX(u), GetUnitY(u))
  end
  BlzPauseUnitEx(u, true)
  for bounce = 1, times do
    after((bounce - 1) * BOUNCE, function() if isAlive(u) then SetUnitFlyHeight(u, ground + 350.0, 900.0) end end)
    after((bounce - 0.5) * BOUNCE, function() if isAlive(u) then SetUnitFlyHeight(u, ground, 900.0) end end)
    after(bounce * BOUNCE - 0.02, function()
      if bounce == times then
        BlzPauseUnitEx(u, false)
        if mat then DestroyEffect(mat) end
        if done then done() end
      end
      if isAlive(u) and land then land() end
    end)
  end
end

-- Down With Disease (Chubes): the opposite of Disease Cloud. Once a second friends in the tie-dye cloud heal and get well.
TIE_DYE = "war3mapImported\\eg-tie-dye.mdx"
SICK = { "Bapl", "Bplg", "Bpoi", "Bpsd", "Bspo", "Bssd" } -- disease, poison and slow poison
dyeClouds = {} -- hero: the cloud on him
function spreadHealth(u)
  local s = HERO_SPELLS.disease
  local n = GetUnitAbilityLevel(u, FourCC(s.id))
  if n < 1 or not isAlive(u) then
    if dyeClouds[u] then DestroyEffect(dyeClouds[u]) dyeClouds[u] = nil end
    return
  end
  if not dyeClouds[u] then dyeClouds[u] = AddSpecialEffectTarget(TIE_DYE, u, "origin") end
  for _, friend in ipairs(friendsAround(GetOwningPlayer(u), GetUnitX(u), GetUnitY(u), s.area[n])) do
    if not IsUnitType(friend, UNIT_TYPE_MECHANICAL) then
      heal(friend, s.heal[n])
      for _, ill in ipairs(SICK) do UnitRemoveAbility(friend, FourCC(ill)) end
    end
  end
end

function ULTIMATE.bouncing(u, p, s, n, x, y)
  for i, word in ipairs(YEM) do
    after((i - 1) * YEM_WORD, function() if isAlive(u) then floatText(p, GetUnitX(u), GetUnitY(u), word) end end)
  end
  after(#YEM * YEM_WORD, function()
    if not isAlive(u) then return end
    SetUnitInvulnerable(u, true)
    trampoline(u, s.waves, nil, function() SetUnitInvulnerable(u, false) end)
    for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do
      trampoline(foe, IsUnitType(foe, UNIT_TYPE_HERO) and s.waves // 2 or s.waves, function()
        flash("Abilities\\Spells\\Orc\\WarStomp\\WarStompCaster.mdl", foe)
        spellDamage(u, foe, s.damage[n])
      end)
    end
  end)
end

function ULTIMATE.eleven(u, p, s, n)
  local at = 0.0
  for beat = 1, s.waves do
    at = at + 0.75 - beat * 0.05
    after(at, function()
      if not isAlive(u) then return end
      local x, y = GetUnitX(u), GetUnitY(u)
      boom("Abilities\\Spells\\Human\\Thunderclap\\ThunderClapCaster.mdl", x, y, 0.6 + beat * 0.12)
      for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do spellDamage(u, foe, s.damage[n] * beat) end
    end)
  end
end

-- Everyone in the rhythm feels what the others feel. It is counted up and dealt twice a second, so big fights stay smooth.
function ULTIMATE.devils(u, p, s, n)
  local band, group = {}, { from = u, share = s.share[n] / 100.0 }
  for _, foe in ipairs(foesAround(p, GetUnitX(u), GetUnitY(u), s.area[n])) do
    if #band < s.most then band[#band + 1] = foe end
  end
  group.band, group.took = band, {}
  give(rhythm, band, group, s.seconds, "Abilities\\Spells\\Orc\\SpiritLink\\SpiritLinkTarget.mdl", "chest")
  for beat = 1, math.floor(s.seconds / RHYTHM_EVERY) do
    after(beat * RHYTHM_EVERY - 0.01, function()
      local took, all = group.took, 0.0
      group.took = {}
      for _, foe in ipairs(band) do all = all + (took[foe] or 0.0) end -- in band order: every computer must add up the same
      if all <= 0.0 then return end
      local bonus = rockerDamage(u) -- it comes on top of spell damage again
      group.echo = true -- what is shared is not shared again
      for _, foe in ipairs(band) do
        local others = all - (took[foe] or 0.0)
        if others > 0.0 then spellDamage(u, foe, others * group.share / bonus) end
      end
      group.echo = false
    end)
  end
end

function ULTIMATE.darkstar(u, p, s, n, x, y)
  local seconds, held = s.seconds[n], foesAround(p, x, y, s.area[n])
  local star = AddSpecialEffect("Abilities\\Spells\\Undead\\DarkSummoning\\DarkSummonTarget.mdl", x, y)
  BlzSetSpecialEffectScale(star, 2.0)
  BlzSetSpecialEffectColor(star, 60, 60, 200)
  for _, foe in ipairs(held) do hold(foe, seconds, seconds / 2.0) end
  after(seconds, function()
    DestroyEffect(star)
    boom("Abilities\\Spells\\Human\\Thunderclap\\ThunderClapCaster.mdl", x, y, 2.5)
    for _, foe in ipairs(held) do spellDamage(u, foe, s.damage[n]) end
  end)
end

function ULTIMATE.flood(u, p, s, n, x, y)
  local wet, drenched = {}, {} -- drenched lists the wet ones in the same order on every computer
  local function dry(foe)
    wet[foe] = nil
    if isAlive(foe) then SetUnitMoveSpeed(foe, GetUnitDefaultMoveSpeed(foe)) end
  end
  for second = 1, s.waves do
    after(second * 1.0, function()
      for i = 1, 6 do
        local angle = i / 3.0 * math.pi + second
        boom("Abilities\\Spells\\Other\\CrushingWave\\CrushingWaveDamage.mdl", x + Cos(angle) * s.area[n] * 0.6, y + Sin(angle) * s.area[n] * 0.6, 1.5)
      end
      local now = {}
      for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do
        now[foe] = true
        if not wet[foe] then
          wet[foe] = true
          drenched[#drenched + 1] = foe
          SetUnitMoveSpeed(foe, GetUnitDefaultMoveSpeed(foe) * 0.5)
        end
        spellDamage(u, foe, GetUnitState(foe, UNIT_STATE_MAX_LIFE) * s.share[n] / 100.0 / (IsUnitType(foe, UNIT_TYPE_HERO) and 3.0 or 1.0))
      end
      local still = {}
      for _, foe in ipairs(drenched) do
        if now[foe] and second < s.waves then still[#still + 1] = foe else dry(foe) end
      end
      drenched = still
    end)
  end
end

-- Donna Jean (Chubes). Twice a second, or a player could just order his units back.
function ULTIMATE.siren(u, p, s, n, x, y)
  boom("Abilities\\Spells\\Other\\Charm\\CharmTarget.mdl", x, y, 2.0)
  local lured = foesAround(p, x, y, s.area[n])
  for _, foe in ipairs(lured) do spellDamage(u, foe, s.damage[n]) end
  for step = 0, s.seconds * 2 - 1 do
    after(0.05 + step * 0.5, function()
      if not isAlive(u) then return end
      for _, foe in ipairs(lured) do if isAlive(foe) then IssuePointOrder(foe, "move", GetUnitX(u), GetUnitY(u)) end end
    end)
  end
end

function ULTIMATE.wail(u, p, s, n)
  local x, y = GetUnitX(u), GetUnitY(u)
  boom("Abilities\\Spells\\Undead\\UnholyFrenzy\\UnholyFrenzyTarget.mdl", x, y, 3.0)
  boom("Abilities\\Spells\\Other\\HowlOfTerror\\HowlCaster.mdl", x, y, 1.5)
  for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do
    local dx, dy = GetUnitX(foe) - x, GetUnitY(foe) - y
    spellDamage(u, foe, s.damage[n] * (dx * dx + dy * dy <= s.near * s.near and 2 or 1))
  end
end

function ULTIMATE.dancin(u, p, s, n, x, y)
  local floor = AddSpecialEffect("war3mapImported\\eg-disco.mdx", x, y)
  after(s.stun, function() DestroyEffect(floor) end)
  for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do
    local seconds = IsUnitType(foe, UNIT_TYPE_HERO) and s.heroStun or s.stun
    hold(foe, s.stun, s.heroStun)
    for step = 1, seconds * 4 do -- they spin, a quarter turn at a time
      after(step * 0.25 - 0.05, function()
        if not isAlive(foe) then return end
        BlzSetUnitFacingEx(foe, GetUnitFacing(foe) + 90.0)
        if step % 4 == 0 then spellDamage(u, foe, s.damage[n]) end
      end)
    end
  end
end

function ULTIMATE.band(u, p, s, n)
  floatText(p, GetUnitX(u), GetUnitY(u), "YEEAAAAOOOOWWW!")
  for half = 1, s.waves * 2 do
    after(half * 0.5, function()
      if not isAlive(u) then return end
      local x, y = GetUnitX(u), GetUnitY(u)
      if half % 2 == 0 then boom("Abilities\\Spells\\Other\\HowlOfTerror\\HowlCaster.mdl", x, y, 2.0) end
      for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do
        if half % 2 == 0 then spellDamage(u, foe, s.damage[n]) end
        if isAlive(foe) then
          local angle = Atan2(GetUnitY(foe) - y, GetUnitX(foe) - x)
          IssuePointOrder(foe, "move", GetUnitX(foe) + Cos(angle) * s.flee, GetUnitY(foe) + Sin(angle) * s.flee)
        end
      end
    end)
  end
end

RACE_STEPS = 16 -- of 0.04 seconds
function ULTIMATE.engines(u, p, s, n, x, y)
  local fromX, fromY, hit, track = GetUnitX(u), GetUnitY(u), {}, {}
  after(0.05, function() -- the spell has to be over first
    if not isAlive(u) then return end
    BlzPauseUnitEx(u, true)
    for step = 1, RACE_STEPS do
      after(step * 0.04, function()
        local part, last = step / RACE_STEPS, step == RACE_STEPS
        if last then BlzPauseUnitEx(u, false) end
        if not isAlive(u) then return end
        local atX, atY = fromX + (x - fromX) * part, fromY + (y - fromY) * part
        if last then
          SetUnitPosition(u, x, y) -- finds room when somebody stands there
        else
          SetUnitX(u, atX)
          SetUnitY(u, atY)
        end
        if step % 2 == 0 then track[#track + 1] = { atX, atY, AddSpecialEffect("Abilities\\Spells\\Human\\FlameStrike\\FlameStrikeEmbers.mdl", atX, atY) } end
        for _, foe in ipairs(foesAround(p, atX, atY, s.area[n])) do
          if not hit[foe] then
            hit[foe] = true
            spellDamage(u, foe, s.damage[n])
          end
        end
      end)
    end
    for second = 1, s.seconds do
      after(RACE_STEPS * 0.04 + second, function()
        local burned = {}
        for _, spot in ipairs(track) do
          for _, foe in ipairs(foesAround(p, spot[1], spot[2], 150.0)) do
            if not burned[foe] then
              burned[foe] = true
              spellDamage(u, foe, s.burn[n])
            end
          end
          if second == s.seconds then DestroyEffect(spot[3]) end
        end
      end)
    end
  end)
end

function ULTIMATE.roses(u, p, s, n, x, y)
  local roses = {}
  for i = 1, s.waves do
    local angle, far = i / s.waves * 2.0 * math.pi, s.area[n] * (i % 2 == 0 and 0.45 or 0.9)
    local rose = { x = x + Cos(angle) * far, y = y + Sin(angle) * far }
    rose.effect = AddSpecialEffect("Abilities\\Spells\\NightElf\\EntanglingRoots\\EntanglingRootsTarget.mdl", rose.x, rose.y)
    BlzSetSpecialEffectColor(rose.effect, 255, 60, 120)
    roses[i] = rose
  end
  local ticks = s.seconds * 2
  for tick = 2, ticks do
    after(tick * 0.5, function()
      for _, rose in ipairs(roses) do
        local near = not rose.gone and #foesAround(p, rose.x, rose.y, 150.0) > 0
        if not rose.gone and (near or tick == ticks) then
          rose.gone = true
          DestroyEffect(rose.effect)
        end
        if near then
          boom("Abilities\\Spells\\Human\\FlakCannons\\FlakTarget.mdl", rose.x, rose.y, 2.0)
          for _, foe in ipairs(foesAround(p, rose.x, rose.y, s.splash)) do spellDamage(u, foe, s.damage[n]) end
        end
      end
    end)
  end
end

-- Neil Peart's drum solo (Matt): Death and Decay with drums, two beats a second.
function ULTIMATE.solo(u, p, s, n, x, y)
  floatText(p, GetUnitX(u), GetUnitY(u), "O Baterista!")
  local ground = AddSpecialEffect("Abilities\\Spells\\Undead\\DeathandDecay\\DeathandDecayTarget.mdl", x, y)
  BlzSetSpecialEffectScale(ground, 2.0)
  BlzSetSpecialEffectColor(ground, 255, 70, 50)
  local over = false
  for beat = 1, s.waves do
    after(beat * 0.5, function()
      if over then return end
      if not isAlive(u) then over = true; DestroyEffect(ground); return end
      boom("Abilities\\Spells\\Human\\Thunderclap\\ThunderClapCaster.mdl", x, y, beat % 2 == 0 and 1.9 or 1.2)
      for i = 1, 4 do -- the toms, around the kit
        local angle = i / 2.0 * math.pi + beat * 0.4
        boom("Abilities\\Spells\\Orc\\WarStomp\\WarStompCaster.mdl", x + Cos(angle) * s.area[n] * 0.65, y + Sin(angle) * s.area[n] * 0.65, 0.8)
      end
      for _, foe in ipairs(foesAround(p, x, y, s.area[n], true)) do
        local less = foe == king and s.king or IsUnitType(foe, UNIT_TYPE_STRUCTURE) and s.buildings or IsUnitType(foe, UNIT_TYPE_HERO) and 3 or 1
        spellDamage(u, foe, (GetUnitState(foe, UNIT_STATE_MAX_LIFE) * s.share[n] / 100.0 / less + s.damage[n]) / 2.0)
      end
      if beat == s.waves then DestroyEffect(ground) end
    end)
  end
end

-- Jimmy Buffett (Chubes).
sailing = {} -- unit: the level of the wave that his next hit brings
CHEESEBURGER, BURGER_FALL = "war3mapImported\\eg-cheeseburger.mdx", 0.6 -- seconds in the air
function ULTIMATE.chalice(u, p, s, n)
  flash("Abilities\\Spells\\Items\\AIhe\\AIheTarget.mdl", u)
  heal(u, s.heal[n])
end

function ULTIMATE.latitudes(u, p, s, n) -- the game itself makes him invisible and fast
  local trip = { level = n }
  sailing[u] = trip
  after(s.seconds[n], function() if sailing[u] == trip then sailing[u] = nil end end)
end

function waveBreaks(u, target)
  local s, n, x, y = HERO_SPELLS.latitudes, sailing[u].level, GetUnitX(target), GetUnitY(target)
  sailing[u] = nil
  after(0.0, function() -- not inside the damage event
    boom("Abilities\\Spells\\Other\\CrushingWave\\CrushingWaveDamage.mdl", x, y, 2.5)
    for _, foe in ipairs(foesAround(GetOwningPlayer(u), x, y, s.area[n])) do spellDamage(u, foe, s.damage[n]) end
  end)
end

function keepBuzz(u)
  local n = GetUnitAbilityLevel(u, FourCC(HERO_SPELLS.buzz.id))
  if n > 0 and isAlive(u) then heal(u, HERO_SPELLS.buzz.heal[n]) end
end

function ULTIMATE.burger(u, p, s, n, x, y)
  floatText(p, GetUnitX(u), GetUnitY(u), "Cheeseburger in paradise!")
  local burger = AddSpecialEffect(CHEESEBURGER, x, y)
  BlzSetSpecialEffectScale(burger, 1.6)
  for step = 0, 12 do
    after(step / 12 * BURGER_FALL, function() BlzSetSpecialEffectHeight(burger, 900.0 * (1.0 - (step / 12) * (step / 12))) end)
  end
  after(BURGER_FALL + 0.02, function()
    boom("Abilities\\Spells\\Orc\\WarStomp\\WarStompCaster.mdl", x, y, 2.0)
    for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do
      spellDamage(u, foe, s.damage[n])
      hold(foe, s.stun, s.heroStun)
    end
  end)
  for bite = 1, s.waves do
    after(BURGER_FALL + bite, function()
      for _, friend in ipairs(friendsAround(p, x, y, s.area[n])) do
        flash("Abilities\\Spells\\Human\\Heal\\HealTarget.mdl", friend)
        heal(friend, GetUnitState(friend, UNIT_STATE_MAX_LIFE) * s.share[n] / 100.0)
      end
      if bite == s.waves then DestroyEffect(burger) end
    end)
  end
end

-- Salem & Rosie (Chubes): two kittens, one hero.
VASE, VASE_FALL = "war3mapImported\\eg-vase.mdx", 0.4 -- seconds in the air
function ULTIMATE.shelf(u, p, s, n, x, y)
  local vase = AddSpecialEffect(VASE, x, y)
  for step = 0, 8 do
    after(step / 8 * VASE_FALL, function() BlzSetSpecialEffectHeight(vase, 500.0 * (1.0 - (step / 8) * (step / 8))) end)
  end
  after(VASE_FALL + 0.02, function()
    DestroyEffect(vase)
    boom("Abilities\\Spells\\Other\\AcidBomb\\BottleImpact.mdl", x, y, 2.5)
    for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do
      spellDamage(u, foe, s.damage[n])
      hold(foe, s.stun, s.heroStun)
    end
  end)
end

function ULTIMATE.fouram(u, p, s, n)
  floatText(p, GetUnitX(u), GetUnitY(u), "It's 4 a.m.!")
  bend(u, s.speed, s.seconds)
  for second = 1, s.seconds do
    after(second - 0.5, function()
      if not isAlive(u) then return end
      for _, foe in ipairs(foesAround(p, GetUnitX(u), GetUnitY(u), s.area[n])) do
        flash("Objects\\Spawnmodels\\Human\\HumanBlood\\HumanBloodFootman.mdl", foe)
        spellDamage(u, foe, s.damage[n])
      end
    end)
  end
end

partners = {} -- unit: { level, attacks }
function keepPartners(u)
  local n = GetUnitAbilityLevel(u, FourCC(HERO_SPELLS.partners.id))
  if n < 1 then return end
  partners[u] = partners[u] or { attacks = 0 }
  partners[u].level = n
end

function pounce(u, target)
  local s, pair = HERO_SPELLS.partners, partners[u]
  pair.attacks = pair.attacks + 1
  if pair.attacks < s.every then return end
  pair.attacks = 0
  after(0.0, function() -- not inside the damage event
    if not isAlive(target) then return end
    flash("Objects\\Spawnmodels\\Human\\HumanBlood\\HumanBloodFootman.mdl", target)
    spellDamage(u, target, s.damage[pair.level])
  end)
end

CRIMES = { "Knocked over the plant!", "Shredded the couch!", "Missed the litter box!", "MROWWWWW!" }
function ULTIMATE.terrorism(u, p, s, n)
  for second = 1, s.waves do
    after(second * 1.0, function()
      if not isAlive(u) then return end
      local x, y, crime = GetUnitX(u), GetUnitY(u), (second - 1) % #CRIMES + 1
      floatText(p, x, y, CRIMES[crime])
      boom(crime == 4 and "Abilities\\Spells\\Other\\HowlOfTerror\\HowlCaster.mdl" or "Abilities\\Spells\\Orc\\WarStomp\\WarStompCaster.mdl", x, y, 1.6)
      local living = {}
      for _, foe in ipairs(foesAround(p, x, y, s.area[n], true)) do
        local building = IsUnitType(foe, UNIT_TYPE_STRUCTURE)
        spellDamage(u, foe, s.damage[n] * (building and crime == 2 and s.buildings or 1))
        if not building and isAlive(foe) then
          living[#living + 1] = foe
          if crime == 1 then hold(foe, s.stun, s.heroStun) end
          if crime == 3 then bend(foe, 1.0 - s.slow, s.slowFor) end
        end
      end
      if crime == 4 then give(lit, living, { more = -s.less, heal = 0.0 }, s.lessFor, "Abilities\\Spells\\Other\\HowlOfTerror\\HowlTarget.mdl", "overhead") end
    end)
  end
end

-- Slim Shady (Chubes).
SLIM, SPAGHETTI = "war3mapImported\\eg-slim.mdx", "war3mapImported\\eg-spaghetti.mdx"
function ULTIMATE.oneshot(u, p, s, n, _, _, foe)
  local weak = GetWidgetLife(foe) < GetUnitState(foe, UNIT_STATE_MAX_LIFE) * s.weak
  flash("Abilities\\Weapons\\Rifle\\RifleImpact.mdl", foe)
  if weak then floatText(p, GetUnitX(foe), GetUnitY(foe), "One shot!") end
  spellDamage(u, foe, s.damage[n] * (weak and s.more or 1))
end

function ULTIMATE.standup(u, p, s, n, x, y)
  floatText(p, x, y, "Please stand up!")
  local slims = {}
  for i = 1, 6 do
    local angle = i * math.pi / 3
    slims[i] = AddSpecialEffect(SLIM, x + 200.0 * Cos(angle), y + 200.0 * Sin(angle))
    BlzSetSpecialEffectYaw(slims[i], angle + math.pi)
  end
  for second = 1, s.seconds do
    after(second - 0.5, function()
      local living = {}
      for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do
        spellDamage(u, foe, s.damage[n])
        if isAlive(foe) then living[#living + 1] = foe end
      end
      give(lit, living, { more = -s.less, heal = 0.0 }, 1.1, "Abilities\\Spells\\Other\\HowlOfTerror\\HowlTarget.mdl", "overhead")
    end)
  end
  after(s.seconds, function() for _, slim in ipairs(slims) do DestroyEffect(slim) end end)
end

punchlines = {} -- unit: { level, attacks }
function keepPunchline(u)
  local n = GetUnitAbilityLevel(u, FourCC(HERO_SPELLS.punchline.id))
  if n < 1 then return end
  punchlines[u] = punchlines[u] or { attacks = 0 }
  punchlines[u].level = n
end

function punchline(u, target)
  local s, rap = HERO_SPELLS.punchline, punchlines[u]
  rap.attacks = rap.attacks + 1
  if rap.attacks < s.every then return end
  rap.attacks = 0
  local x, y = GetUnitX(target), GetUnitY(target)
  after(0.0, function() -- not inside the damage event
    boom("Abilities\\Spells\\Human\\Thunderclap\\ThunderClapCaster.mdl", x, y, 0.6)
    for _, foe in ipairs(foesAround(GetOwningPlayer(u), x, y, s.area[rap.level])) do spellDamage(u, foe, s.damage[rap.level]) end
  end)
end

-- Sweaty palms, weak knees, heavy arms, and then it comes up.
function ULTIMATE.spaghetti(u, p, s, n)
  give(soaking, { u }, s.calm, s.seconds, "Abilities\\Spells\\Human\\InnerFire\\InnerFireTarget.mdl", "overhead")
  local function beat(second, text, act)
    after(second, function()
      if not isAlive(u) then return end
      local x, y = GetUnitX(u), GetUnitY(u)
      floatText(p, x, y, text)
      act(foesAround(p, x, y, s.area[n]), x, y)
    end)
  end
  beat(0.0, "Palms sweaty", function(foes) give(lit, foes, { more = -s.less, heal = 0.0 }, s.seconds, "Abilities\\Spells\\Other\\HowlOfTerror\\HowlTarget.mdl", "overhead") end)
  beat(1.0, "Knees weak", function(foes) for _, foe in ipairs(foes) do bend(foe, 1.0 - s.slow, s.seconds - 1.0) end end)
  beat(2.0, "Arms heavy", function(foes) for _, foe in ipairs(foes) do hold(foe, s.stun, s.heroStun) end end)
  beat(3.0, "Mom's spaghetti!", function(foes, x, y)
    local heap = AddSpecialEffect(SPAGHETTI, x, y)
    BlzSetSpecialEffectScale(heap, 5.0)
    boom("Abilities\\Spells\\Other\\AcidBomb\\BottleImpact.mdl", x, y, 4.0)
    for _, foe in ipairs(foes) do spellDamage(u, foe, s.damage[n]) end
    for second = 1, s.waves do
      after(second * 1.0, function()
        for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do spellDamage(u, foe, s.burn[n]) end
        if second == s.waves then DestroyEffect(heap) end
      end)
    end
  end)
end

ultimateOf = {} -- the name of each scripted hero spell by its id

function onUltimate()
  local id = GetSpellAbilityId()
  if not next(ultimateOf) then -- worked out once: this runs for every spell in the game
    for name, spell in pairs(HERO_SPELLS) do ultimateOf[FourCC(spell.id)] = name end -- the order does not matter
  end
  local name = ultimateOf[id]
  if not name then return end
  local u = GetTriggerUnit()
  return ULTIMATE[name](u, GetOwningPlayer(u), HERO_SPELLS[name], math.max(1, GetUnitAbilityLevel(u, id)), GetSpellTargetX(), GetSpellTargetY(), GetSpellTargetUnit())
end

-- After everything else that changes damage. An undying friend keeps 1 health.
function onLastDamage()
  if gameOver then return end
  local source, target, amount = GetEventDamageSource(), BlzGetEventDamageTarget(), GetEventDamage()
  if source and sailing[source] and BlzGetEventIsAttack() and IsUnitEnemy(target, GetOwningPlayer(source)) then waveBreaks(source, target) end
  if amount <= 0 then return end
  if source and partners[source] and BlzGetEventIsAttack() and IsUnitEnemy(target, GetOwningPlayer(source)) then pounce(source, target) end
  if source and punchlines[source] and BlzGetEventIsAttack() and IsUnitEnemy(target, GetOwningPlayer(source)) then punchline(source, target) end
  local old, light = amount, source and lit[source]
  if light and IsUnitEnemy(target, GetOwningPlayer(source)) then
    amount = amount * (1.0 + light.more)
    heal(source, amount * light.heal)
  end
  if source and chained[source] and IsUnitEnemy(target, GetOwningPlayer(source)) then amount = amount * (1.0 + chained[source].more) end
  if soaking[target] then amount = amount * (1.0 - soaking[target]) end
  if chained[target] then amount = chainHit(chained[target], amount) end
  local group = rhythm[target]
  if group and not group.echo then group.took[target] = (group.took[target] or 0.0) + amount end
  if undying[target] then amount = math.min(amount, math.max(0.0, GetWidgetLife(target) - 1.0)) end
  if amount ~= old then BlzSetEventDamage(amount) end
end
