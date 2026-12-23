const TABLE: ReadonlyArray<readonly [number, string]> = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

/** Ubah bilangan bulat positif menjadi angka Romawi (mis. 15 -> "XV"). */
export function toRoman(value: number): string {
  let n = Math.max(0, Math.floor(value));
  if (n === 0) return '0';
  let out = '';
  for (const [num, symbol] of TABLE) {
    while (n >= num) {
      out += symbol;
      n -= num;
    }
  }
  return out;
}
