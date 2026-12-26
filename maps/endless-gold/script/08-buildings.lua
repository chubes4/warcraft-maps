function startBuildings()
  for type, twin in pairs(MENU_SWAPS) do menuSwap[FourCC(type)] = FourCC(twin) end -- the order does not matter
  for _, id in ipairs(WALL_IDS) do isWall[FourCC(id)] = true end
  for _, id in ipairs(GATE_IDS) do
    isWall[FourCC(id)] = true
    local wide = id:sub(3, 3) == "G"
    isGate[FourCC(id)] = { door = "B" .. id:sub(2), angle = wide and 270.0 or 0.0, wide = wide }
  end
  for _, id in ipairs(playing()) do
    local built, upgraded, cast = CreateTrigger(), CreateTrigger(), CreateTrigger()
    TriggerRegisterPlayerUnitEvent(upgraded, Player(id), EVENT_PLAYER_UNIT_UPGRADE_FINISH, nil)
    TriggerAddAction(upgraded, safe(onUpgraded))
    TriggerRegisterPlayerUnitEvent(built, Player(id), EVENT_PLAYER_UNIT_CONSTRUCT_FINISH, nil)
    TriggerAddAction(built, safe(onBuilt))
    TriggerRegisterPlayerUnitEvent(cast, Player(id), EVENT_PLAYER_UNIT_SPELL_EFFECT, nil)
    TriggerAddAction(cast, safe(function()
      onLock()
      onCheese()
      onHolyLight()
      onGeddy()
      onBond()
      onFella()
      onUltimate()
      onWare()
      onRaceSpell()
      swapMenu(id)
    end))
    local armyCast = CreateTrigger() -- titans fight for the army
    TriggerRegisterPlayerUnitEvent(armyCast, Player(FOE + 1 + id), EVENT_PLAYER_UNIT_SPELL_EFFECT, nil)
    TriggerAddAction(armyCast, safe(onRaceSpell))
  end
  for type, price in pairs(FARM_GOLD) do farmGold[FourCC(type)] = price end -- the order does not matter
  testFarmPrice()
  for _, id in ipairs(playing()) do
    local begun, canceled = CreateTrigger(), CreateTrigger()
    TriggerRegisterPlayerUnitEvent(begun, Player(id), EVENT_PLAYER_UNIT_UPGRADE_START, nil)
    TriggerAddAction(begun, safe(function() chargeFarm(id, 1) end))
    TriggerRegisterPlayerUnitEvent(canceled, Player(id), EVENT_PLAYER_UNIT_UPGRADE_CANCEL, nil)
    TriggerAddAction(canceled, safe(function() chargeFarm(id, -1) end))
    local training = CreateTrigger()
    TriggerRegisterPlayerUnitEvent(training, Player(id), EVENT_PLAYER_UNIT_TRAIN_START, nil)
    TriggerAddAction(training, safe(function() limitHeroes(id) end))
    local stopped = CreateTrigger()
    TriggerRegisterPlayerUnitEvent(stopped, Player(id), EVENT_PLAYER_UNIT_TRAIN_CANCEL, nil)
    TriggerAddAction(stopped, safe(function() if trainingHero[id] then trainingHero[id][GetTriggerUnit()] = nil end end))
  end
  every(0.5, moveGates)
  every(2.0, updateRepair)
  for _, id in ipairs(ATTACK_TOWERS) do isTower[FourCC(id)] = true end
  every(2.0, updateTowerRange)
  every(1.0, teachHeroes)
end

-- Every farm level has the same price. The game is said to charge an upgrade the difference between two buildings, which
-- would make these free, but Matt was asked for the full price in v0.45. So a farm of an army player tries it out.
-- If it was free, chargeFarm takes the gold.
function testFarmPrice()
  local p = Player(FOE + SLOTS) -- the army of the last player
  local gold = GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD)
  local farm = CreateUnit(p, FourCC("hhou"), VIEW.left + 256.0, VIEW.bottom + 256.0, 270.0)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, 10000)
  local ordered = IssueImmediateOrderById(farm, FourCC("hF02"))
  after(0.3, function()
    farmsFree = ordered == true and GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) == 10000
    RemoveUnit(farm)
    SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, gold)
  end)
end

function chargeFarm(id, sign)
  local price = farmGold[GetUnitTypeId(GetTriggerUnit())]
  if not farmsFree or not price then return end
  local p = Player(id)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, math.max(0, GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) - sign * price))
end

-- The Defenses menu. A unit has one build list, so the button replaces the worker with a new one that has the other
-- list, on the same spot. Never do this with a form ability (Bear Form): the menu opens, but nothing gets built.
function swapMenu(id)
  local spell, worker = GetSpellAbilityId(), GetTriggerUnit()
  if spell ~= FourCC("A0DW") and spell ~= FourCC("A0DB") then return end
  after(0.0, function() -- once the button's own spell is over
    local type = menuSwap[GetUnitTypeId(worker)]
    if not type or not isAlive(worker) then return end
    local x, y, facing, life = GetUnitX(worker), GetUnitY(worker), GetUnitFacing(worker), GetUnitState(worker, UNIT_STATE_LIFE)
    local p = Player(id)
    local chosen = IsUnitSelected(worker, p)
    RemoveUnit(worker)
    local new = CreateUnit(p, type, x, y, facing)
    SetUnitX(new, x)
    SetUnitY(new, y)
    SetUnitState(new, UNIT_STATE_LIFE, life)
    updateRepair()
    if chosen and GetLocalPlayer() == p then SelectUnit(new, true) end
    if menuOpening[id] then return end -- several workers at once press the key once
    menuOpening[id] = true
    after(0.1, function()
      menuOpening[id] = nil
      if GetLocalPlayer() == p and IsUnitSelected(new, p) then ForceUIKey("B") end -- the Build button
    end)
  end)
end

