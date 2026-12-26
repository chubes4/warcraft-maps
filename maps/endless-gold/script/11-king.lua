-- Co-op

FORT_SCALE = 23.0 / 21.0 -- the spots below were measured in a fortress of 21 tiles, and layout.js makes it 23
-- The fortress. Spots are counted from the king, in the middle of the keep. Eight towers stand from the
-- start: two at each gatehouse, three on the keep, and one on the terrace between the gates. Then one more every five rounds.
FORT_TOWERS = {
  { 256.0, -2496.0 }, { 1280.0, -2496.0 }, { -2496.0, 256.0 }, { -2496.0, 1280.0 },
  { -704.0, -704.0 }, { 704.0, -704.0 }, { -704.0, 704.0 }, { -1664.0, -1664.0 },
  { -448.0, -1856.0 }, { -1856.0, -448.0 }, { 1664.0, -1664.0 }, { -1664.0, 1664.0 },
  { 1856.0, 0.0 }, { 0.0, 1856.0 }, { 1664.0, 1664.0 }, { 1856.0, 896.0 },
}
-- Six anti-air towers from the start (Chubes): two beside the king, four around the terrace.
FORT_AIR_TOWERS = {
  { 704.0, 0.0 }, { 0.0, 704.0 }, { -1152.0, -1856.0 }, { -1856.0, -1152.0 }, { 1856.0, -640.0 }, { -640.0, 1856.0 },
}
FORT_REACH = 3350.0 -- enemies this close to the king, along x and y, are in his base: walls, gates and the ramps outside
-- Six guards from the start, one more every third round: type and post.
FORT_GUARDS = {
  { "uabo", 640.0, -2176.0 }, { "uabo", 896.0, -2176.0 }, { "uabo", -2176.0, 640.0 }, { "uabo", -2176.0, 896.0 },
  { "nbal", -128.0, -832.0 }, { "nbal", -832.0, -128.0 },
  { "unec", 768.0, -1920.0 }, { "unec", -1920.0, 768.0 }, { "ninf", 0.0, -1536.0 }, { "ninf", -1536.0, 0.0 },
  { "ucry", 512.0, -2048.0 }, { "ucry", -2048.0, 512.0 }, { "ufro", -256.0, -384.0 }, { "ninf", 256.0, -320.0 }, { "ninf", -320.0, 256.0 }, { "ufro", -384.0, 384.0 },
}

-- Obelisks along the rampart, torches at the ramps and what is left of earlier visitors.
function decorateFort()
  local function put(model, x, y, scale)
    BlzSetSpecialEffectScale(AddSpecialEffect(model, KING_SPOT[1] + x * FORT_SCALE, KING_SPOT[2] + y * FORT_SCALE), scale)
  end
  local props = "Doodads\\Icecrown\\Props\\"
  for i = -2, 2 do
    local along = i * 960.0
    put(props .. "IceCrownObelisk\\IceCrownObelisk" .. i % 3 .. ".mdl", along, 2496.0, 1.6)
    put(props .. "IceCrownObelisk\\IceCrownObelisk" .. (i + 1) % 3 .. ".mdl", 2496.0, along, 1.6)
  end
  for _, along in ipairs({ -1920.0, -960.0, -320.0, 1856.0 }) do
    put(props .. "IceCrownObelisk\\IceCrownObelisk0.mdl", along, -2496.0, 1.8)
    put(props .. "IceCrownObelisk\\IceCrownObelisk0.mdl", -2496.0, along, 1.8)
  end
  for _, along in ipairs({ 320.0, 1216.0 }) do -- beside the ramps outside
    put(props .. "IceTorch\\IceTorch.mdl", along, -3008.0, 1.6)
    put(props .. "IceTorch\\IceTorch.mdl", -3008.0, along, 1.6)
    put("Doodads\\LordaeronSummer\\Props\\ImpaledBody\\ImpaledBody0.mdl", along, -3328.0, 1.3)
    put("Doodads\\LordaeronSummer\\Props\\ImpaledBody\\ImpaledBody1.mdl", -3328.0, along, 1.3)
  end
  for _, along in ipairs({ -576.0, 320.0 }) do -- beside the ramps of the keep
    put(props .. "IceTorch\\IceTorch.mdl", along, -1216.0, 1.4)
    put(props .. "IceTorch\\IceTorch.mdl", -1216.0, along, 1.4)
  end
  put("Doodads\\LordaeronSummer\\Props\\SkullPile\\SkullPile0.mdl", 1280.0, -1280.0, 1.5)
  put("Doodads\\LordaeronSummer\\Props\\SkullPile\\SkullPile1.mdl", -1280.0, 1280.0, 1.5)
end

