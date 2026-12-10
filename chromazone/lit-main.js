// Starts the lit egg whose cells light as flat blocks of colour.
import { startLit } from './lit-app.js';
import { createLitLook } from './look/lit-look.js';

export function start(release) {
  startLit(release, createLitLook);
}
