-- The arena in the middle of the map (Matt): a fountain that heals the side that holds it, with the shops around it.

ARENA_RANGE = 1000.0 -- the fountain heals this far around it
ARENA_RATE = 0.02 -- part of their health and mana, every second
ARENA_PILLARS = 1920.0 -- from the fountain to the fires around the arena
-- Who holds it: a player number, FOE for the enemy king, or nil for nobody.
holder = nil
fountain = nil
HOLD_TIME = 10.0 -- seconds to hold it before the army marches on (Free for all)
MIDDLE_INCOME = 10 -- percent more income for who controls the middle (Free for all)
MIDDLE_RANGE = 900.0 -- who is this close has arrived
heldSince, controlTold = 0.0, false

-- Who controls the middle in Free for all, together with their side: whoever has held the fountain for a moment.
function controls(id)
  return id and (holder == id or sameSide(holder, id)) and racialClock - heldSince >= HOLD_TIME
end

-- Every second.
function tellControl()
  if gameOver or mode == "co-op" or controlTold or not controls(holder) then return end
  showIncome()
  local foe = nextFoe(holder)
  if not foe then return end
  controlTold = true
  if teams then
    say((bots[holder] and "The computers control" or "The players control") .. " the middle, earn " .. MIDDLE_INCOME .. "% more income and march on the other side!")
  else
    say(GetPlayerName(Player(holder)) .. " controls the middle, earns " .. MIDDLE_INCOME .. "% more income and marches on " .. GetPlayerName(Player(foe)) .. "!")
  end
end

-- owner: as holder. The fountain never belongs to the player itself but to
-- the army's slot, or it would count as a building that keeps the player in the game.
function placeFountain(owner)
  local slot = not owner and PLAYER_NEUTRAL_AGGRESSIVE or owner == FOE and FOE or FOE + 1 + owner
  local look = owner or PLAYER_NEUTRAL_AGGRESSIVE
  fountain, holder = CreateUnit(Player(slot), FourCC("n0FR"), CENTER[1], CENTER[2], 270.0), owner
  heldSince, controlTold = racialClock, false
  SetUnitColor(fountain, GetPlayerColor(Player(look)))
  strengthen(fountain, waveHealth(math.max(1, wave)), 1.0) -- armies grow, so it does too
  for _, pillar in ipairs(pillars) do BlzSetSpecialEffectColorByPlayer(pillar, Player(look)) end
end

-- Who destroys the fountain gets a new one. Kills by an army count for its player. Without a killer nobody holds it.
function takeFountain(killer)
  local old, owner = fountain, nil
  fountain = nil
  if killer then
    local id = GetPlayerId(GetOwningPlayer(killer))
    if id > FOE and id <= FOE + SLOTS then id = id - FOE - 1 end
    if id == FOE or id < SLOTS and not out[id] then owner = id end
  end
  after(0.1, function()
    RemoveUnit(old)
    if gameOver then return end
    if owner and owner ~= FOE and out[owner] then owner = nil end
    DestroyEffect(AddSpecialEffect("Abilities\\Spells\\Human\\Resurrect\\ResurrectTarget.mdl", CENTER[1], CENTER[2]))
    placeFountain(owner)
    showIncome()
    if owner then
      say((owner == FOE and "The enemy king" or GetPlayerName(Player(owner))) .. " holds the fountain in the middle!")
      for _, id in ipairs(playing()) do PingMinimapForPlayer(Player(id), CENTER[1], CENTER[2], 3.0) end
    end
  end)
end

-- Every second. Units, armies and heroes of the holder and of allies recover near the fountain.
function healArena()
  if gameOver or not fountain or not holder then return end
  local p, g = GetOwningPlayer(fountain), CreateGroup()
  GroupEnumUnitsInRange(g, CENTER[1], CENTER[2], ARENA_RANGE, nil)
  local u = FirstOfGroup(g)
  while u do
    if isAlive(u) and not IsUnitType(u, UNIT_TYPE_STRUCTURE) and not IsUnitEnemy(u, p) then
      local life, mana = GetUnitState(u, UNIT_STATE_MAX_LIFE), GetUnitState(u, UNIT_STATE_MAX_MANA)
      SetUnitState(u, UNIT_STATE_LIFE, math.min(life, GetUnitState(u, UNIT_STATE_LIFE) + life * ARENA_RATE))
      SetUnitState(u, UNIT_STATE_MANA, math.min(mana, GetUnitState(u, UNIT_STATE_MANA) + mana * ARENA_RATE))
    end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
end

function startArena()
  local function shop(type, spot) CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC(type), spot[1], spot[2], 270.0) end
  shop("n0LS", PALACE_SPOT)
  shop("n0RC", CANTINA_SPOT)
  shop("n0SL", LOUNGE_SPOT)
  shop("n0PC", CLUB_SPOT)
  for _, spot in ipairs(LEGEND_SPOTS) do shop("n0LI", spot) end
  for _, spot in ipairs(TAVERNS) do shop("n0TV", spot) end
  pillars = {}
  for _, angle in ipairs(ARENA_ANGLES) do -- between the roads, so nothing seems to stand in the way
    local x, y = CENTER[1] + ARENA_PILLARS * Cos(angle), CENTER[2] + ARENA_PILLARS * Sin(angle)
    local dx, dy = x - STOPS[1].bus[1], y - STOPS[1].bus[2]
    if dx * dx + dy * dy > 700.0 * 700.0 then pillars[#pillars + 1] = AddSpecialEffect("war3mapImported\\eg-pillar.mdx", x, y) end -- the lot by the Kush Palace needs the room
  end
  placeFountain(nil)
  startBus()
  every(1.0, healArena, 0.8)
  every(1.0, tellControl, 0.9)
end
