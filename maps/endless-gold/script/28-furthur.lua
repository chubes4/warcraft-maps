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

function WARE.cheese(u)
  SetUnitState(u, UNIT_STATE_LIFE, GetUnitState(u, UNIT_STATE_MAX_LIFE))
  SetUnitState(u, UNIT_STATE_MANA, GetUnitState(u, UNIT_STATE_MAX_MANA))
  DestroyEffect(AddSpecialEffectTarget("Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl", u, "origin"))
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
