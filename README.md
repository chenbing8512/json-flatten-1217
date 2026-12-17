[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce) [![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/chenbing8512/json-flatten-1217/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard) [![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/chenbing8512/json-flatten-1217/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

# Fastest Nested JSON Flattener to Dotted CSV

`main.ts` (Node.js 22, standard library only) reads the sole `/input/<id>.in`
file (or `$MAKEFUN_INPUT_DIR` under grade-local), flattens each object's
nested plain objects into dotted column names, and writes the CSV table to
`/output/<id>.out` (or `$MAKEFUN_OUTPUT_DIR`).

Speed approach: one `JSON.parse`, then a recursive walk guided by a path
trie that caches each dotted name and its column index, so repeated shapes
never rebuild name strings. Column identity is resolved through a
null-prototype map keyed by the full dotted name, so `{"a.b": 1}` and
`{"a": {"b": 2}}` share one column and keys like `__proto__` are ordinary.
A trie node claims a column only when it holds a leaf (string, number,
boolean, null, or array via `JSON.stringify`), so nested and empty objects
name no column. Cells are CSV-escaped once at creation (quoted exactly when
they contain a comma, quote, LF, or CR, with internal quotes doubled),
columns are ordered with JavaScript's default UTF-16 string sort, and rows
are scattered into a reusable cells array and emitted with `join`, LF after
every line including the last.
