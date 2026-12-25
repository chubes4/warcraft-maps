-- Hero spells of the Quilboar and the races after them. race-spells.js explains the steps and holds the numbers.
DASH_STEPS = 10 -- of 0.04 seconds
HERD_STEPS = 12 -- of 0.08 seconds
PULL_STEP = 30.0 -- every quarter second
VICTIMS = 40 -- enemies that one step hits at most, so that big fights stay smooth
bent = {} -- units that a spell made faster or slower
raceSpell = {} -- by ability number, filled at the first cast

-- Changes a unit's speed for a while. The last spell counts.
function bend(u, factor, seconds)
  local mine = {}
  bent[u] = mine
  SetUnitMoveSpeed(u, ownSpeed(u) * factor)
  after(seconds, function()
    if bent[u] ~= mine then return end
    bent[u] = nil
    if isAlive(u) then SetUnitMoveSpeed(u, ownSpeed(u)) end
  end)
end

function harm(c, foe, amount)
  spellDamage(c.u, foe, amount)
  if not isAlive(foe) then return end
  if c.spell.bleed then wound(c.u, foe, c.spell.bleed * amount) end
  if c.spell.slow then bend(foe, 1 - c.spell.slow, c.spell.slowFor or c.spell.seconds) end
  if c.spell.stun then stun(foe, c.spell) end
  if c.spell.push then shove(foe, GetUnitX(c.u), GetUnitY(c.u), c.spell.push * (common(foe) and 1 or 0.5)) end
end

function harmAll(c, x, y, area, hit)
  local count = 0
  for _, foe in ipairs(foesAround(c.p, x, y, area)) do
    if count < VICTIMS and not (hit and hit[foe]) then
      count = count + 1
      if hit then hit[foe] = true end
      harm(c, foe, c.damage)
    end
  end
end

function show(c, x, y)
  boom(c.spell.fx, x, y, 1.5)
  local n = c.spell.ring or 0
  for i = 1, n do
    local angle = i / n * 2 * math.pi
    boom(c.spell.fx, x + math.cos(angle) * c.area * 0.65, y + math.sin(angle) * c.area * 0.65, 1.2)
  end
end

-- The hero's side: heroes and units of the player, the army, and allies.
function friendsAround(p, x, y, range)
  local found, g = {}, CreateGroup()
  GroupEnumUnitsInRange(g, x, y, range, nil)
  local u = FirstOfGroup(g)
  while u do
    if #found < VICTIMS and isAlive(u) and not IsUnitEnemy(u, p) and not IsUnitType(u, UNIT_TYPE_STRUCTURE) then found[#found + 1] = u end
    GroupRemoveUnit(g, u)
    u = FirstOfGroup(g)
  end
  DestroyGroup(g)
  return found
end

STEP = {}

function STEP.hit(c)
  show(c, c.x, c.y)
  harmAll(c, c.x, c.y, c.area)
end

function STEP.zone(c)
  for wave = 1, c.spell.waves do
    after(wave * c.spell.each, function()
      if c.spell.follow then
        if not isAlive(c.u) then return end
        c.x, c.y = GetUnitX(c.u), GetUnitY(c.u)
      end
      if wave % 2 == 1 or c.spell.each >= 1 then show(c, c.x, c.y) end
      harmAll(c, c.x, c.y, c.area)
    end)
  end
end

