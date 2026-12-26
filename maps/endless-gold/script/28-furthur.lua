-- What the wares of Furthur do (Matt). Names, prices and numbers are in wares.js, as WARES.
tripping = {} -- hero: the cup of Kool-Aid that works now
grown = {} -- hero: the brownie that works now
WARE = {}

function wareOf(key) for _, w in ipairs(WARES) do if w.key == key then return w end end end

function onWare()
  local spell = GetSpellAbilityId()
  for _, w in ipairs(WARES) do
    if spell == FourCC(w.id) then
      local u = GetTriggerUnit()
      floatText(GetOwningPlayer(u), GetUnitX(u), GetUnitY(u), w.name .. "!")
      WARE[w.key](u, w, GetOwningPlayer(u), GetUnitX(u), GetUnitY(u))
      return
    end
  end
end

local function addPoints(u, n)
  SetHeroStr(u, GetHeroStr(u, false) + n, true)
  SetHeroAgi(u, GetHeroAgi(u, false) + n, true)
  SetHeroInt(u, GetHeroInt(u, false) + n, true)
end

function WARE.koolaid(u, w)
  local cup = {}
  if not tripping[u] then addPoints(u, w.points) end
  tripping[u] = cup
  local glow = AddSpecialEffectTarget("Abilities\\Spells\\Other\\Drain\\ManaDrainCaster.mdl", u, "origin")
  after(w.seconds, function()
    DestroyEffect(glow)
    if tripping[u] ~= cup then return end
    tripping[u] = nil
    addPoints(u, -w.points)
  end)
end

function WARE.miracle(u, w, p, x, y)
  give(undying, friendsAround(p, x, y, w.range), {}, w.seconds, "Abilities\\Spells\\Human\\DivineShield\\DivineShieldTarget.mdl", "origin")
end

function WARE.drums(u, w, p, x, y)
  boom("Abilities\\Spells\\Orc\\WarStomp\\WarStompCaster.mdl", x, y, 1.5)
  for _, friend in ipairs(friendsAround(p, x, y, w.range)) do hasten(friend, "drums", w.share, w.seconds) end
end

function WARE.truckin(u, w, p, x, y)
  for _, friend in ipairs(friendsAround(p, x, y, w.range)) do bend(friend, w.factor, w.seconds) end
end

function WARE.cheese(u, w)
  SetUnitState(u, UNIT_STATE_LIFE, GetUnitState(u, UNIT_STATE_MAX_LIFE))
  SetUnitState(u, UNIT_STATE_MANA, GetUnitState(u, UNIT_STATE_MAX_MANA))
  DestroyEffect(AddSpecialEffectTarget("Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl", u, "origin"))
  for bite = 1, w.bites do
    after(bite * 1.0, function()
      if not isAlive(u) then return end
      if bite % 3 == 1 then floatText(GetOwningPlayer(u), GetUnitX(u), GetUnitY(u), "Bacon!") end
      heal(u, GetUnitState(u, UNIT_STATE_MAX_LIFE) * w.share)
    end)
  end
end

function WARE.brownie(u, w)
  local mine, size = {}, BlzGetUnitRealField(u, UNIT_RF_SCALING_VALUE)
  grown[u] = mine
  SetUnitScale(u, size * w.scale, size * w.scale, size * w.scale)
  give(undying, { u }, {}, w.seconds, "Abilities\\Spells\\Human\\DivineShield\\DivineShieldTarget.mdl", "origin")
  bend(u, w.slow, w.seconds)
  after(w.seconds, function()
    if grown[u] ~= mine then return end
    grown[u] = nil
    SetUnitScale(u, size, size, size)
  end)
end

function WARE.trip(u, w, p, x, y)
  local n = 0
  for _, foe in ipairs(foesAround(p, x, y, w.range)) do
    n = n + 1
    if n <= VICTIMS then stun(foe, w) end
  end
end

