export type AngleUnit = 'DEG' | 'RAD';

export interface EvalSuccess {
  ok: true;
  value: number;
  formatted: string;
}

export interface EvalError {
  ok: false;
  error: string;
}

export type EvalResult = EvalSuccess | EvalError;

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'postfix'; value: '%' | '!' };

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  'π': Math.PI,
  e: Math.E,
};

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'ln',
  'log',
  'sqrt',
  'cbrt',
  'abs',
  'exp',
  'pow10',
  'inv',
  'sq',
  'cube',
]);

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('Factorial requires a non-negative integer');
  }
  if (n > 170) {
    throw new Error('Result exceeds maximum range');
  }
  let res = 1;
  for (let i = 2; i <= n; i++) {
    res *= i;
  }
  return res;
}

/**
 * Cleans tiny IEEE-754 floating-point drift (e.g. 0.1 + 0.2 -> 0.3, sin(180deg) -> 0)
 */
export function cleanFloat(n: number): number {
  if (!Number.isFinite(n)) return n;
  if (Math.abs(n) < 1e-13) return 0;
  // Round to 12 significant digits to eliminate binary float dust
  const rounded = Number(n.toPrecision(12));
  if (Math.abs(rounded - Math.round(rounded)) < 1e-12) {
    return Math.round(rounded);
  }
  return rounded;
}

export function formatDisplayNumber(n: number): string {
  if (!Number.isFinite(n)) {
    return Number.isNaN(n) ? 'Error' : n > 0 ? '∞' : '-∞';
  }
  const cleaned = cleanFloat(n);
  if (cleaned === 0) return '0';

  const abs = Math.abs(cleaned);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-7)) {
    return cleaned.toExponential(8).replace(/\.?0+e/, 'e');
  }

  const str = cleaned.toString();
  const [intPart, decPart] = str.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

export function formatRawNumber(n: number): string {
  const cleaned = cleanFloat(n);
  if (cleaned === 0) return '0';
  return cleaned.toString();
}

function tokenize(raw: string, ansValue: number): Token[] {
  const expr = raw
    .replaceAll('×', '*')
    .replaceAll('÷', '/')
    .replaceAll('−', '-')
    .replaceAll(',', '')
    .replaceAll('√', 'sqrt')
    .replaceAll('∛', 'cbrt')
    .trim();

  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Number (including decimals and scientific notation like 1e-5 or 2.5e+8)
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let hasDot = false;
      while (i < expr.length && (/[0-9]/.test(expr[i]) || (expr[i] === '.' && !hasDot))) {
        if (expr[i] === '.') hasDot = true;
        numStr += expr[i];
        i++;
      }
      // Scientific notation exponent
      if (i < expr.length && (expr[i] === 'e' || expr[i] === 'E')) {
        const next = expr[i + 1];
        const next2 = expr[i + 2];
        if (/[0-9]/.test(next || '') || ((next === '+' || next === '-') && /[0-9]/.test(next2 || ''))) {
          numStr += expr[i++];
          if (expr[i] === '+' || expr[i] === '-') {
            numStr += expr[i++];
          }
          while (i < expr.length && /[0-9]/.test(expr[i])) {
            numStr += expr[i++];
          }
        }
      }
      const parsed = Number(numStr);
      if (Number.isNaN(parsed)) {
        throw new Error('Invalid number');
      }
      tokens.push({ type: 'number', value: parsed });
      continue;
    }

    // Identifiers (functions, constants, mod, Ans)
    if (/[a-zA-Zπ]/.test(ch)) {
      let ident = '';
      if (ch === 'π') {
        ident = 'π';
        i++;
      } else {
        while (i < expr.length && /[a-zA-Z0-9]/.test(expr[i])) {
          ident += expr[i];
          i++;
        }
      }
      const lower = ident.toLowerCase();
      if (lower === 'mod') {
        tokens.push({ type: 'op', value: 'mod' });
      } else if (lower === 'ans') {
        tokens.push({ type: 'number', value: ansValue });
      } else if (lower in CONSTANTS) {
        tokens.push({ type: 'number', value: CONSTANTS[lower] });
      } else if (FUNCTIONS.has(lower)) {
        tokens.push({ type: 'ident', value: lower });
      } else {
        throw new Error(`Unknown symbol "${ident}"`);
      }
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    if (ch === '%' || ch === '!') {
      tokens.push({ type: 'postfix', value: ch });
      i++;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    throw new Error(`Unexpected character "${ch}"`);
  }

  // Insert implicit multiplication tokens where appropriate:
  // e.g. 2(, 2π, 2sin(, )2, )(, )sin(, %2, !(, !2
  const withImplicit: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const curr = tokens[idx];
    const prev = withImplicit[withImplicit.length - 1];
    if (prev) {
      const prevProducesValue =
        prev.type === 'number' || prev.type === 'rparen' || prev.type === 'postfix';
      const currStartsValue =
        curr.type === 'number' || curr.type === 'lparen' || curr.type === 'ident';
      if (prevProducesValue && currStartsValue) {
        withImplicit.push({ type: 'op', value: '*' });
      }
    }
    withImplicit.push(curr);
  }

  return withImplicit;
}