function STEP.volley(c)
  for wave = 1, c.spell.waves do
    after(wave * c.spell.each, function()
      if not isAlive(c.u) then return end
      local foes = foesAround(c.p, GetUnitX(c.u), GetUnitY(c.u), c.area)
      if #foes == 0 then return end
      local foe = foes[GetRandomInt(1, #foes)]
      boom(c.spell.fx, GetUnitX(foe), GetUnitY(foe), 1.8)
      harm(c, foe, c.damage)
    end)
  end
end

function STEP.chain(c)
  local foe, amount, hit = c.target, c.damage, {}
  local function jump(left)
    if not foe or gameOver then return end
    hit[foe] = true
    local x, y = GetUnitX(foe), GetUnitY(foe)
    boom(c.spell.fx, x, y, 1.5)
    harm(c, foe, amount)
    if left == 0 then return end
    after(0.2, function()
      foe = nil
      local best = nil
      for _, other in ipairs(foesAround(c.p, x, y, c.area)) do
        local dx, dy = GetUnitX(other) - x, GetUnitY(other) - y
        if not hit[other] and (not best or dx * dx + dy * dy < best) then foe, best = other, dx * dx + dy * dy end
      end
      amount = amount * c.spell.keep
      jump(left - 1)
    end)
  end
  jump(c.spell.jumps)
end

function STEP.dash(c)
  local fromX, fromY, hit = GetUnitX(c.u), GetUnitY(c.u), {}
  after(0.05, function() -- the spell has to be over first
    if not isAlive(c.u) then return end
    BlzPauseUnitEx(c.u, true)
    for step = 1, DASH_STEPS do
      after(step * 0.04, function()
        local part = step / DASH_STEPS
        local x, y = fromX + (c.x - fromX) * part, fromY + (c.y - fromY) * part
        if isAlive(c.u) then
          if step < DASH_STEPS then
            SetUnitX(c.u, x)
            SetUnitY(c.u, y)
          else
            SetUnitPosition(c.u, x, y) -- finds room when somebody stands there
          end
          if step % 3 == 1 then boom(c.spell.fx, x, y, 1.0) end
          harmAll(c, x, y, c.area, hit)
        end
        if step == DASH_STEPS then BlzPauseUnitEx(c.u, false) end
      end)
    end
  end)
end

function STEP.herd(c)
  local fromX, fromY = GetUnitX(c.u), GetUnitY(c.u)
  local angle, hit = math.atan(c.y - fromY, c.x - fromX), {}
  if c.x == fromX and c.y == fromY then angle = math.rad(GetUnitFacing(c.u)) end
  for step = 1, HERD_STEPS do
    after(step * 0.08, function()
      if gameOver then return end
      local far = c.spell.range * step / HERD_STEPS
      local x, y = fromX + math.cos(angle) * far, fromY + math.sin(angle) * far
      for side = -1, 1 do
        boom(c.spell.fx, x - math.sin(angle) * side * c.area * 0.7, y + math.cos(angle) * side * c.area * 0.7, 1.3)
      end
      harmAll(c, x, y, c.area, hit)
    end)
  end
end

function STEP.pull(c)
  for tick = 1, c.spell.seconds * 4 // 1 do
    after(tick * 0.25, function()
      if gameOver then return end
      for i, foe in ipairs(foesAround(c.p, c.x, c.y, c.area)) do
        if i > VICTIMS then break end
        local dx, dy = c.x - GetUnitX(foe), c.y - GetUnitY(foe)
        local far = math.sqrt(dx * dx + dy * dy)
        if common(foe) and far > 100.0 then
          SetUnitX(foe, GetUnitX(foe) + dx / far * PULL_STEP)
          SetUnitY(foe, GetUnitY(foe) + dy / far * PULL_STEP)
        end
      end
    end)
  end
end

function STEP.heal(c)
  show(c, c.x, c.y)
  for _, friend in ipairs(friendsAround(c.p, c.x, c.y, c.area)) do heal(friend, c.heal) end
end

function STEP.mend(c)
  for second = 1, c.spell.seconds do
    after(second * 1.0, function()
      if not isAlive(c.u) then return end
      heal(c.u, c.heal / c.spell.seconds)
      flash(c.spell.fx, c.u)
    end)
  end
end

function STEP.rally(c)
  boom(c.spell.fx, GetUnitX(c.u), GetUnitY(c.u), 1.5)
  for _, friend in ipairs(c.spell.army and friendsAround(c.p, GetUnitX(c.u), GetUnitY(c.u), c.area) or { c.u }) do
    local mine = { more = c.more / 100.0 }
    coldOne[friend] = mine
    bend(friend, 1 + c.spell.haste, c.spell.seconds)
    after(c.spell.seconds, function() if coldOne[friend] == mine then coldOne[friend] = nil end end)
  end
end

function STEP.quicken(c)
  boom(c.spell.fx, c.x, c.y, 1.5)
  local friends = { c.u }
  if c.spell.army then for _, friend in ipairs(friendsAround(c.p, c.x, c.y, c.area)) do if friend ~= c.u then friends[#friends + 1] = friend end end end
  for _, friend in ipairs(friends) do hasten(friend, "spell", c.quick / 100.0, c.spell.seconds) end
end

function STEP.step(c)
  after(0.05, function() -- the spell has to be over first
    if not isAlive(c.u) or not c.target or not isAlive(c.target) then return end
    local angle = math.rad(GetUnitFacing(c.target))
    boom(c.spell.fx, GetUnitX(c.u), GetUnitY(c.u), 1.0)
    SetUnitPosition(c.u, GetUnitX(c.target) - math.cos(angle) * 90.0, GetUnitY(c.target) - math.sin(angle) * 90.0)
    boom(c.spell.fx, GetUnitX(c.u), GetUnitY(c.u), 1.0)
    harm(c, c.target, c.damage)
    if isAlive(c.target) then IssueTargetOrder(c.u, "attack", c.target) end
  end)
end

function STEP.snipe(c)
  if not c.target then return end
  local dx, dy = c.x - GetUnitX(c.u), c.y - GetUnitY(c.u)
  boom(c.spell.fx, c.x, c.y, 2.5)
  harm(c, c.target, c.damage * (1 + math.min(1.0, math.sqrt(dx * dx + dy * dy) / c.spell.range)))
end

function STEP.away(c)
  local near, best = nil, nil
  for _, foe in ipairs(foesAround(c.p, c.x, c.y, 600.0)) do
    local dx, dy = GetUnitX(foe) - c.x, GetUnitY(foe) - c.y
    if not best or dx * dx + dy * dy < best then near, best = foe, dx * dx + dy * dy end
  end
  local angle = math.rad(GetUnitFacing(c.u)) -- with nobody near she leaps backwards
  local x, y = c.x + math.cos(angle) * 100.0, c.y + math.sin(angle) * 100.0
  if near then x, y = GetUnitX(near), GetUnitY(near) end
  after(0.05, function() if isAlive(c.u) then shove(c.u, x, y, c.spell.away) end end) -- the spell has to be over first
end

function onRaceSpell()
  if not next(raceSpell) then for _, spell in ipairs(RACE_SPELLS) do raceSpell[FourCC(spell.id)] = spell end end
  local id, u = GetSpellAbilityId(), GetTriggerUnit()
  local spell = raceSpell[id]
  if not spell then return end
  local n = math.max(1, GetUnitAbilityLevel(u, id))
  local target, x, y = GetSpellTargetUnit(), GetSpellTargetX(), GetSpellTargetY()
  if target then
    x, y = GetUnitX(target), GetUnitY(target)
  elseif spell.range == 0 then
    x, y = GetUnitX(u), GetUnitY(u)
  end
  local c = { u = u, p = GetOwningPlayer(u), spell = spell, target = target, x = x, y = y, area = spell.area[n], damage = spell.damage[n],
    heal = spell.heal and spell.heal[n], more = spell.more and spell.more[n], quick = spell.quick and spell.quick[n] }
  for _, step in ipairs(spell.does) do STEP[step](c) end
end
