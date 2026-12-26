-- How computer players defend together (Marty: their bases fell to the first attack)

-- A computer holds back a part of what it trains as a home guard. The guard waits in the queue, so it costs the game nothing, and
-- comes out when enemies enter its base or that of an ally. When many come, its army turns around and its heroes take a portal home.
BOT_GUARD = { 4, 8, 12 } -- trainings held back, by town hall tier. Each is two units
RECALL_FROM = 6 -- enemies in the base before the army turns around
RECALL_SHARE = 1.5 -- how many of its units come back for each enemy
PORTAL_GOLD = 350 -- what people pay for a Scroll of Town Portal
PORTAL_FROM = 12 -- enemies in the base of an ally before heroes go there by portal
PORTAL_FAR, PORTAL_WAIT, PORTAL_REST = 3500.0, 5.0, 180.0
PORTAL_GLOW = "Abilities\\Spells\\Human\\MassTeleport\\MassTeleportTo.mdl"

-- One enemy in the base of a player and how many there are, looked up once every half second.
function invasion(id)
  local known = invasions[id]
  if not known or known.at ~= racialClock then
    known = { at = racialClock }
    known.enemy, known.n = invader(id)
    invasions[id] = known
  end
  return known
end

-- How many trainings stay in the queue. own: enemies in its own base, or nil. A scout does not draw out the whole guard.
function guardSize(id, newRound, own)
  local b, waiting = bots[id], #queued[id]
  if not b then return 0 end
  local full = math.floor(BOT_GUARD[math.max(1, math.min(3, heroLimit(id)))] * b.level.guard)
  if own and own >= RECALL_FROM then return 0 end
  if own and not newRound then return math.max(0, waiting - math.max(2, own)) end
  return math.min(newRound and full or full // 2, waiting // 2) -- helping an ally, it keeps some at home
end

-- Takes the newest trainings out of the queue. Titans always march.
function holdBack(id, n)
  local kept, rest = {}, {}
  for i = #queued[id], 1, -1 do
    local order = queued[id][i]
    table.insert(#kept < n and not order.titan and kept or rest, 1, order)
  end
  queued[id] = rest
  return kept
end

function comeHome(a)
  local base = site[a.from]
  a.home, a.road, a.step, a.breaking = true, nil, 1, nil
  if not inBase(base, GetUnitX(a.unit), GetUnitY(a.unit)) then
    a.road = roadFrom(a.unit, table.move(lanesOf(base)[1], 2, #lanesOf(base)[1], 1, {}))
  end
  march(a)
end

function goBack(a)
  a.home, a.road, a.step, a.breaking = nil, roadFrom(a.unit, armyRoad(a.from, "center")), 1, nil
  march(a)
end

-- Where a unit that came home fights.
function defendSpot(id)
  local enemy = invasion(id).enemy
  if enemy and isAlive(enemy) then return { GetUnitX(enemy), GetUnitY(enemy) } end
  return musterSpot(id)
end

-- Every second. Only as many come back as it takes, the last to leave first, and not those already on the way to an enemy base.
function recallArmies()
  if gameOver or mode == "co-op" then return end
  local need = {}
  for _, id in ipairs(standing()) do
    if bots[id] then
      local n = invasion(id).n
      need[id] = n >= RECALL_FROM and n * RECALL_SHARE or n > 1 and 0 or nil -- 0: nobody else comes, and nobody leaves
    end
  end
  for _, a in ipairs(attackers) do
    if a.home and isAlive(a.unit) then
      if need[a.from] then need[a.from] = need[a.from] - (packed[a.unit] or 1) else goBack(a) end
    end
  end
  for i = #attackers, 1, -1 do
    local a = attackers[i]
    if a.from and a.target == "center" and not a.home and (need[a.from] or 0) > 0 and isAlive(a.unit) then
      need[a.from] = need[a.from] - (packed[a.unit] or 1)
      comeHome(a)
    end
  end
end

-- Takes a hero of a computer to its base, or to that of an ally, for the price of a scroll. True while he is on his way.
function takePortal(id, u, h)
  if h.leaving then return true end
  if h.host and (out[h.host] or invasion(h.host).n == 0) then h.host = nil end
  if not bots[id].level.portal or racialClock < (h.scroll or 0.0) or purse(id) < PORTAL_GOLD then return false end
  local host = invasion(id).n >= RECALL_FROM and id or nil
  if not host then
    local ally = allyInNeed(id)
    if ally and invasion(ally).n >= PORTAL_FROM then host = ally end
  end
  if not host or distanceTo(u, { home(host) }) < PORTAL_FAR then return false end
  pay(id, PORTAL_GOLD, 0)
  h.scroll, h.leaving = racialClock + PORTAL_REST, true
  IssueImmediateOrder(u, "stop")
  local glow = AddSpecialEffectTarget(PORTAL_GLOW, u, "origin")
  after(PORTAL_WAIT, function()
    h.leaving = nil
    DestroyEffect(glow)
    if gameOver or out[id] or out[host] or not isAlive(u) then return end
    local spot = musterSpot(host)
    SetUnitPosition(u, spot[1], spot[2])
    DestroyEffect(AddSpecialEffect(PORTAL_GLOW, spot[1], spot[2]))
    h.host = host
  end)
  return true
end
