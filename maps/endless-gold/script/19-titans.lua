-- A player's titans, bought and waiting for the round or alive, and how many of them are at the highest level.
TITAN_TOP = 100
function countTitans(id)
  local n, top = 0, 0
  for _, order in ipairs(queued[id]) do if order.titan then n = n + 1 end end
  for _, a in ipairs(attackers) do
    if a.titan and a.from == id and isAlive(a.unit) then
      n = n + 1
      if GetHeroLevel(a.unit) >= TITAN_TOP then top = top + 1 end
    end
  end
  return n, top
end

-- One titan at a time, and a second one beside a titan of level 100 (Chubes).
function canBuyTitan(id)
  local n, top = countTitans(id)
  return heroLimit(id) >= 3 and titanRest[id] <= 0 and (n == 0 or (n == 1 and top == 1))
end

-- Every titan costs more than the last (Chubes). The altar shows only the stand-in with the next price, one at a
-- time, so that two in a row cannot have the same price. The last price stays. Without a tier 3 town hall it shows none
-- (Chubes): the stand-ins ask for one in the object data too, but that was not enough in a playtest.
function priceTitans(id)
  titansOpen[id] = canBuyTitan(id)
  for _, titan in ipairs(TITANS) do
    local sales = TITAN_SALES[titan]
    local next = math.min(titansBought[id] + 1, #sales)
    for n, sale in ipairs(sales) do SetPlayerTechMaxAllowed(Player(id), FourCC(sale), titansOpen[id] and n == next and 1 or 0) end
  end
end

-- Every second: a tier 3 town hall was finished or lost, a titan died, or the wait after that is over.
function checkTitans()
  if gameOver then return end
  for _, id in ipairs(standing()) do
    local n, top = countTitans(id)
    local room = n == 0 or (n == 1 and top == 1)
    if n < titanOut[id] then
      titanRest[id] = TITAN_REST
      tell(id, "Your titan has fallen." .. (room and " You can summon another in " .. TITAN_REST // 60 .. " minutes." or ""))
    elseif titanRest[id] > 0 then
      titanRest[id] = titanRest[id] - 1
      if titanRest[id] == 0 and canBuyTitan(id) then tell(id, "You can summon a titan again.") end
    elseif n == 1 and not titansOpen[id] and canBuyTitan(id) then
      tell(id, "Your titan has reached level " .. TITAN_TOP .. ". You can summon a second one.")
    end
    titanOut[id] = n
    if titansOpen[id] ~= canBuyTitan(id) then priceTitans(id) end
  end
end

-- Titans start at the level of the round and gain two levels every round they live through.
function raiseTitan(u, titan, level)
  if GetHeroLevel(u) < level then SetHeroLevel(u, math.min(level, 100), false) end
  learnSpells(u, TITAN_KITS[titan])
  growAura(u)
end

function raiseTitans()
  for _, a in ipairs(attackers) do
    if a.titan and isAlive(a.unit) then
      raiseTitan(a.unit, a.titan, GetHeroLevel(a.unit) + 2)
      a.spells = spellsOf(a.unit)
      autocast(a.unit)
    end
  end
end

function onTrained(id)
  local u = GetTrainedUnit()
  local type = GetUnitTypeId(u)
  local price = armyUnits[type]
  if not price or gameOver then return end
  local more = (price * ARMY_INCOME + 99) // 100 -- rounded up
  floatText(Player(id), GetUnitX(u), GetUnitY(u), "+" .. more .. " income")
  local food = GetUnitFoodUsed(u)
  RemoveUnit(u)
  useFood(id, food)
  income[id] = income[id] + more
  showIncome()
  local titan = titanSold[type]
  if titan then
    titansBought[id] = titansBought[id] + 1
    titanOut[id] = titanOut[id] + 1
  end
  queued[id][#queued[id] + 1] = { type = titan and FourCC(titan) or type, food = food, price = price, titan = titan }
  if titan then priceTitans(id) end
  if not titan and chance(power(id, "eggs")) then
    queued[id][#queued[id] + 1] = { type = type, food = 0, price = price, free = true }
    floatText(Player(id), GetUnitX(u), GetUnitY(u) + 60.0, "Hatched twice!")
  end
  releaseArmy(id)
  if #queued[id] > 0 and not toldToWait[id] then
    toldToWait[id] = true
    tell(id, "Your army waits and marches together when the next round starts. If enemies enter your base, it comes out at once to defend.")
  end
end

