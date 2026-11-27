// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (jump when an obstacle is close, duck when a
// knife flies at head height), so the frame is what a real game looks like
// and the same seed always gives the same frame.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 16;
const KITCHEN_SECONDS = 10;
const END_LIMIT_SECONDS = 240;
/** Seconds ahead the autopilot looks for an obstacle. */
const LOOKAHEAD = 0.55;

/** Decide the autopilot's move from the world as it stands. */
function autopilot(world, horizon) {
  const state = world.state;
  const t = state.turkey;
  // An obstacle inside the jump window: jump now, while the leap still
  // carries the turkey over it.
  let nearest = null;
  for (const obstacle of state.obstacles) {
    if (!obstacle.active) continue;
    const gap = obstacle.x - (t.x + 62);
    if (gap > 0 && gap < state.speed * horizon && (nearest === null || gap < nearest.gap)) {
      nearest = { gap, obstacle };
    }
  }
  if (nearest && nearest.gap < state.speed * 0.35) {
    // A knife already on its way: do not leap into it. Duck instead and
    // let the obstacle be — unless it is too close to duck away from.
    let knifeNear = false;
    for (const knife of state.knives) {
      if (!knife.active) continue;
      const dist = t.x - (knife.x + knife.width);
      if (dist > -60 && dist < 250) knifeNear = true;
    }
    if (!knifeNear || nearest.gap < state.speed * 0.18) {
      // On the ground: jump. In the air with a jump left: double-jump over
      // the second half of a pair, as soon as it comes into range.
      if (t.onGround) return { duck: false, dash: false, jump: true };
      if (t.jumpsUsed === 1 && t.vy > -400) return { duck: false, dash: false, jump: true };
    }
  }
  // Too close to jump a smashable bale or pumpkin: dash straight through it.
  if (nearest && nearest.obstacle.smashable && nearest.gap < state.speed * 0.18 && t.onGround && t.dashCooldown <= 0) {
    return { duck: false, dash: true };
  }
  // A knife at head height, closing in: duck under it — even one that has
  // just reached the turkey's nose, since ducking still drops the head
  // below the blade in time.
  for (const knife of state.knives) {
    if (!knife.active) continue;
    const dist = t.x - (knife.x + knife.width);
    if (dist > -60 && dist < 260 && t.onGround) return { duck: true, dash: false };
  }
  return { duck: false, dash: false };
}

/** Run the world forward with the autopilot for up to `seconds`. */
function playForward(world, seconds, horizon) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const move = autopilot(world, horizon);
    if (move.jump) world.jump();
    const events = world.step(STEP, move.duck, move.dash);
    if (events & EVENT_OVER) break;
  }
}

/** Keep playing until the turkey is back on the ground (at most 1.5 s), so
 *  a screenshot catches it running instead of at the top of a leap. */
function settleOnGround(world, horizon) {
  for (let i = 0; i < 90; i += 1) {
    if (world.state.turkey.onGround) return;
    const move = autopilot(world, horizon);
    if (move.jump) world.jump();
    const events = world.step(STEP, move.duck, move.dash);
    if (events & EVENT_OVER) return;
  }
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other
 * name is start) and return the screen to draw over it and the best score
 * to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    // Title: let the farmyard drift for a few seconds behind the menu.
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, false, false);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'kitchen') {
    // Fast-forward into the kitchen stage, then play it properly.
    const state = world.state;
    state.distancePx = 940 * 40;
    state.distanceM = 940;
    state.score = 940;
    state.stageIndex = 2;
    state.stageBanner = 2.2;
    playForward(world, KITCHEN_SECONDS, LOOKAHEAD);
    const over = world.state.over;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'end') {
    // A hurried pilot that looks only a blink ahead: it gets caught, as a
    // hurried player is, and the frame shows the caught screen.
    playForward(world, END_LIMIT_SECONDS, 0.12);
    return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
  }
  playForward(world, PLAY_SECONDS, LOOKAHEAD);
  settleOnGround(world, LOOKAHEAD);
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
}
