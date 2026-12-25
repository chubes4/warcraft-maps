-- Income

-- Gold text that floats up from a spot. Only one player sees it.
function floatText(p, x, y, text)
  local tag = CreateTextTag()
  SetTextTagText(tag, text, 0.024)
  SetTextTagPos(tag, x, y, 0.0)
  SetTextTagColor(tag, 255, 220, 0, 255)
  SetTextTagVelocity(tag, 0.0, 0.03)
  SetTextTagVisibility(tag, GetLocalPlayer() == p)
  SetTextTagPermanent(tag, false)
  SetTextTagLifespan(tag, 2.0)
end

-- What a player's income pays in gold and in lumber, rounded down.
-- In Free for all, whoever controls the middle gets more (Chubes).
function middleShare(id) return mode ~= "co-op" and controls(id) and 100 + MIDDLE_INCOME or 100 end
function goldIncome(id) return income[id] * GOLD_INCOME * middleShare(id) // 10000 end
function lumberIncome(id) return income[id] * LUMBER_INCOME * middleShare(id) // 10000 end

-- Everyone sees their own income in the title of the round timer.
function showIncome()
  if not roundDialog then return end
  for _, id in ipairs(playing()) do
    local title = "Round " .. (wave + 1) .. "  |cffffcc00+" .. goldIncome(id) .. " gold|r  |cff66cc66+" .. lumberIncome(id) .. " lumber|r"
    if GetLocalPlayer() == Player(id) then TimerDialogSetTitle(roundDialog, title) end
  end
end

function payIncome()
  if gameOver then return end
  for _, id in ipairs(standing()) do
    local p = Player(id)
    SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, GetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD) + goldIncome(id))
    SetPlayerState(p, PLAYER_STATE_RESOURCE_LUMBER, GetPlayerState(p, PLAYER_STATE_RESOURCE_LUMBER) + lumberIncome(id))
    tell(id, "|cffffcc00+" .. goldIncome(id) .. " gold|r and |cff66cc66+" .. lumberIncome(id) .. " lumber|r income")
  end
end

