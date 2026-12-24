local function play(humans, win)
  HUMANS = humans
  config(); main(); advance(1)
  assert(#owned(0) == 1 and #owned(1) == humans - 1, "hero count")
  advance(16)
  assert(#owned(2) == humans * WAVE_UNITS_PER_PLAYER, "wave size")
  for _, u in ipairs(win and owned(2) or { owned(0)[1], owned(1)[1] }) do
    assert(not next(results), "game ended early")
    kill(u)
  end
  for id = 0, humans - 1 do assert(results[id] == (win and "win" or "loss"), "result") end
end
return {
  ["1 player win"] = function() play(1, true) end,
  ["1 player loss"] = function() play(1, false) end,
  ["2 player win"] = function() play(2, true) end,
  ["2 player loss"] = function() play(2, false) end,
}
