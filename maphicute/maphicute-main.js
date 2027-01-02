// Starts maphicute: maphic's board that two fingers play, with sand on it
// that lies in twenty pictures, placed by one of four layouts. The app is
// src/board-sand-app.js; this file brings the release's pictures to it.
import { readPictures } from './maphicute/pictures.js';
import { startBoardSand } from './board-sand-app.js';

export function start(release) {
  startBoardSand(release, readPictures());
}
