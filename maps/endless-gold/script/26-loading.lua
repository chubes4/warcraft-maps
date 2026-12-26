-- Loading heroes ahead of time

-- The game loads a spell with all its levels, and a model with its pictures, when it first needs them. For a hero that was the
-- moment he appeared, in the middle of play (Chubes: a lag when a hero spawns). The heroes anyone can hire load one
-- by one in the first minute, so they no longer hold up the loading screen (Marty). Those of a race load when somebody picks it, so races nobody plays cost no time (Marty: loading takes too long).
-- No hero is created for it: spawning them all during play is what v0.63 to v0.66 did.
function loadHeroes(list)
  if not LOAD_AHEAD then return end
  local x, y = VIEW.left + 256.0, VIEW.bottom + 256.0
  local reader = CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("hpea"), x, y, 270.0)
  ShowUnit(reader, false)
  for _, spell in ipairs(list.spells) do
    UnitAddAbility(reader, FourCC(spell))
    UnitRemoveAbility(reader, FourCC(spell))
  end
  RemoveUnit(reader)
  local shapes = {}
  for i, model in ipairs(list.models) do
    local shape = AddSpecialEffect(model, x, y)
    BlzSetSpecialEffectScale(shape, 0.01)
    BlzSetSpecialEffectZ(shape, -2000.0) -- under the ground, out of sight
    shapes[i] = shape
  end
  -- They stay until play has begun, in case the game only loads what is still there when it first draws the map.
  after(3.0, function() for _, shape in ipairs(shapes) do DestroyEffect(shape) end end)
end

raceLoaded = {}

function loadRace(n)
  if raceLoaded[n] then return end
  raceLoaded[n] = true
  safe(function() loadHeroes(LOAD_RACES[n]) end)()
end

-- One model or three spells at a time, so that no single moment is long.
LOAD_STEP = 0.5

function loadSlowly(list)
  if not LOAD_AHEAD then return end
  local steps = {}
  for _, model in ipairs(list.models) do steps[#steps + 1] = { spells = {}, models = { model } } end
  for i = 1, #list.spells, 3 do steps[#steps + 1] = { spells = { table.unpack(list.spells, i, math.min(i + 2, #list.spells)) }, models = {} } end
  local function step(n)
    if not steps[n] then return end
    loadHeroes(steps[n])
    after(LOAD_STEP, function() step(n + 1) end)
  end
  step(1)
end

-- How long our own setup took on this computer, to find out what makes loading slow. Only shown, never used in the game:
-- the numbers differ per computer.
setupTimes = {}

function timed(name, fn)
  local clock = os and os.clock
  local from = clock and clock()
  fn()
  if from then setupTimes[#setupTimes + 1] = name .. string.format(" %.1f", clock() - from) end
end

function tellTimes()
  if #setupTimes > 0 then say("Map setup in seconds: " .. table.concat(setupTimes, ", ")) end
end
