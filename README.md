# First to pass: reverse the lines of a file

[![make.fun · u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/Mahgal/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/Mahgal/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)

Entry for the make.fun bounty of the same name. Free entry,
verified from the official kit: `competition.yaml` and
`RULES.txt` both state there is no entry fee. The gate is
the input's lines in reverse order, byte for byte, from
`/input/<id>.in` to `/output/<id>.out`: LF is the only line
end, a CR is content, a trailing LF ends the last line
without adding an empty one, and every line keeps exactly
its bytes.

The program works on raw bytes and never decodes, so BOMs,
NULs, combining marks and astral characters travel with
their line untouched; one `indexOf` sweep records line
starts and the lines are copied back-to-front into a single
pre-sized buffer.

## Run

`node main.ts` reverses the file in `$MAKEFUN_INPUT_DIR`
(default `/input`) into `$MAKEFUN_OUTPUT_DIR` (default
`/output`); `node main.ts <path>` writes the reversal to
stdout; `node main.ts --selftest` checks the corners,
cross-checks 200 generated files against a reference
implementation, and exercises the million-line, empty-run
and wide-line bounds.

Deterministic output, standard library only.

MIT licensed; see `LICENSE`.