-- Only for looks (decorations.js): bears dance around the Kush Palace, a stealie stands behind it and a giant shroom fills a gap in the ring of shops.
function decorateMap()
  AddSpecialEffect("war3mapImported\\eg-stealie.mdx", PALACE_SPOT[1], PALACE_SPOT[2] + 832.0)
  AddSpecialEffect("war3mapImported\\eg-bears.mdx", PALACE_SPOT[1], PALACE_SPOT[2])
  AddSpecialEffect("war3mapImported\\eg-shroom.mdx", SHROOM_SPOT[1], SHROOM_SPOT[2])
end

-- Remembers a unit's own health and damage, so it can grow from them every round.
function addToFort(type, x, y, gold)
  local u = CreateUnit(Player(FOE), FourCC(type), x, y, 270.0)
  local part = { unit = u, strength = IsUnitType(u, UNIT_TYPE_HERO) and GetHeroStr(u, false) or nil, health = BlzGetUnitMaxHP(u) * math.max(1.0, #playing() / 2.0), damage = BlzGetUnitBaseDamage(u, 0) }
  fort[#fort + 1] = part
  bounty[u] = gold
  growPart(part)
  BlzSetUnitArmor(u, BlzGetUnitArmor(u) + FURY_ARMOR * fury)
  return u
end

function addGuard(n)
  local type, x, y = FORT_GUARDS[n][1], KING_SPOT[1] + FORT_GUARDS[n][2] * FORT_SCALE, KING_SPOT[2] + FORT_GUARDS[n][3] * FORT_SCALE
  local u = addToFort(type, x, y, 20)
  guards[#guards + 1] = { unit = u, x = x, y = y }
  IssueImmediateOrder(u, "webon")
end

function addTower(n)
  fortTowers[n] = addToFort("n0CT", KING_SPOT[1] + FORT_TOWERS[n][1] * FORT_SCALE, KING_SPOT[2] + FORT_TOWERS[n][2] * FORT_SCALE, 60)
end

function createKing()
  local x, y = KING_SPOT[1], KING_SPOT[2]
  king = addToFort("U00K", x, y, nil)
  guards = { { unit = king, x = x, y = y } }
  levelKing()
  every(5.0, kingCast)
  citadel = addToFort("n0CK", x + 512.0, y + 512.0, 150)
  for n = 1, 8 do addTower(n) end
  for _, spot in ipairs(FORT_AIR_TOWERS) do addToFort("n0CA", x + spot[1] * FORT_SCALE, y + spot[2] * FORT_SCALE, 60) end
  for n = 1, 6 do addGuard(n) end
  local died = CreateTrigger()
  TriggerRegisterDeathEvent(died, king)
  TriggerAddAction(died, safe(function()
    say("The enemy king is dead!")
    local winners = {}
    for _, id in ipairs(playing()) do winners[id] = true end
    finish(winners)
  end))
end

-- The fortress is a hornet's nest (Chubes): every loss that hurts makes everything in it stronger for good, and sends
-- a big wave at once. Five things do, once each: two towers down at the gates, on the terrace or on the keep, the Black
-- Citadel destroyed, and the king at half health.
FURY_HEALTH, FURY_DAMAGE, FURY_ARMOR, FURY_LEVELS = 1.25, 1.2, 3.0, 5
FURY_CREEPS = 1.1 -- health and damage of all later creeps
SWARM_UNITS, SWARM_HEALTH, SWARM_DAMAGE = 120, 1.5, 1.25 -- units shared by everyone, on top of MAX_WAVE_UNITS
TOWER_TIERS = {
  { name = "The gate towers have fallen!", 1, 2, 3, 4 },
  { name = "The terrace towers have fallen!", 8, 9, 10, 11, 12, 13, 14, 15, 16 },
  { name = "The towers of the keep have fallen!", 5, 6, 7 },
}

function watchFort()
  if gameOver or not isAlive(king) then return end
  for i, tier in ipairs(TOWER_TIERS) do
    local built, lost = 0, 0
    for _, n in ipairs(tier) do
      if fortTowers[n] then
        built = built + 1
        if not isAlive(fortTowers[n]) then lost = lost + 1 end
      end
    end
    if lost >= math.min(2, built) then provoke(i, tier.name) end
  end
  if not isAlive(citadel) then provoke("citadel", "The Black Citadel has fallen!") end
  if GetUnitState(king, UNIT_STATE_LIFE) < GetUnitState(king, UNIT_STATE_MAX_LIFE) / 2 then provoke("king", "The enemy king is wounded!") end
end

function provoke(cause, news)
  if provoked[cause] then return end
  provoked[cause] = true
  fury = fury + 1
  levelKing()
  for _, part in ipairs(fort) do
    if isAlive(part.unit) then
      growPart(part)
      BlzSetUnitArmor(part.unit, BlzGetUnitArmor(part.unit) + FURY_ARMOR)
    end
  end
  say("|cffff4040" .. news .. " The enemy grows stronger for good, and a swarm is coming!|r")
  sendSwarm()
end

-- Half again as many as a normal round and tougher, out of the fortress along the roads of the creeps.
function sendSwarm()
  local slots, n = { enemy = fortInvader() }, math.max(1, wave)
  local size = math.min(waveSize(n) * 3 // 2, SWARM_UNITS // math.max(1, #standing()))
  for _, id in ipairs(standing()) do
    for i = 1, size do sendCreep(id, WAVE_UNITS[(i - 1) % waveTypes(n) + 1], slots, SWARM_HEALTH, SWARM_DAMAGE) end
  end
end

-- Stops players from luring the king out of his base.
function recallGuards()
  for _, g in ipairs(guards) do
    if isAlive(g.unit) then
      local dx, dy = GetUnitX(g.unit) - g.x, GetUnitY(g.unit) - g.y
      if dx * dx + dy * dy > 1000.0 * 1000.0 then
        IssuePointOrder(g.unit, "move", g.x, g.y)
      end
    end
  end
end

function strengthen(u, hpFactor, damageFactor)
  -- The game stores whole numbers up to about two billion.
  BlzSetUnitMaxHP(u, math.floor(math.min(BlzGetUnitMaxHP(u) * hpFactor, 1000000000.0)))
  SetUnitState(u, UNIT_STATE_LIFE, GetUnitState(u, UNIT_STATE_MAX_LIFE))
  for weapon = 0, 1 do -- some units use a second weapon for air or ground
    local damage = BlzGetUnitBaseDamage(u, weapon)
    if damage > 0 then
      BlzSetUnitBaseDamage(u, math.floor(math.min(damage * damageFactor, 1000000000.0)), weapon)
    end
  end
end

-- Health +5% and damage +3% a round, compounding, for the king, his towers and his guards.
-- Two players face the normal fortress. More players face a tougher one.
function growPart(part)
  local u = part.unit
  local gained = BlzGetUnitMaxHP(u)
  -- A hero gets 25 health per strength from the game, which setting the total would undo.
  local levels = part.strength and (GetHeroStr(u, false) - part.strength) * 25 or 0
  BlzSetUnitMaxHP(u, math.floor(math.min(part.health * compound(1.05, wave) * compound(FURY_HEALTH, fury) + levels, 1000000000.0)))
  gained = BlzGetUnitMaxHP(u) - gained
  SetUnitState(u, UNIT_STATE_LIFE, GetUnitState(u, UNIT_STATE_LIFE) + gained)
  if part.damage > 0 then
    BlzSetUnitBaseDamage(u, math.floor(math.min(part.damage * compound(1.03, wave) * compound(FURY_DAMAGE, fury), 1000000000.0)), 0)
  end
end

-- The king is a hero: at least level 1 plus the round and what fury adds, more if he earns it by killing.
function levelKing()
  if not isAlive(king) then return end
  local level = math.min(1 + wave + FURY_LEVELS * fury, 100)
  if GetHeroLevel(king) < level then SetHeroLevel(king, level, wave > 0) end
  learnSpells(king, KING_SPELLS)
end

-- One point at a time into the hero's weakest spell that can be learned at this level.
function learnSpells(u, spells)
  local learned = true
  while learned and GetHeroSkillPoints(u) > 0 do
    local points, order = GetHeroSkillPoints(u), {}
    for i, spell in ipairs(spells) do
      order[i] = { id = FourCC(spell), rank = GetUnitAbilityLevel(u, FourCC(spell)) * 10 + i }
    end
    table.sort(order, function(a, b) return a.rank < b.rank end)
    learned = false
    for _, spell in ipairs(order) do
      if not learned then
        SelectHeroSkill(u, spell.id)
        learned = GetHeroSkillPoints(u) < points
      end
    end
  end
end

-- He throws Carrion Swarm at attackers near him, and an Inferno every fourth time.
function kingCast()
  if gameOver or not isAlive(king) then return end
  levelKing()
  local target = nearestAttacker(king, 700.0)
  if not target then return end
  kingCasts = kingCasts + 1
  local spell = kingCasts % 4 == 0 and "inferno" or "carrionswarm"
  if not IssuePointOrder(king, spell, GetUnitX(target), GetUnitY(target)) and spell == "inferno" then
    IssuePointOrder(king, "carrionswarm", GetUnitX(target), GetUnitY(target))
  end
end

function growFort()
  levelKing()
  local living = {}
  for _, part in ipairs(fort) do
    if isAlive(part.unit) then
      living[#living + 1] = part
      growPart(part)
    end
  end
  fort = living
  if wave % 5 == 0 and 8 + wave // 5 <= #FORT_TOWERS then
    addTower(8 + wave // 5)
    say("The enemy king builds another tower.")
  end
  if wave % 3 == 0 and 6 + wave // 3 <= #FORT_GUARDS then addGuard(6 + wave // 3) end
end

