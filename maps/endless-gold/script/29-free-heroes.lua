-- Heroes who fight on their own (Chubes). A switch at every town hall hands a player's heroes to the army, or takes them back.
-- They stay the player's units, so the altar revives them and their kills count as always. Like trained units they wait in the
-- base for the next round, and the player can still give them orders and items there. Out of the base they are on their own.
handsOff = {} -- players whose heroes fight on their own
drafted = {} -- hero: its entry in attackers. Only looked up, never looped over

function startFreeHeroes()
  handsOff, drafted = {}, {}
  for _, id in ipairs(playing()) do showHeroSwitch(id) end
  every(1.0, function() for _, id in ipairs(standing()) do leadFreeHeroes(id) end end)
end

-- Both spells share a button. A player only has the one that changes something.
function showHeroSwitch(id)
  SetPlayerAbilityAvailable(Player(id), FourCC("A0HO"), not handsOff[id])
  SetPlayerAbilityAvailable(Player(id), FourCC("A0HC"), handsOff[id] == true)
end

function onHeroSwitch()
  local spell = GetSpellAbilityId()
  if spell ~= FourCC("A0HO") and spell ~= FourCC("A0HC") then return end
  local id = GetPlayerId(GetOwningPlayer(GetTriggerUnit()))
  after(0.0, function() switchHeroes(id, spell == FourCC("A0HO")) end) -- the hall is not done with the spell during this event
end

function switchHeroes(id, free)
  if gameOver or free == (handsOff[id] == true) then return end
  handsOff[id] = free
  showHeroSwitch(id)
  if free then
    tell(id, "Your heroes now fight on their own. Those in your base march with the next round.")
    return leadFreeHeroes(id)
  end
  for _, u in ipairs(heroesOf(id)) do
    if drafted[u] then
      discharge(u)
      if isAlive(u) then IssueImmediateOrder(u, "stop") end
    end
  end
  tell(id, "You control your heroes again.")
end

function heroesOf(id)
  local own = {}
  for _, u in ipairs(watched) do
    if GetUnitTypeId(u) ~= 0 and GetPlayerId(GetOwningPlayer(u)) == id then own[#own + 1] = u end
  end
  return own
end

-- What a hero can learn. Nothing while it has another form.
function kitOf(u)
  for type, kit in pairs(HERO_KITS) do -- finds one, so the order does not matter
    if FourCC(type) == GetUnitTypeId(u) then return kit end
  end
end

-- The spells a hero has that the script can cast.
function castsOf(u)
  local known = {}
  for _, spell in ipairs(HERO_CASTS) do if GetUnitAbilityLevel(u, FourCC(spell.id)) > 0 then known[#known + 1] = spell end end
  return known
end

function draft(u, id, target, road)
  command(function() addAttacker(u, target, road, id) end)
  local a = attackers[#attackers]
  a.hero, a.risen = true, true -- on top of the army's limit
  a.spells = castsOf(u)
  drafted[u] = a
end

function discharge(u)
  for i, a in ipairs(attackers) do
    if a == drafted[u] then
      table.remove(attackers, i)
      break
    end
  end
  drafted[u] = nil
end

-- With each round, those who wait in the base start on the square outside, together with the army.
function sendHeroes(id)
  if not handsOff[id] or bots[id] or invader(id) then return end -- leadFreeHeroes sends them at the invader
  local target = mode == "co-op" and "king" or nextFoe(id) and "center"
  if not target then return end
  for _, u in ipairs(heroesOf(id)) do
    if isAlive(u) and not drafted[u] then
      local road = armyRoad(id, target)
      SetUnitPosition(u, road[1][1], road[1][2])
      draft(u, id, target, road)
    end
  end
end

-- Every second. A fallen hero leaves the army, and waits in the base again once the altar has revived him.
function leadFreeHeroes(id)
  if gameOver or not handsOff[id] or bots[id] then return end
  for _, u in ipairs(heroesOf(id)) do
    local a = drafted[u]
    if not isAlive(u) then
      if a then discharge(u) end
    elseif a then
      local kit = GetHeroSkillPoints(u) > 0 and kitOf(u)
      if kit then
        learnSpells(u, kit)
        a.spells = castsOf(u)
      end
    elseif inBase(site[id], GetUnitX(u), GetUnitY(u)) then
      local enemy, target = invader(id), mode == "co-op" and "king" or nextFoe(id) and "center"
      if enemy and target then
        local road = armyRoad(id, target)
        table.insert(road, 1, { GetUnitX(enemy), GetUnitY(enemy) })
        draft(u, id, target, road)
      end
    else
      local target, road = goalFrom(u, id)
      if target then draft(u, id, target, road) end
    end
  end
end

-- An order from the player to a hero in the army is replaced at once.
function keepMarching(u)
  local a = drafted[u]
  if commanding or not a or a.correcting then return end
  a.correcting = true
  after(0.0, function() -- the player's order only starts after this event
    a.correcting = nil
    if drafted[u] == a and isAlive(u) then command(function() march(a) end) end
  end)
end
