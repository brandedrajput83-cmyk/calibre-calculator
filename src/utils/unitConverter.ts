import { cleanFloat } from './mathEngine';

export type UnitCategoryId =
  | 'length'
  | 'mass'
  | 'temperature'
  | 'area'
  | 'volume'
  | 'speed'
  | 'time'
  | 'data';

export interface UnitDefinition {
  id: string;
  name: string;
  symbol: string;
  toBase: (val: number) => number;
  fromBase: (baseVal: number) => number;
}

export interface UnitCategory {
  id: UnitCategoryId;
  label: string;
  units: UnitDefinition[];
}

const linear = (factorToBase: number) => ({
  toBase: (v: number) => v * factorToBase,
  fromBase: (b: number) => b / factorToBase,
});

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    label: 'Length',
    units: [
      { id: 'mm', name: 'Millimeters', symbol: 'mm', ...linear(0.001) },
      { id: 'cm', name: 'Centimeters', symbol: 'cm', ...linear(0.01) },
      { id: 'm', name: 'Meters', symbol: 'm', ...linear(1) },
      { id: 'km', name: 'Kilometers', symbol: 'km', ...linear(1000) },
      { id: 'in', name: 'Inches', symbol: 'in', ...linear(0.0254) },
      { id: 'ft', name: 'Feet', symbol: 'ft', ...linear(0.3048) },
      { id: 'yd', name: 'Yards', symbol: 'yd', ...linear(0.9144) },
      { id: 'mi', name: 'Miles', symbol: 'mi', ...linear(1609.344) },
      { id: 'nmi', name: 'Nautical Miles', symbol: 'nmi', ...linear(1852) },
    ],
  },
  {
    id: 'mass',
    label: 'Mass',
    units: [
      { id: 'mg', name: 'Milligrams', symbol: 'mg', ...linear(1e-6) },
      { id: 'g', name: 'Grams', symbol: 'g', ...linear(0.001) },
      { id: 'kg', name: 'Kilograms', symbol: 'kg', ...linear(1) },
      { id: 't', name: 'Metric Tonnes', symbol: 't', ...linear(1000) },
      { id: 'oz', name: 'Ounces', symbol: 'oz', ...linear(0.028349523125) },
      { id: 'lb', name: 'Pounds', symbol: 'lb', ...linear(0.45359237) },
      { id: 'st', name: 'Stone', symbol: 'st', ...linear(6.35029318) },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    units: [
      {
        id: 'c',
        name: 'Celsius',
        symbol: '°C',
        toBase: (v) => v,
        fromBase: (b) => b,
      },
      {
        id: 'f',
        name: 'Fahrenheit',
        symbol: '°F',
        toBase: (v) => ((v - 32) * 5) / 9,
        fromBase: (b) => (b * 9) / 5 + 32,
      },
      {
        id: 'k',
        name: 'Kelvin',
        symbol: 'K',
        toBase: (v) => v - 273.15,
        fromBase: (b) => b + 273.15,
      },
    ],
  },
  {
    id: 'area',
    label: 'Area',
    units: [
      { id: 'sqcm', name: 'Square Centimeters', symbol: 'cm²', ...linear(0.0001) },
      { id: 'sqm', name: 'Square Meters', symbol: 'm²', ...linear(1) },
      { id: 'ha', name: 'Hectares', symbol: 'ha', ...linear(10000) },
      { id: 'sqkm', name: 'Square Kilometers', symbol: 'km²', ...linear(1_000_000) },
      { id: 'sqin', name: 'Square Inches', symbol: 'in²', ...linear(0.00064516) },
      { id: 'sqft', name: 'Square Feet', symbol: 'ft²', ...linear(0.09290304) },
      { id: 'acre', name: 'Acres', symbol: 'ac', ...linear(4046.8564224) },
      { id: 'sqmi', name: 'Square Miles', symbol: 'mi²', ...linear(2589988.110336) },
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    units: [
      { id: 'ml', name: 'Milliliters', symbol: 'mL', ...linear(0.001) },
      { id: 'l', name: 'Liters', symbol: 'L', ...linear(1) },
      { id: 'm3', name: 'Cubic Meters', symbol: 'm³', ...linear(1000) },
      { id: 'tsp', name: 'Teaspoons (US)', symbol: 'tsp', ...linear(0.00492892159375) },
      { id: 'tbsp', name: 'Tablespoons (US)', symbol: 'tbsp', ...linear(0.01478676478125) },
      { id: 'floz', name: 'Fluid Ounces (US)', symbol: 'fl oz', ...linear(0.0295735295625) },
      { id: 'cup', name: 'Cups (US)', symbol: 'cup', ...linear(0.2365882365) },
      { id: 'gal', name: 'Gallons (US)', symbol: 'gal', ...linear(3.785411784) },
    ],
  },
  {
    id: 'speed',
    label: 'Speed',
    units: [
      { id: 'mps', name: 'Meters / second', symbol: 'm/s', ...linear(1) },
      { id: 'kph', name: 'Kilometers / hour', symbol: 'km/h', ...linear(1 / 3.6) },
      { id: 'mph', name: 'Miles / hour', symbol: 'mph', ...linear(0.44704) },
      { id: 'kn', name: 'Knots', symbol: 'kn', ...linear(0.5144444444) },
      { id: 'mach', name: 'Mach (ISA Sea Level)', symbol: 'Ma', ...linear(340.29) },
    ],
  },
  {
    id: 'time',
    label: 'Time',
    units: [
      { id: 'ms', name: 'Milliseconds', symbol: 'ms', ...linear(0.001) },
      { id: 's', name: 'Seconds', symbol: 's', ...linear(1) },
      { id: 'min', name: 'Minutes', symbol: 'min', ...linear(60) },
      { id: 'h', name: 'Hours', symbol: 'h', ...linear(3600) },
      { id: 'd', name: 'Days', symbol: 'd', ...linear(86400) },
      { id: 'wk', name: 'Weeks', symbol: 'wk', ...linear(604800) },
      { id: 'yr', name: 'Years (365d)', symbol: 'yr', ...linear(31536000) },
    ],
  },
  {
    id: 'data',
    label: 'Data',
    units: [
      { id: 'b', name: 'Bits', symbol: 'b', ...linear(0.125) },
      { id: 'B', name: 'Bytes', symbol: 'B', ...linear(1) },
      { id: 'KB', name: 'Kilobytes (10³)', symbol: 'KB', ...linear(1000) },
      { id: 'KiB', name: 'Kibibytes (2¹⁰)', symbol: 'KiB', ...linear(1024) },
      { id: 'MB', name: 'Megabytes (10⁶)', symbol: 'MB', ...linear(1_000_000) },
      { id: 'MiB', name: 'Mebibytes (2²⁰)', symbol: 'MiB', ...linear(1_048_576) },
      { id: 'GB', name: 'Gigabytes (10⁹)', symbol: 'GB', ...linear(1_000_000_000) },
      { id: 'GiB', name: 'Gibibytes (2³⁰)', symbol: 'GiB', ...linear(1_073_741_824) },
      { id: 'TB', name: 'Terabytes (10¹²)', symbol: 'TB', ...linear(1_000_000_000_000) },
    ],
  },
];

export function convertUnitValue(
  value: number,
  fromUnit: UnitDefinition,
  toUnit: UnitDefinition
): number {
  if (!Number.isFinite(value)) return 0;
  const base = fromUnit.toBase(value);
  return cleanFloat(toUnit.fromBase(base));
}

export function formatUnitResult(val: number): string {
  if (!Number.isFinite(val)) return '0';
  const cleaned = cleanFloat(val);
  if (cleaned === 0) return '0';
  const abs = Math.abs(cleaned);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-6)) {
    return cleaned.toExponential(6).replace(/\.?0+e/, 'e');
  }
  const str = cleaned.toString();
  const [intPart, decPart] = str.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}
