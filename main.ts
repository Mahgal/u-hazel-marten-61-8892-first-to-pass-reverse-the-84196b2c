// First to pass: reverse the lines of a file.
//
// Write the input's lines in reverse order, byte for byte:
//
//   - a line ends at LF (U+000A) and nowhere else; a CR
//     before an LF, alone mid-line or alone on a line, is
//     content and is written back where it was, and so are
//     VT, FF, U+0085, U+2028 and U+2029;
//   - a trailing LF ends the last line - no empty line
//     follows it - while a last line with no LF is a line
//     all the same and gains one in the answer;
//   - every line keeps exactly its bytes: leading/trailing
//     blanks, tabs, NUL and other control characters,
//     combining marks and a leading U+FEFF all travel with
//     their line, nothing decoded, trimmed or repaired;
//   - an empty file gives an empty file, still written.
//
// Method: work on the raw bytes and never decode. LF is
// ASCII and no byte of a multi-byte UTF-8 sequence can
// equal an ASCII byte, so the LF bytes in the buffer are
// exactly the line ends, whatever scripts, emoji, BOMs or
// NULs the file holds - and a character split across any
// chunk boundary can never be mangled because there are
// no chunks and no text. One indexOf sweep records every
// line's start offset in a growable Uint32Array, then the
// lines are copied back-to-front into a single pre-sized
// output buffer (input length, plus one byte when the
// file lacks its final LF), each followed by one LF.
// No per-line strings, no recursion, no argument spread,
// no quadratic front-insertion: a million lines and ten
// megabytes are one linear pass each way, far inside the
// tightest caps (7s for 999,996 empty lines, 10s largest).
//
// Grader layout: reads the one $MAKEFUN_INPUT_DIR/<id>.in
// (fallback /input), writes $MAKEFUN_OUTPUT_DIR/<id>.out
// (fallback /output) with writeFileSync, so the answer is
// on disk before the program ends. Given a file path as
// its argument instead, it writes the reversal to stdout,
// as the brief's own wording describes. --selftest checks
// the corners and a reference implementation on generated
// cases without touching the grader's layout.

