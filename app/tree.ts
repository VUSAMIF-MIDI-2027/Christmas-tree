type Put = (x: number, y: number, z: number, char: string, color: number, light?: number) => void;

const { sin, cos, sqrt, floor, round, max, min, imul } = Math;
export const STAR_AT = 11.8;
const tau = Math.PI * 2, tip = 14, base = 54, tilt = .12, center = 44.5;
const snow = 0xd8e4ff, gold = 0xffbb38, warm = 0xffebb5, ruby = 0xff2b3e, amber = 0xfa8c1b;
const greens = [0x16b961, 0x16b961, 0x45d891, 0x0c9d45];
const ornaments = [ruby, amber, ruby, snow, ruby, amber, ruby];
const star = ["    *    ", "   +@+   ", "*##@@@##*", " +#@@@#+ ", "  #@@@#  ", "  @* *@  ", " +     + "];

// Match Python's random.Random(7), including the bit draws made by choice().
// This generator only runs when building the model.
function generator() {
  const state = new Uint32Array(624);
  state[0] = 19650218;
  for (let i = 1; i < 624; i++) {
    const n = state[i - 1];
    state[i] = imul(1812433253, n ^ (n >>> 30)) + i;
  }
  let i = 1;
  for (let k = 0; k < 1247; k++) {
    const n = state[i - 1], first = k < 624;
    state[i] = (state[i] ^ imul(n ^ (n >>> 30), first ? 1664525 : 1566083941)) + (first ? 7 : -i);
    if (++i === 624) {
      state[0] = state[623];
      i = 1;
    }
  }
  state[0] = 0x80000000;
  i = 0;
  function next() {
    const y = (state[i] & 0x80000000) | (state[(i + 1) % 624] & 0x7fffffff);
    let n = state[i] = state[(i + 397) % 624] ^ (y >>> 1) ^ ((y & 1) ? 0x9908b0df : 0);
    i = (i + 1) % 624;
    n ^= n >>> 11;
    n ^= (n << 7) & 0x9d2c5680;
    n ^= (n << 15) & 0xefc60000;
    return (n ^ (n >>> 18)) >>> 0;
  }
  function random(a = 0, b = 1) {
    const u = ((next() >>> 5) * 67108864 + (next() >>> 6)) / 9007199254740992;
    return a + (b - a) * u;
  }
  function choice(size: number) {
    const shift = Math.clz32(size);
    let index;
    do { index = next() >>> shift; } while (index >= size);
    return index;
  }
  return { random, choice };
}

function radius(y: number) {
  return 3.5 + 23.5 * max(0, (y - tip) / (base - tip)) ** 1.06;
}

function bauble(put: Put, x: number, y: number, z: number, r: number, color: number) {
  put(x, y - .68 * r - .3, z, "o", gold, .9);
  const cx = round(x + center), cy = round(y);
  for (let row = cy - 2; row <= cy + 2; row++) {
    for (let col = cx - 3; col <= cx + 3; col++) {
      const dx = (col - center - x) / r, dy = (row - y) / (.68 * r);
      const d = 1 - dx * dx - dy * dy;
      if (d <= 0) continue;
      const light = .51 + .49 * sqrt(d) - .32 * dx - .31 * dy;
      const ch = "oO#@"[min(3, max(0, floor(light * 3)))];
      if ((dx + .37) ** 2 + (dy + .43) ** 2 < .085) put(col - center, row, z + r, "*", warm, 1.3);
      else put(col - center, row, z + r * sqrt(d), ch, color, light);
    }
  }
}

function drawStar(put: Put, age: number) {
  const flash = max(0, 1 - age / .9);
  for (let k = 0; k < 8; k++) {
    const a = k * tau / 8, reach = 6.5 + 13 * flash + sin(3 * age + k);
    for (let j = 3; j < round(reach); j++) {
      put(-.5 + j * cos(a), 10 + j * sin(a) * .67, 51, j === 4 ? "+" : ".", warm, (.5 + flash) * (1 - j / reach));
    }
  }
  for (let j = 0; j < star.length; j++) {
    for (let i = 0; i < star[j].length; i++) {
      const ch = star[j][i];
      if (ch !== " ") put(i - 4.5, 7 + j, 52, ch, 0xffde57, 1.18 + .16 * sin(4 * age + i - j) + .5 * flash);
    }
  }
}

