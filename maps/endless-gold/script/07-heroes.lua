-- One hero per town hall tier. The object data asks for this too. This is the safety net.
function heroLimit(id)
  local tier = 1
  for n, halls in ipairs(TIER_HALLS) do
    for _, hall in ipairs(halls) do
      if GetPlayerTechCount(Player(id), FourCC(hall), true) > 0 then tier = n + 1 end
    end
  end
  return tier
end

-- Only the player's own heroes count. Titans, summons and stand-ins never do (Chubes), so this does not ask the game.
function ownedHeroes(id)
  local n = 0
  for _, u in ipairs(watched) do
    if GetUnitTypeId(u) ~= 0 and GetPlayerId(GetOwningPlayer(u)) == id then n = n + 1 end
  end
  for altar in pairs(trainingHero[id] or {}) do -- only counts, so the order does not matter
    if isAlive(altar) then n = n + 1 end
  end
  return n
end

function limitHeroes(id)
  local isHero = false
  for _, hero in ipairs(ALL_HEROES) do
    if GetTrainedUnitType() == FourCC(hero) then isHero = true end
  end
  if not isHero then return end
  trainingHero[id] = trainingHero[id] or {}
  trainingHero[id][GetTriggerUnit()] = true
  local heroes = ownedHeroes(id)
  if heroes <= heroLimit(id) then return end
  cancelHero(id, heroes > 3 and "You already have three heroes." or "Your next hero needs a tier " .. heroes .. " town hall.")
end

