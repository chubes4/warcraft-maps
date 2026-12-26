-- Helpers

-- Warcraft hides Lua errors, so show them on screen for playtests.
function safe(fn)
  return function()
    local ok, err = pcall(fn)
    if not ok then print("|cffff4040Script error:|r " .. tostring(err)) end
  end
end

-- base to the power n, a whole number. Lua's own ^, sin, cos and atan come from each computer's system and can differ in the last
-- digit, which desyncs players. Use compound and the game's Sin, Cos and Atan2, which are the same everywhere.
function compound(base, n)
  local all = 1.0
  for _ = 1, n do all = all * base end
  return all
end

function after(delay, fn)
  local t = CreateTimer()
  TimerStart(t, delay, false, safe(function()
    DestroyTimer(t)
    fn()
  end))
end

function home(id)
  local spot = site[id].halls[plot[id] or 1]
  return spot[1], spot[2]
end

function tell(id, text)
  DisplayTimedTextToPlayer(Player(id), 0.0, 0.0, 10.0, text)
end

-- later: seconds to wait first, so that heavy work of several timers does not land in the same frame.
function every(delay, fn, later)
  if later then return after(later, function() every(delay, fn) end) end
  TimerStart(CreateTimer(), delay, true, safe(fn))
end

function say(text)
  DisplayTimedTextToForce(GetPlayersAll(), 12.0, text)
end

function isAlive(u)
  return GetUnitState(u, UNIT_STATE_LIFE) > 0.405
end

-- A computer player (Chubes): bots[id] is what it remembers. The host seats them in the lobby.
bots = {}

function isPlaying(id)
  return bots[id] ~= nil or isPerson(id)
end

function isPerson(id)
  return not departed[id] and GetPlayerSlotState(Player(id)) == PLAYER_SLOT_STATE_PLAYING
    and GetPlayerController(Player(id)) == MAP_CONTROL_USER
end

function playing()
  local ids = {}
  for id = 0, SLOTS - 1 do
    if isPlaying(id) then ids[#ids + 1] = id end
  end
  return ids
end

function people()
  local ids = {}
  for id = 0, SLOTS - 1 do
    if isPerson(id) then ids[#ids + 1] = id end
  end
  return ids
end

function standing()
  local ids = {}
  for _, id in ipairs(playing()) do
    if not out[id] then ids[#ids + 1] = id end
  end
  return ids
end

-- Which side each player is on in Free for all and in Players vs computers (Matt): in the first everyone is a side of their own.
side = {}
function sameSide(a, b) return side[a or -1] ~= nil and side[a] == side[b or -1] end

-- Winning and losing

LOOK_AROUND = 20.0 -- seconds to see the whole map before the last window, which covers it

-- Who has lost sees the whole map (Chubes). Every computer makes the same fog modifier, so nobody drops out of sync.
function reveal(id)
  if revealed[id] or not isPerson(id) then return end
  revealed[id] = true
  FogModifierStart(CreateFogModifierRect(Player(id), FOG_OF_WAR_VISIBLE, GetWorldBounds(), false, false))
end

function finish(winners)
  if gameOver then return end
  gameOver = true
  local ids = people()
  for _, id in ipairs(ids) do reveal(id) end
  say("The game is over. Look around: the whole map is revealed for " .. math.floor(LOOK_AROUND) .. " seconds.")
  after(LOOK_AROUND, function()
    for _, id in ipairs(ids) do
      if winners[id] then
        CustomVictoryBJ(Player(id), true, true)
      else
        CustomDefeatBJ(Player(id), "Your base has fallen.")
      end
    end
  end)
end

function lastSide(left)
  for _, id in ipairs(left) do if not sameSide(id, left[1]) then return false end end
  return true
end

function knockOut(id)
  if not started or gameOver or out[id] then return end
  out[id] = true
  if mode == "versus" then clearPlayer(id) end
  reveal(id)
  local left, person = standing(), false
  for _, other in ipairs(left) do person = person or not bots[other] end
  if not person then -- computer players do not play on by themselves
    finish({})
  elseif mode == "versus" and lastSide(left) then -- also those of the side who fell before
    local winners = {}
    for _, other in ipairs(playing()) do winners[other] = sameSide(other, left[1]) end
    finish(winners)
  else
    say(GetPlayerName(Player(id)) .. " has fallen!")
  end
end

-- In Free for all nothing stays behind of a player who is out (Chubes): walls, gates, workers, heroes and army go too.
function clearPlayer(id)
  queued[id], powers[id] = {}, nil
  for _, owner in ipairs({ id, FOE + 1 + id }) do
    local g, all = CreateGroup(), {}
    GroupEnumUnitsOfPlayer(g, Player(owner), nil)
    local u = FirstOfGroup(g)
    while u do
      if isAlive(u) then all[#all + 1] = u end
      GroupRemoveUnit(g, u)
      u = FirstOfGroup(g)
    end
    DestroyGroup(g)
    for _, dead in ipairs(all) do KillUnit(dead) end
  end
end

-- Walls and gates alone do not keep a player alive.
function checkBases()
  if gameOver then return end
  for _, id in ipairs(standing()) do
    if not findBuilding(id) then knockOut(id) end
  end
end

