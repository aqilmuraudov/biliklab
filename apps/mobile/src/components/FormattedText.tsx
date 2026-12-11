import type { StyleProp, TextStyle } from 'react-native';
import { Text } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { fonts, type as typeScale } from '../theme/tokens';
import type { TypeVariant } from '../theme/tokens';

/**
 * Inline qalın söz üçün yarımcın kəsmə — şrift ailəsi token dəyərindən gəlir,
 * ayrı ölçü təyin edilmir.
 */
const STRONG_KEY = 'fontFamily';
const STRONG_STYLE = { [STRONG_KEY]: fonts.semibold } as const;

const SUPERSCRIPTS: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  '=': '⁼',
  '(': '⁽',
  ')': '⁾',
  n: 'ⁿ',
  i: 'ⁱ',
};

const SUBSCRIPTS: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '+': '₊',
  '-': '₋',
  '=': '₌',
  '(': '₍',
  ')': '₎',
  a: 'ₐ',
  e: 'ₑ',
  i: 'ᵢ',
  n: 'ₙ',
  x: 'ₓ',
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

/**
 * Raw LaTeX ifadələrini (`$ax^2 + bx + c = 0$`, `\frac{a}{b}`, `\sqrt{D}`, `\pm`, `\neq`)
 * təmiz, oxunaqlı Unicode riyazi ifadəyə çevirir.
 */
export function prettifyMath(input: string): string {
  let text = input;

  // Unescape double-escaped backslashes first (e.g., \\frac, \\neq)
  text = text.replace(/\\\\/g, '\\');

  // Markdown qaçışları: mətndəki \" və \' ekranda tərs xəttsiz görünməlidir.
  text = text.replace(/\\(["'])/g, '$1');

  // Protect LaTeX commands starting with \n BEFORE converting literal \n line breaks
  text = text
    .replace(/\\neq\b/g, '≠')
    .replace(/\\ne\b/g, '≠')
    .replace(/\\notin\b/g, '∉')
    .replace(/\\nabla\b/g, '∇');

  // Convert literal two-char "\n" stored in SQLite seed strings to real newlines
  text = text.replace(/\\n/g, '\n');

  // Remove $...$ and $$...$$ delimiters while keeping inner math
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, '$1');
  text = text.replace(/\$([^$\n]+?)\$/g, '$1');
  // \( … \) və \[ … \] ayırıcıları (AI cavablarında tez-tez gəlir)
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, '$1');
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, '$1');

  // Tənliklər sistemi: \begin{cases} a \\ b \end{cases} → { a;  b }
  text = text.replace(/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/g, (_m, inner: string) => {
    const rows = inner
      .split(/\\+(?![a-zA-Z])/)
      .map((row) => row.replace(/&/g, ' ').replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    return `{ ${rows.join(';  ')} }`;
  });

  // Replace \frac{a}{b} (iteratively for simple nested fractions)
  for (let i = 0; i < 3; i++) {
    text = text.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, (_m, num: string, den: string) => {
      const cleanNum = num.trim();
      const cleanDen = den.trim();
      const wrapNum = /[+\-\s]/.test(cleanNum) ? `(${cleanNum})` : cleanNum;
      const wrapDen = /[+\-\s]/.test(cleanDen) ? `(${cleanDen})` : cleanDen;
      return `${wrapNum}/${wrapDen}`;
    });
  }

  // Replace \sqrt{x}
  text = text.replace(/\\sqrt\{([^{}]+)\}/g, (_m, inner: string) => {
    const clean = inner.trim();
    return clean.length === 1 ? `√${clean}` : `√(${clean})`;
  });

  // Common LaTeX commands → clean Unicode math
  const replacements: Array<[RegExp, string]> = [
    [/\\left\(/g, '('],
    [/\\right\)/g, ')'],
    [/\\left\[/g, '['],
    [/\\right\]/g, ']'],
    [/\\left\|/g, '|'],
    [/\\right\|/g, '|'],
    [/\\left\\\{/g, '{'],
    [/\\right\\\}/g, '}'],
    [/\\quad/g, '  '],
    [/\\qquad/g, '   '],
    [/\\;/g, ' '],
    [/\\,/g, ' '],
    [/\\cdot/g, '·'],
    [/\\times/g, '×'],
    [/\\div/g, '÷'],
    [/\\pm/g, '±'],
    [/\\mp/g, '∓'],
    [/\\neq/g, '≠'],
    [/\\ne\b/g, '≠'],
    [/\\leq/g, '≤'],
    [/\\le\b/g, '≤'],
    [/\\geq/g, '≥'],
    [/\\ge\b/g, '≥'],
    [/\\approx/g, '≈'],
    [/\\infty/g, '∞'],
    [/\\pi\b/g, 'π'],
    [/\\alpha\b/g, 'α'],
    [/\\beta\b/g, 'β'],
    [/\\gamma\b/g, 'γ'],
    [/\\delta\b/g, 'δ'],
    [/\\Delta\b/g, 'Δ'],
    [/\\theta\b/g, 'θ'],
    [/\\implies/g, '⇒'],
    [/\\Rightarrow/g, '⇒'],
    [/\\rightarrow/g, '→'],
    [/\\to\b/g, '→'],
    [/\\leftrightarrow/g, '↔'],
    [/\\in\b/g, '∈'],
    [/\\notin\b/g, '∉'],
    [/\\subset\b/g, '⊂'],
    [/\\cup\b/g, '∪'],
    [/\\cap\b/g, '∩'],
    [/\\emptyset\b/g, '∅'],
    [/\\degree/g, '°'],
    [/\\circ/g, '°'],
    [/\\text\{([^{}]+)\}/g, '$1'],
  ];

  for (const [pattern, replacement] of replacements) {
    text = text.replace(pattern, replacement);
  }

  // Braced superscripts x^{2n} or x^{12}
  text = text.replace(/\^\{([^{}]+)\}/g, (_m, inner: string) => {
    const mapped = toScript(inner.trim(), SUPERSCRIPTS);
    return mapped ?? `^(${inner.trim()})`;
  });

  // Single-char superscripts x^2, a^n
  text = text.replace(/\^([0-9n])/g, (_m, ch: string) => SUPERSCRIPTS[ch] ?? `^${ch}`);

  // Braced subscripts x_{1,2}
  text = text.replace(/_\{([^{}]+)\}/g, (_m, inner: string) => {
    const mapped = toScript(inner.trim(), SUBSCRIPTS);
    return mapped ?? `_${inner.trim()}`;
  });

  // Single-digit subscripts x_1, x_2
  text = text.replace(/([a-zA-Z])_([0-9])/g, (_m, base: string, digit: string) => {
    const sub = SUBSCRIPTS[digit];
    return sub ? `${base}${sub}` : `${base}_${digit}`;
  });

  // Clean up any leftover lone backslashes before punctuation
  text = text.replace(/\\([%&#_{}])/g, '$1');

  // Markdown siyahı xətləri: "- mətn" → "•  mətn" (mənfi ədədlərə toxunmur)
  text = text.replace(/^[ \t]*[-*] (?=[^\d\s])/gm, '•  ');

  return text;
}

interface InlineSegment {
  text: string;
  bold: boolean;
  italic: boolean;
  code: boolean;
}

function parseInlineMarkdown(raw: string): InlineSegment[] {
  const cleaned = prettifyMath(raw);
  const segments: InlineSegment[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(cleaned)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        text: cleaned.slice(lastIndex, match.index),
        bold: false,
        italic: false,
        code: false,
      });
    }

    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      segments.push({ text: token.slice(2, -2), bold: true, italic: false, code: false });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      segments.push({ text: token.slice(1, -1), bold: false, italic: true, code: false });
    } else if (token.startsWith('`') && token.endsWith('`')) {
      segments.push({ text: token.slice(1, -1), bold: true, italic: false, code: true });
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < cleaned.length) {
    segments.push({
      text: cleaned.slice(lastIndex),
      bold: false,
      italic: false,
      code: false,
    });
  }

  return segments.length > 0 ? segments : [{ text: cleaned, bold: false, italic: false, code: false }];
}

