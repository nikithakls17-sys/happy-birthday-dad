// The pages call these. On the real site they talk to the server (api-server.js); in the
// demo version (no server, e.g. GitHub Pages) everything is kept in the browser (demo-store.js).
import * as server from './api-server.js';
import * as demo from './demo-store.js';
import { DEMO } from './routes.js';

export const {
  setAuth, ping, publicUrl, fetchWall, fetchMessages, fetchPhotos, fetchMessage, createMessage,
  manageData, deleteMessage, deleteWall, createWall, updateWall, exportUrl, register, login, setAdmin, sendFeedback, resetPin,
} = DEMO ? demo : server;

/** Demo only: a wall full of made-up people and messages, for trying things out. */
export const seedSample = DEMO ? demo.seedSample : null;
