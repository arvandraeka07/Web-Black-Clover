import type { Appearance, Gender } from '../types/game';

export interface PixelPortraitProps {
  appearance: Appearance;
  /** Dipertahankan untuk kompatibilitas: warna atribut tidak lagi mengubah jubah chibi. */
  attribute?: string;
  variant?: 'portrait' | 'full';
  /** Bila diisi, SVG diumumkan ke pembaca layar sebagai gambar. */
  label?: string;
  className?: string;
  /** Membuat rambut belakang (bob) untuk karakter perempuan. */
  gender?: Gender;
  /** Tanda lahir kecil di pipi (opsional). */
  birthmark?: boolean;
}

const ROBE = '#2d3561';
const ROBE_LIGHT = '#3a4680';
const ROBE_DARK = '#20274a';
const TRIM = '#e0b063';
const TRIM_DARK = '#b3843c';
const TRIM_LIGHT = '#ffe6a6';
const SHIRT = '#f3ead4';
const BOOT = '#262c4a';
const BOOT_LIGHT = '#3b4370';
const LASH = '#221b33';
const PUPIL = '#14101f';
const MOUTH = '#a4493f';
const BIRTHMARK = '#f2a23d';
const WHITE = '#ffffff';
const FALLBACK_SKIN = '#ffd9b0';
const FALLBACK_HAIR = '#2a2740';
const FALLBACK_EYE = '#7a4a22';

type Rgb = [number, number, number];
/** Rentang kolom inklusif [awal, akhir] untuk satu baris piksel. */
type Span = [number, number];
type SpanRows = Span[][];

function parseHex(hex: string): Rgb | null {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length !== 6) return null;
  const n = Number.parseInt(h, 16);
  if (Number.isNaN(n)) return null;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: Rgb): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** Campur warna hex dengan target (0..1) untuk turunan bayangan/kilau. */
function mix(hex: string, target: Rgb, amount: number): string {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  return toHex([
    rgb[0] + (target[0] - rgb[0]) * amount,
    rgb[1] + (target[1] - rgb[1]) * amount,
    rgb[2] + (target[2] - rgb[2]) * amount,
  ]);
}

const darken = (hex: string, amount: number) => mix(hex, [0, 0, 0], amount);
const lighten = (hex: string, amount: number) => mix(hex, [255, 255, 255], amount);
const safeColor = (hex: string, fallback: string) => (parseHex(hex) ? hex : fallback);

/**
 * Peta piksel rambut depan (32×32): topi rambut, poni per gaya, dan lock samping.
 * Karakter perempuan memakai lapisan rambut belakang berbentuk bob; gaya `long`
 * menurunkan lock sampai bahu. Baris pertama tiap peta ada di HAIR_TOP.
 */
const HAIR_TOP: Record<Appearance['hairStyle'], number> = { short: 3, spiky: 2, long: 3 };

const FRONT_HAIR: Record<Appearance['hairStyle'], SpanRows> = {
  // Pendek rapi: belahan di kanan, poni menyapu ke kiri, lock samping sebatas telinga.
  short: [
    [[11, 20]], // y=3
    [[9, 22]], // y=4
    [[8, 23]], // y=5
    [[7, 24]], // y=6
    [[6, 25]], // y=7
    [[6, 16], [18, 25]], // y=8
    [[6, 15], [18, 25]], // y=9
    [[6, 10], [12, 14], [18, 19], [22, 25]], // y=10
    [[6, 7], [14, 14], [24, 25]], // y=11
    [[6, 7], [24, 25]], // y=12
    [[6, 7], [24, 25]], // y=13
    [[6, 6], [25, 25]], // y=14
  ],
  // Panjang: belah tengah, lock samping jatuh menutupi bahu.
  long: [
    [[11, 20]], // y=3
    [[9, 22]], // y=4
    [[8, 23]], // y=5
    [[7, 24]], // y=6
    [[6, 25]], // y=7
    [[6, 14], [17, 25]], // y=8
    [[6, 13], [18, 25]], // y=9
    [[5, 9], [22, 26]], // y=10
    [[5, 8], [23, 26]], // y=11
    [[5, 7], [24, 26]], // y=12
    [[5, 7], [24, 26]], // y=13
    [[5, 7], [24, 26]], // y=14
    [[5, 7], [24, 26]], // y=15
    [[5, 7], [24, 26]], // y=16
    [[5, 7], [24, 26]], // y=17
    [[5, 7], [24, 26]], // y=18
    [[5, 7], [24, 26]], // y=19
    [[5, 6], [25, 26]], // y=20
    [[5, 6], [25, 26]], // y=21
    [[5, 6], [25, 26]], // y=22
    [[5, 6], [25, 26]], // y=23
    [[5, 6], [25, 26]], // y=24
    [[5, 5], [26, 26]], // y=25
  ],
  // Berduri: tiga puncak di atas, poni bergerigi, lock samping pendek.
  spiky: [
    [[10, 12], [15, 16], [19, 21]], // y=2
    [[8, 23]], // y=3
    [[7, 24]], // y=4
    [[6, 25]], // y=5
    [[5, 26]], // y=6
    [[5, 26]], // y=7
    [[5, 9], [11, 13], [15, 16], [18, 20], [22, 26]], // y=8
    [[5, 8], [11, 13], [15, 16], [18, 20], [23, 26]], // y=9
    [[5, 7], [12, 13], [15, 16], [18, 19], [24, 26]], // y=10
    [[6, 7], [24, 25]], // y=11
    [[6, 7], [24, 25]], // y=12
    [[6, 7], [24, 25]], // y=13
    [[6, 6], [25, 25]], // y=14
  ],
};

