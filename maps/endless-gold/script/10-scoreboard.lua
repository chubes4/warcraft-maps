-- The scoreboard (Matt). The game gives it a button that folds it up to its title, for each player alone.

-- Each race's attack and defense research.
SCORE_RESEARCH = {
  Human = { "Rhme", "Rhar" }, Orc = { "Rome", "Roar" }, ["Night Elf"] = { "Resm", "Rema" }, Undead = { "Rume", "Ruar" },
  ["Blood Orc"] = { "R0BW", "R0BA" }, Naga = { "R0NW", "R0NA" }, Murloc = { "R0MW", "R0MA" }, Draenei = { "R0DW", "R0DA" }, Pandaren = { "R0PW", "R0PA" }, Quilboar = { "R0QW", "R0QA" }, Satyr = { "R0SW", "R0SA" }, ["High Elf"] = { "R0YW", "R0YA" }, Bandit = { "R0ZW", "R0ZA" },
}
SCORE_COLUMNS = { { "Player", 0.09 }, { "Gold", 0.04 }, { "Lumber", 0.045 }, { "Food", 0.055 }, { "Attack", 0.05 }, { "Defense", 0.055 }, { "Agility", 0.05 }, { "K/D", 0.045 }, { "Heroes", 0.08 } }
SCORE_COLORS = { { 255, 3, 3 }, { 60, 110, 255 }, { 28, 230, 185 }, { 150, 70, 200 }, { 255, 252, 1 }, { 254, 138, 14 }, { 32, 192, 0 }, { 229, 91, 176 }, { 149, 150, 151 }, { 126, 191, 241 } } -- of players 1 to 10

function scoreCell(row, column, text, color)
  local item = MultiboardGetItem(scoreboard, row, column)
  MultiboardSetItemValue(item, text)
  if color then MultiboardSetItemValueColor(item, color[1], color[2], color[3], 255) end
  MultiboardReleaseItem(item)
end

function researchLevel(id, tech) return "" .. GetPlayerTechCount(Player(id), FourCC(tech), true) end

-- The levels of a player's heroes, in the order they came. Fallen ones are gray. Titans fight for the army and do not count.
function heroLevels(id)
  local levels = {}
  for _, u in ipairs(watched) do
    if GetOwningPlayer(u) == Player(id) and GetHeroLevel(u) > 0 then
      levels[#levels + 1] = isAlive(u) and "" .. GetHeroLevel(u) or "|cff808080" .. GetHeroLevel(u) .. "|r"
    end
  end
  return levels[1] and table.concat(levels, ", ") or "-"
end

-- Enemy heroes a player killed, with anything they own, and their own heroes that fell (Chubes). Only the heroes that
-- players summon count, so no titans, summons or illusions. Heroes that go down with a beaten player's base do not count.
heroKills, heroDeaths = {}, {}

function heroScore(id) return (heroKills[id] or 0) .. "/" .. (heroDeaths[id] or 0) end

function countHero(u, killer)
  local id, own = GetPlayerId(GetOwningPlayer(u)), false
  for _, hero in ipairs(watched) do own = own or hero == u end
  if not own or gameOver or out[id] then return end
  heroDeaths[id] = (heroDeaths[id] or 0) + 1
  if not killer then return end
  local by = GetPlayerId(GetOwningPlayer(killer))
  if by > FOE then by = by - FOE - 1 end -- kills by an army count for its owner
  if by < SLOTS and IsUnitEnemy(u, Player(by)) then heroKills[by] = (heroKills[by] or 0) + 1 end
end

function updateScores()
  MultiboardSetTitleText(scoreboard, wave == 0 and "Before round 1" or "Round " .. wave)
  for row, id in ipairs(scoreRows) do
    local values
    if out[id] or not isPlaying(id) then
      values = { "-", "-", "-", "-", "-", "-", heroScore(id), "out" }
    else
      local p, techs = Player(id), SCORE_RESEARCH[RACES[race[id]].name]
      values = {
        "+" .. goldIncome(id), "+" .. lumberIncome(id),
        GetPlayerState(p, PLAYER_STATE_RESOURCE_FOOD_USED) .. "/" .. GetPlayerState(p, PLAYER_STATE_RESOURCE_FOOD_CAP),
        researchLevel(id, techs[1]), researchLevel(id, techs[2]), researchLevel(id, "R0US"), heroScore(id), heroLevels(id),
      }
    end
    for column, text in ipairs(values) do scoreCell(row, column, text) end
  end
end

function startScores()
  scoreboard, scoreRows = CreateMultiboard(), playing()
  heroKills, heroDeaths = {}, {}
  MultiboardSetColumnCount(scoreboard, #SCORE_COLUMNS)
  MultiboardSetRowCount(scoreboard, #scoreRows + 1)
  MultiboardSetItemsStyle(scoreboard, true, false) -- text, no icons
  for column, c in ipairs(SCORE_COLUMNS) do
    for row = 0, #scoreRows do
      local item = MultiboardGetItem(scoreboard, row, column - 1)
      MultiboardSetItemWidth(item, c[2])
      MultiboardReleaseItem(item)
    end
    scoreCell(0, column - 1, c[1], { 255, 204, 0 })
  end
  for row, id in ipairs(scoreRows) do scoreCell(row, 0, GetPlayerName(Player(id)), SCORE_COLORS[id + 1]) end
  updateScores()
  MultiboardDisplay(scoreboard, true)
  every(1.0, updateScores)
end

