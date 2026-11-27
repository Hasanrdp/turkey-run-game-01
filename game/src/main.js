// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and game over (caught or escaped).
//
// ?seed=N fixes the falling pattern. ?shot=start|play|kitchen|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_COIN, EVENT_HIT, EVENT_OVER, EVENT_SMASH, EVENT_THROW } from './world.js';
import { ACTION_CONFIRM, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.farmerX());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // The state the play-test reads: phase, score, distance, lives, gap, speed.
  window.__game = {
    get phase() {
      return screen;
    },
    get score() {
      return Math.floor(world.state.score);
    },
    get distance() {
      return Math.floor(world.state.distanceM);
    },
    get lives() {
      return world.state.lives;
    },
    get gap() {
      return Math.round(world.state.gap);
    },
    get speed() {
      return Math.round(world.state.speed);
    },
    get stage() {
      return world.state.stageIndex;
    },
    get escaped() {
      return world.state.escaped;
    },
    /** Gap to the nearest obstacle ahead, or -1 when none is near. */
    get obstacleGap() {
      let nearest = -1;
      for (const o of world.state.obstacles) {
        if (!o.active) continue;
        const gap = o.x - (world.state.turkey.x + 62);
        if (gap > 0 && (nearest === -1 || gap < nearest)) nearest = Math.round(gap);
      }
      return nearest;
    },
    /** Distance to the nearest knife ahead, or -1 when none is near. */
    get knifeDist() {
      let nearest = -1;
      for (const k of world.state.knives) {
        if (!k.active) continue;
        const dist = world.state.turkey.x - (k.x + k.width);
        if (dist > -10 && (nearest === -1 || dist < nearest)) nearest = Math.round(dist);
      }
      return nearest;
    },
  };

  // Screen readers (and anyone watching the page's text) hear the changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    audio.gobble();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Five lives. Reach the forest, 1500 metres away.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const score = Math.floor(world.state.score);
    if (score > best) {
      best = score;
      saveBest(best);
    }
    if (world.state.escaped) {
      audio.win();
      announce(`Escaped! Score ${score}. Best ${best}.`);
    } else {
      audio.lose();
      announce(`Caught. Score ${score}. Best ${best}.`);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_JUMP && screen === SCREEN_PLAY) {
      if (world.jump()) audio.jump();
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The farmyard drifts behind the menu; a caught turkey restarts the scene.
      const events = world.step(STEP, false, false);
      if (events & EVENT_OVER) world.reset();
      return;
    }
    const events = world.step(STEP, input.isDucking(), input.isDashing());
    if (events & EVENT_COIN) audio.coin(world.state.lastGolden);
    if (events & EVENT_SMASH) audio.smash();
    if (events & EVENT_THROW) audio.throwKnife();
    if (events & EVENT_HIT) {
      audio.hit();
      announce(world.state.lives === 1 ? 'Hit. One life left — the farmer is close!' : `Hit. ${world.state.lives} lives left.`);
    }
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, world.farmerX());
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch up unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gobble Run. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
