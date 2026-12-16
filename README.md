# Fastest Log Secret Redactor: Mask PII & Keys

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/bal-mond/log-redactor-20261217/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/bal-mond/log-redactor-20261217/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

`main.ts` (Node 22, standard library only) reads the only file in `/input`,
redacts API keys, email addresses and 16-digit card numbers in that exact
order, and writes `/output/<id>.out` byte-for-byte identical apart from the
`[KEY]` / `[EMAIL]` / `[CARD]` replacements.

How it is fast:

- Byte-preserving latin1 decode/encode instead of UTF-8: every pattern
  character is ASCII and no byte >= 0x80 is a word character or in any pattern
  class, so semantics are identical and untouched bytes round-trip exactly.
- Keys and cards use the spec regexes (key class written as `[\w-]`).
- The email regex rescans every word hunting for `@` (~63 ms of the ~79 ms
  transform on the 1.8 MB practice log). It is replaced by an equivalent
  scan: try each `@` left to right, take the maximal local-character run
  ending at it as the local part, and end the domain at the rightmost dot
  with 2+ letters after it. That pass drops to ~2 ms.

Tested:

- All 4 kit examples (ex1-brief, ex2-edges, ex3-blank-lines, p1-practice)
  byte-exact against the reference outputs.
- 540,000 fuzz cases (token soup, character soup, raw latin1 bytes,
  non-ASCII/CRLF, digit runs, key/email/card near-misses) identical to the
  spec's three-regex pipeline.
- Practice log (1,821,294 bytes): transform ~10 ms vs ~79 ms for the plain
  three-regex UTF-8 reference; whole process median 158 ms vs 229 ms
  (21 interleaved runs, Node startup included).
- Adversarial inputs (2 MB of `a`, `a@b.` x500k, `@` x1M, `a@b.co1 ` x200k)
  all finish the email pass in under 100 ms.
