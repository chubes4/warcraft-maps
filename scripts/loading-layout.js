// Where things are on the loading screen. The picture is 2048 x 1024 and the game stretches it over the window, so it is laid out
// for 1728 x 1080 (16:10). The bottom stays free for the game's bar.
module.exports = {
  MAP: { x: 754, y: 26, width: 540, height: 432 }, // square on the screen
  TEXT: { left: 40, right: 1340, y: 22, width: 668, height: 682 },
  HEROES: { WIDTH: 2048, HEIGHT: 460, TOP: 495, COLORS: 190 }, // TOP in pixels of the screen
}