class Parser {
  private tokens: Token[];
  private pos = 0;
  private angleUnit: AngleUnit;

  constructor(tokens: Token[], angleUnit: AngleUnit) {
    this.tokens = tokens;
    this.angleUnit = angleUnit;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    return this.tokens[this.pos++];
  }

  parseExpression(): number {
    let left = this.parseTerm();
    while (true) {
      const tok = this.peek();
      if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        this.consume();
        const right = this.parseTerm();
        left = tok.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  private parseTerm(): number {
    let left = this.parseUnary();
    while (true) {
      const tok = this.peek();
      if (tok?.type === 'op' && (tok.value === '*' || tok.value === '/' || tok.value === 'mod')) {
        this.consume();
        const right = this.parseUnary();
        if (tok.value === '*') {
          left = left * right;
        } else if (tok.value === '/') {
          if (right === 0) {
            throw new Error('Cannot divide by zero');
          }
          left = left / right;
        } else {
          if (right === 0) {
            throw new Error('Cannot divide by zero');
          }
          left = left % right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  private parseUnary(): number {
    const tok = this.peek();
    if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      this.consume();
      const val = this.parseUnary();
      return tok.value === '-' ? -val : val;
    }
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePostfix();
    const tok = this.peek();
    if (tok?.type === 'op' && tok.value === '^') {
      this.consume();
      const exp = this.parseUnary();
      const res = Math.pow(base, exp);
      if (Number.isNaN(res)) {
        throw new Error('Domain error');
      }
      if (!Number.isFinite(res)) {
        throw new Error('Result exceeds maximum range');
      }
      return res;
    }
    return base;
  }

  private parsePostfix(): number {
    let val = this.parsePrimary();
    while (true) {
      const tok = this.peek();
      if (tok?.type === 'postfix') {
        this.consume();
        if (tok.value === '%') {
          val = val / 100;
        } else if (tok.value === '!') {
          val = factorial(val);
        }
      } else {
        break;
      }
    }
    return val;
  }

  private parsePrimary(): number {
    const tok = this.peek();
    if (!tok) {
      throw new Error('Incomplete expression');
    }

    if (tok.type === 'number') {
      this.consume();
      return tok.value;
    }

    if (tok.type === 'lparen') {
      this.consume();
      const val = this.parseExpression();
      const close = this.peek();
      if (close?.type === 'rparen') {
        this.consume();
      } else {
        throw new Error('Missing closing parenthesis');
      }
      return val;
    }

    if (tok.type === 'ident') {
      this.consume();
      const fnName = tok.value;
      let arg: number;
      if (this.peek()?.type === 'lparen') {
        this.consume();
        arg = this.parseExpression();
        if (this.peek()?.type === 'rparen') {
          this.consume();
        } else {
          throw new Error('Missing closing parenthesis');
        }
      } else {
        arg = this.parseUnary();
      }
      return this.applyFunction(fnName, arg);
    }

    throw new Error('Invalid syntax');
  }

  private applyFunction(name: string, x: number): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const fromRad = (rad: number) => (rad * 180) / Math.PI;

    switch (name) {
      case 'sin':
        return cleanFloat(Math.sin(this.angleUnit === 'DEG' ? toRad(x) : x));
      case 'cos':
        return cleanFloat(Math.cos(this.angleUnit === 'DEG' ? toRad(x) : x));
      case 'tan': {
        const rad = this.angleUnit === 'DEG' ? toRad(x) : x;
        const c = cleanFloat(Math.cos(rad));
        if (c === 0) throw new Error('Undefined tangent');
        return cleanFloat(Math.tan(rad));
      }
      case 'asin': {
        if (x < -1 || x > 1) throw new Error('Domain error: input must be between -1 and 1');
        const r = Math.asin(x);
        return cleanFloat(this.angleUnit === 'DEG' ? fromRad(r) : r);
      }
      case 'acos': {
        if (x < -1 || x > 1) throw new Error('Domain error: input must be between -1 and 1');
        const r = Math.acos(x);
        return cleanFloat(this.angleUnit === 'DEG' ? fromRad(r) : r);
      }
      case 'atan': {
        const r = Math.atan(x);
        return cleanFloat(this.angleUnit === 'DEG' ? fromRad(r) : r);
      }
      case 'sinh':
        return cleanFloat(Math.sinh(x));
      case 'cosh':
        return cleanFloat(Math.cosh(x));
      case 'tanh':
        return cleanFloat(Math.tanh(x));
      case 'ln':
        if (x <= 0) throw new Error('Logarithm requires a positive number');
        return cleanFloat(Math.log(x));
      case 'log':
        if (x <= 0) throw new Error('Logarithm requires a positive number');
        return cleanFloat(Math.log10(x));
      case 'sqrt':
        if (x < 0) throw new Error('Cannot take square root of negative number');
        return cleanFloat(Math.sqrt(x));
      case 'cbrt':
        return cleanFloat(Math.cbrt(x));
      case 'abs':
        return Math.abs(x);
      case 'exp': {
        const res = Math.exp(x);
        if (!Number.isFinite(res)) throw new Error('Result exceeds maximum range');
        return cleanFloat(res);
      }
      case 'pow10': {
        const res = Math.pow(10, x);
        if (!Number.isFinite(res)) throw new Error('Result exceeds maximum range');
        return cleanFloat(res);
      }
      case 'inv':
        if (x === 0) throw new Error('Cannot divide by zero');
        return cleanFloat(1 / x);
      case 'sq':
        return cleanFloat(x * x);
      case 'cube':
        return cleanFloat(x * x * x);
      default:
        throw new Error(`Unsupported function "${name}"`);
    }
  }

  isAtEnd(): boolean {
    return this.pos >= this.tokens.length;
  }
}

export function countUnclosedParens(expr: string): number {
  let open = 0;
  for (const ch of expr) {
    if (ch === '(') open++;
    else if (ch === ')' && open > 0) open--;
  }
  return open;
}

export function autoCloseParens(expr: string): string {
  const unclosed = countUnclosedParens(expr);
  return unclosed > 0 ? expr + ')'.repeat(unclosed) : expr;
}

export function evaluateExpression(
  rawExpr: string,
  angleUnit: AngleUnit = 'DEG',
  ansValue: number = 0,
  autoClose: boolean = true
): EvalResult {
  const trimmed = rawExpr.trim();
  if (!trimmed) {
    return { ok: true, value: 0, formatted: '0' };
  }

  try {
    const prepared = autoClose ? autoCloseParens(trimmed) : trimmed;
    const tokens = tokenize(prepared, ansValue);
    if (tokens.length === 0) {
      return { ok: true, value: 0, formatted: '0' };
    }
    const parser = new Parser(tokens, angleUnit);
    const rawVal = parser.parseExpression();
    if (!parser.isAtEnd()) {
      return { ok: false, error: 'Invalid syntax' };
    }
    if (!Number.isFinite(rawVal)) {
      return { ok: false, error: 'Result exceeds maximum range' };
    }
    const value = cleanFloat(rawVal);
    return {
      ok: true,
      value,
      formatted: formatDisplayNumber(value),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid expression',
    };
  }
}
