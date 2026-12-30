// Makes the font in src/dom/blank-font.ts, in which every character is an empty glyph.
// Usage: node scripts/build-blank-font.ts, which prints it in base64.

const EM = 1000;
/** BLANK_WIDTH in blank-font.ts. */
const ADVANCE = 500;
const ASCENT = 900;
const DESCENT = 230;

const bytes = (size: 2 | 4, values: number[]): Buffer => Buffer.concat(values.map((value) => {
  const part = Buffer.alloc(size);
  size === 2 ? part.writeUInt16BE(value & 0xffff) : part.writeUInt32BE(value >>> 0);
  return part;
}));
const u16 = (...values: number[]): Buffer => bytes(2, values);
const u32 = (...values: number[]): Buffer => bytes(4, values);

/** Family, style, full name and PostScript name. */
const NAMES: [number, string][] = [[1, 'B'], [2, 'R'], [4, 'B'], [6, 'B']];

const TABLES: Record<string, Buffer> = {
  'OS/2': Buffer.concat([
    u16(3, ADVANCE, 400, 5, 0, ...Array<number>(10).fill(0), 0), Buffer.alloc(10), u32(0, 0, 0, 0), Buffer.from('none'),
    u16(0x40, 0x20, 0xffff, ASCENT, -DESCENT, 0, ASCENT, DESCENT), u32(1, 0), u16(500, 700, 0, 0x20, 0),
  ]),
  // Format 13: all characters from the space on have glyph 1.
  cmap: Buffer.concat([u16(0, 1, 3, 10), u32(12), u16(13, 0), u32(28, 0, 1), u32(0x20, 0x10ffff - 2, 1)]),
  glyf: Buffer.alloc(1),
  head: Buffer.concat([u32(0x10000, 0x10000, 0, 0x5f0f3cf5), u16(3, EM), Buffer.alloc(16), u16(0, 0, 0, 0, 0, 8, 2, 0, 0)]),
  hhea: Buffer.concat([u32(0x10000), u16(ASCENT, -DESCENT, 0, ADVANCE, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1)]),
  hmtx: u16(ADVANCE, 0, 0),
  loca: u16(0, 0, 0),
  maxp: Buffer.concat([u32(0x10000), u16(2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)]),
  name: Buffer.concat([
    u16(0, NAMES.length, 6 + 12 * NAMES.length), ...NAMES.map(([id], i) => u16(3, 1, 0x409, id, 2, i * 2)), ...NAMES.map(([, name]) => u16(name.charCodeAt(0))),
  ]),
  post: Buffer.concat([u32(0x30000, 0), u16(-100, 50), u32(0, 0, 0, 0, 0)]),
};

const padded = (table: Buffer): Buffer => Buffer.concat([table, Buffer.alloc((4 - (table.length % 4)) % 4)]);
function sumOf(table: Buffer): number {
  let sum = 0;
  const all = padded(table);
  for (let i = 0; i < all.length; i += 4) sum = (sum + all.readUInt32BE(i)) >>> 0;
  return sum;
}

const tables = Object.entries(TABLES);
const directory: Buffer[] = [];
let offset = 12 + 16 * tables.length;
let head = 0;
for (const [tag, table] of tables) {
  directory.push(Buffer.from(tag), u32(sumOf(table), offset, table.length));
  if (tag === 'head') head = offset;
  offset += padded(table).length;
}
const font = Buffer.concat([
  u32(0x10000), u16(tables.length, 128, 3, tables.length * 16 - 128), ...directory, ...tables.map(([, table]) => padded(table)),
]);
font.writeUInt32BE((0xb1b0afba - sumOf(font)) >>> 0, head + 8);
console.log(font.toString('base64'));
