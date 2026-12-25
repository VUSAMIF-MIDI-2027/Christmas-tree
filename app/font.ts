// The same 5x7 pixel alphabet as the downloadable Python program.
// Each base-32 digit represents one row of five pixels.
const alphabet: Record<string, string> = {
    "A":"ehhhvhh", "B":"uhhuhhu", "C":"ehggghe", "D":"uhhhhhu",
    "E":"vgguggv", "F":"vgguggg", "G":"ehgnhhe", "H":"hhhvhhh",
    "I":"e44444e", "J":"71111he", "K":"hikokih", "L":"ggggggv",
    "M":"hrllhhh", "N":"hhpljhh", "O":"ehhhhhe", "P":"uhhuggg",
    "Q":"ehhhlid", "R":"uhhukih", "S":"fgge11u", "T":"v444444",
    "U":"hhhhhhe", "V":"hhhhha4", "W":"hhhllla", "X":"hha4ahh",
    "Y":"hha4444", "Z":"v1248gv", "0":"ehjlphe", "1":"4c4444e",
    "2":"eh1248v", "3":"u11611u", "4":"26aiv22", "5":"vggu11u",
    "6":"egguhhe", "7":"v124888", "8":"ehhehhe", "9":"ehhf11e",
    " ":"0000000", ".":"0000040", ",":"0000048", "-":"000v000",
    "+":"044v440", "*":"04lel40", "#":"aavaava", "@":"ehllngf",
    "%":"op248j3", "&":"ci8clid", "^":"4ah0000", "=":"00v0v00",
    "<":"0248420", ">":"0842480", "|":"4444444", "/":"11248gg",
    "\\":"gg84211", "o":"00ehhhe", "x":"00ha4ah", "v":"00hhha4",
    "!":"4444404", "?":"eh12404", "'":"4400000", ":":"0040040",
    "(":"2488842", ")":"8422248", "[":"e88888e", "]":"e22222e",
    "_":"000000v", "$":"4fke5u4", '"':"aa00000",
    ";":"0040048", "~":"0009m00", "{":"348g843", "}":"o42124o",
    "\x60":"8400000", "Ą":"ehhvhhi", "Č":"a4ehghe", "Ę":"vgugv48",
    "Ė":"40vgugv", "Į":"e444e48", "Š":"a4fge1u",
    "Ų":"hhhhhe2", "Ū":"v0hhhhe", "Ž":"a4v248v",
};

function mask(symbol: string, width: number, height: number, title: boolean) {
  const shape = title && symbol === "Ė" ? "E" : title && symbol === "Ų" ? "U" : symbol;
  const pattern = alphabet[shape] ?? alphabet["?"];
  const dots: number[][] = [];
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 5; x++) {
      if (parseInt(pattern[y], 32) & (16 >> x)) dots.push([x - 2, y - 3]);
    }
  }
  if (title && symbol === "Ė") dots.push([0, -5]);
  if (title && symbol === "Ų") dots.push([1, 4], [1, 5], [2, 5]);

  const result = new Float32Array(width * height);
  for (let i = 0; i < result.length; i++) {
    const x = ((i % width + 0.5) / width - 0.5) * 6.7;
    const y = ((Math.floor(i / width) + 0.5) / height - 0.5) * (title ? 12 : 9.5);
    let ink = 0, glow = 0;
    for (const [px, py] of dots) {
      const dx = Math.abs(px - x), dy = Math.abs(py - y);
      if (title) ink = Math.max(ink, Math.min(1, (.56 - Math.max(dx, dy)) * width / 6.7));
      else ink += Math.max(0, 1 - dx) * Math.max(0, 1 - dy);
      glow += Math.exp((title ? -.92 : -.165) * (dx * dx + dy * dy));
    }
    result[i] = Math.min(1, .88 * ink + .045 * glow);
  }
  return result;
}

// Cache individual glyphs only. All positions, occlusion and light levels
// are calculated for the current time, including on very long runs.
export function makeFont(width: number, height: number, kind: "tree" | "cat" | "title") {
  const masks = new Map<string, Float32Array>();
  const tiles = new Map<number, Uint32Array>();
  return function stamp(buffer: Uint32Array, x: number, y: number, glyph: string, rgb: number, light: number) {
    const level = Math.max(0, Math.min(32, Math.round(16 * light)));
    const key = ((rgb * 64 + level) * 65536) + glyph.charCodeAt(0);
    let tile = tiles.get(key);
    if (!tile) {
      let shape = masks.get(glyph);
      if (!shape) {
        shape = mask(glyph, width, height, kind === "title");
        masks.set(glyph, shape);
      }
      const pixels = new Uint8ClampedArray(width * height * 4);
      const cat = kind === "cat" && rgb !== 0x0e1121;
      const base = rgb === 0xffca2d ? .55 : .43;
      for (let i = 0; i < shape.length; i++) {
        const intensity = shape[i] * level / 16;
        const shine = 225 * Math.max(0, intensity - 1);
        for (let k = 0; k < 3; k++) {
          const channel = (rgb >> (16 - 8 * k)) & 255;
          const value = intensity * channel + shine;
          pixels[i * 4 + k] = cat ? .76 * value + channel * base * level / 16 : value;
        }
        pixels[i * 4 + 3] = 255;
      }
      tile = new Uint32Array(pixels.buffer);
      tiles.set(key, tile);
    }
    for (let row = 0, i = 0; row < height; row++) {
      let dest = (y + row) * 1080 + x;
      for (let col = 0; col < width; col++) buffer[dest++] = tile[i++];
    }
  };
}