export function makeTree() {
  const { random, choice } = generator();
  const needles: [number, number, number, string, number, number, number][] = [];
  const lights: [number, number, number, number, number][] = [];
  const garland: [number, number, number, number, string, number][] = [];
  const balls: [number, number, number, number, number, number][] = [];
  const chars = "xv+*o%#@&^/\\=<>o%x&@#";
  for (let level = 0; level < 24; level++) {
    const y = tip + (base - tip) * level / 23, branches = 6 + floor(level / 2);
    for (let b = 0; b < branches; b++) {
      const angle = (b + random(-.12, .12)) * tau / branches + level * 2.4;
      const length = radius(y) * random(.91, 1.07), droop = random(.4, 1.7), shade = random(.67, 1.03);
      for (let i = 0; i < floor(13 + 1.75 * length); i++) {
        const f = random(), side = random(-1, 1);
        const a = angle + side * (.85 - .44 * f) * tau / branches;
        const r = length * (.64 + .36 * f - .06 * side * side);
        const h = max(tip - 1, y - 2.35 + (2.35 + droop) * f + random(-.56, .56));
        const born = 1.1 + 5 * (base - h) / (base - tip);
        const char = chars[choice(chars.length)], green = greens[choice(4)];
        const value = shade * random(.62, 1.1) * (.75 + .35 * f), snowy = random() < .012;
        needles.push([r * sin(a), r * cos(a), h, snowy ? "*" : char, snowy ? snow : green, value, born]);
      }
      if (random() < .67) lights.push([length * sin(angle), length * cos(angle), y + droop, random(), random(0, tau)]);
    }
  }
  for (let i = 0; i < 1100; i++) {
    const u = i / 1099, a = 3.75 * tau * u + .4;
    const y = base - 1.6 - 35.8 * u + .62 * cos(5 * a), r = radius(y) + .85;
    garland.push([r * sin(a), r * cos(a), y, u, "o@*+%#"[choice(6)], random(.79, 1.23)]);
  }
  for (let i = 0; i < 32; i++) {
    const y = tip + 4.1 + 35.5 * (i / 32) ** .68, a = i * 2.4 + .8, r = radius(y) - .5;
    balls.push([r * sin(a), r * cos(a), y, random(1.7, 2.6), ornaments[i % 7], random()]);
  }

  return function drawTree(t: number, put: Put) {
    if (t < .8) return;
    const angle = 17.2 * (Math.PI / 180) * t, c = cos(angle), s = sin(angle);
    for (let y = base - 1; y <= 59; y++) {
      for (let x = -2; x <= 2; x++) put(x - .5, y, 0, "|", 0x964f2d, .8 - .1 * x);
    }
    for (const [x0, z0, y, ch, green, value, born] of needles) {
      const age = t - born;
      if (age < 0) continue;
      const x = c * x0 + s * z0, z = c * z0 - s * x0;
      const power = value * (.82 + (.35 * z - .33 * x) / (3.4 + .6 * (y - tip)));
      if (age < .19) put(x, y + z * tilt, z, "#", snow, 1.25 - age * 3.5);
      else put(x, y + z * tilt, z, ch, green, power);
    }
    for (const [x0, z0, y, u, ch, value] of garland) {
      const age = t - 6.25 - u * 2.23;
      if (age < 0) break;
      const x = c * x0 + s * z0, z = c * z0 - s * x0;
      put(x, y + z * tilt, z, ch, age < .25 ? snow : gold, value + .14 * sin(4 * t + u * 98));
    }
    for (const [x0, z0, y, r, color, delay] of balls) {
      const age = t - 7.6 - delay * 1.9;
      if (age <= 0) continue;
      const x = c * x0 + s * z0, z = c * z0 - s * x0;
      bauble(put, x, y + z * tilt, z, r * min(1, age * 4), color);
    }
    for (const [x0, z0, y, delay, phase] of lights) {
      if (t <= 8.6 + delay * 1.8) continue;
      const x = c * x0 + s * z0, z = c * z0 - s * x0;
      const blink = (.5 + .5 * sin(3.2 * t + phase)) ** 3;
      put(x, y + z * tilt, z + .6, blink > .5 ? "*" : "+", warm, .65 + .9 * blink);
    }
    if (t >= STAR_AT) drawStar(put, t - STAR_AT);
  };
}