function WARE.lava(u, w, p, x, y)
  boom("Abilities\\Spells\\Other\\Doom\\DoomDeath.mdl", x, y, 2.0)
  for _, foe in ipairs(foesAround(p, x, y, w.range)) do spellDamage(u, foe, w.damage) end
end

-- The Pink Pony Club (Matt).
function WARE.dance(u, w, p, x, y)
  local friends = friendsAround(p, x, y, w.range)
  for _, friend in ipairs(friends) do bend(friend, w.factor, w.seconds) end
  for second = 1, w.seconds do
    after(second * 1.0, function()
      for _, friend in ipairs(friends) do
        if isAlive(friend) then heal(friend, GetUnitState(friend, UNIT_STATE_MAX_LIFE) * w.share) end
      end
    end)
  end
end

function WARE.disco(u, w, p, x, y)
  boom("Abilities\\Spells\\Human\\Resurrect\\ResurrectCaster.mdl", x, y, 1.5)
  local foes = foesAround(p, x, y, w.range)
  for _, foe in ipairs(foes) do bend(foe, w.factor, w.seconds) end
  give(lit, foes, { more = -w.less, heal = 0.0 }, w.seconds, "Abilities\\Spells\\Undead\\Sleep\\SleepTarget.mdl", "overhead")
end

function WARE.boots(u, w)
  bend(u, w.factor, w.seconds)
  hasten(u, "boots", w.share, w.seconds)
end

function WARE.encore(u)
  UnitResetCooldown(u)
  SetUnitState(u, UNIT_STATE_MANA, GetUnitState(u, UNIT_STATE_MAX_MANA))
end

