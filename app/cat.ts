type Dot = (
  x: number,
  y: number,
  glyph: string,
  color: number,
  light?: number,
  depth?: number,
) => void;

const { abs, ceil, cos, exp, floor, hypot, max, min, PI, sin } = Math;
const TAU = 2 * PI;
const GIFTS_AT = 9.55;
const FINISHED = 17.5;
const TAKE = FINISHED + 1;
const TAKE_ANGLE = -0.33;
const ORBIT_RADIUS = 30.5;
const SPEED = 17.2 * (PI / 180);
const FUR = 0xeff6ff, SHADE = 0xadc2e7, EYES = 0xffca2d, INK = 0x0e1121;
const SNOW = 0xd8e4ff, MINT = 0x45d891, RUBY = 0xff2b3e, GOLD = 0xffbb38;
const LEMON = 0xffde57, WARM = 0xffebb5, BLUE = 0x3d6eff, VIOLET = 0xa85ffa;

// Each slot keeps its original half-width, height, paper and ribbon colors.
const PACKAGES = [
  [9, 13, RUBY, GOLD], [9, 13, BLUE, LEMON], [8, 11, MINT, RUBY],
  [8, 10, GOLD, RUBY], [9, 12, BLUE, SNOW], [8, 10, VIOLET, SNOW],
];
const HITS = [0, 0.68, 1.83];
const GAZE = [
  [0, 0, 0, 0], [0.7, 0, 0, 0],
  [1.45, -1, 0.6, -0.09], [2.65, -1, 0.8, -0.12],
  [3.55, 0.92, 0.35, 0.08], [4.8, 1, 0.45, 0.05],
  [5.45, 0.06, 0, 0], [6.25, 0.06, 0, 0],
  [6.92, -0.76, 0.35, -0.07], [7.77, -0.76, 0.35, -0.07],
  [8.75, 1, 1, 0.13], [10.4, 0.94, 0.9, 0.06],
  [11.15, 0, 0, 0], [11.7, 0, 0, 0],
];
const PAW_PLAY = [
  [0, 14, 21, 0.47], [0.35, 11, 17, 0.2], [0.67, 18, 24, 1],
  [0.97, 23, 26, 1.05], [1.24, 14, 21, 0.47], [1.54, 16, 17, 0.57],
  [1.82, 23, 24, 1.06], [2.12, 18, 19, 0.57], [2.38, 15, 20, 0.36],
  [2.63, 20, 24, 0.88], [3.18, 14, 21, 0.47],
];
const BOX_PLAY = [
  [0, 25, 38, 0.12, 0], [0.17, 25, 38, 0.12, 0.8], [0.36, 25, 38, 0.12, 0],
  [0.67, 25, 38, 0.12, 0], [1, 32, 38, 0.42, 2.4], [1.23, 32, 38, 0.42, -0.8],
  [1.53, 32, 38, 0.42, 0], [1.82, 32, 38, 0.42, 0], [1.97, 31, 36, 0.3, -1.7],
  [2.19, 31, 38, 0.31, 0.9], [2.39, 31, 38, 0.31, 0], [2.63, 31, 38, 0.31, 0],
  [2.88, 28, 37, 0.22, -1.6], [3.18, 25, 38, 0.12, 0],
];

// Python rounds halfway values to the nearest even integer.
function round(x: number) {
  const n = floor(x);
  return x - n === 0.5 ? n + (n & 1) : Math.round(x);
}

function ease(t: number, a: number, b: number) {
  const u = min(1, max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

function tween(t: number, keys: number[][]) {
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b[0]) {
      const u = ease(t, a[0], b[0]);
      return a.slice(1).map((v, j) => v + (b[j + 1] - v) * u);
    }
  }
  return keys[keys.length - 1].slice(1);
}

function orbit(t: number, slot: number) {
  const angle = TAKE_ANGLE + SPEED * (t - TAKE) + TAU * slot / PACKAGES.length;
  const x = 2 * (90 / 2 + 2 - 16 + ORBIT_RADIUS * sin(angle));
  const z = ORBIT_RADIUS * cos(angle);
  return { slot, x, y: 26.4 + 0.3 * z, z, angle };
}

const target = orbit(TAKE, 0);
const REACH = [
  [-1, 5, 37, 0], [-0.64, 6, 36, 0.12], [-0.28, 15, 17, 0.64],
  [0, target.x - 17, target.y - 14, 1.22],
];

function choreography(t: number) {
  const since = t - TAKE;
  if (since < 0) return { paw: tween(since, REACH), stolen: null, q: -1 };
  if (since < 0.78) {
    const pull = ease(since, 0.045, 0.78);
    const x = target.x + (25 - target.x) * pull + 0.55 * sin(TAU * since / 0.78);
    const y = target.y + (38 - target.y) * pull - 2 * sin(PI * pull);
    return {
      paw: [x - 17 + 6 * pull, y - 14 - 3 * pull, 1.22 - 0.75 * pull],
      stolen: [x, y, target.angle + (0.12 - target.angle) * pull, -2.35 * sin(PI * pull)],
      q: -1,
    };
  }
  const q = (since - 0.78) % 3.18;
  return { paw: tween(q, PAW_PLAY), stolen: tween(q, BOX_PLAY), q };
}

