-- Each function plays one match in the fake engine (scripts/fake-engine.lua).

local function start(humans, modeName, races)
  HUMANS = humans
  config(); main(); advance(1)
  click(0, modeName)
  for id = 0, humans - 1 do click(id, races[id + 1]) end
  assert(started, "match started")
end

local function count(id, type)
  local n = 0
  for _, u in ipairs(owned(id)) do if u.type == type and u.life > 0 then n = n + 1 end end
  return n
end

local function razeBase(id)
  for _, u in ipairs(owned(id)) do if STRUCTURES[u.type] then kill(u) end end
  advance(1)
end

return {
  ["every race starts with a hall, 5 workers and the right resources"] = function()
    for i, r in ipairs(RACES) do
      if i % 2 == 1 then
        reset()
        mode, race, out, started, gameOver, waveUnits, wave = nil, {}, {}, false, false, {}, 0
        start(2, "Co-op against waves", { r.name, RACES[i + 1].name })
        for id = 0, 1 do
          local want = RACES[i + id]
          assert(count(id, want.hall) == 1 and count(id, want.worker) == 5, want.name .. " start")
          assert(state(id, PLAYER_STATE_RESOURCE_GOLD) == 1000, "gold")
          assert(state(id, PLAYER_STATE_RESOURCE_LUMBER) == 500, "lumber")
        end
      end
    end
  end,

  ["waves come at 3:00 then every minute, and grow"] = function()
    start(2, "Co-op against waves", { "Orc", "Undead" })
    advance(179); assert(wave == 0, "no wave before 3:00")
    advance(2); assert(wave == 1, "wave 1 at 3:00")
    assert(#waveUnits == 2 * waveSize(1), "wave 1 size")
    advance(58); assert(wave == 1, "no early wave 2")
    advance(2); assert(wave == 2, "wave 2 at 4:00")
    advance(60 * 40); assert(wave == 42, "still going at wave 42, got " .. wave)
    assert(#waveUnits <= MAX_WAVE_UNITS, "unit cap")
    assert(king.maxLife == 6000 + 150 * 42, "king grows")
    assert(not next(results), "endless")
  end,

  ["co-op is won by killing the king"] = function()
    start(2, "Co-op against waves", { "Human", "Night Elf" })
    advance(300); kill(king)
    assert(results[0] == "win" and results[1] == "win")
  end,

  ["co-op is lost only when both bases fall"] = function()
    start(2, "Co-op against waves", { "Human", "Human" })
    advance(200); razeBase(0)
    assert(not next(results), "partner fights on")
    advance(60)
    for i = #waveUnits - 2, #waveUnits do assert(waveUnits[i].target == 1, "new waves target the survivor") end
    razeBase(1)
    assert(results[0] == "loss" and results[1] == "loss")
  end,

  ["solo co-op works and offers no 1v1"] = function()
    HUMANS = 1
    config(); main(); advance(1)
    assert(not hasButton("1v1"), "1v1 hidden")
    click(0, "Co-op against waves"); click(0, "Undead")
    advance(200); assert(#waveUnits == waveSize(1))
    razeBase(0); assert(results[0] == "loss")
  end,

  ["1v1 has no waves and ends when a base falls"] = function()
    start(2, "1v1", { "Orc", "Human" })
    assert(alliance["0-1"] == bj_ALLIANCE_UNALLIED, "enemies")
    advance(600); assert(#owned(2) == 0, "no computer units")
    razeBase(1)
    assert(results[0] == "win" and results[1] == "loss")
  end,

  ["1v1 is won when the opponent leaves"] = function()
    start(2, "1v1", { "Orc", "Human" })
    leave(1); assert(results[0] == "win")
  end,

  ["idle players get defaults"] = function()
    HUMANS = 2
    config(); main(); advance(62)
    assert(started and mode == "co-op" and race[0] == 1 and race[1] == 1)
  end,

  ["trees regrow unless blocked, and mines refill"] = function()
    start(1, "Co-op against waves", { "Human" })
    local t = trees[1]
    t.life = 0; fireDeath(t)
    blockers = 1
    advance(190); assert(t.life == 0, "blocked tree waits")
    blockers = 0
    advance(25); assert(t.life > 0, "tree regrew")
    mines[0].resource = 5; advance(30); assert(mines[0].resource == 1000000, "mine refilled")
  end,
}
