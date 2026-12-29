// Last-Line Deduper: keep the last copy of every distinct line, in the
// order of those last appearances, comparing lines byte for byte.
//
// The file is walked from the end backwards over its raw bytes. Short
// lines (up to 6 bytes) are packed into one exact integer key; longer
// lines are keyed by their bytes read as a one-byte-per-character
// string, which a Set compares in full. Kept line ranges are collected
// while walking, then written out forwards into one output buffer.

const fs = require('node:fs');
const path = require('node:path');

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let inName = '';
const names = fs.readdirSync(inDir);
for (let i = 0; i < names.length; i++) {
  if (names[i].endsWith('.in')) {
    inName = names[i];
    break;
  }
}

const buf = fs.readFileSync(path.join(inDir, inName));
const seen = new Set();
const kept = []; // flat pairs of start, end offsets, last line first
let total = 0; // bytes of the answer, counted while walking

// buf ends with one LF, so the last line ends at index buf.length - 1.
// `end` is always the index of the LF that ends the current line.
let end = buf.length - 1;
while (end >= 0) {
  const start = buf.lastIndexOf(0x0a, end - 1) + 1;
  const len = end - start;
  let key;
  if (len <= 6) {
    let k = len;
    for (let i = start; i < end; i++) k = k * 256 + buf[i];
    key = k;
  } else {
    key = buf.toString('latin1', start, end);
  }
  if (!seen.has(key)) {
    seen.add(key);
    kept.push(start);
    kept.push(end);
    total += len + 1;
  }
  end = start - 1;
}

const out = Buffer.allocUnsafe(total);
let pos = total;
for (let i = 0; i < kept.length; i += 2) {
  const start = kept[i];
  const len = kept[i + 1] - start;
  pos -= len + 1;
  buf.copy(out, pos, start, kept[i + 1]);
  out[pos + len] = 0x0a;
}

const outName = inName.slice(0, inName.length - 3) + '.out';
fs.writeFileSync(path.join(outDir, outName), out);
