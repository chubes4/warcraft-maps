-- Map setup

-- Trees never fall. They are not truly invulnerable, because workers must be able to hit them.
function growTree(x, y, kind, looks)
  local tree = CreateDestructable(FourCC(kind), x, y, GetRandomReal(0.0, 360.0), GetRandomReal(0.9, 1.1), GetRandomInt(0, looks - 1))
  SetDestructableMaxLife(tree, TREE_LIFE)
  SetDestructableLife(tree, TREE_LIFE)
  TriggerRegisterDeathEvent(treeFell, tree)
  forest[#forest + 1] = { tree = tree, x = x, y = y }
end

forest = {} -- every tree and where it stands

function createForests()
  treeFell = CreateTrigger()
  TriggerAddAction(treeFell, safe(function()
    local tree = GetTriggerDestructable()
    DestructableRestoreLife(tree, TREE_LIFE, false) -- something killed it outright, such as Force of Nature
    after(0.0, function() -- again once the death is over, in case the game refused
      if GetDestructableLife(tree) < 1.0 then DestructableRestoreLife(tree, TREE_LIFE, false) end
    end)
  end))
  -- All at once, because main runs while the loading screen is up. Spread over the first seconds, the thousands of trees
  -- made the mode menu lag (Chubes).
  for _, row in ipairs(TREES) do
    for n = 0, row[3] - 1 do growTree(row[1] + n * 128.0, row[2], row[4], row[5]) end
  end
end

function startSnow()
  for _, r in ipairs(SNOW) do
    local area = Rect(r[1], r[2], r[3], r[4])
    EnableWeatherEffect(AddWeatherEffect(area, FourCC("SNls")), true)
  end
end

function fillMines()
  for _, mine in ipairs(mines) do SetResourceAmount(mine, 1000000) end
end

function createBase(id)
  local p, r = Player(id), RACES[race[id]]
  local hx, hy = home(id)
  if r.blight then SetBlight(p, hx, hy, 1536.0, true) end
  local spot = site[id].mines[plot[id] or 1][1]
  mines[#mines + 1] = CreateUnit(Player(PLAYER_NEUTRAL_PASSIVE), FourCC("ngol"), spot[1], spot[2], 270.0)
  if bots[id] then bots[id].mine = mines[#mines] end
  CreateUnit(p, FourCC(r.hall), hx, hy, 270.0)
  for i = 1, 6 do
    CreateUnit(p, FourCC(r.worker), hx + (i - 3.5) * 72.0, hy - 336.0, 270.0)
  end
  SetPlayerState(p, PLAYER_STATE_RESOURCE_GOLD, START_GOLD + (tookRandom[id] and RANDOM_GOLD or 0))
  SetPlayerState(p, PLAYER_STATE_RESOURCE_LUMBER, START_LUMBER)
  SetPlayerState(p, PLAYER_STATE_RESOURCE_HERO_TOKENS, 1) -- first hero is free
  ResetToGameCameraForPlayer(p, 0.0)
  SetCameraPositionForPlayer(p, hx, hy)
end