function WARE.mystery(u, w, p, x, y)
  local odd = {
    function() SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) + w.gold); return w.gold .. " gold!" end,
    function() SetUnitPosition(u, CENTER[1], CENTER[2] - 500.0); return "Where am I?" end,
    function() stun(u, { stun = w.nap, heroStun = w.nap }); return "Nap time." end,
    function() SetUnitState(u, UNIT_STATE_LIFE, math.max(1.0, GetWidgetLife(u) * 0.5)); return "That was not a brownie." end,
  }
  local roll = GetRandomInt(1, #odd + #WARES - 1) -- the bag is last in WARES and never holds a bag
  local text
  if roll <= #odd then
    text = odd[roll]()
  else
    local found = WARES[roll - #odd]
    WARE[found.key](u, found, p, x, y)
    text = found.name .. "!"
  end
  tell(GetPlayerId(p), "Mystery Bag: " .. text)
end

function WARE.nitrous(u, w)
  hasten(u, "nitrous", w.share, w.seconds)
  bend(u, w.factor, w.seconds)
  floatText(GetOwningPlayer(u), GetUnitX(u), GetUnitY(u) + 60.0, "Wah wah wah wah")
end

-- Furthur travels (Chubes): it pops up at a random stop, with Shakedown Street around it, and leaves again. The first stop is by
-- the Kush Palace. STOPS comes from layout.js: the bus, the shop, and places for stands that block nothing.
BUS_STAYS, BUS_AWAY = 180.0, 30.0
parked = false -- or the stop, and everything that stands there

function parkBus(n)
  local stop = STOPS[n]
  local x, y = stop.bus[1], stop.bus[2]
  local function shop(type, spot) return CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC(type), spot[1], spot[2], 270.0) end
  parked = { n = n, x = x, y = y, shops = { shop("n0FB", stop.bus), shop("n0SD", stop.stall) }, looks = {} }
  local function put(model, atX, atY, angle)
    local e = AddSpecialEffect(model, atX, atY)
    BlzSetSpecialEffectYaw(e, math.rad(angle))
    parked.looks[#parked.looks + 1] = e
  end
  put("war3mapImported\\eg-kesey.mdx", x + 70.0, y - 175.0, 270.0) -- the Pranksters are for hire and also stand beside it
  put("war3mapImported\\eg-cassady.mdx", x + 215.0, y - 40.0, 290.0)
  for i, spot in ipairs(stop.lot) do put(LOT[(i - 1) % #LOT + 1], spot[1], spot[2], 270.0) end
  boom("Abilities\\Spells\\Human\\MassTeleport\\MassTeleportTarget.mdl", x, y, 2.0)
  for _, id in ipairs(playing()) do PingMinimapForPlayer(Player(id), x, y, 5.0) end
end

function driveOff()
  for _, u in ipairs(parked.shops) do RemoveUnit(u) end
  for _, e in ipairs(parked.looks) do DestroyEffect(e) end
  boom("Abilities\\Spells\\Human\\MassTeleport\\MassTeleportCaster.mdl", parked.x, parked.y, 2.0)
  local last = parked.n
  parked = false
  return last
end

function startBus()
  local function stay()
    after(BUS_STAYS, function()
      if gameOver then return end
      local last = driveOff()
      say("Furthur is back on the road.")
      after(BUS_AWAY, function()
        if gameOver then return end
        local n = GetRandomInt(1, #STOPS - 1)
        parkBus(n >= last and n + 1 or n) -- never the same stop twice in a row
        say("Furthur just pulled up! Shakedown Street is open.")
        stay()
      end)
    end)
  end
  parkBus(1)
  stay()
  local sold = CreateTrigger()
  TriggerRegisterPlayerUnitEvent(sold, Player(PLAYER_NEUTRAL_PASSIVE), EVENT_PLAYER_UNIT_SELL_ITEM, nil)
  TriggerAddAction(sold, safe(function()
    local w = wareOf("nitrous")
    if parked and GetItemTypeId(GetSoldItem()) == FourCC(w.item) then freeWooks(GetBuyingUnit(), w) end
  end))
  every(1.0, badVibes, 0.7)
end

-- Wooks (Chubes): hippie zombies who belong to nobody. Whoever is near one may turn on his own friends. Heroes, titans and
-- buildings are immune. The list keeps the order the same on every computer.
WOOKS_MOST, WOOK_LIFE = 24, 120.0
WOOK_RANGE, WOOK_EVERY, VIBE_SECONDS = 450.0, 3, 5
wooks, vibing = {}, {} -- vibing: { unit, seconds left }
WOOK_LINES = { "Got any nitrous?", "Who's got my miracle?", "Ice cold fatties!", "Have you seen my dog?", "Spare a balloon, sister?" }

function freeWooks(buyer, w)
  for _ = 1, math.min(WOOKS_MOST - #wooks, w.wooks + GetRandomInt(0, w.more)) do
    local u = CreateUnit(Player(PLAYER_NEUTRAL_AGGRESSIVE), FourCC("n0WK"), parked.x + GetRandomInt(-120, 120), parked.y - 230.0, 270.0)
    strengthen(u, waveHealth(math.max(1, wave)), waveDamage(math.max(1, wave)))
    UnitApplyTimedLife(u, FourCC("BTLF"), WOOK_LIFE)
    bounty[u] = 25
    wooks[#wooks + 1] = { unit = u, clock = GetRandomInt(0, WOOK_EVERY - 1) }
    if buyer then IssuePointOrder(u, "attack", GetUnitX(buyer), GetUnitY(buyer)) end
  end
  say("Wooks! They want your nitrous.")
end

local function friendOf(u)
  local best, least
  for _, other in ipairs(friendsAround(GetOwningPlayer(u), GetUnitX(u), GetUnitY(u), 600.0)) do
    local dx, dy = GetUnitX(other) - GetUnitX(u), GetUnitY(other) - GetUnitY(u)
    local far = dx * dx + dy * dy
    if other ~= u and (not least or far < least) then best, least = other, far end
  end
  return best
end

-- Every second.
function badVibes()
  local living, still, busy = {}, {}, {}
  for _, v in ipairs(vibing) do
    if isAlive(v.unit) then
      v.left = v.left - 1
      if v.left <= 0 then
        DestroyEffect(v.glow)
        IssueImmediateOrder(v.unit, "stop") -- armies then get their orders again
      else
        busy[v.unit] = true
        still[#still + 1] = v
        local friend = friendOf(v.unit)
        if friend then IssueTargetOrder(v.unit, "attack", friend) end
      end
    else
      DestroyEffect(v.glow)
    end
  end
  vibing = still
  for _, wook in ipairs(wooks) do
    if isAlive(wook.unit) then
      living[#living + 1] = wook
      wook.clock = wook.clock + 1
      if wook.clock % WOOK_EVERY == 0 and not gameOver then
        local victims, x, y = {}, GetUnitX(wook.unit), GetUnitY(wook.unit)
        for _, u in ipairs(foesAround(Player(PLAYER_NEUTRAL_AGGRESSIVE), x, y, WOOK_RANGE)) do
          if common(u) and not busy[u] and friendOf(u) then victims[#victims + 1] = u end
        end
        if #victims > 0 then
          local u = victims[GetRandomInt(1, #victims)]
          busy[u] = true
          vibing[#vibing + 1] = { unit = u, left = VIBE_SECONDS + 1, glow = AddSpecialEffectTarget("Abilities\\Spells\\Other\\Charm\\CharmTarget.mdl", u, "overhead") }
          IssueTargetOrder(u, "attack", friendOf(u))
          local line = WOOK_LINES[GetRandomInt(1, #WOOK_LINES)]
          floatText(GetOwningPlayer(u), x, y, line)
        end
      end
    end
  end
  wooks = living
end

function ULTIMATE.paint(u, p, s, n, x, y)
  boom("Abilities\\Spells\\Other\\AcidBomb\\BottleImpact.mdl", x, y, 3.0)
  for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do
    spellDamage(u, foe, s.damage[n])
    if isAlive(foe) then bend(foe, 1.0 - s.slow, s.seconds) end
  end
end

function ULTIMATE.medication(u, p, s, n, x, y)
  floatText(p, x, y, "Medication time!")
  give(lit, foesAround(p, x, y, s.area[n]), { more = -s.less[n] / 100.0, heal = 0.0 }, s.seconds, "Abilities\\Spells\\Undead\\Sleep\\SleepTarget.mdl", "overhead")
end

function ULTIMATE.inch(u, p, s, n)
  floatText(p, GetUnitX(u), GetUnitY(u), "Never give an inch!")
  for second = 1, s.seconds do
    after(second * 1.0, function()
      if not isAlive(u) then return end
      local odds = math.min(s.most, #foesAround(p, GetUnitX(u), GetUnitY(u), s.area[n]))
      if odds == 0 then return end
      flash("Abilities\\Spells\\Human\\Heal\\HealTarget.mdl", u)
      heal(u, odds * s.heal[n])
    end)
  end
end

-- pushAttackers sends the ones who wandered off back to work.
function ULTIMATE.acid(u, p, s, n, x, y)
  floatText(p, x, y, "Can you pass the Acid Test?")
  for second = 1, s.waves do
    after(second * 1.0, function()
      local color = second % 3
      for i = 1, 6 do
        local angle = i / 3.0 * math.pi + second * 0.5
        local e = AddSpecialEffect("Abilities\\Spells\\Other\\Silence\\SilenceAreaBirth.mdl", x + math.cos(angle) * s.area[n] * 0.6, y + math.sin(angle) * s.area[n] * 0.6)
        BlzSetSpecialEffectColor(e, color == 0 and 255 or 80, color == 1 and 255 or 80, color == 2 and 255 or 80)
        DestroyEffect(e)
      end
      for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do
        spellDamage(u, foe, s.damage[n])
        if isAlive(foe) then
          if IsUnitType(foe, UNIT_TYPE_HERO) then
            bend(foe, 1.0 - s.slow, 1.5)
          else
            local angle = GetRandomInt(0, 359) * math.pi / 180.0
            IssuePointOrder(foe, "move", GetUnitX(foe) + math.cos(angle) * 250.0, GetUnitY(foe) + math.sin(angle) * 250.0)
          end
        end
      end
    end)
  end
end

function ULTIMATE.hammer(u, p, s, n, _, _, first)
  if not first then return end
  local hit = {}
  local function strike(foe, count)
    hit[foe] = true
    local x, y = GetUnitX(foe), GetUnitY(foe)
    DestroyEffect(AddSpecialEffectTarget("Abilities\\Spells\\Human\\StormBolt\\StormBoltMissile.mdl", foe, "chest"))
    spellDamage(u, foe, s.damage[n])
    if count >= s.most then return end
    after(0.25, function()
      for _, other in ipairs(foesAround(p, x, y, s.area[n])) do
        if not hit[other] then return strike(other, count + 1) end
      end
    end)
  end
  strike(first, 1)
end

function ULTIMATE.fastest(u, p, s, n)
  hasten(u, "fastest", s.haste[n] / 100.0, s.seconds)
  bend(u, s.speed, s.seconds)
  local glow = AddSpecialEffectTarget("Abilities\\Spells\\Orc\\Bloodlust\\BloodlustTarget.mdl", u, "overhead")
  after(s.seconds, function() DestroyEffect(glow) end)
end

RAP = { "So there we were,", "sixty miles an hour,", "no brakes,", "and I said to the man,", "I said,", "you understand,", "the whole time, see,", "and THAT was Denver." }
function ULTIMATE.talk(u, p, s, n)
  for second = 1, s.seconds do
    after(second * 1.0, function()
      if not isAlive(u) then return end
      local x, y = GetUnitX(u), GetUnitY(u)
      floatText(p, x, y, RAP[second])
      for _, foe in ipairs(foesAround(p, x, y, s.area[n])) do
        spellDamage(u, foe, s.damage[n])
        if isAlive(foe) then hasten(foe, "talk", -s.slow[n] / 100.0, 1.5) end
      end
    end)
  end
end

-- The bus starts behind him and drives through the spot. Its nose points to the left of where the model looks.
BUS_STEPS, BUS_STEP = 40, 40.0
function ULTIMATE.wheel(u, p, s, n, x, y)
  local angle = math.atan(y - GetUnitY(u), x - GetUnitX(u))
  local dx, dy = math.cos(angle) * BUS_STEP, math.sin(angle) * BUS_STEP
  local fromX, fromY, met = GetUnitX(u) - dx * 5, GetUnitY(u) - dy * 5, {}
  local bus = AddSpecialEffect("war3mapImported\\eg-furthur.mdx", fromX, fromY)
  BlzSetSpecialEffectYaw(bus, angle - math.pi / 2.0)
  floatText(p, GetUnitX(u), GetUnitY(u), "You're either on the bus or off the bus!")
  for step = 1, BUS_STEPS do
    after(step * 0.04, function()
      local atX, atY = fromX + dx * step, fromY + dy * step
      BlzSetSpecialEffectX(bus, atX)
      BlzSetSpecialEffectY(bus, atY)
      for _, foe in ipairs(foesAround(p, atX, atY, s.area[n])) do
        if not met[foe] then
          met[foe] = true
          spellDamage(u, foe, s.damage[n])
          hold(foe, s.stun, s.heroStun)
        end
      end
      for _, friend in ipairs(friendsAround(p, atX, atY, s.area[n])) do
        if not met[friend] then
          met[friend] = true
          heal(friend, s.heal[n])
          bend(friend, s.speed, s.seconds)
        end
      end
      if step == BUS_STEPS then DestroyEffect(bus) end
    end)
  end
end
