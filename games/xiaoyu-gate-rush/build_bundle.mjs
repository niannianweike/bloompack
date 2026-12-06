#!/usr/bin/env node
/**
 * 《小鱼极速冲刺 · Fish Gate Rush》离线双协议合包脚本
 * 将 ESM 模块打包为独立作用域 IIFE 输出至 js/app.bundle.js，兼容 file:/// 与 http://。
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODULES = [
  { rel: 'vendor/ts-fsrs/index.mjs', varName: '__tsFsrs' },
  { rel: 'data/words_pep.js', varName: '__wordsPep' },
  { rel: 'data/words_joinin.js', varName: '__wordsJoinIn' },
  { rel: 'data/wordbooks.js', varName: '__wordbooks' },
  { rel: 'data/word_audio_map.js', varName: '__wordAudioMap' },
  { rel: 'data/math_curriculum.js', varName: '__mathCurriculum' },
  { rel: 'js/edu_core.js', varName: '__eduCore' },
  { rel: 'js/audio.js', varName: '__audio' },
  { rel: 'js/input.js', varName: '__input' },
  { rel: 'js/engine.js', varName: '__engine' },
  { rel: 'js/app.js', varName: '__app' },
];

const OUT_REL = 'js/app.bundle.js';

function normalizePath(p) {
  return path.normalize(p).replace(/\\/g, '/').toLowerCase();
}

const MOD_BY_NORM = new Map(
  MODULES.map((m) => [normalizePath(path.resolve(__dirname, m.rel)), m])
);

function parseNamedSpecifiers(specText) {
  return specText
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const asMatch = part.match(/^([A-Za-z0-9_$]+)\s+as\s+([A-Za-z0-9_$]+)$/);
      if (asMatch) return { exported: asMatch[1], local: asMatch[2] };
      return { exported: part, local: part };
    });
}

function transformModule(mod) {
  const fullPath = path.resolve(__dirname, mod.rel);
  const modDir = path.dirname(fullPath);
  let code = fs.readFileSync(fullPath, 'utf8').replace(/\r\n/g, '\n');

  const importLines = [];
  const exportEntries = [];

  code = code.replace(
    /^import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm,
    (_, specRaw, importRel) => {
      const targetNorm = normalizePath(path.resolve(modDir, importRel));
      const targetMod = MOD_BY_NORM.get(targetNorm);
      if (!targetMod) {
        throw new Error(`[build_bundle] ${mod.rel} 未知 import 路径: ${importRel}`);
      }
      const spec = specRaw.trim();
      if (spec.startsWith('{') && spec.endsWith('}')) {
        const inner = spec.slice(1, -1);
        const items = parseNamedSpecifiers(inner).map(({ exported, local }) =>
          exported === local ? exported : `${exported}: ${local}`
        );
        importLines.push(`  const { ${items.join(', ')} } = ${targetMod.varName};`);
      } else if (spec.startsWith('*')) {
        const nsMatch = spec.match(/^\*\s+as\s+([A-Za-z0-9_$]+)$/);
        if (nsMatch) importLines.push(`  const ${nsMatch[1]} = ${targetMod.varName};`);
      } else {
        importLines.push(`  const ${spec} = ${targetMod.varName}.default ?? ${targetMod.varName};`);
      }
      return '';
    }
  );

  code = code.replace(/^export\s*\{([\s\S]*?)\}\s*;?\s*$/gm, (_, specRaw) => {
    const items = parseNamedSpecifiers(specRaw);
    for (const { exported, local } of items) {
      exportEntries.push(exported === local ? exported : `${local}: ${exported}`);
    }
    return '';
  });

  code = code.replace(/^export\s+(const|let|var)\s+([A-Za-z0-9_$]+)/gm, (_, kw, name) => {
    exportEntries.push(name);
    return `${kw} ${name}`;
  });

  code = code.replace(/^export\s+(async\s+)?function\s+([A-Za-z0-9_$]+)/gm, (_, asyncKw, name) => {
    exportEntries.push(name);
    return `${asyncKw || ''}function ${name}`;
  });

  code = code.replace(/^export\s+class\s+([A-Za-z0-9_$]+)/gm, (_, name) => {
    exportEntries.push(name);
    return `class ${name}`;
  });

  code = code.replace(/^export\s+default\s+/gm, () => {
    exportEntries.push('default: __defaultExport');
    return 'const __defaultExport = ';
  });

  const uniqueExports = Array.from(new Set(exportEntries));
  const returnStmt = uniqueExports.length ? `  return { ${uniqueExports.join(', ')} };` : '  return {};';

  return [
    `// === Module: ${mod.rel} ===`,
    `const ${mod.varName} = (() => {`,
    ...importLines,
    code.trim(),
    returnStmt,
    `})();`,
    '',
  ].join('\n');
}

function main() {
  const chunks = [
    '// Auto-generated offline bundle for Fish Gate Rush (compatible with file:/// and http://)',
    '(function () {',
    '"use strict";',
    '',
  ];
  for (const mod of MODULES) {
    chunks.push(transformModule(mod));
  }
  chunks.push('})();');

  const outPath = path.resolve(__dirname, OUT_REL);
  fs.writeFileSync(outPath, chunks.join('\n'), 'utf8');
  execFileSync(process.execPath, ['--check', outPath], { stdio: 'inherit' });
  const sizeKB = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`[build_bundle] OK -> ${OUT_REL} (${sizeKB} KB)`);
}

main();