export interface FormattedTextProps {
  /** Markdown/LaTeX mətni. */
  text: string;
  /** Tipoqrafik şkala variantı (default: body). */
  variant?: TypeVariant;
  /** Xarici üslub (məs. flex: 1) — variant üzərindən tətbiq olunur. */
  style?: StyleProp<TextStyle>;
  /** Qalın sözlərin rəngi (default: mətn rəngi). */
  boldColor?: string;
  numberOfLines?: number;
}

/**
 * Markdown (`**qalın**`, `*italik*`, `` `kod` ``) və LaTeX düsturlarını
 * heç bir xam simvol (`$`, `**`, `rac`) göstərmədən təmiz native mətnə çevirir.
 */
export function FormattedText({
  text,
  variant = 'body',
  style,
  boldColor,
  numberOfLines,
}: FormattedTextProps) {
  const { p } = useTheme();
  const normalized = text.replace(/^\s*[-•]\s+/, '• ');
  const segments = parseInlineMarkdown(normalized);

  return (
    <Text
      style={[typeScale[variant], { color: p.text }, style]}
      numberOfLines={numberOfLines}
    >
      {segments.map((seg, idx) => (
        <Text
          key={idx}
          style={[
            seg.bold ? (boldColor ? { ...STRONG_STYLE, color: boldColor } : STRONG_STYLE) : undefined,
            seg.italic ? { fontStyle: 'italic' } : undefined,
            seg.code ? { fontVariant: ['tabular-nums'] } : undefined,
          ]}
        >
          {seg.text}
        </Text>
      ))}
    </Text>
  );
}

export default FormattedText;
