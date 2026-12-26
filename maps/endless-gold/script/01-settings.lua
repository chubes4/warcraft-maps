-- Endless Gold. Players 0 to 9 are people, or computer players in Free for all. Player 10 owns the creeps and the enemy king.
-- Players 11 to 20 are empty slots that own the armies of players 0 to 9.
-- UNIT_GOLD and the unit lists come from objects.js. BASES, TREES, CENTER and KING_SPOT come from layout.js.

SLOTS = 10 -- slots for people, one for every base (Matt)
FOE = 10 -- owns the creeps and the enemy king
FIRST_WAVE = 210.0
WAVE_EVERY = 60.0
START_GOLD = 2500
RANDOM_GOLD = 250 -- extra for who picks a random race (Matt)
START_LUMBER = 500
PICK_TIME = 60.0
LOAD_AHEAD = false -- loadHeroes. Off since loading took 10 minutes and a player was dropped (Chubes, v0.120)
CREEP_XP = 0.25 -- extra hero experience on top of the normal amount. It was 0.65, and heroes leveled too fast (Matt)
SUMMON_XP = 0.65 -- for enemy army units. It was 1.2
MAX_ARMY_UNITS = 240 -- marching at once, shared by everyone still playing, at most 80 each
CROWDED = 0.5 -- above this part of the limit, waiting units merge into fewer, stronger ones
ALWAYS_ROOM = 10 -- units that still come out every round above that, until the limit
MAX_DEFENDERS = 160 -- more on top of that while enemies are in a base, shared the same way, at most 40 each
TREE_LIFE = 1000000.0
MAX_WAVE_UNITS = 200 -- shared by everyone still playing, at most 100 each
BASE_INCOME = 100
INCOME_EVERY = 60.0
GOLD_INCOME = 90 -- percent of the income paid in gold (Matt)
LUMBER_INCOME = 30 -- and percent paid in lumber (Matt)
WAVE_INCOME = 10 -- income grows this much each round
REST_RANGE = 1000.0 -- units this near a town hall of their side recover
REST_RATE = 0.03 -- part of their health and mana, every second
GATE_ALARM = 700.0 -- gates close when a ground enemy is this near
GATE_CLEAR = 900.0 -- and open again when none is this near, so they do not flap
GATE_WAIT = 4 -- half seconds a gate waits for friends to clear the doorway before it closes

RACES = {
  { name = "Human", key = "H", hall = "htow", worker = "hpea" },
  { name = "Orc", key = "O", hall = "ogre", worker = "opeo" },
  { name = "Night Elf", key = "N", hall = "etol", worker = "ewsp" },
  { name = "Undead", key = "U", hall = "unpl", worker = "uaco", blight = true },
  { name = "Blood Orc", key = "B", hall = "oBh1", worker = "oB00" },
  { name = "Naga", key = "A", hall = "oNh1", worker = "oN00" },
  { name = "Murloc", key = "M", hall = "oMh1", worker = "oM00" },
  { name = "Draenei", key = "D", hall = "oDh1", worker = "oD00" },
  { name = "Pandaren", key = "P", hall = "oPh1", worker = "oP00" },
  { name = "Quilboar", key = "Q", hall = "oQh1", worker = "oQ00" },
  { name = "Satyr", key = "S", hall = "oSh1", worker = "oS00" },
  { name = "High Elf", key = "L", hall = "oYh1", worker = "oY00" },
  { name = "Bandit", key = "T", hall = "oZh1", worker = "oZ00" },
}

mode = nil
race = {}
site = {}
plot = {} -- which of the two town hall places of the base a player has. People share bases in Players vs computers
income = {}
out = {}
mines = {}
wave = 0
attackers = {}
chooser = nil -- who picks the mode
departed = {} -- players who left. The game can still call them playing in the moment they leave
nextRoad = {} -- which entrance each player's last attacker was sent to
fortRoads = {} -- the creeps' roads from the fortress to each player
spawnMarks = {} -- circles and names where armies appear
armyTurn = {} -- which enemy entrance each army's last unit was sent to
armyUnits = {} -- price of every unit that marches on its own, by type
toldToWait = {} -- players who know that their army waits for the next round
titanSold = {} -- the titan behind each stand-in that altars sell
titansBought = {} -- how many titans each player has bought
titansOpen = {} -- whether each player can buy a titan now
titanOut = {} -- how many titans each player has, waiting or marching
titanRest = {} -- seconds until each player can buy one again
TITAN_REST = 120 -- after a titan dies
queued = {} -- units each player has trained that still wait for the next round or for room
bounty = {} -- gold for killing a unit
meals = {} -- the food an army unit holds: a list, one for each training in it
packed = {} -- how many units one stands for: merged units of an army, and creeps of late rounds
merged = {} -- the same for merged units only, for forgeUnit
trainingHero = {} -- altars that train a hero now, by player
spelled, castClock = {}, 0.0 -- when a unit may get the same spell again
king = nil
kingCasts = 0
fury = 0 -- how often the enemy king's base was provoked
provoked = {}
fortTowers = {} -- by their place in FORT_TOWERS
guards = {}
fort = {} -- the king, his towers and his guards
gates = {}
isWall = {} -- unit types that are walls or gates
isGate = {}
started = false
gameOver = false
revealed = {} -- players who see the whole map, because they lost
roundDialog = nil
scoreboard = nil
scoreRows = {} -- the player on each row of the scoreboard
menuOpening = {}
isTower = {} -- towers that attack
farmGold, farmsFree = {}, false -- the price of a farm upgrade by type, and whether the game forgets to charge it
menuSwap = {} -- the twin of each worker, which has the other build menu
watched = {} -- every hero a player summoned
followers = {} -- the spirits of Storm, Earth, and Fire, by unit: whose they are, the hero, and the spells the script casts
following = {} -- the same units in the order they came. Looping over followers itself could differ between computers and split the game
commanding = false -- true while the script gives followers orders, so that it can tell them from a player's
lateGrowth = {} -- by hero: the extra main attribute it already got
isHall = {}
powers = {} -- what each player's race upgrades do now, by name
racialClock = 0.0
armySize = {} -- living army units of each player
soaked, numbed, barrier, strikes = {}, {}, {}, {} -- what race upgrades did to a unit
avenging, stored, staggered, staggering = {}, {}, {}, {}
beside, glowing, wild, doomed, berserk, charmed, plagued, afraid, sunlit, sunMarks = {}, {}, {}, {}, {}, {}, {}, {}, {}, {}
lastFight, thorns, plagueRisen, plagueCount, repelled = {}, {}, {}, {}, {}

