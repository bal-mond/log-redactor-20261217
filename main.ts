import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

// Byte-preserving latin1: every pattern character is ASCII and no byte >= 0x80
// is a word character or in any pattern class, so regex/scanner semantics on
// the latin1 string match the UTF-8 text exactly, and writing latin1 returns
// the untouched bytes unchanged.
const name = readdirSync('/input')[0];
let s = readFileSync('/input/' + name, 'latin1')
  .replace(/(?:sk|pk|mfk)_[\w-]{12,}/g, '[KEY]');

// Email pass. The spec regex /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g
// rescans every word looking for '@'. Equivalent scan: a match contains
// exactly one '@'; for that '@' the local part is the maximal run of local
// characters ending at it (clamped to the search cursor), and the domain part
// ends at the rightmost dot that still has 2+ letters after it (the regex's
// greedy domain giving back characters), taking the whole letter run as TLD.
// '@'s are tried left to right, which gives the regex's leftmost match, and
// the cursor resumes right after each match, so matches never overlap.
// Class table bits: 1 = email local, 2 = email domain, 4 = letter.
const T = new Uint8Array(256);
for (let c = 65; c <= 90; c++) T[c] = 7;
for (let c = 97; c <= 122; c++) T[c] = 7;
for (let c = 48; c <= 57; c++) T[c] = 3;
T[46] = 3; T[95] = 1; T[37] = 1; T[43] = 1; T[45] = 3;
{
  const n = s.length, out = [];
  let last = 0, cursor = 0;
  for (;;) {
    const p = s.indexOf('@', cursor);
    if (p < 0) break;
    let st = p;
    while (st > cursor && (T[s.charCodeAt(st - 1)] & 1)) st--;
    let end = -1;
    if (st < p) {
      let e = p + 1;
      while (e < n && (T[s.charCodeAt(e)] & 2)) e++;
      for (let d = e - 1; d >= p + 2; d--) {
        if (s.charCodeAt(d) === 46) {
          let t = d + 1;
          while (t < e && (T[s.charCodeAt(t)] & 4)) t++;
          if (t - d >= 3) { end = t; break; }
        }
      }
    }
    if (end > 0) { out.push(s.slice(last, st), '[EMAIL]'); last = cursor = end; }
    else cursor = p + 1;
  }
  out.push(s.slice(last));
  s = out.join('');
}

s = s.replace(/\b(?:\d{4}[- ]?){3}\d{4}\b/g, '[CARD]');
writeFileSync('/output/' + name.slice(0, -3) + '.out', s, 'latin1');
