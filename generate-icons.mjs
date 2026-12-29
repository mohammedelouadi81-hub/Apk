import { deflateSync } from 'node:zlib';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function png(size, maskable = false) {
  const pixels = Buffer.alloc(size * size * 4);
  const scale = size / 512;
  const artScale = maskable ? 0.72 : 1;
  const set = (x, y, color) => {
    x = Math.floor(x * scale);
    y = Math.floor(y * scale);
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    pixels[i] = color[0];
    pixels[i + 1] = color[1];
    pixels[i + 2] = color[2];
    pixels[i + 3] = 255;
  };
  const polygon = (points, color) => {
    const scaled = points.map(([x, y]) => [
      (256 + (x - 256) * artScale) * scale,
      (256 + (y - 256) * artScale) * scale
    ]);
    const low = Math.max(0, Math.floor(Math.min(...scaled.map(p => p[1]))));
    const high = Math.min(size, Math.ceil(Math.max(...scaled.map(p => p[1]))));
    for (let y = low; y < high; y++) {
      const intersections = [];
      for (let i = 0; i < scaled.length; i++) {
        const [x1, y1] = scaled[i];
        const [x2, y2] = scaled[(i + 1) % scaled.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y))
          intersections.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
      }
      intersections.sort((a, b) => a - b);
      for (let i = 0; i + 1 < intersections.length; i += 2)
        for (let x = Math.max(0, Math.floor(intersections[i])); x < Math.min(size, intersections[i + 1]); x++)
          set(x / scale, y / scale, color);
    }
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = (x + y) / (size * 2);
      set(x / scale, y / scale, [
        Math.round(48 - 31 * t),
        Math.round(39 - 22 * t),
        Math.round(102 - 70 * t)
      ]);
    }
  }
  polygon([[256, 74], [72, 438], [440, 438]], [56, 54, 76]);
  polygon([[256, 116], [240, 170], [272, 170]], [255, 196, 61]);
  polygon([[232, 198], [214, 259], [250, 259]], [255, 196, 61]);
  polygon([[203, 296], [182, 366], [224, 366]], [255, 196, 61]);
  polygon([[84, 385], [214, 317], [322, 317], [428, 385], [428, 420], [84, 420]], [14, 13, 27]);
  polygon([[125, 373], [156, 319], [190, 299], [288, 288], [323, 301], [370, 354], [406, 374], [406, 398], [125, 398]], [255, 57, 133]);
  polygon([[190, 316], [290, 305], [310, 313], [339, 347], [166, 347]], [20, 40, 62]);
  polygon([[236, 311], [224, 347], [302, 347], [272, 313]], [49, 75, 103]);
  polygon([[84, 432], [428, 432], [428, 442], [84, 442]], [55, 214, 232]);
  return encodePng(size, pixels);
}

function encodePng(size, pixels) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = data => {
    let c = 0xffffffff;
    for (const byte of data) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (name, data) => {
    const type = Buffer.from(name);
    const out = Buffer.alloc(data.length + 12);
    out.writeUInt32BE(data.length, 0);
    type.copy(out, 4);
    data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, data.length + 8)), data.length + 8);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  const scanlines = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    pixels.copy(scanlines, row + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(scanlines)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

await mkdir(resolve(root, 'icons'), { recursive: true });
for (const [name, size, maskable] of [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true]
]) {
  await writeFile(resolve(root, 'icons', name), png(size, maskable));
}
