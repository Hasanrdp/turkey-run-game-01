// The world: one turkey running right, a farmer chasing from behind, and a
// farmyard that scrolls past. Everything advances in fixed steps; the same
// seed and the same inputs always give the same run.
//
// Events are bit flags the loop reads after each step:
//   EVENT_COIN — a corn cob was collected; EVENT_HIT — the turkey stumbled;
//   EVENT_SMASH — a hay bale or pumpkin was dashed through;
//   EVENT_THROW — the farmer threw a knife; EVENT_OVER — the run ended.

import {
  CORN,
  ESCAPE_METRES,
  FARMER,
  FIELD,
  KNIFE,
  LIVES,
  PX_PER_METRE,
  SPAWN,
  SPEED,
  STAGES,
  STEP,
  TURKEY,
} from './config.js';
import { pick, range } from './random.js';

export const EVENT_COIN = 1;
export const EVENT_HIT = 2;
export const EVENT_SMASH = 4;
export const EVENT_THROW = 8;
export const EVENT_OVER = 16;

export const CAUSE_CAUGHT = 'caught';
export const CAUSE_ESCAPED = 'escaped';

const OBSTACLE_DEFS = {
  bale: { width: 74, height: 62, smashable: true, points: 5 },
  fence: { width: 52, height: 82, smashable: false, points: 0 },
  pumpkin: { width: 62, height: 50, smashable: true, points: 5 },
  oven: { width: 84, height: 92, smashable: false, points: 0 },
};

/** Obstacle kinds each stage may throw at the turkey. */
const STAGE_PATTERNS = [
  ['bale', 'fence', 'bale-corn', 'pumpkin', 'fence-bale'],
  ['bale', 'fence', 'double-bale', 'pumpkin-fence', 'bale-corn', 'pumpkin'],
  ['oven', 'oven-bale', 'fence-oven', 'bale', 'oven-corn', 'double-bale'],
];

