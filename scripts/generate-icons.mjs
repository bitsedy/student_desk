import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) {
    c = (c >>> 8) ^ CRC_TABLE[(c ^ buf[i]) & 0xff];
  }
  return (c ^ -1) >>> 0;
}

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter None
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

function insideRoundedRect(x, y, rx, ry, rw, rh, rad) {
  if (x < rx || x >= rx + rw || y < ry || y >= ry + rh) return false;
  const cx = Math.max(rx + rad, Math.min(x, rx + rw - rad));
  const cy = Math.max(ry + rad, Math.min(y, ry + rh - rad));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= rad * rad;
}

function drawIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const s = (v) => (v / 64) * size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 15,
        g = 118,
        b = 110,
        a = 255; // #0F766E

      // Subtle top-left highlight gradient for depth without noise
      const t = (x + y) / (2 * size);
      r = Math.round(13 + t * 4);
      g = Math.round(130 - t * 22);
      b = Math.round(121 - t * 18);

      // Left open page (#F8FAFC)
      if (insideRoundedRect(x, y, s(15), s(16), s(16), s(32), s(3))) {
        r = 248;
        g = 250;
        b = 252;
      }
      // Right open page (#CCFBF1)
      if (insideRoundedRect(x, y, s(33), s(16), s(16), s(32), s(3))) {
        r = 204;
        g = 251;
        b = 241;
      }
      // Text lines on left page
      if (
        insideRoundedRect(x, y, s(19), s(23), s(8), s(2.5), s(1)) ||
        insideRoundedRect(x, y, s(19), s(29), s(8), s(2.5), s(1)) ||
        insideRoundedRect(x, y, s(19), s(35), s(6), s(2.5), s(1))
      ) {
        r = 15;
        g = 118;
        b = 110;
      }
      // Text lines on right page
      if (
        insideRoundedRect(x, y, s(37), s(23), s(8), s(2.5), s(1)) ||
        insideRoundedRect(x, y, s(37), s(29), s(6), s(2.5), s(1))
      ) {
        r = 15;
        g = 118;
        b = 110;
      }
      // Amber focus badge (#D97706) with teal ring
      const dx = x - s(46);
      const dy = y - s(45);
      const dist = Math.hypot(dx, dy);
      if (dist <= s(9.5) && dist > s(7)) {
        r = 15;
        g = 118;
        b = 110;
      } else if (dist <= s(7)) {
        r = 217;
        g = 119;
        b = 6;
      }

      const idx = (y * size + x) * 4;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = a;
    }
  }
  return encodePng(size, size, buf);
}

const outDir = path.resolve("public/icons");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "icon-192.png"), drawIcon(192));
fs.writeFileSync(path.join(outDir, "icon-512.png"), drawIcon(512));
fs.writeFileSync(path.join(outDir, "apple-touch-icon.png"), drawIcon(180));
console.log("Generated PWA PNG icons in public/icons/");
