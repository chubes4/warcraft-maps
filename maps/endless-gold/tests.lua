-- Each function plays one match in the fake engine (scripts/fake-engine.lua).

local function start(humans, modeName, races, hours)
  hours = hours or { 1, 5 }
  HUMANS = humans
  config(); main(); advance(1)
  click(0, modeName)
  for id = 0, humans - 1 do
    click(id, races[id + 1])
    if hours[id + 1] > 6 then click(id, "More bases") end
    click(id, hours[id + 1] .. " o'clock")
  end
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
        site, mines, income = {}, {}, {}
        mode, race, out, started, gameOver, attackers, wave = nil, {}, {}, false, false, {}, 0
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
    assert(#attackers == 2 * waveSize(1), "wave 1 size")
    advance(58); assert(wave == 1, "no early wave 2")
    advance(2); assert(wave == 2, "wave 2 at 4:00")
    advance(60 * 40); assert(wave == 42, "still going at wave 42, got " .. wave)
    assert(#attackers <= MAX_WAVE_UNITS, "unit cap")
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
    for i = #attackers - 2, #attackers do assert(attackers[i].target == 1, "new waves target the survivor") end
    razeBase(1)
    assert(results[0] == "loss" and results[1] == "loss")
  end,

  ["solo co-op works and offers no 1v1"] = function()
    HUMANS = 1
    config(); main(); advance(1)
    assert(not hasButton("1v1"), "1v1 hidden")
    click(0, "Co-op against waves"); click(0, "Undead"); click(0, "3 o'clock")
    advance(200); assert(#attackers == waveSize(1))
    razeBase(0); assert(results[0] == "loss")
  end,

  ["1v1 has no waves and ends when a base falls"] = function()
    start(2, "1v1", { "Orc", "Human" })
    assert(alliance["0-1"] == bj_ALLIANCE_UNALLIED, "enemies")
    assert(#mines == 1 * 2, 'one mine each')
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
    config(); main(); advance(130)
    assert(started and mode == "co-op" and race[0] == 1 and race[1] == 1)
    assert(site[0].hour ~= site[1].hour, 'different bases')
  end,

  ["trees regrow unless blocked, and mines refill"] = function()
    start(1, "Co-op against waves", { "Human" })
    local t = trees[1]
    t.life = 0; fireDeath(t)
    blockers = 1
    advance(190); assert(t.life == 0, "blocked tree waits")
    blockers = 0
    advance(25); assert(t.life > 0, "tree regrew")
    mines[1].resource = 5; advance(30); assert(mines[1].resource == 1000000, "mine refilled")
  end,

  ["all 12 bases fit on the map with two mines and plenty of trees"] = function()
    start(1, "Co-op against waves", { "Human" }, { 12 })
    assert(#mines == 2, "two mines in co-op")
    assert(#trees > 12 * 100, "trees: " .. #trees)
    local seen = {}
    for _, t in ipairs(trees) do
      assert(math.abs(t.x) < 9400 and t.y > -9700 and t.y < 9200, "tree off the map")
      assert(not seen[t.x .. "," .. t.y], "two trees in one spot")
      seen[t.x .. "," .. t.y] = true
      for hour = 1, 12 do
        local s = siteAt(hour)
        for _, side in ipairs({ -960, 0, 960 }) do
          local x, y = sitePoint(s, 0, side)
          assert(math.max(math.abs(t.x - x), math.abs(t.y - y)) > 256, "tree inside a hall or mine at " .. hour)
        end
      end
    end
  end,

  ["two players cannot take the same base"] = function()
    HUMANS = 2
    config(); main(); advance(1); click(0, "1v1")
    click(0, "Orc"); click(1, "Orc")
    click(0, "3 o'clock"); click(1, "3 o'clock")
    assert(not started, "second player must pick again")
    click(1, "4 o'clock"); assert(started and site[1].hour == 4)
  end,

  ["income pays every minute, with the rounds"] = function()
    start(2, "Co-op against waves", { "Human", "Orc" })
    advance(59); assert(state(0, PLAYER_STATE_RESOURCE_GOLD) == 1000, "nothing early")
    advance(2); assert(state(0, PLAYER_STATE_RESOURCE_GOLD) == 1100, "first pay")
    advance(120); assert(wave == 1 and state(1, PLAYER_STATE_RESOURCE_GOLD) >= 1300, "paid with wave 1")
    assert(income[0] == 110, "co-op income grows")
    assert(techMax["0oC01"] == 0, "no war camp in co-op")
  end,

  ["sends attack the enemy base and raise income"] = function()
    start(2, "1v1", { "Undead", "Night Elf" }, { 9, 2 })
    local total = BASE_INCOME
    for _, s in ipairs(SENDS) do
      local u = train(0, s.id)
      total = total + s.income
      assert(u.owner.id == 3 and u.order == 1, "send runs on its own")
      assert(attackers[#attackers].target == 1, "aims at the enemy")
      assert(math.sqrt(u.x ^ 2 + u.y ^ 2) < 1300, "spawns at the center")
    end
    assert(income[0] == total and income[1] == BASE_INCOME, "only the sender earns")
    for i = 2, #SENDS do
      assert(SENDS[i].income / SENDS[i].lumber < SENDS[i - 1].income / SENDS[i - 1].lumber, "bigger sends are less efficient")
    end
    assert(alliance["3-1"] == bj_ALLIANCE_UNALLIED and alliance["3-0"] == bj_ALLIANCE_ALLIED_VISION)
    local before = income[0]; train(0, "ogru"); assert(income[0] == before, "normal units are not sends")
    assert(not techMax["0oC01"], "war camp allowed")
    advance(61); assert(state(0, PLAYER_STATE_RESOURCE_GOLD) == START_GOLD + total)
  end,
}