export function createWorld(random) {
  let state;

  function reset() {
    state = {
      time: 0,
      distancePx: 0,
      distanceM: 0,
      score: 0,
      corn: 0,
      lastGolden: false,
      lives: LIVES,
      gap: FARMER.startGap,
      speed: SPEED.start,
      stageIndex: 0,
      stageBanner: 0,
      turkey: {
        x: TURKEY.x,
        feetY: FIELD.groundY,
        vy: 0,
        ducking: false,
        onGround: true,
        jumpsUsed: 0,
        invuln: 0,
        dashTime: 0,
        dashCooldown: 0,
        runPhase: 0,
        shake: 0,
      },
      farmer: { throwTimer: 6.5, windup: 0, armUp: false },
      obstacles: [],
      knives: [],
      pickups: [],
      particles: [],
      spawnTimer: 1.1,
      over: false,
      escaped: false,
      cause: null,
      cleanTime: 0,
    };
  }

  function stageIndexFor(metres) {
    for (let i = 0; i < STAGES.length; i += 1) {
      if (metres < STAGES[i].until) return i;
    }
    return STAGES.length - 1;
  }

  function addObstacle(kind, x) {
    const def = OBSTACLE_DEFS[kind];
    state.obstacles.push({
      kind,
      x,
      y: FIELD.groundY - def.height,
      width: def.width,
      height: def.height,
      smashable: def.smashable,
      active: true,
      seed: random(),
    });
  }

  function addCorn(x, y, golden) {
    // One pickup in thirty is a heart: it mends one of the turkey's lives.
    const kind = random() < 0.03 ? 'heart' : golden ? 'golden' : 'corn';
    state.pickups.push({ x, y, width: CORN.width, height: CORN.height, kind, golden, active: true, bob: random() * 6.28 });
  }

  function addCornArc(x, groundTop) {
    const golden = random() < CORN.goldenChance;
    addCorn(x - 34, groundTop - 96, golden);
    addCorn(x, groundTop - 132, random() < CORN.goldenChance);
    addCorn(x + 34, groundTop - 96, false);
  }

  function spawnPattern() {
    const patterns = STAGE_PATTERNS[state.stageIndex];
    const pattern = pick(random, patterns);
    const x = FIELD.width + 60;
    if (pattern === 'bale' || pattern === 'fence' || pattern === 'pumpkin' || pattern === 'oven') {
      addObstacle(pattern, x);
    } else if (pattern === 'bale-corn') {
      addObstacle('bale', x);
      addCornArc(x + OBSTACLE_DEFS.bale.width / 2, FIELD.groundY);
    } else if (pattern === 'oven-corn') {
      addObstacle('oven', x);
      addCornArc(x + OBSTACLE_DEFS.oven.width / 2, FIELD.groundY);
    } else if (pattern === 'fence-bale') {
      addObstacle('fence', x);
      addObstacle('bale', x + 130);
    } else if (pattern === 'double-bale') {
      addObstacle('bale', x);
      addObstacle('bale', x + 96);
      addCorn(x + 48, FIELD.groundY - 150, random() < CORN.goldenChance);
    } else if (pattern === 'pumpkin-fence') {
      addObstacle('pumpkin', x);
      addObstacle('fence', x + 140);
    } else if (pattern === 'oven-bale') {
      addObstacle('oven', x);
      addObstacle('bale', x + 170);
    } else if (pattern === 'fence-oven') {
      addObstacle('fence', x);
      addObstacle('oven', x + 150);
    }
    // A lone corn line on the ground keeps the stretches between patterns tasty.
    if (random() < 0.3) {
      const base = x + range(random, 220, 420);
      for (let i = 0; i < 3; i += 1) addCorn(base + i * 44, FIELD.groundY - CORN.height, random() < CORN.goldenChance);
    }
  }

  function burst(x, y, kind, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        kind,
        x,
        y,
        vx: range(random, -160, 60),
        vy: range(random, -260, -40),
        life: range(random, 0.4, 0.9),
        maxLife: 0.9,
        size: range(random, 4, 10),
        spin: range(random, -6, 6),
        angle: range(random, 0, 6.28),
      });
    }
  }

  function turkeyBox() {
    const t = state.turkey;
    const height = t.ducking ? TURKEY.duckHeight : TURKEY.height;
    return { x: t.x, y: t.feetY - height, width: TURKEY.width, height };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  /** Advance the world one fixed step. `move` is -1/0/1 (unused: the turkey
   *  always runs), `duck` holds the duck, `dash` requests a dash. Returns events. */
  function step(dt, duck, dash) {
    if (state.over) return 0;
    let events = 0;
    const t = state.turkey;
    state.time += dt;

    // The farmer's gap: a stumble closes it, clean running opens it again.
    state.cleanTime += dt;
    if (state.cleanTime > 2) state.gap = Math.min(FARMER.startGap, state.gap + FARMER.gapRecoverPerSecond * dt);

    // Speed grows with distance, and the dash multiplies it briefly.
    const targetSpeed = Math.min(SPEED.max, SPEED.start + state.distanceM * SPEED.perMetre);
    if (dash && t.dashCooldown <= 0 && t.onGround) {
      t.dashTime = TURKEY.dashTime;
      t.dashCooldown = TURKEY.dashCooldown;
    }
    if (t.dashTime > 0) t.dashTime -= dt;
    if (t.dashCooldown > 0) t.dashCooldown -= dt;
    state.speed = targetSpeed * (t.dashTime > 0 ? TURKEY.dashSpeed : 1);

    // Vertical motion: gravity pulls, the ground stops.
    t.vy += TURKEY.gravity * dt;
    t.feetY += t.vy * dt;
    if (t.feetY >= FIELD.groundY) {
      t.feetY = FIELD.groundY;
      t.vy = 0;
      t.onGround = true;
      t.jumpsUsed = 0;
    }
    t.ducking = duck && t.onGround;
    t.runPhase += (state.speed / 60) * dt;
    if (t.invuln > 0) t.invuln -= dt;
    if (t.shake > 0) t.shake -= dt;

    // Distance and score tick with the scroll.
    const moved = state.speed * dt;
    state.distancePx += moved;
    state.distanceM = state.distancePx / PX_PER_METRE;
    state.score += moved / PX_PER_METRE;

    const nextStage = stageIndexFor(state.distanceM);
    if (nextStage !== state.stageIndex) {
      state.stageIndex = nextStage;
      state.stageBanner = 2.2;
    }
    if (state.stageBanner > 0) state.stageBanner -= dt;

    // Spawn the next pattern. The gap between patterns stays wide enough
    // that the turkey always lands on clear ground: at least 560 px of
    // scroll between one pattern and the next, whatever the speed.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnPattern();
      const base = SPAWN.base[state.stageIndex];
      const timed = Math.max(SPAWN.min, base + range(random, -SPAWN.jitter, SPAWN.jitter));
      state.spawnTimer = Math.max(timed, 560 / state.speed);
    }

    // The farmer winds up, then throws a carving knife at head height. He
    // only starts a throw when the lane ahead is clear of obstacles, so the
    // turkey is never asked to jump and duck at the same moment: an obstacle
    // 320 px or more away cannot make the turkey jump before the knife,
    // thrown a second earlier, has flown past.
    const farmer = state.farmer;
    const throwInterval = Math.max(FARMER.throwMin, FARMER.throwBase - FARMER.throwPerStage * state.stageIndex);
    let laneClear = true;
    for (const obstacle of state.obstacles) {
      if (!obstacle.active) continue;
      const gap = obstacle.x - (t.x + TURKEY.width);
      if (gap > -40 && gap < 320) {
        laneClear = false;
        break;
      }
    }
    if (farmer.windup > 0) {
      farmer.windup -= dt;
      if (farmer.windup <= 0) {
        farmer.armUp = false;
        state.knives.push({
          x: t.x - state.gap + 70,
          y: FIELD.groundY - KNIFE.flyHeight,
          width: KNIFE.width,
          height: KNIFE.height,
          spin: 0,
          active: true,
        });
        events |= EVENT_THROW;
      }
    } else if (laneClear && state.gap > 200) {
      farmer.throwTimer -= dt;
      if (farmer.throwTimer <= 0) {
        farmer.throwTimer = throwInterval + range(random, -0.5, 0.8);
        farmer.windup = FARMER.windup;
        farmer.armUp = true;
      }
    }

    // Move everything left with the scroll; knives fly forward.
    const scroll = state.speed * dt;
    for (const obstacle of state.obstacles) {
      if (!obstacle.active) continue;
      obstacle.x -= scroll;
      if (obstacle.x + obstacle.width < -80) obstacle.active = false;
    }
    for (const knife of state.knives) {
      if (!knife.active) continue;
      knife.x += KNIFE.screenSpeed * dt;
      knife.spin += dt * 14;
      if (knife.x > FIELD.width + 80) knife.active = false;
    }
    for (const pickup of state.pickups) {
      if (!pickup.active) continue;
      pickup.x -= scroll;
      pickup.bob += dt * 5;
      if (pickup.x + pickup.width < -40) pickup.active = false;
    }
    for (const particle of state.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
      particle.angle += particle.spin * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);

    // A puff of dust at the turkey's feet while it runs.
    if (t.onGround && random() < 0.25) {
      state.particles.push({
        kind: 'dust', x: t.x + 8, y: FIELD.groundY - 4,
        vx: range(random, -40, -10), vy: range(random, -40, -10),
        life: 0.4, maxLife: 0.4, size: range(random, 3, 6), spin: 0, angle: 0,
      });
    }

    const box = turkeyBox();

    // Corn: collect on touch. A heart mends a life instead of scoring.
    for (const pickup of state.pickups) {
      if (!pickup.active) continue;
      if (overlaps(box, pickup)) {
        pickup.active = false;
        if (pickup.kind === 'heart') {
          state.lives = Math.min(LIVES, state.lives + 1);
          state.score += 15;
          state.lastGolden = true;
        } else {
          state.corn += 1;
          state.lastGolden = pickup.golden;
          state.score += pickup.golden ? CORN.goldenPoints : CORN.points;
        }
        events |= EVENT_COIN;
      }
    }

    // Obstacles: a dash smashes hay and pumpkins; anything else is a stumble.
    if (t.invuln <= 0) {
      for (const obstacle of state.obstacles) {
        if (!obstacle.active) continue;
        if (!overlaps(box, obstacle)) continue;
        if (t.dashTime > 0 && obstacle.smashable) {
          obstacle.active = false;
          state.score += OBSTACLE_DEFS[obstacle.kind].points;
          burst(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, 'hay', 14);
          events |= EVENT_SMASH;
          continue;
        }
        obstacle.active = false;
        state.lives -= 1;
        state.gap -= FARMER.hitGapLoss;
        state.cleanTime = 0;
        t.invuln = TURKEY.invulnerable;
        t.shake = 0.3;
        burst(t.x + 30, t.feetY - 50, 'feather', 12);
        events |= EVENT_HIT;
        break;
      }
    }

    // Knives: duck under them, or take the hit.
    if (t.invuln <= 0) {
      for (const knife of state.knives) {
        if (!knife.active) continue;
        if (!overlaps(box, knife)) continue;
        knife.active = false;
        state.lives -= 1;
        state.gap -= FARMER.hitGapLoss;
        state.cleanTime = 0;
        t.invuln = TURKEY.invulnerable;
        t.shake = 0.3;
        burst(t.x + 30, t.feetY - 50, 'feather', 12);
        events |= EVENT_HIT;
        break;
      }
    }

    // Escaped: the forest, 1500 metres out.
    if (state.distanceM >= ESCAPE_METRES) {
      state.over = true;
      state.escaped = true;
      state.cause = CAUSE_ESCAPED;
      events |= EVENT_OVER;
      return events;
    }

    // Caught: no lives left, or the farmer closed the gap.
    if (state.lives <= 0 || state.gap <= 0) {
      state.over = true;
      state.escaped = false;
      state.cause = CAUSE_CAUGHT;
      events |= EVENT_OVER;
      return events;
    }

    return events;
  }

  reset();

  return {
    get state() {
      return state;
    },
    reset,
    step,
    /** Launch the turkey upward: once from the ground, and once more in the
     *  air — the double jump that clears a pair of obstacles. */
    jump() {
      const t = state.turkey;
      if (state.over) return false;
      if (t.onGround) {
        t.vy = -TURKEY.jumpSpeed;
        t.onGround = false;
        t.ducking = false;
        t.jumpsUsed = 1;
        return true;
      }
      if (t.jumpsUsed < 2) {
        t.vy = -TURKEY.jumpSpeed;
        t.ducking = false;
        t.jumpsUsed = 2;
        return true;
      }
      return false;
    },
    /** The farmer's screen x, from the gap behind the turkey. */
    farmerX() {
      return state.turkey.x - state.gap - FARMER.width;
    },
  };
}
