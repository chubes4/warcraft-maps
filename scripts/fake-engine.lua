-- A tiny stand-in for Warcraft III: timers with a clock, units, dialogs and results.
-- Every real function name is stubbed with its real argument count (scripts/wc3-api.json).
G = _G
HUMANS = 2
impl = {}
NIL_OK = { EnumDestructablesInRect = true, GroupEnumUnitsInRange = true, GroupEnumUnitsOfPlayer = true, TriggerRegisterPlayerUnitEvent = true, TimerStart = true }
STRUCTURES = { oBh1 = true, oNh1 = true, oMh1 = true, oDh1 = true, oPh1 = true, oQh1 = true, oSh1 = true, oYh1 = true, oZh1 = true, htow = true, ogre = true, etol = true, unpl = true, uzg1 = true, unp2 = true, ngol = true, }
for r in ("HOEUBNMDP"):gmatch(".") do for s in ("HVSGT"):gmatch(".") do STRUCTURES["h" .. r .. s .. "1"] = true end end
TREE_TYPES = { LTlt = true, ATtr = true, CTtr = true, FTtw = true, WTst = true, BTtw = true, ZTtw = true, ITtw = true }
FLYERS = { ugar = true, nbdr = true, ufro = true }

function reset()
  now, timers, units, trees, results, printed = 0, {}, {}, {}, {}, {}
  states, alliance, dialogs, leavers, gone, calls = {}, {}, {}, {}, {}, {}
  techMax, trainers = {}, {}
  deathTriggers, anyDeath, dying = {}, {}, nil
end
reset()

