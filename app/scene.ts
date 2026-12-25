import { makeFont } from "./font";
import { makeTree } from "./tree";
import { drawCat } from "./cat";

const { sin, cos, round } = Math;
const colors = [0xff3447, 0xffdf57, 0x45d891];
const cols = 90, rows = 84;
const width = cols * 12, height = rows * 20;

export function createScene(canvas: HTMLCanvasElement, en: boolean) {
  const ctx = canvas.getContext("2d", { alpha: false })!;
  const layer = document.createElement("canvas");
  layer.width = width;
  layer.height = height;
  const surface = layer.getContext("2d")!;
  const image = surface.createImageData(width, height);
  const buffer = new Uint32Array(image.data.buffer);
  const tree = makeTree();
  const needle = makeFont(12, 20, "tree");
  const fur = makeFont(6, 9, "cat");
  const lines = en
    ? ["VU SA MIF WISHES YOU", "MERRY CHRISTMAS!", "2026"]
    : ["VU SA MIF LINKI", "LINKSMŲ KALĖDŲ!", "2026"];
  const captions = lines.map((text, i) => {
    const step = Math.min([39, 50, 43][i], Math.floor(width * .81 / text.length));
    const w = round(step * .69 * .85), h = round(step * 1.38 * .85);
    const spacing = w + step - round(step * .69);
    return {
      text, spacing, start: [13, 14.53, 16.51][i], duration: [1.35, 1.8, .81][i],
      left: Math.floor((width - spacing * text.length + spacing - w) / 2),
      top: round((69.5 + 5 * i) * 20 - h / 2),
      stamp: makeFont(w, h, "title"),
    };
  });

  // One depth buffer for the rotating tree. Gifts and the cat use a second,
  // finer character grid, so a present can pass both behind and in front.
  const depth = new Float32Array(cols * rows);
  const glyphs: string[] = new Array(depth.length);
  const shades = new Uint32Array(depth.length);
  const power = new Float32Array(depth.length);
  function put(x: number, y: number, z: number, glyph: string, rgb: number, light = 1) {
    const col = round(x + 46.5), row = round(y + 2);
    if (col < 0 || col >= cols || row < 0 || row >= rows) return;
    const i = row * cols + col;
    if (z < depth[i]) return;
    depth[i] = z;
    glyphs[i] = glyph;
    shades[i] = rgb;
    power[i] = light;
  }

  function dot(x: number, y: number, glyph: string, rgb: number, light = 1, z = 0) {
    const col = 32 + round(x), row = round(y);
    if (col < 0 || col >= 180 || row < 0 || row >= 40) return;
    const top = 960 + row * 9;
    if (z < 0 && depth[Math.floor((top + 4.5) / 20) * cols + (col >> 1)] > z) return;
    fur(buffer, col * 6, top, glyph, rgb, light);
  }

  function lettering(t: number) {
    captions.forEach(({text, left, top, stamp, spacing, start, duration}, line) => {
      if (t < start) return;
      const count = Math.min(text.length, 1 + Math.floor((t - start) * text.length / duration));
      for (let j = 0; j < count; j++) {
        if (text[j] === " ") continue;
        const color = colors[((j >> 1) + (line === 2 ? 2 : 0)) % 3];
        const reveal = count < text.length && j === count - 1;
        stamp(buffer, left + j * spacing, top, text[j], color,
          reveal ? 1.7 : 1.22 + .1 * sin(2.4 * (t - start) - j * .33));
      }
      if (line === 2) {
        for (const sign of [-1, 1]) {
          for (let j = 10; j < 10 + count * 2; j++) {
            needle(buffer, 534 + sign * j * 12, 1580, "-", 0xffbb38, .72 - .036 * (j - 10));
          }
          needle(buffer, 534 + sign * 96, 1580, "*", colors[1], 1.2 + .22 * sin(t * 4));
        }
      }
    });
  }

  const snow = Array.from({length: 2400}, () => ({
    x: Math.random(), y: Math.random(), size: Math.random() ** 2, phase: Math.random() * 6.28,
  }));
  let w = 0, h = 0, scale = 1, offset = 0;
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = round(w * ratio);
    canvas.height = round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.imageSmoothingQuality = "medium";
    const reserved = w < 700 ? Math.min(h * .14, 88) : 0;
    scale = Math.min(w / width, (h - reserved) / height);
    offset = (h + reserved - height * scale) / 2;
  }

  // Extend the snowfall over the entire viewport, beyond the portrait scene.
  function weather(t: number) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#d9e7ff";
    const count = Math.min(snow.length, Math.ceil(w * h / 1300));
    const horizon = offset + 1030 * scale;
    for (let i = 0; i < count; i++) {
      const flake = snow[i];
      const y = (flake.y * (h + 8) + (14 + 31 * flake.size) * t) % (h + 8) - 4;
      const x = flake.x * w + 9 * sin(.78 * t + flake.phase) + 4 * sin(.013 * y);
      const size = .6 + flake.size * 1.3;
      const fade = Math.max(.075, Math.min(1, (horizon + 110 - y) / 150));
      ctx.globalAlpha = fade * (.49 + .32 * sin((1.8 + flake.size) * t + flake.phase)) * (.44 + .55 * flake.size);
      ctx.fillRect(x, y, size, size);
      if (flake.size > .5) {
        ctx.globalAlpha *= .56;
        ctx.fillRect(x - size, y + size * .25, size * 3, size * .5);
        ctx.fillRect(x + size * .25, y - size, size * .5, size * 3);
      }
    }
    ctx.fillStyle = "#96afe9";
    for (let i = 0; i < 1750; i++) {
      const f = snow[i];
      const x = 2 * f.x - 1, y = 2 * f.y - 1;
      const fade = 1 - x * x - y * y;
      if (fade <= 0) continue;
      ctx.globalAlpha = .52 * fade * (.6 + .4 * cos(1.7 * t + f.phase));
      ctx.fillRect(w / 2 + round(x * 65) * 12 * scale, offset + (1150 + round(y * 10) * 20) * scale,
        (2 + 6 * f.size) * scale, Math.max(.85, 2 * scale));
    }
    ctx.globalAlpha = 1;
  }

  function draw(t: number) {
    buffer.fill(0);
    depth.fill(-100);
    tree(t, put);
    for (let i = 0; i < depth.length; i++) {
      if (depth[i] > -100) {
        needle(buffer, (i % cols) * 12, Math.floor(i / cols) * 20, glyphs[i], shades[i], power[i]);
      }
    }
    drawCat(t, dot);
    lettering(t);
    surface.putImageData(image, 0, 0);
    weather(t);
    ctx.drawImage(layer, (w - width * scale) / 2, offset, width * scale, height * scale);
  }
  return { resize, draw };
}
