const fs = process.getBuiltinModule('fs');
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = fs.readdirSync(inDir)[0];
let s = fs.readFileSync(inDir + '/' + name, 'latin1');

// Pass 1: API keys. [-\w] is exactly [A-Za-z0-9_-].
s = s.replace(/(?:sk|pk|mfk)_[-\w]{12,}/g, '[KEY]');

// Pass 2: emails, anchored on '@'. For each '@', the local part is the
// maximal run of local characters ending just before it (bounded by the
// previous match), and the domain match ends after the rightmost dot in
// the domain-character run that is followed by at least two letters,
// with at least one domain character before that dot. That is exactly
// what the greedy email pattern with backtracking selects.
const LOCAL = new Uint8Array(256);
const DOM = new Uint8Array(256);
const LET = new Uint8Array(256);
// Only ASCII codes can be local/domain/letter chars, so fill 0..127;
// lookups for latin1 codes 128..255 correctly read the zero entries.
for (let c = 0; c < 128; c++) {
  const alpha = (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
  const digit = c >= 48 && c <= 57;
  if (alpha || digit || c === 46 || c === 95 || c === 37 || c === 43 || c === 45) LOCAL[c] = 1;
  if (alpha || digit || c === 46 || c === 45) DOM[c] = 1;
  if (alpha) LET[c] = 1;
}
let at = s.indexOf('@');
if (at >= 0) {
  let out = '';
  let last = 0;
  const n = s.length;
  while (at >= 0) {
    let a = at;
    while (a > last && LOCAL[s.charCodeAt(a - 1)]) a--;
    let end = -1;
    if (a < at) {
      let d = at + 1;
      while (d < n && DOM[s.charCodeAt(d)]) d++;
      for (let p = d - 1; p > at + 1; p--) {
        if (s.charCodeAt(p) === 46) {
          let q = p + 1;
          while (q < d && LET[s.charCodeAt(q)]) q++;
          if (q - p >= 3) { end = q; break; }
        }
      }
    }
    if (end > 0) {
      out += s.slice(last, a) + '[EMAIL]';
      last = end;
      at = s.indexOf('@', end);
    } else {
      at = s.indexOf('@', at + 1);
    }
  }
  if (last) s = out + s.slice(last);
}

// Pass 3: 16-digit cards, four groups of four with optional single
// '-' or ' ' gaps, word boundaries on both sides.
s = s.replace(/\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g, '[CARD]');

fs.writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), s, 'latin1');
process.exit(0);
