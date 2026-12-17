import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const files = readdirSync(inDir);
const name = files.find((f) => f.endsWith('.in')) || files[0];
const data = JSON.parse(readFileSync(inDir + '/' + name, 'utf8'));

const NEED = /[",\n\r]/;
const QUOTE = /"/g;
function esc(s) {
  return NEED.test(s)
    ? '"' + (s.indexOf('"') < 0 ? s : s.replace(QUOTE, '""')) + '"'
    : s;
}

// Column registry: dotted name -> column index (null-prototype so keys
// like __proto__ / constructor are ordinary entries).
const colNames = [];
const colIdx = Object.create(null);

// Path trie: each node caches its dotted name and (once seen as a leaf)
// its column index, so repeated shapes never rebuild name strings.
// A node only claims a column when it holds a leaf value, so nested
// objects and empty objects name no column. Different paths that join
// to the same dotted name ({"a.b":1} vs {"a":{"b":2}}) resolve through
// colIdx to the same column.
const root = { name: '', idx: -1, kids: Object.create(null) };

function leafIdx(node) {
  let idx = colIdx[node.name];
  if (idx === undefined) {
    idx = colNames.length;
    colIdx[node.name] = idx;
    colNames.push(node.name);
  }
  node.idx = idx;
  return idx;
}

function walk(obj, node, row) {
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = obj[k];
    let child = node.kids[k];
    if (child === undefined) {
      child = node.kids[k] = {
        name: node.name === '' ? k : node.name + '.' + k,
        idx: -1,
        kids: Object.create(null),
      };
    }
    if (v !== null && typeof v === 'object') {
      if (Array.isArray(v)) {
        row.push(child.idx < 0 ? leafIdx(child) : child.idx, esc(JSON.stringify(v)));
      } else {
        walk(v, child, row);
      }
    } else if (typeof v === 'string') {
      row.push(child.idx < 0 ? leafIdx(child) : child.idx, esc(v));
    } else if (v === null) {
      row.push(child.idx < 0 ? leafIdx(child) : child.idx, '');
    } else {
      // number or boolean: String() matches JSON.stringify here
      row.push(child.idx < 0 ? leafIdx(child) : child.idx, String(v));
    }
  }
}

// Rows as flat [columnIndex, escapedCell, ...] arrays.
const rows = new Array(data.length);
for (let i = 0; i < data.length; i++) {
  const row = [];
  walk(data[i], root, row);
  rows[i] = row;
}

// Default JS string sort = UTF-16 code-unit order, as specified.
const sorted = colNames.slice().sort();
const nCols = sorted.length;
const pos = new Int32Array(nCols);
for (let i = 0; i < nCols; i++) pos[colIdx[sorted[i]]] = i;

const lines = new Array(rows.length + 1);
lines[0] = sorted.map(esc).join(',');
const cells = new Array(nCols).fill('');
for (let i = 0; i < rows.length; i++) {
  const row = rows[i];
  // Scatter into the reusable cells array, rewriting each column index
  // to its sorted position so the reset pass needs no second lookup.
  for (let j = 0; j < row.length; j += 2) cells[row[j] = pos[row[j]]] = row[j + 1];
  lines[i + 1] = cells.join(',');
  for (let j = 0; j < row.length; j += 2) cells[row[j]] = '';
}

writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', lines.join('\n') + '\n');
