-- Gold for kills

function creepBounty(n)
  return 3 + math.floor(n / 3)
end

-- Army units pay a tenth of their price on top.
function armyBounty(n, price)
  return creepBounty(n) + math.floor(price / 10)
end

BASE_BOUNTY = 5 -- buildings and workers pay a fifth of their price
HERO_BOUNTY = { base = 100, level = 20 }

-- What a player's own hero, worker or building is worth to an enemy (Chubes). Summons and illusions pay nothing.
function ownBounty(u)
  if GetPlayerId(GetOwningPlayer(u)) >= SLOTS or IsUnitIllusion(u) then return nil end
  if IsUnitType(u, UNIT_TYPE_HERO) then return HERO_BOUNTY.base + HERO_BOUNTY.level * GetHeroLevel(u) end
  local price = bountyPrices[GetUnitTypeId(u)]
  return price and math.max(1, price // BASE_BOUNTY)
end

-- Heroes near a kill get extra experience on top of what the game gives them. As in the normal game,
-- it is split between them, and kills by towers give none.
function addExperience(u, killer, id, stands)
  if GetPlayerId(GetOwningPlayer(killer)) ~= id or IsUnitType(killer, UNIT_TYPE_STRUCTURE) then return end
  local xp, heroes, g = 25, {}, CreateGroup() -- the game's own amount per level
  for level = 2, GetUnitLevel(u) do xp = xp + 5 * level + 5 end
  GroupEnumUnitsInRange(g, GetUnitX(u), GetUnitY(u), 1200.0, nil)
  local hero = FirstOfGroup(g)
  while hero do
    if IsUnitType(hero, UNIT_TYPE_HERO) and GetOwningPlayer(hero) == Player(id) and isAlive(hero) then heroes[#heroes + 1] = hero end
    GroupRemoveUnit(g, hero)
    hero = FirstOfGroup(g)
  end
  DestroyGroup(g)
  local summoned = GetPlayerId(GetOwningPlayer(u)) > FOE
  local extra = stands * (1 + (summoned and SUMMON_XP or CREEP_XP)) - 1 -- the game gives the 1 itself
  for _, h in ipairs(heroes) do
    AddHeroXP(h, math.floor(xp * extra / #heroes + 0.5), true)
  end
end

function onKill()
  local u, killer = GetTriggerUnit(), GetKillingUnit()
  if u == fountain then return takeFountain(killer) end
  countHero(u, killer)
  racialDeath(u, killer)
  freeFood(u)
  local gold, stands = bounty[u], packed[u] or 1
  bounty[u], packed[u], merged[u] = nil, nil, nil
  local own = not gold and killer and ownBounty(u)
  gold = gold or own
  if not gold or not killer or gameOver then return end
  local id = GetPlayerId(GetOwningPlayer(killer))
  if id > FOE then id = id - FOE - 1 end -- kills by an army pay its owner
  if id >= SLOTS or not IsUnitEnemy(u, Player(id)) then return end
  if not own then addExperience(u, killer, id, stands) end
  local p = Player(id)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) + gold)
  floatText(p, GetUnitX(u), GetUnitY(u), "+" .. gold)
end

function startBounty()
  bountyPrices = {}
  for type, price in pairs(BOUNTY_PRICES) do bountyPrices[FourCC(type)] = price end -- the order does not matter
  local died = CreateTrigger()
  for id = 0, FOE + SLOTS do TriggerRegisterPlayerUnitEvent(died, Player(id), EVENT_PLAYER_UNIT_DEATH, nil) end
  TriggerRegisterPlayerUnitEvent(died, Player(PLAYER_NEUTRAL_AGGRESSIVE), EVENT_PLAYER_UNIT_DEATH, nil) -- the fountain
  TriggerAddAction(died, safe(onKill))
end

