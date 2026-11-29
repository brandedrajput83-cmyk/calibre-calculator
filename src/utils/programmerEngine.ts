export type NumberBase = 16 | 10 | 8 | 2;
export type BitWidth = 64 | 32 | 16 | 8;
export type BitwiseOp = 'AND' | 'OR' | 'XOR' | 'NAND' | 'NOR' | 'LSH' | 'RSH' | 'ADD' | 'SUB' | 'MUL' | 'DIV' | 'MOD';

export function maskToWidth(val: bigint, width: BitWidth): bigint {
  const mask = (1n << BigInt(width)) - 1n;
  return BigInt.asIntN(width, val & mask);
}

export function toUnsigned(val: bigint, width: BitWidth): bigint {
  const mask = (1n << BigInt(width)) - 1n;
  return val & mask;
}

export function formatInBase(val: bigint, base: NumberBase, width: BitWidth): string {
  const signed = maskToWidth(val, width);
  if (base === 10) {
    return signed.toString(10).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  const unsigned = toUnsigned(signed, width);
  const raw = unsigned.toString(base).toUpperCase();

  if (base === 16) {
    return raw.replace(/(.{4})(?=.)/g, '$1 ');
  }
  if (base === 2) {
    const padded = raw.padStart(Math.min(width, Math.ceil(raw.length / 4) * 4 || 4), '0');
    return padded.replace(/(.{4})(?=.)/g, '$1 ');
  }
  if (base === 8) {
    return raw.replace(/(.{3})(?=.)/g, '$1 ');
  }
  return raw;
}

export function parseFromBase(input: string, base: NumberBase, width: BitWidth): bigint {
  const cleaned = input.replace(/[\s,]/g, '').trim();
  if (!cleaned || cleaned === '-') return 0n;

  if (base === 10) {
    return maskToWidth(BigInt(cleaned), width);
  }

  const prefix = base === 16 ? '0x' : base === 8 ? '0o' : '0b';
  const unsigned = BigInt(prefix + cleaned);
  return maskToWidth(unsigned, width);
}

export function executeProgrammerOp(
  left: bigint,
  op: BitwiseOp,
  right: bigint,
  width: BitWidth
): { ok: true; value: bigint } | { ok: false; error: string } {
  const a = maskToWidth(left, width);
  const b = maskToWidth(right, width);

  switch (op) {
    case 'ADD':
      return { ok: true, value: maskToWidth(a + b, width) };
    case 'SUB':
      return { ok: true, value: maskToWidth(a - b, width) };
    case 'MUL':
      return { ok: true, value: maskToWidth(a * b, width) };
    case 'DIV':
      if (b === 0n) return { ok: false, error: 'Cannot divide by zero' };
      return { ok: true, value: maskToWidth(a / b, width) };
    case 'MOD':
      if (b === 0n) return { ok: false, error: 'Cannot divide by zero' };
      return { ok: true, value: maskToWidth(a % b, width) };
    case 'AND':
      return { ok: true, value: maskToWidth(a & b, width) };
    case 'OR':
      return { ok: true, value: maskToWidth(a | b, width) };
    case 'XOR':
      return { ok: true, value: maskToWidth(a ^ b, width) };
    case 'NAND':
      return { ok: true, value: maskToWidth(~(a & b), width) };
    case 'NOR':
      return { ok: true, value: maskToWidth(~(a | b), width) };
    case 'LSH': {
      const shift = b < 0n ? 0n : b >= BigInt(width) ? BigInt(width) : b;
      return { ok: true, value: maskToWidth(a << shift, width) };
    }
    case 'RSH': {
      const shift = b < 0n ? 0n : b >= BigInt(width) ? BigInt(width) - 1n : b;
      return { ok: true, value: maskToWidth(a >> shift, width) };
    }
  }
}

export function getBitArray(val: bigint, width: BitWidth): number[] {
  const unsigned = toUnsigned(val, width);
  const bits: number[] = [];
  for (let i = width - 1; i >= 0; i--) {
    bits.push(Number((unsigned >> BigInt(i)) & 1n));
  }
  return bits;
}

export function toggleBitAt(val: bigint, bitIndexFromLsb: number, width: BitWidth): bigint {
  const unsigned = toUnsigned(val, width);
  const toggled = unsigned ^ (1n << BigInt(bitIndexFromLsb));
  return maskToWidth(toggled, width);
}