/** Kilau rambut (x, y, lebar) di puncak kepala. */
const SHINE: Record<Appearance['hairStyle'], [number, number, number][]> = {
  short: [
    [10, 5, 3],
    [17, 6, 2],
  ],
  long: [
    [10, 5, 3],
    [18, 7, 2],
  ],
  spiky: [
    [10, 4, 4],
    [17, 5, 2],
  ],
};

/** Wajah chibi bulat telur: baris pertama y=7, dagu menyempit sampai y=19. */
const FACE_ROWS: SpanRows = [
  [[8, 23]], // y=7
  [[8, 23]], // y=8
  [[8, 23]], // y=9
  [[8, 23]], // y=10
  [[8, 23]], // y=11
  [[8, 23]], // y=12
  [[8, 23]], // y=13
  [[8, 23]], // y=14
  [[8, 23]], // y=15
  [[8, 23]], // y=16
  [[9, 22]], // y=17
  [[11, 20]], // y=18
  [[13, 18]], // y=19
];

/** Jubah: bahu y=21 melebar ke 16 kolom mulai y=24 sampai ujung bawah y=28. */
const ROBE_ROWS: SpanRows = [
  [[11, 20]], // y=21
  [[10, 21]], // y=22
  [[9, 22]], // y=23
  [[8, 23]], // y=24
  [[8, 23]], // y=25
  [[8, 23]], // y=26
  [[8, 23]], // y=27
  [[8, 23]], // y=28
];

const rect = (x: number, y: number, w: number, h: number, fill: string, key?: string | number) => (
  <rect key={key} x={x} y={y} width={w} height={h} fill={fill} />
);

/** Ubah peta rentang piksel menjadi deretan rect 1px-tinggi (digabung per baris). */
function rowsToRects(rows: SpanRows, top: number, fill: string, keyPrefix: string) {
  return rows.flatMap((spans, i) =>
    spans.map(([a, b], j) => (
      <rect key={`${keyPrefix}-${i}-${j}`} x={a} y={top + i} width={b - a + 1} height={1} fill={fill} />
    )),
  );
}

/**
 * Sprite chibi orisinal 32×32 ala Kitab Takdirku: rambut belakang (bob/long),
 * jubah biru dongker berkerah putih dengan pita emas, tangan, sepatu, wajah,
 * mata besar berkilau, poni per gaya, alis, dan tanda lahir opsional.
 * Semua warna turunan dihitung murni di TS dari `appearance`.
 */
