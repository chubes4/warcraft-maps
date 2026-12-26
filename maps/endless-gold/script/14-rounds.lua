-- A player's or army's unit inside the king's base, buildings not counted.
function fortInvader()
  if not king or not isAlive(king) then return end
  local g, found = CreateGroup(), nil
  GroupEnumUnitsInRange(g, KING_SPOT[1], KING_SPOT[2], FORT_REACH * 1.5, nil)
  local u = FirstOfGroup(g)
  while u do
    if not found and isAlive(u) and IsUnitEnemy(u, Player(FOE)) and not IsUnitType(u, UNIT_TYPE_STRUCTURE)
      and math.abs(GetUnitX(u) - KING_SPOT[1]) <= FORT_REACH and math.abs(GetUnitY(u) - KING_SPOT[2]) <= FORT_REACH then found = u end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

-- Creeps come out of the enemy base, at the start of the road to this entrance. With enemies inside (slots.enemy), they
-- appear in front of the king and fight those before they march, as the players' armies do (Chubes).
function sendCreep(id, kind, slots, health, damage)
  local road, n = takeTurn(nextRoad, id, creepRoads(id)), math.max(1, wave)
  slots[road[1][1]] = (slots[road[1][1]] or 0) + 1
  local x, y = spread(road[1], slots[road[1][1]])
  if slots.enemy then
    slots.inside = (slots.inside or 0) + 1
    x, y = spread({ KING_SPOT[1], KING_SPOT[2] - 336.0 }, slots.inside)
    road = { { GetUnitX(slots.enemy), GetUnitY(slots.enemy) }, table.unpack(road) }
  end
  local u = CreateUnit(Player(FOE), FourCC(kind), x, y, 270.0)
  strengthen(u, waveHealth(n) * wavePack(n) * health * compound(FURY_CREEPS, fury), waveDamage(n) * wavePack(n) * damage * compound(FURY_CREEPS, fury))
  bounty[u] = math.floor(creepBounty(n) * wavePack(n))
  packed[u] = wavePack(n)
  addAttacker(u, id, road)
end

-- A round sends the armies out and raises income. Creeps come only in co-op (Chubes).
function spawnWave()
  if gameOver then return end
  wave = wave + 1
  command(pushAttackers)
  local slots, marching = { enemy = fortInvader() }, {}
  local most = math.min(100, MAX_WAVE_UNITS // math.max(1, #standing()))
  for _, a in ipairs(attackers) do
    if not a.from then marching[a.target] = (marching[a.target] or 0) + 1 end
  end
  releaseArmies(true)
  for _, id in ipairs(standing()) do
    for _, kind in ipairs(byType(wave)) do
      if mode ~= "co-op" or (marching[id] or 0) >= most then break end
      marching[id] = (marching[id] or 0) + 1
      sendCreep(id, kind, slots, 1.0, 1.0)
    end
    income[id] = income[id] + WAVE_INCOME
  end
  if king then growFort() end
  if mode ~= "co-op" then return say("Round " .. wave .. ": the armies march!") end
  say("Round " .. wave .. " is attacking!")
  local coming = waveKind(wave + 1)
  if coming == "air" then
    say("|cffffcc00Next round: flyers.|r Walls will not stop them. Build Arrow or Anti-Air Towers.")
  elseif coming == "fortified" then
    say("|cffffcc00Next round: fortified armor.|r Bring siege or chaos damage.")
  end
end

-- Both modes. Round 1 comes after three and a half minutes, then one every minute, together with the income.
function startRounds()
  local timer = CreateTimer()
  roundDialog = CreateTimerDialog(timer)
  showIncome()
  TimerDialogDisplay(roundDialog, true)
  local function tick()
    spawnWave()
    showIncome()
    if wave == 1 then TimerStart(timer, WAVE_EVERY, true, safe(tick)) end
  end
  TimerStart(timer, FIRST_WAVE, false, safe(tick))
end

function startCoop()
  createKing()
  every(3.0, recallGuards)
  every(1.0, watchFort)
  say("Hold out against endless rounds. The units you train march on the enemy king by themselves. Kill him to win. Hire the Grateful Dead at the Kush Palace north of the arena in the middle, and buy legendary items in the same ring. Destroy the fountain in the middle and it heals your side. He grows stronger every round, and every time you break a part of his base.")
end

