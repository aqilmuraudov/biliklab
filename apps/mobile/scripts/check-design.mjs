#!/usr/bin/env node
/**
 * Dizayn qaydaları yoxlayıcısı (docs/04-design-system-gentle.md).
 * app/ və src/ daxilində (src/theme və src/ui istisna) aşağıdakılar QADAĞANDIR:
 *  - xam rəng (#hex, rgb/rgba), xam fontSize / fontWeight / fontFamily
 *  - köhnə komponentlər (AuraBackdrop, GradientButton, components/Card, components/Button …)
 *  - saxta/demo məlumat (demoData, DEMO_, FALLBACK_)
 * İstifadə: node scripts/check-design.mjs [fayl və ya qovluq ...]   (exit 1 = pozuntu var)
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(import.meta.url), '..', '..');
const ALLOWED_DIRS = [join(root, 'src', 'theme'), join(root, 'src', 'ui')];

const RULES = [
  { id: 'raw-color', re: /#[0-9a-fA-F]{3,8}\b|rgba?\(/, msg: 'xam rəng — useTheme().p.* istifadə et' },
  { id: 'raw-font', re: /\bfont(Size|Weight|Family)\s*:/, msg: 'xam font — <Txt variant> istifadə et' },
  {
    id: 'legacy-component',
    re: /components\/(AuraBackdrop|GradientButton|Card|Button|ProgressBar|SubjectPill|ScoreGauge|MiniSparkline|QuickActionSheet|AiChatModal)['"]/,
    msg: 'köhnə komponent — src/ui istifadə et',
  },
  { id: 'fake-data', re: /\bdemoData\b|\bDEMO_[A-Z_]+|\bFALLBACK_[A-Z_]+/, msg: 'saxta/demo məlumat — real API və ya EmptyState' },
];

function walk(p, out) {
  const st = statSync(p);
  if (st.isDirectory()) {
    if (ALLOWED_DIRS.some((d) => p === d)) return;
    for (const name of readdirSync(p)) walk(join(p, name), out);
  } else if (/\.(tsx?|jsx?)$/.test(p)) {
    out.push(p);
  }
}

const targets = process.argv.slice(2);
const files = [];
for (const t of targets.length ? targets : ['app', 'src']) walk(join(root, t), files);

let count = 0;
const perFile = new Map();
for (const file of files) {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, i) => {
    if (/^\s*(\*|\/\/)/.test(line)) return; // şərhlər
    for (const rule of RULES) {
      if (rule.re.test(line)) {
        count++;
        const rel = relative(root, file).split(sep).join('/');
        perFile.set(rel, (perFile.get(rel) ?? 0) + 1);
        if (process.env.VERBOSE) console.log(`${rel}:${i + 1}  [${rule.id}] ${rule.msg}\n    ${line.trim()}`);
      }
    }
  });
}

if (count === 0) {
  console.log(`✓ Dizayn qaydaları: ${files.length} fayl, 0 pozuntu`);
} else {
  for (const [f, n] of [...perFile.entries()].sort((a, b) => b[1] - a[1])) console.log(`${String(n).padStart(4)}  ${f}`);
  console.log(`✗ ${count} pozuntu (${perFile.size} fayl). Ətraflı: VERBOSE=1 node scripts/check-design.mjs`);
  process.exit(1);
}
