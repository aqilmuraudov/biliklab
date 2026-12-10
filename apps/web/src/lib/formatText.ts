const SUPERSCRIPTS: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ',
};

const SUBSCRIPTS: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
  a: 'ₐ', e: 'ₑ', i: 'ᵢ', n: 'ₙ', x: 'ₓ',
};

function toScript(raw: string, table: Record<string, string>): string | null {
  let out = '';
  for (const ch of raw) {
    if (ch === ',' || ch === ' ') {
      out += ch;
      continue;
    }
    const mapped = table[ch];
    if (!mapped) return null;
    out += mapped;
  }
  return out;
}

/** SQLite `\n`, LaTeX və markdown işarələrini təmiz, oxunaqlı mətnə çevirir. */
export function formatLessonText(input: string): string {
  let text = input
    .replace(/\\\\/g, '\\')
    .replace(/\\neq\b/g, '≠')
    .replace(/\\ne\b/g, '≠')
    .replace(/\\notin\b/g, '∉')
    .replace(/\\n/g, '\n')
    .replace(/\$\$([\s\S]*?)\$\$/g, '$1')
    .replace(/\$([^$\n]+?)\$/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1');

  for (let i = 0; i < 3; i++) {
    text = text.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, (_m, num: string, den: string) => {
      const cleanNum = num.trim();
      const cleanDen = den.trim();
      const wrapNum = /[+\-\s]/.test(cleanNum) ? `(${cleanNum})` : cleanNum;
      const wrapDen = /[+\-\s]/.test(cleanDen) ? `(${cleanDen})` : cleanDen;
      return `${wrapNum}/${wrapDen}`;
    });
  }

  text = text
    .replace(/\\sqrt\{([^{}]+)\}/g, (_m, inner: string) => {
      const clean = inner.trim();
      return clean.length === 1 ? `√${clean}` : `√(${clean})`;
    })
    .replace(/\\left\(/g, '(')
    .replace(/\\right\)/g, ')')
    .replace(/\\quad/g, '  ')
    .replace(/\\;/g, ' ')
    .replace(/\\cdot/g, '·')
    .replace(/\\times/g, '×')
    .replace(/\\pm/g, '±')
    .replace(/\\neq|\\ne\b/g, '≠')
    .replace(/\\leq|\\le\b/g, '≤')
    .replace(/\\geq|\\ge\b/g, '≥')
    .replace(/\\implies|\\Rightarrow/g, '⇒')
    .replace(/\\rightarrow|\\to\b/g, '→')
    .replace(/\^\{([^{}]+)\}/g, (_m, inner: string) => toScript(inner.trim(), SUPERSCRIPTS) ?? `^(${inner.trim()})`)
    .replace(/\^([0-9n])/g, (_m, ch: string) => SUPERSCRIPTS[ch] ?? `^${ch}`)
    .replace(/_\{([^{}]+)\}/g, (_m, inner: string) => toScript(inner.trim(), SUBSCRIPTS) ?? `_${inner.trim()}`)
    .replace(/([a-zA-Z])_([0-9])/g, (_m, base: string, digit: string) => `${base}${SUBSCRIPTS[digit] ?? `_${digit}`}`);

  return text;
}