print = function(s) printed[#printed + 1] = s end
function FourCC(s) assert(#s == 4, "bad id " .. s); return s end

-- The scripts call these millions of times in a long match, so the usual counts are written out.
function api(name, count)
  local nilOk = NIL_OK[name]
  local function complain(...)
    local n = select("#", ...)
    if n ~= count then error(name .. " takes " .. count .. " arguments, got " .. n, 3) end
    for i = 1, n do if (select(i, ...)) == nil then error(name .. " argument " .. i .. " is nil", 3) end end
  end
  G[name] = function(...)
    local a, b, c, d = ...
    if select("#", ...) ~= count or not nilOk and (count > 4 or count > 0 and a == nil or count > 1 and b == nil or count > 2 and c == nil or count > 3 and d == nil) then complain(...) end
    calls[name] = (calls[name] or 0) + 1
    local run = impl[name]
    if run then return run(...) end
    return 0
  end
end

players = {}
for i = 0, 27 do players[i] = { id = i } end
function impl.Player(i) return players[i] end
function impl.GetPlayerName(p) return "Player " .. p.id + 1 end
function impl.GetPlayerSlotState(p)
  if gone[p.id] then return PLAYER_SLOT_STATE_LEFT end
  return (p.id < HUMANS or SEATED[p.id] or p.id == (rawget(G, "FOE") or 2) and not rawget(G, "SLOTS")) and PLAYER_SLOT_STATE_PLAYING or PLAYER_SLOT_STATE_EMPTY
end
SEATED = {} -- computer players from the lobby: true, or their difficulty there
function impl.GetAIDifficulty(p) return SEATED[p.id] ~= true and SEATED[p.id] or AI_DIFFICULTY_NORMAL end
function impl.GetPlayerController(p) return (SEATED[p.id] or p.id == (rawget(G, "FOE") or 2) and not rawget(G, "SLOTS")) and MAP_CONTROL_COMPUTER or MAP_CONTROL_USER end
function impl.SetPlayerState(p, s, v) states[p.id .. s] = v end
function impl.GetPlayerState(p, s) return states[p.id .. s] or 0 end
function impl.SetPlayerTechMaxAllowed(p, t, n) techMax[p.id .. t] = n end
function state(id, s) return states[id .. s] end
function impl.SetPlayerAllianceStateBJ(a, b, s) alliance[a.id .. "-" .. b.id] = s end
function impl.GetPlayerStructureCount(p)
  local n = 0
  for _, u in ipairs(units) do if u.owner == p and u.life > 0 and STRUCTURES[u.type] then n = n + 1 end end
  return n
end

function impl.CreateUnit(p, t, x, y)
  local hp = t == "U00K" and 12000 or 100
  local u = { owner = p, type = t, x = x, y = y, life = hp, maxLife = hp, damage = { [0] = 10, [1] = 0 }, order = 0 }
  units[#units + 1] = u
  return u
end
function impl.GetUnitState(u, s) if s == UNIT_STATE_MANA then return u.mana or 0 end if s == UNIT_STATE_MAX_MANA then return 200 end return s == UNIT_STATE_MAX_LIFE and u.maxLife or u.life end
function impl.GetWidgetLife(u) return u.life end
function impl.SetUnitState(u, s, v) if s == UNIT_STATE_LIFE then u.life = v elseif s == UNIT_STATE_MANA then u.mana = v end end
function impl.BlzGetUnitMaxHP(u) return u.maxLife end
function impl.BlzSetUnitMaxHP(u, v) assert(math.type(v) == "integer", "HP must be an integer"); u.maxLife = v end
function impl.BlzGetUnitBaseDamage(u, i) return u.damage[i] end
function impl.BlzSetUnitBaseDamage(u, v, i) assert(math.type(v) == "integer", "damage must be an integer"); u.damage[i] = v end
blocked = false -- tests set it to a function(x, y, kind)
function impl.IsTerrainPathable(x, y, kind) return blocked and blocked(x, y, kind) or false end
function impl.BlzGetUnitAttackCooldown(u, i) return u.cooldown or 1.5 end
function impl.BlzSetUnitAttackCooldown(u, v, i) assert(v > 0, "cooldown"); u.cooldown = v end
function impl.BlzGetUnitDiceNumber() return 1 end
function impl.GetUnitName(u) return u.name or u.type end
function impl.BlzSetUnitName(u, name) u.name = name end
function impl.BlzGetUnitDiceSides(u, i) return i == 0 and 3 or 0 end
function impl.GetUnitTypeId(u) return u.type end
function impl.SetUnitOwner(u, p) u.owner = p end
function impl.KillUnit(u) kill(u) end
function impl.SetUnitPosition(u, x, y) u.x, u.y = x, y end
function impl.TriggerRegisterPlayerUnitEvent(t, p, e) trainers[p.id .. e] = t end
function impl.GetResearched() return researched end
function impl.SetPlayerTechResearched(p, tech, n) techCount[p.id .. tech] = n end
function research(id, tech, n) techCount[id .. tech] = n; researched = tech; run(trainers[id .. EVENT_PLAYER_UNIT_RESEARCH_FINISH]) end
function impl.GetTrainedUnit() return trained end
function train(id, type) trained = CreateUnit(Player(id), type, 0.0, 0.0, 0.0); run(trainers[id .. EVENT_PLAYER_UNIT_TRAIN_FINISH]); return trained end
function impl.GetConstructedStructure() return trained end
function impl.GetConstructingStructure() return trained end
function build(id, type, x, y) trained = CreateUnit(Player(id), type, x, y, 270.0); run(trainers[id .. EVENT_PLAYER_UNIT_CONSTRUCT_FINISH]); return trained end
function upgrade(u) u.color = nil; dying = u; run(trainers[u.owner.id .. EVENT_PLAYER_UNIT_UPGRADE_FINISH]) end
function impl.GetSpellAbilityId() return spell end
function impl.GetSpellTargetUnit() return spellTarget or nil end
function impl.GetUnitFoodUsed(u) return 2 end
keys = {}
function impl.BlzPauseUnitEx(u, on) u.paused = (u.paused or 0) + (on and 1 or -1); assert(u.paused >= 0, "unpaused too often") end
function impl.BlzEndUnitAbilityCooldown(u, id) u.ready = id end
function impl.SetUnitX(u, x) u.x = x end
function impl.SetUnitY(u, y) u.y = y end
function impl.UnitAddAbility() return true end
selected = {}
function impl.IsUnitSelected(u, p) return selected[u] == true end
function impl.SelectUnit(u, on) selected[u] = on or nil end
function impl.ForceUIKey(key) keys[#keys + 1] = key end
function impl.GetSpellTargetX() return spellTarget and spellTarget.x or 0.0 end
function impl.GetSpellTargetY() return spellTarget and spellTarget.y or 0.0 end
function cast(u, id, target) spell, spellTarget = id, target or false; dying = u; run(trainers[u.owner.id .. EVENT_PLAYER_UNIT_SPELL_EFFECT]) end
function impl.GetPlayerId(p) return p.id end
function impl.IsUnitEnemy(u, p) return u.owner ~= p and alliance[u.owner.id .. "-" .. p.id] == bj_ALLIANCE_UNALLIED end
function impl.IsUnitAlly(u, p) local s = alliance[u.owner.id .. "-" .. p.id]; return u.owner == p or (s ~= nil and s ~= bj_ALLIANCE_UNALLIED) end
function impl.IssueTargetOrder(u, order, t) u.order, u.victim, u.spell = 1, t, order; return true end
function impl.SetUnitVertexColor(u, r, g, b, a) u.color = { r, g, b, a } end
function impl.ModifyGateBJ(op, d) d.open = op == bj_GATEOPERATION_OPEN end
blockedCells = {}
function impl.SetTerrainPathable(x, y, t, open) if t ~= PATHING_TYPE_WALKABILITY then return end blockedCells[math.floor(x) .. "," .. math.floor(y)] = not open or nil end
function blockedCount() local n = 0; for _ in pairs(blockedCells) do n = n + 1 end return n end
function impl.GetObjectName(id) return id end
function impl.RemoveDestructable(d) d.removed = true end
function impl.GetUnitX(u) return u.x end
function impl.GetUnitY(u) return u.y end
function impl.GetOwningPlayer(u) return u.owner end
function impl.GetTriggerUnit() return dying end
function impl.GetUnitCurrentOrder(u) return u.order end
function impl.IssuePointOrder(u, order, x, y) assert(u.life > 0, "ordered a dead unit"); u.order = 1; u.sent = { order, x, y }
  local t = trainers[u.owner.id .. EVENT_PLAYER_UNIT_ISSUED_POINT_ORDER]
  if t then local before = dying; dying = u; run(t); dying = before end
  return true end
function impl.GetUnitLevel(u) return u.level or 1 end
function impl.GetHeroXP(u) return u.xp or 0 end
function impl.AddHeroXP(u, xp) u.xp = (u.xp or 0) + xp end
HEROES = { Obla = true, Ofar = true, U00K = true, O0TN = true, O0NS = true, O0JG = true, O0NP = true, O0PL = true, O0BB = true, O0PP = true, O0TR = true, O0BK = true, O0MH = true, O0TC = true, O0KG = true, O0DJ = true, O0BM = true, O0VW = true, O0AL = true, O0JC = true, O0GL = true, O007 = true, O0BF = true, O0LX = true, O0JB = true, O0KK = true, O0CY = true, O0SR = true, O0SS = true, Ntin = true, Nfir = true }
function impl.GetHeroAgi(u, bonus) return u.agility or 0 end
function impl.SetHeroAgi(u, v, permanent) assert(math.type(v) == "integer", "agility must be an integer"); u.agility = v end
function impl.GetHeroLevel(u) return u.level or 1 end
function impl.SetHeroLevel(u, n) u.points = (u.points or 1) + n - (u.level or 1); u.level = n end
function impl.BlzGetUnitArmor(u) return u.armor or 0 end
function impl.BlzSetUnitArmor(u, n) u.armor = n end
function impl.GetHeroStr(u) return u.strength or 20 + 3 * ((u.level or 1) - 1) end
function impl.SetHeroStr(u, v, permanent) assert(math.type(v) == "integer", "strength must be an integer"); u.strength = v end
function impl.GetHeroInt(u) return u.intellect or 0 end
function impl.SetHeroInt(u, v, permanent) assert(math.type(v) == "integer", "intelligence must be an integer"); u.intellect = v end
function impl.GetHeroSkillPoints(u) return u.points or 1 end
function impl.SelectHeroSkill(u, s) u.skills = u.skills or {}; u.skills[s] = (u.skills[s] or 0) + 1; u.points = (u.points or 1) - 1 end
function impl.GetTrainedUnitType() return trainedType end
function impl.IssueImmediateOrderById(u, id) u.lastOrder = id; return true end
function startTraining(id, type) trainedType = type; techCount[id .. type] = (techCount[id .. type] or 0) + 1
  dying = CreateUnit(Player(id), "halt", 0.0, 0.0, 0.0); run(trainers[id .. EVENT_PLAYER_UNIT_TRAIN_START]); return dying end
function impl.GetSoldUnit() return sold end
function impl.GetSoldItem() return soldItem end
function impl.GetItemTypeId(i) return i end
function impl.GetBuyingUnit() return buyer end
function buyItem(u, item) soldItem, buyer = item, u; run(trainers[PLAYER_NEUTRAL_PASSIVE .. EVENT_PLAYER_UNIT_SELL_ITEM]) end
function buyHero(id, type) techCount[id .. type] = (techCount[id .. type] or 0) + 1
  sold = CreateUnit(Player(id), type, 0.0, 0.0, 0.0); run(trainers[PLAYER_NEUTRAL_PASSIVE .. EVENT_PLAYER_UNIT_SELL]); return sold end
function impl.GetSummonedUnit() return summoned end
summoner = false
function impl.GetSummoningUnit() return summoner or nil end
function summon(id, type, by) summoner = by or false; summoned = CreateUnit(Player(id), type, 0.0, 0.0, 0.0); run(trainers[id .. EVENT_PLAYER_UNIT_SUMMON]); return summoned end
function impl.IsUnitType(u, t) if t == UNIT_TYPE_HERO then return HEROES[u.type] or false end if t == UNIT_TYPE_FLYING then return FLYERS[u.type] or false end if t == UNIT_TYPE_RANGED_ATTACKER then return u.ranged or false end if t == UNIT_TYPE_UNDEAD then return u.undead or false end return t == UNIT_TYPE_STRUCTURE and STRUCTURES[u.type] or false end
function impl.SetResourceAmount(u, v) u.resource = v end

function impl.CreateDestructable(t, x, y) local d = { type = t, life = 50, x = x, y = y }
  if TREE_TYPES[t] then trees[#trees + 1] = d end
  return d end
function impl.GetTriggerDestructable() return dying end
function impl.SetDestructableMaxLife(d, v) d.maxLife = v end
function impl.SetDestructableLife(d, v) d.life = v end
function impl.DestructableRestoreLife(d, v) d.life = v end

techCount = {}
function impl.GetPlayerTechCount(p, tech) return techCount[p.id .. tech] or 0 end
REPAIR_OF = { hpea = "Ahrp", oP00 = "Arep", opeo = "Arep", oB00 = "Arep", oN00 = "Arep", oM00 = "Arep", oD00 = "Arep", ewsp = "Aren", uaco = "Arst" }
function impl.GetUnitAbilityLevel(u, a) if u.skills then return u.skills[a] or 0 end return REPAIR_OF[u.type] == a and (u.levels and u.levels[a] or 1) or 0 end
function impl.SetUnitAbilityLevel(u, a, n) if u.skills then u.skills[a] = n end u.levels = u.levels or {}; u.levels[a] = n; return n end
function impl.UnitDamageTarget(u, t, d) t.life = t.life - d; return true end
function impl.GetUnitDefaultMoveSpeed(u) return 300.0 end
function impl.SetUnitMoveSpeed(u, v) u.speed = v end
function impl.GetUnitMoveSpeed(u) return u.speed or 300.0 end
function impl.CreateGroup() return {} end
function impl.GroupEnumUnitsInRange(g, x, y, r)
  for _, u in ipairs(units) do if (u.x - x) ^ 2 + (u.y - y) ^ 2 <= r * r then g[#g + 1] = u end end
end
function impl.GroupEnumUnitsOfPlayer(g, p)
  for _, u in ipairs(units) do if u.owner == p then g[#g + 1] = u end end
end
function impl.FirstOfGroup(g) return g[1] end
function impl.GroupRemoveUnit(g, u) for i, v in ipairs(g) do if v == u then table.remove(g, i); return end end end

-- Only running timers are in the list, in the order they were made: when two are due together, the older one goes first.
timerCount = 0
function impl.CreateTimer() timerCount = timerCount + 1; return { made = timerCount } end
function impl.TimerStart(t, delay, periodic, fn)
  t.due, t.every, t.fn = now + delay, periodic and delay, fn
  if t.listed then return end
  local i = #timers + 1
  while i > 1 and timers[i - 1].made > t.made do i = i - 1 end
  table.insert(timers, i, t); t.listed = true
end
function impl.DestroyTimer(t) t.fn = nil end
function impl.CreateTimerDialog() return {} end
function impl.CreateMultiboard() return { cells = {} } end
function impl.MultiboardSetRowCount(b, n) b.rows = n end
function impl.MultiboardSetColumnCount(b, n) b.columns = n end
function impl.MultiboardSetTitleText(b, text) b.title = text end
function impl.MultiboardGetItem(b, row, column)
  assert(row >= 0 and row < b.rows and column >= 0 and column < b.columns, "no such cell")
  return { board = b, key = row .. "," .. column }
end
function impl.MultiboardSetItemValue(item, text) item.board.cells[item.key] = text end
function advance(seconds)
  local stop = now + seconds
  while true do
    local nextTimer, kept = nil, 0
    for i = 1, #timers do
      local t = timers[i]
      timers[i] = nil
      if t.fn then
        kept = kept + 1; timers[kept] = t
        if t.due <= stop and (not nextTimer or t.due < nextTimer.due) then nextTimer = t end
      else t.listed = nil end
    end
    if not nextTimer then break end
    now = nextTimer.due
    local fn = nextTimer.fn
    if nextTimer.every then nextTimer.due = now + nextTimer.every else nextTimer.fn = nil end
    if fn then fn() end
    assert(#printed == 0, printed[1])
  end
  now = stop
end

function impl.CreateTrigger() return {} end
function impl.TriggerAddAction(t, fn) t.action = fn end
function impl.TriggerRegisterAnyUnitEventBJ(t) anyDeath[#anyDeath + 1] = t end
function impl.TriggerRegisterDeathEvent(t, w) deathTriggers[w] = t end
function impl.TriggerRegisterPlayerEvent(t, p) leavers[p.id] = t end
function run(t) t.action(); assert(#printed == 0, printed[1]) end
function fireDeath(w)
  dying = w
  if deathTriggers[w] then run(deathTriggers[w]) end
  for _, t in ipairs(anyDeath) do run(t) end
end
function impl.GetEventDamageSource() return blow.source end
function impl.BlzGetEventDamageTarget() return blow.target end
function impl.GetEventDamage() return blow.amount end
function impl.BlzSetEventDamage(v) blow.amount = v end
function impl.BlzGetEventIsAttack() return blow.attack end
function impl.UnitDamageTarget(source, target, amount) hit(source, target, amount, false); return true end
function impl.BlzGetEventAttackType() return 0 end
blow = {}
-- Damage after armor. Returns what was left of it.
function hit(source, target, amount, attack)
  local outer = blow
  blow = { source = source, target = target, amount = amount, attack = attack ~= false }
  local mine, t = blow, trainers[target.owner.id .. EVENT_PLAYER_UNIT_DAMAGED]
  if t then run(t) end
  blow = outer
  if target.life > 0 then
    target.life = target.life - mine.amount
    if target.life <= 0.405 then kill(target, source) end
  end
  return mine.amount
end
function impl.IsUnitIllusion(u) return u.illusion == true end
function impl.IsUnitVisible(u, p) return not u.hidden end
function impl.GetKillingUnit() return killer end
function kill(u, by)
  u.life = 0
  fireDeath(u)
  killer = by
  local t = trainers[u.owner.id .. EVENT_PLAYER_UNIT_DEATH]
  if t then run(t) end
  killer = nil
end
function impl.RemoveUnit(u) for i, v in ipairs(units) do if v == u then table.remove(units, i); return end end end
function leave(id) gone[id] = true; run(leavers[id]) end
function owned(id)
  local r = {}
  for _, u in ipairs(units) do if u.owner.id == id then r[#r + 1] = u end end
  return r
end

function impl.DialogCreate() local d = { buttons = {} }; dialogs[#dialogs + 1] = d; return d end
function impl.DialogAddButton(d, text) local b = { text = text }; d.buttons[#d.buttons + 1] = b; return b end
function impl.TriggerRegisterDialogButtonEvent(t, b) b.trigger = t end
function impl.DialogDisplay(p, d, show) d.shownTo = show and p.id or nil end
function hasButton(text)
  for _, d in ipairs(dialogs) do for _, b in ipairs(d.buttons) do if b.text == text then return true end end end
  return false
end
function click(id, text)
  for _, d in ipairs(dialogs) do
    if d.shownTo == id then
      for _, b in ipairs(d.buttons) do if b.text == text then run(b.trigger); return end end
    end
  end
  if text ~= "More races" and pcall(click, id, "More races") then return click(id, text) end
  error("player " .. id .. " has no button " .. text)
end

impl.Sin, impl.Cos, impl.Atan2 = math.sin, math.cos, math.atan
function impl.GetRandomInt(a) return a end
function impl.GetRandomReal(a) return a end
function impl.CustomVictoryBJ(p) results[p.id] = "win" end
function impl.CustomDefeatBJ(p) results[p.id] = "loss" end