export function PixelPortrait({
  appearance,
  variant = 'portrait',
  label,
  className,
  gender,
  birthmark = false,
}: PixelPortraitProps) {
  const hair = safeColor(appearance.hairColor, FALLBACK_HAIR);
  const skin = safeColor(appearance.skinColor, FALLBACK_SKIN);
  const eye = safeColor(appearance.eyeColor, FALLBACK_EYE);
  const hairShade = darken(hair, 0.26);
  const hairShine = lighten(hair, 0.34);
  const brow = darken(hair, 0.34);
  const skinShade = darken(skin, 0.14);
  const blush = mix(skin, [232, 118, 118], 0.34);
  const irisShade = darken(eye, 0.34);

  const style: Appearance['hairStyle'] = appearance.hairStyle in FRONT_HAIR ? appearance.hairStyle : 'short';
  const longHair = style === 'long';
  const girlBob = gender === 'female' && !longHair;

  return (
    <svg
      className={`pixel-portrait ${className ?? ''}`}
      viewBox={variant === 'portrait' ? '1 0 30 32' : '0 0 32 32'}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      shapeRendering="crispEdges"
      fill="none"
    >
      {/* 1. Rambut belakang: siluet panjang atau bob perempuan */}
      {longHair && (
        <>
          <path d="M9 4H22L26 7V25L23 29H8L6 25V7Z" fill={hair} />
          <rect x="24" y="8" width="2" height="18" fill={hairShade} />
          <rect x="8" y="27" width="16" height="2" fill={hairShade} />
        </>
      )}
      {girlBob && (
        <>
          <path d="M9 4H22L26 7V18L23 22H8L6 18V7Z" fill={hair} />
          <rect x="24" y="8" width="2" height="11" fill={hairShade} />
          <rect x="8" y="20" width="16" height="2" fill={hairShade} />
        </>
      )}

      {/* 2. Leher */}
      {rect(14, 20, 4, 1, skinShade)}

      {/* 3. Lengan, tangan, dan sepatu */}
      {rect(5, 23, 3, 5, ROBE)}
      {rect(5, 23, 3, 1, ROBE_DARK)}
      {rect(5, 24, 1, 3, ROBE_LIGHT)}
      {rect(5, 28, 3, 2, skin)}
      {rect(5, 29, 3, 1, skinShade)}
      {rect(24, 23, 3, 5, ROBE)}
      {rect(25, 24, 2, 4, ROBE_DARK)}
      {rect(24, 28, 3, 2, skin)}
      {rect(24, 29, 3, 1, skinShade)}
      {rect(10, 29, 4, 3, BOOT)}
      {rect(10, 29, 4, 1, BOOT_LIGHT)}
      {rect(18, 29, 4, 3, BOOT)}
      {rect(18, 29, 4, 1, BOOT_LIGHT)}

      {/* 4. Jubah, kerah V, dan pita emas berbentuk T */}
      {rowsToRects(ROBE_ROWS, 21, ROBE, 'robe')}
      {rect(9, 23, 1, 2, ROBE_LIGHT)}
      {rect(21, 23, 1, 1, ROBE_DARK)}
      {rect(22, 24, 2, 4, ROBE_DARK)}
      {rect(8, 28, 16, 1, ROBE_DARK)}
      {rect(14, 21, 4, 1, SHIRT)}
      {rect(15, 22, 2, 1, SHIRT)}
      {rect(13, 21, 1, 1, TRIM)}
      {rect(18, 21, 1, 1, TRIM)}
      {rect(14, 22, 1, 1, TRIM)}
      {rect(17, 22, 1, 1, TRIM)}
      {rect(15, 23, 2, 1, TRIM)}
      {rect(11, 25, 10, 2, TRIM)}
      {rect(11, 26, 10, 1, TRIM_DARK)}
      {rect(15, 25, 2, 3, TRIM)}
      {rect(15, 25, 2, 2, TRIM_LIGHT)}

      {/* 5. Wajah, bayangan sisi kanan, dan rona pipi */}
      {rowsToRects(FACE_ROWS, 7, skin, 'face')}
      {rect(22, 9, 1, 8, skinShade)}
      {rect(22, 17, 1, 1, skinShade)}
      {rect(20, 18, 1, 1, skinShade)}
      {rect(18, 19, 1, 1, skinShade)}
      {rect(9, 16, 2, 1, blush)}
      {rect(21, 16, 2, 1, blush)}

      {/* 6. Mata besar berkilau (kiri x=10..13, kanan x=18..21) */}
      {rect(10, 11, 4, 1, LASH)}
      {rect(10, 12, 1, 1, WHITE)}
      {rect(11, 12, 1, 1, WHITE)}
      {rect(12, 12, 2, 1, eye)}
      {rect(10, 13, 4, 1, eye)}
      {rect(10, 14, 1, 1, eye)}
      {rect(11, 14, 2, 1, PUPIL)}
      {rect(13, 14, 1, 1, eye)}
      {rect(10, 15, 3, 1, eye)}
      {rect(13, 15, 1, 1, irisShade)}
      {rect(18, 11, 4, 1, LASH)}
      {rect(18, 12, 2, 1, eye)}
      {rect(20, 12, 1, 1, WHITE)}
      {rect(21, 12, 1, 1, WHITE)}
      {rect(18, 13, 4, 1, eye)}
      {rect(18, 14, 1, 1, eye)}
      {rect(19, 14, 2, 1, PUPIL)}
      {rect(21, 14, 1, 1, eye)}
      {rect(18, 15, 1, 1, irisShade)}
      {rect(19, 15, 3, 1, eye)}

      {/* 7. Mulut kecil dan sudut senyum */}
      {rect(15, 17, 2, 1, MOUTH)}
      {rect(14, 16, 1, 1, skinShade)}
      {rect(17, 16, 1, 1, skinShade)}

      {/* 8. Rambut depan, alis, dan kilau rambut */}
      {rowsToRects(FRONT_HAIR[style], HAIR_TOP[style], hair, 'hair')}
      {rect(10, 9, 3, 1, brow)}
      {rect(19, 9, 3, 1, brow)}
      {SHINE[style].map(([x, y, w], i) => rect(x, y, w, 1, hairShine, i))}

      {/* 9. Tanda lahir opsional di pipi kanan */}
      {birthmark && rect(19, 16, 1, 1, BIRTHMARK)}
    </svg>
  );
}