/** Draw with x relative to the cat, using a 40-row grid twice the tree's resolution. */
export function drawCat(t: number, dot: Dot) {
  const { paw: [px, py, lean], stolen, q } = choreography(t);

  function fur(x: number, y: number, light = 1, color = FUR) {
    const index = (17 * x + 7 * y + x * y) % 13;
    dot(x, y, "@M&8#N%BW#Q@0"[(index + 13) % 13], color, light);
  }

  function limb(ax: number, ay: number, bx: number, by: number, radius: number, color: number) {
    const steps = max(1, round(1.6 * hypot(ax - bx, ay - by)));
    for (let n = 0; n <= steps; n++) {
      const x = round(ax + (bx - ax) * n / steps);
      const y = round(ay + (by - ay) * n / steps);
      for (let dx = -4; dx <= 4; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
          if (dx * dx + 2.1 * dy * dy <= radius ** 2) {
            fur(x + dx, y + dy, 1.08 - 0.066 * dy, color);
          }
        }
      }
    }
  }

  function gift(slot: number, x: number, bottom: number, angle: number, rock: number, depth?: number) {
    const age = t - GIFTS_AT - 0.29 * slot;
    if (age <= 0) return;
    const [half, fullHeight, paper, ribbon] = PACKAGES[slot];
    const height = round(fullHeight * ease(age, 0, 0.45));
    const top = bottom - height;
    for (let face = 0; face < 4; face++) {
      const a = angle + face * TAU / 4;
      const c = cos(a), s = sin(a);
      if (c < 0.00001) continue;
      const left = x + (s - c) * half, right = x + (s + c) * half;
      for (let col = ceil(left); col < ceil(right); col++) {
        const u = (col - left) / c - half;
        const z = half * c - u * s;
        const foot = round(bottom + 0.1 * (z - half * 0.7));
        const band = abs(u) < 1.95;
        const color = band ? ribbon : age < 0.14 ? SNOW : paper;
        const light = 0.72 + 0.26 * c - 0.19 * s;
        for (let j = 0; j <= height; j++) {
          const dx = rock * j / max(1, height);
          const shade = j === 0 || j === height - 3 ? 0.7 : 1;
          dot(col + dx, foot - j, band || j >= height - 2 ? "#" : "@", color, light * shade, depth);
        }
        dot(col + rock, foot - height - 1, "#", color, 1.12, depth);
      }
    }
    if (age <= 0.22) return;
    const knot = x + rock;
    let bounce = 0;
    if (depth === undefined) {
      for (const hit of HITS) {
        if (q >= hit) bounce += 2.5 * exp(-7 * (q - hit)) * sin(18 * (q - hit));
      }
    }
    if (slot === 0) {
      let tipX = knot - 17, tipY = top - 1;
      if (depth === undefined) {
        if (q < 0 || q >= 2.63) {
          tipX = px;
          tipY = py;
        } else {
          tipX = knot - 11;
          tipY = top - 1 + bounce - 3 * (1 - ease(q, 0, 0.26));
        }
      }
      for (let j = 0; j < 34; j++) {
        const u = j / 33;
        dot(knot + (tipX - knot) * u, top - 1 + (tipY - top + 1) * u - 1.6 * sin(PI * u),
          j % 2 ? "~" : "*", LEMON, 1.2, depth);
      }
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 24; j++) {
        const a = j * TAU / 24;
        const dx = (slot === 0 ? 3.1 : 2.35) * (1 + cos(a));
        dot(knot + side * dx, top - 1 - 0.45 * dx + 1.25 * sin(a) + bounce * dx / 7,
          "o", ribbon, 1.25, depth);
      }
    }
    for (let dx = -1; dx <= 1; dx++) dot(knot + dx, top - 1, "@", ribbon, 1.45, depth);
    if (depth === undefined) {
      for (const hit of HITS) {
        const f = (q - hit) / 0.52;
        if (f < 0 || f >= 1) continue;
        for (let j = 0; j < 5; j++) {
          const a = 0.3 + j * 0.6;
          dot(x - 4 + 12 * f * cos(a), top - 4 - 10 * f * sin(a) + 2 * f * f,
            j % 2 ? "*" : "+", j % 2 ? WARM : GOLD, 1.65 * (1 - f));
        }
      }
    }
  }

  // Never redistribute the remaining gifts. The empty slot keeps rotating.
  if (t > GIFTS_AT) {
    const orbiting = [];
    for (let i = stolen ? 1 : 0; i < PACKAGES.length; i++) orbiting.push(orbit(t, i));
    orbiting.sort((a, b) => a.z - b.z);
    for (const { slot, x, y, z, angle } of orbiting) gift(slot, x, y, angle, 0, z);
    if (stolen) gift(0, stolen[0], stolen[1], stolen[2], stolen[3]);
  }

  // Tail, body and forepaw.
  for (let k = 0; k <= 64; k++) {
    const u = k / 64;
    const x = round(-9 - 12 * sin(2.27 * u) - 1.6 * u ** 3 * sin(1.7 * t + lean));
    const y = round(34 + 1.6 * sin(TAU * u) - 6.7 * u ** 3 + u ** 3 * cos(1.7 * t) - 3 * lean * u * u);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (dx * dx + 2 * dy * dy <= 6.5) {
          fur(x + dx, y + dy, 0.9 - 0.09 * dy, dy > 0 ? SHADE : FUR);
        }
      }
    }
  }
  for (let y = 12; y <= 38; y++) {
    let w = 8.15 + 5.65 * exp(-(((y - 30) / 8.2) ** 2));
    w += 0.23 * sin(2.4 * t) - 0.65 * max(0, y - 33) ** 1.6;
    const spine = round(6 * lean * max(0, (33 - y) / 21));
    for (let x = -15; x <= 15; x++) {
      const d = abs(x);
      if (d <= w && y < 36) {
        const light = 0.81 + 0.31 * (1 - d / w) + 0.08 * x / w;
        fur(x + spine, y, light, y < 16 || d > 0.87 * w ? SHADE : FUR);
      }
      if (y >= 25 && x < 0) {
        const leg = abs(d - (4.5 + 0.045 * (y - 25)));
        if (leg < (y >= 37 ? 3.3 : 2.85)) fur(x, y, 1.1 - 0.09 * leg);
        else if (leg < 3.65 && y < 36) fur(x, y, 0.73, SHADE);
      }
    }
  }
  const elbowX = 5 + 0.4 * (px - 5), elbowY = 30 - 0.27 * (37 - py);
  limb(5 + 3 * lean, 22 + 2 * lean, elbowX, elbowY, 2.7, SHADE);
  limb(elbowX, elbowY, px, py, 2.55, FUR);
  limb(px, py, px + 0.5, py, 3.1, FUR);

  // Turn toward the ribbon just before reaching for it.
  let [turn, up, tilt] = tween(t % 11.7, GAZE);
  const attention = ease(t, TAKE - 1.42, TAKE - 0.47);
  turn += attention * (0.98 - turn);
  up += attention * (-0.94 - up);
  tilt += attention * (-0.14 - 0.1 * lean - tilt);
  const hx = 2.85 * turn + 6.4 * lean;
  const hy = 10.1 - 0.85 * up + 0.2 * sin(2.4 * t) + 3.9 * lean;
  const c = cos(tilt), s = sin(tilt);
  const blink = min(1, abs((t + 0.95) % 3.85 - 1.925) * 7.5);
  for (let y = 0; y < 24; y++) {
    for (let x = -17; x < 28; x++) {
      const u = (x - hx) * c - (y - hy) * 1.4 * s;
      const v = (y - hy) * c + (x - hx) * s / 1.4;
      const near = (u >= 0 ? 1 : -1) * turn;
      const d = (u / 10.5) ** 2 + (v / 6.45) ** 2;
      const tip = 9.1 - 1.45 * near;
      const h = v + 9.25 - 0.45 * near;
      if (h >= 0 && h < 8 && tip - 1.15 * h <= abs(u) && abs(u) < tip + 0.65 + 0.16 * h) {
        const inside = h > 2 && tip - 0.75 * h < abs(u) && abs(u) < tip - 0.45;
        fur(x, y, inside ? 0.85 : 1.12, inside ? SHADE : FUR);
      }
      if (d <= 1) fur(x, y, 1.2 - 0.26 * d + 0.08 * u / 10);
    }
  }
  const rows = blink < 0.37 ? ["-----"] : blink < 0.77
    ? [" ----- ", "-@o|o@-", " ----- "]
    : [" -ooo- ", "-@*|o@-", "-@@|@@-", "-oo|oo-", " -ooo- "];
  for (const eye of [-1, 1]) {
    const ex = 2.8 * turn + eye * (4.25 - 0.45 * turn ** 2);
    const ey = -0.14 - 0.6 * up;
    const x = round(hx + c * ex + 1.4 * s * ey);
    const y = round(hy + c * ey - s * ex / 1.4);
    for (let dy = 0; dy < rows.length; dy++) {
      const row = rows[dy];
      for (let dx = 0; dx < row.length; dx++) {
        const ch = row[dx];
        if (ch === " ") continue;
        const dark = ch === "-" || ch === "|";
        const color = dark ? INK : ch === "*" ? SNOW : EYES;
        const light = dark ? 5 : ch === "*" ? 22 : abs(dy - 2) < 2 ? 17 : 11;
        dot(x + dx - floor(row.length / 2), y + dy - floor(rows.length / 2), ch, color, light / 16);
      }
    }
  }
  dot(round(hx + turn * 3.85), round(hy + 2.6 - 0.4 * up), "v", INK, 12 / 16);
}