import {
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { join } from "node:path";

const LF = 10; // \n

export function solve(buf: Buffer): Buffer {
  const len = buf.length;
  if (len === 0) return Buffer.alloc(0);

  // Start offset of every line. The brief bounds a file at
  // 1,000,000 lines; start with room for that and grow only
  // if a stranger file ever asks for more, so correctness
  // never depends on the bound.
  let starts = new Uint32Array(1_000_001);
  let lines = 1;
  starts[0] = 0;
  let at = buf.indexOf(LF);
  while (at !== -1) {
    if (at + 1 < len) {
      if (lines === starts.length) {
        const bigger = new Uint32Array(starts.length * 2);
        bigger.set(starts);
        starts = bigger;
      }
      starts[lines++] = at + 1;
    }
    at = buf.indexOf(LF, at + 1);
  }

  const endsWithLf = buf[len - 1] === LF;
  const out = Buffer.alloc(len + (endsWithLf ? 0 : 1));
  let used = 0;
  for (let line = lines - 1; line >= 0; line--) {
    const start = starts[line];
    // A line's content stops before its LF: the next line's
    // start minus one, or the file's end (minus its final
    // LF when it has one) for the last line.
    const end =
      line + 1 < lines ? starts[line + 1] - 1 : endsWithLf ? len - 1 : len;
    if (end > start) {
      buf.copy(out, used, start, end);
      used += end - start;
    }
    out[used++] = LF;
  }
  return out.subarray(0, used);
}

// A slow, literal transcription of the brief over decoded
// text, kept only so --selftest can cross-check the byte
// sweep against an independent reading of the rules. It
// decodes with ignoreBOM so a leading U+FEFF survives as
// the character the brief says it is.
function reference(buf: Buffer): Buffer {
  const text = new TextDecoder("utf-8", { ignoreBOM: true }).decode(buf);
  if (text.length === 0) return Buffer.alloc(0);
  const lines = text.split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  lines.reverse();
  return Buffer.from(lines.join("\n") + "\n", "utf8");
}

function selftest(): number {
  const cases: Array<[string, string]> = [
    ["", ""],
    ["\n", "\n"],
    ["\n\n", "\n\n"],
    ["a\n\n", "\na\n"],
    ["a\nb", "b\na\n"],
    ["a\nb\n", "b\na\n"],
    ["a\r\nb", "b\na\r\n"],
    ["a\r\nb\r\n", "b\r\na\r\n"],
    ["one\ntwo\nthree\n", "three\ntwo\none\n"],
    ["single", "single\n"],
    ["  padded  \n\ttabbed\t\n   \n", "   \n\ttabbed\t\n  padded  \n"],
    ["\uFEFFfirst\nsecond\n", "second\n\uFEFFfirst\n"],
    ["a\u0000b\nc\u0007d\n", "c\u0007d\na\u0000b\n"],
    ["x\u000By\nz\u000Cw\n", "z\u000Cw\nx\u000By\n"],
    ["p\u0085q\nr\u2028s\nt\u2029u\n", "t\u2029u\nr\u2028s\np\u0085q\n"],
    ["e\u0301\n\u{1F600} smile\n\u4E2D\u6587\n", "\u4E2D\u6587\n\u{1F600} smile\ne\u0301\n"],
    ["\r\n\r\n", "\r\n\r\n"],
    ["\r", "\r\n"],
    ["a\n\n\nb\n", "b\n\n\na\n"],
  ];
  for (const [input, expected] of cases) {
    const buf = Buffer.from(input, "utf8");
    const got = solve(buf);
    if (!got.equals(Buffer.from(expected, "utf8"))) {
      throw new Error(
        `case ${JSON.stringify(input)}: got ${JSON.stringify(got.toString("utf8"))}, ` +
          `want ${JSON.stringify(expected)}`,
      );
    }
    if (!reference(buf).equals(got)) {
      throw new Error(`reference disagrees on ${JSON.stringify(input)}`);
    }
  }

  // Deterministic generated cross-check: lines built from
  // the awkward characters plus decoys, with and without a
  // final LF, compared against the reference twice over.
  let seed = 0x84196b2c;
  const next = (): number => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
  const alphabet = [
    "a", " ", "\t", "\r", "\u0000", "\uFEFF", "é", "e\u0301",
    "\u{1F600}", "\u4E2D", "\u2028", ",", '"', "\\",
  ];
  for (let trial = 0; trial < 200; trial++) {
    const lineCount = (next() * 60) | 0;
    const lines: string[] = [];
    for (let line = 0; line < lineCount; line++) {
      const length = (next() * 30) | 0;
      let text = "";
      for (let i = 0; i < length; i++) {
        text += alphabet[(next() * alphabet.length) | 0];
      }
      lines.push(text);
    }
    let whole = lines.join("\n");
    if (lines.length > 0 && next() < 0.5) whole += "\n";
    const buf = Buffer.from(whole, "utf8");
    const first = solve(buf);
    const second = solve(buf);
    if (!first.equals(second)) throw new Error("output not deterministic");
    if (!first.equals(reference(buf))) {
      throw new Error(`byte sweep disagrees with reference on trial ${trial}`);
    }
  }

  // The wide corners the bounds allow: a million lines,
  // a run of empty lines, one very long line.
  const many = Buffer.from("x\n".repeat(1_000_000), "utf8");
  if (!solve(many).equals(many)) throw new Error("million identical lines");
  const empties = Buffer.from("\n".repeat(999_996) + "tail\n", "utf8");
  const emptiesWant = Buffer.from("tail\n" + "\n".repeat(999_996), "utf8");
  if (!solve(empties).equals(emptiesWant)) throw new Error("empty-line run");
  const wide = Buffer.from("y".repeat(2_000_000) + "\nshort\n", "utf8");
  const wideWant = Buffer.from("short\n" + "y".repeat(2_000_000) + "\n", "utf8");
  if (!solve(wide).equals(wideWant)) throw new Error("wide line");

  console.log(
    `selftest ok: ${cases.length} fixed cases, 200 generated files ` +
      `cross-checked, million-line / empty-run / wide-line corners`,
  );
  return 0;
}

function main(argv: string[]): number {
  if (argv.includes("--selftest")) return selftest();
  if (argv.length > 0) {
    // The brief's own interface: path in, reversal to
    // stdout. writeSync, not process.stdout.write, so a
    // multi-megabyte answer cannot be cut short by the
    // process.exit below - the exact failure the rules
    // warn a stream-plus-exit program hits every time.
    const answer = solve(readFileSync(argv[0]));
    let written = 0;
    while (written < answer.length) {
      written += writeSync(1, answer, written, answer.length - written);
    }
    return 0;
  }
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const names = readdirSync(inputDir).filter((name) => name.endsWith(".in"));
  if (names.length !== 1) {
    throw new Error(`expected one .in file in ${inputDir}, found ${names.length}`);
  }
  const answer = solve(readFileSync(join(inputDir, names[0])));
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, names[0].slice(0, -3) + ".out"), answer);
  return 0;
}

process.exit(main(process.argv.slice(2)));