-- A Random Hero turns into one of the race's heroes, or one from the middle, that this player does not have yet, wearing Boots of Speed (Matt). Once per player: then it leaves
-- the altar (Chubes). The limit of one from the start hides it while it is in training, and canceling brings it back.
function drawHero(id)
  local p, stand = Player(id), GetTrainedUnit()
  local x, y, facing = GetUnitX(stand), GetUnitY(stand), GetUnitFacing(stand)
  RemoveUnit(stand)
  SetPlayerTechMaxAllowed(p, FourCC(RANDOM_HERO), 0)
  local pool = {}
  for _, hero in ipairs(GetRandomInt(1, 100) <= RANDOM_LEGEND and ROCKERS or RACE_HEROES[race[id]]) do
    if GetPlayerTechCount(p, FourCC(hero), false) == 0 then pool[#pool + 1] = hero end
  end
  local u = CreateUnit(p, FourCC(pool[GetRandomInt(1, #pool)]), x, y, facing)
  UnitAddItemById(u, FourCC(BOOTS))
  watchHero(u)
  tell(id, "Your random hero: " .. GetUnitName(u) .. ", with Boots of Speed.")
end

function cancelHero(id, reason)
  local altar = GetTriggerUnit()
  after(0.0, function()
    IssueImmediateOrderById(altar, 851976) -- cancel, with a refund
    tell(id, reason)
  end)
end

-- The rock legends in the Kush Palace and Rosa's Cantina, and the normal tavern heroes in the Spring Lounge. The game
-- asks for the town hall tier. A hero cannot be cancelled there, so the safety net sends one too many away with a refund. Legends
-- always cost gold, so a free first hero stays free for the altar. It also works for a tavern hero, who costs the same as one from it.
function startPalace()
  local tokens = {}
  local function count()
    for _, id in ipairs(playing()) do tokens[id] = GetPlayerState(Player(id), PLAYER_STATE_RESOURCE_HERO_TOKENS) end
  end
  count()
  every(1.0, count)
  local sold = CreateTrigger()
  TriggerRegisterPlayerUnitEvent(sold, Player(PLAYER_NEUTRAL_PASSIVE), EVENT_PLAYER_UNIT_SELL, nil)
  TriggerAddAction(sold, safe(function()
    local u = GetSoldUnit()
    local isRocker = false
    for _, hero in ipairs(ROCKERS) do isRocker = isRocker or GetUnitTypeId(u) == FourCC(hero) end
    local isTavern = false
    for _, hero in ipairs(TAVERN_HEROES) do isTavern = isTavern or GetUnitTypeId(u) == FourCC(hero) end
    if not isRocker and not isTavern then return end
    local price = isRocker and ROCKER_GOLD or TAVERN_GOLD
    local p = GetOwningPlayer(u)
    local id = GetPlayerId(p)
    local heroes = ownedHeroes(id) + 1
    local gold, free = GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD), GetPlayerState(p, PLAYER_STATE_RESOURCE_HERO_TOKENS) < (tokens[id] or 0)
    local tooMany = heroes > heroLimit(id)
    if free and (isRocker or tooMany) then SetPlayerState(p, PLAYER_STATE_RESOURCE_HERO_TOKENS, tokens[id]) end
    local reason
    if tooMany then
      reason = heroes > 3 and "You already have three heroes." or "Your next hero needs a tier " .. heroes .. " town hall."
      if not free then SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, gold + price) end
    elseif isTavern then
      tokens[id] = GetPlayerState(p, PLAYER_STATE_RESOURCE_HERO_TOKENS)
    elseif free and gold < ROCKER_GOLD then
      reason = "A rock legend costs " .. ROCKER_GOLD .. " gold."
    elseif free then
      SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, gold - ROCKER_GOLD)
    end
    if reason then
      RemoveUnit(u)
      return tell(id, reason)
    end
    watchHero(u)
  end))
end

-- Every dancing bear that Jerry summons has a color of its own.
BEAR_COLORS = { { 255, 70, 78 }, { 255, 150, 50 }, { 255, 222, 70 }, { 110, 220, 90 }, { 80, 155, 255 }, { 240, 115, 200 } }
function startSummons()
  followers, following, commanding = {}, {}, false
  local summoned, n = CreateTrigger(), 0
  for _, id in ipairs(playing()) do
    for _, owner in ipairs({ id, FOE + 1 + id }) do TriggerRegisterPlayerUnitEvent(summoned, Player(owner), EVENT_PLAYER_UNIT_SUMMON, nil) end
  end
  TriggerAddAction(summoned, safe(function()
    local u, summoner = GetSummonedUnit(), GetSummoningUnit()
    after(0.0, function() enlist(u, summoner) end) -- the spell is not done with the unit during this event
    if GetUnitTypeId(u) ~= FourCC("n0DB") then return end
    n = n % #BEAR_COLORS + 1
    local c = BEAR_COLORS[n]
    SetUnitVertexColor(u, c[1], c[2], c[3], 255)
  end))
  local ordered = CreateTrigger()
  for _, id in ipairs(playing()) do
    for _, event in ipairs({ EVENT_PLAYER_UNIT_ISSUED_ORDER, EVENT_PLAYER_UNIT_ISSUED_POINT_ORDER, EVENT_PLAYER_UNIT_ISSUED_TARGET_ORDER }) do
      TriggerRegisterPlayerUnitEvent(ordered, Player(id), event, nil)
    end
  end
  TriggerAddAction(ordered, safe(function()
    local u = GetTriggerUnit()
    keepMarching(u)
    local f = followers[u]
    if commanding or not f or f.correcting then return end
    f.correcting = true
    after(0.0, function() -- the player's order only starts after this event
      f.correcting = nil
      if isAlive(u) then callBack(u, f) end
    end)
  end))
  every(1.0, leadFollowers)
end

-- What heroes, titans and army units summon joins the army right where it appears and marches on (Chubes). Like the army it
-- belongs to the army's slot, so nobody controls it. Buildings stay the player's, and locusts have a mind of their own.
function enlist(u, summoner)
  if gameOver or not isAlive(u) or IsUnitType(u, UNIT_TYPE_STRUCTURE) or GetUnitAbilityLevel(u, FourCC("Aloc")) > 0 then return end
  local id = GetPlayerId(GetOwningPlayer(u))
  if id > FOE then
    id = id - FOE - 1
  else
    for _, spirit in ipairs(SPIRITS) do if GetUnitTypeId(u) == FourCC(spirit) then return follow(u, summoner) end end
    SetUnitUseFood(u, false)
    SetUnitOwner(u, Player(FOE + 1 + id), false)
    SetUnitColor(u, GetPlayerColor(Player(id)))
  end
  local target, road = goalFrom(u, id)
  if not target or GetUnitDefaultMoveSpeed(u) <= 0 then return end -- wards stand where they are
  addAttacker(u, target, road, id)
  attackers[#attackers].risen = true
end

-- Where a unit that joins the army out there goes, and its road. Nothing when nobody is left to fight.
function goalFrom(u, id)
  if mode == "co-op" then return "king", roadFrom(u, armyRoad(id, "king")) end
  if nextFoe(id) then return closestGoal(u, id) end
end

-- The rest of a road for a unit that joins it halfway: from the closest spot, or the one after it when that is not a way back.
function roadFrom(u, road)
  local first = 1
  for n = 2, #road do if distanceTo(u, road[n]) < distanceTo(u, road[first]) then first = n end end
  local here, next = road[first], road[first + 1]
  if next and distanceTo(u, next) <= math.sqrt((next[1] - here[1]) * (next[1] - here[1]) + (next[2] - here[2]) * (next[2] - here[2])) then first = first + 1 end
  local rest = table.move(road, first, #road, 1, {})
  return #rest > 1 and rest or nil -- as good as there
end

-- The three spirits of Storm, Earth, and Fire are the hero himself, who comes back where they are. So they stay the player's
-- and near his other heroes. They fight by themselves, and an order from the player is replaced at once.
SPIRITS = { "npn1", "npn2", "npn3", "npn4", "npn5", "npn6" }
FOLLOW_NEAR, FOLLOW_FAR = 600.0, 1500.0

function follow(u, hero)
  if IsUnitType(u, UNIT_TYPE_STRUCTURE) or GetUnitAbilityLevel(u, FourCC("Aloc")) > 0 then return end
  if not followers[u] then following[#following + 1] = u end
  followers[u] = { id = GetPlayerId(GetOwningPlayer(u)), hero = hero, spells = spellsOf(u) }
  command(function() autocast(u) end)
end

function command(fn)
  local before = commanding
  commanding = true
  local ok, problem = pcall(fn)
  commanding = before
  if not ok then error(problem, 0) end
end

-- The hero that called it, or else the closest living one of the same player.
function leaderOf(u, f)
  if f.hero and isAlive(f.hero) and IsUnitType(f.hero, UNIT_TYPE_HERO) then return f.hero end
  local best, away
  for _, hero in ipairs(watched) do
    if isAlive(hero) and GetPlayerId(GetOwningPlayer(hero)) == f.id then
      local d = distanceTo(u, { GetUnitX(hero), GetUnitY(hero) })
      if not best or d < away then best, away = hero, d end
    end
  end
  return best
end

-- To its hero, attacking whatever is on the way. Without a living hero it fights where it stands.
function callBack(u, f, order)
  local hero = leaderOf(u, f) or u
  command(function()
    local x, y = GetUnitX(hero), GetUnitY(hero)
    if not IssuePointOrder(u, order or "attack", x, y) then IssuePointOrder(u, "move", x, y) end -- owls cannot attack
  end)
end

function leadFollowers()
  if gameOver then return end
  local living = {}
  for _, u in ipairs(following) do
    local f = followers[u]
    if not isAlive(u) then
      followers[u] = nil
    else
      living[#living + 1] = u
      local hero = leaderOf(u, f)
      local away = hero and distanceTo(u, { GetUnitX(hero), GetUnitY(hero) }) or 0.0
      if away > FOLLOW_FAR then
        callBack(u, f, "move") -- the hero left the fight
      elseif away > FOLLOW_NEAR then
        if #around(u, 700.0) == 0 then callBack(u, f) end
      elseif hero and GetUnitCurrentOrder(u) == 0 and GetUnitCurrentOrder(hero) ~= 0 then
        callBack(u, f)
      end
    end
  end
  following = living
end

-- Every new hero of a person carries a Scroll of Town Portal (Chubes). Computers would not use it, and need the room for items.
function watchHero(u)
  if not IsUnitType(u, UNIT_TYPE_HERO) then return end
  watched[#watched + 1] = u
  if not bots[GetPlayerId(GetOwningPlayer(u))] then UnitAddItemById(u, FourCC("stwp")) end
end

function teachHeroes()
  for _, u in ipairs(watched) do
    growAura(u)
    growLate(u)
    spreadHealth(u)
    keepBuzz(u)
    keepPartners(u)
    keepPunchline(u)
  end
end

-- Heroes from the middle of the map take off after level 50 (Matt): more of their main attribute, on top of the normal growth.
function growLate(u)
  for _, hero in ipairs(ROCKERS) do
    if GetUnitTypeId(u) == FourCC(hero) then
      local main = LEGEND_MAIN[hero]
      local due, got = math.max(0, GetHeroLevel(u) - LEGEND_LATE.after) * LEGEND_LATE[main], lateGrowth[u] or 0
      if due <= got then return end
      if main == "STR" then SetHeroStr(u, GetHeroStr(u, false) + due - got, true)
      elseif main == "AGI" then SetHeroAgi(u, GetHeroAgi(u, false) + due - got, true)
      else SetHeroInt(u, GetHeroInt(u, false) + due - got, true) end
      lateGrowth[u] = due
      return
    end
  end
end

-- The range half of James Bond's aura: research for his player and for the army that fights for that player (Matt).
function shareSights(id, rank)
  for _, p in ipairs({ Player(id), Player(FOE + 1 + id) }) do
    if GetPlayerTechCount(p, FourCC(BOND_RANGE), true) < rank then SetPlayerTechResearched(p, FourCC(BOND_RANGE), rank) end
  end
end

-- An aura nobody learned gains a rank every ten hero levels, the last at level 50 (Matt).
function growAura(u)
  local rank = math.min(AURA_RANKS, 1 + math.floor(GetHeroLevel(u) / 10))
  for _, aura in ipairs(GROWING_AURAS) do
    local now = GetUnitAbilityLevel(u, FourCC(aura))
    if now > 0 and now ~= rank then SetUnitAbilityLevel(u, FourCC(aura), rank) end
    if now > 0 and aura == BOND_AURA then shareSights(GetPlayerId(GetOwningPlayer(u)), rank) end
  end
end

