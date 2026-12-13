import { BeadMap, BeadTemplate } from '../types/beads';
import { cellKey } from '../utils/gridMath';

function parseAsciiPattern(
  rows: string[],
  legend: Record<string, string>,
  rowOffset = 0,
  colOffset = 0
): BeadMap {
  const beads: BeadMap = {};
  rows.forEach((line, rIdx) => {
    for (let cIdx = 0; cIdx < line.length; cIdx++) {
      const ch = line[cIdx];
      const colorId = legend[ch];
      if (colorId) {
        beads[cellKey(rIdx + rowOffset, cIdx + colOffset)] = { colorId };
      }
    }
  });
  return beads;
}

export const PRESET_TEMPLATES: BeadTemplate[] = [
  {
    id: 'preset-strawberry',
    title: 'いちごのチャーム',
    category: 'くだもの',
    tray: { cols: 16, rows: 16, layout: 'hex' },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    isPreset: true,
    beads: parseAsciiPattern(
      [
        '......GG......',
        '....GGGGGG....',
        '...GG.GG.GG...',
        '...RRRRRRRR...',
        '..RRWRRRWRRR..',
        '.RRRRRRRRRRRR.',
        '.RRWRRRRRRWRR.',
        '.RRRRRWRRRRRR.',
        '..RRRRRRRRRR..',
        '..RRWRRRRWRR..',
        '...RRRRRRRR...',
        '....RRRRRR....',
        '.....RRRR.....',
        '......RR......',
      ],
      {
        G: 's-green',
        R: 's-red',
        W: 's-yellow',
      },
      1,
      1
    ),
  },
  {
    id: 'preset-cat',
    title: 'みけねこ',
    category: 'どうぶつ',
    tray: { cols: 16, rows: 16, layout: 'hex' },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    isPreset: true,
    beads: parseAsciiPattern(
      [
        '..OO......BB..',
        '.OPO......BPB.',
        '.OOOOWWWWBBBB.',
        '.OOOWWWWWWWBB.',
        '.OWWWWWWWWWWW.',
        '.WWKWWWWWWKWW.',
        '.WWWWWPPWWWWW.',
        '.BWWWWWWWWWWB.',
        '..WWWWWWWWWW..',
        '...WWWWWWWW...',
        '..WWWWWWWWWW..',
        '..WWWOOWWBBW..',
        '..WWWOOWWBBW..',
        '...WWWWWWWW...',
      ],
      {
        O: 's-orange',
        B: 's-brown',
        P: 's-pink',
        W: 's-white',
        K: 's-black',
      },
      1,
      1
    ),
  },
  {
    id: 'preset-rainbow',
    title: 'にじとくも',
    category: 'モチーフ',
    tray: { cols: 20, rows: 16, layout: 'hex' },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    isPreset: true,
    beads: parseAsciiPattern(
      [
        '.....RRRRRRRR.....',
        '...RRROOOOOORRR...',
        '..RROOYYYYYYOORR..',
        '.RROYYGGGGGGYYOOR.',
        '.ROYGGSSSSSSGGYOR.',
        'ROYGSBBBBBBBBSGYOR',
        'ROYGSPPPPPPPPSGYOR',
        'ROYGSP......PSGYOR',
        'WWWWWW......WWWWWW',
        'WWWWWWWW..WWWWWWWW',
        '.WWWWWW....WWWWWW.',
      ],
      {
        R: 's-red',
        O: 's-orange',
        Y: 's-yellow',
        G: 's-lime',
        S: 's-sky',
        B: 's-blue',
        P: 's-purple',
        W: 's-white',
      },
      2,
      1
    ),
  },
  {
    id: 'preset-tiara',
    title: 'キラキラティアラ',
    category: 'アクセサリー',
    tray: { cols: 18, rows: 14, layout: 'hex' },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    isPreset: true,
    beads: parseAsciiPattern(
      [
        '.......YY.......',
        '......YJJY......',
        '...Y..YYYY..Y...',
        '..YPY.YPPY.YPY..',
        '.YYYYYYYYYYYYYY.',
        'YAAYYPYYYYPYYAAY',
        'YYYYYYYYYYYYYYYY',
        '.YYYYYYYYYYYYYY.',
      ],
      {
        Y: 't-yellow',
        J: 'j-pink',
        P: 'j-blue',
        A: 'j-purple',
      },
      3,
      1
    ),
  },
  {
    id: 'preset-penguin',
    title: 'こおりのペンギン',
    category: 'どうぶつ',
    tray: { cols: 16, rows: 16, layout: 'square' },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    isPreset: true,
    beads: parseAsciiPattern(
      [
        '....NNNNNN....',
        '...NNNNNNNN...',
        '..NNWWNNWWNN..',
        '..NWKWNNWKWN..',
        '..NWWOOOOOWWN.',
        '..NNWOOOOWWN..',
        '...NNNNNNNN...',
        '..NNWWWWWWNN..',
        '.NNNWWWWWWNNN.',
        '.N.NWWWWWW.N..',
        '...NWWWWWW....',
        '...NNWWWWNN...',
        '..OOO....OOO..',
      ],
      {
        N: 's-blue',
        W: 's-white',
        K: 's-black',
        O: 's-orange',
      },
      1,
      1
    ),
  },
  {
    id: 'preset-dino',
    title: 'みどりのきょうりゅう',
    category: 'どうぶつ',
    tray: { cols: 18, rows: 16, layout: 'square' },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    isPreset: true,
    beads: parseAsciiPattern(
      [
        '........GGGGGG..',
        '.......GGGGGKG..',
        '......GGGGGGGG..',
        '.....GGGGGGGG...',
        '....LGGGG.......',
        '...GGGGGGGG.....',
        '..LGGGGGGGGG....',
        '.GGGGGGGGGGGG...',
        'GGGGGGGGYGGGG...',
        '.GGGGGGGGYGG....',
        '..GGGGGGGG......',
        '...GGG..GGG.....',
        '...GGG..GGG.....',
      ],
      {
        G: 's-green',
        L: 's-lime',
        K: 's-black',
        Y: 's-yellow',
      },
      1,
      1
    ),
  },
];
