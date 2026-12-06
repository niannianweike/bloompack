#!/usr/bin/env node
/**
 * 《小鱼岛守卫战 · Word Knight》离线双协议单包构建脚本
 * 将 ESM 源码按依赖顺序包装为独立局部作用域 IIFE，合并输出至 js/app.bundle.js，
 * 使 index.html 可同时兼容 file:/// 双击直开与 http:// 访问。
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
  { rel: 'data/words_joinin.js', varName: '__wordsJoinin' },
  { rel: 'data/wordbooks.js', varName: '__wordbooks' },
  { rel: 'data/word_audio_map.js', varName: '__wordAudioMap' },
  { rel: 'data/catalog.js', varName: '__catalog' },
  { rel: 'js/memory.js', varName: '__memory' },
  { rel: 'js/audio.js', varName: '__audio' },
  { rel: 'js/input.js', varName: '__input' },
  { rel: 'js/engine.js', varName: '__engine' },
  { rel: 'js/main.js', varName: '__main' },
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
      if (asMatch) {
        return { exported: asMatch[1], local: asMatch[2] };
      }
      return { exported: part, local: part };
    });
}

function transformModule(mod) {
  const fullPath = path.resolve(__dirname, mod.rel);
  const modDir = path.dirname(fullPath);
  let code = fs.readFileSync(fullPath, 'utf8').replace(/\r\n/g, '\n');

  const importLines = [];
  const exportEntries = [];

  // 1. 解析并剥离顶层 import 语句（支持单行与多行大括号）
  code = code.replace(
    /^import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm,
    (_, specRaw, importRel) => {
      const targetNorm = normalizePath(path.resolve(modDir, importRel));
      const targetMod = MOD_BY_NORM.get(targetNorm);
      if (!targetMod) {
        throw new Error(`[build_bundle] ${mod.rel} 中未知的 import 路径: ${importRel}`);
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
        if (nsMatch) {
          importLines.push(`  const ${nsMatch[1]} = ${targetMod.varName};`);
        }
      } else {
        importLines.push(`  const ${spec} = ${targetMod.varName}.default ?? ${targetMod.varName};`);
      }
      return '';
    }
  );

  // 2. 处理 export { a, b as c }; 语句
  code = code.replace(/^export\s*\{([\s\S]*?)\}\s*;?\s*$/gm, (_, specRaw) => {
    const items = parseNamedSpecifiers(specRaw);
    for (const { exported, local } of items) {
      // 注意：export { local as exported } 中，as 前是本地名，as 后是导出名
      exportEntries.push(exported === local ? exported : `${local}: ${exported}`);
    }
    return '';
  });

  // 3. 处理 export const / let / var / (async) function / class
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

  // 4. 处理 export default
  code = code.replace(/^export\s+default\s+/gm, () => {
    exportEntries.push('default: __defaultExport');
    return 'const __defaultExport = ';
  });

  // 去重导出列表
  const uniqueExports = Array.from(new Set(exportEntries));
  const returnStmt =
    uniqueExports.length > 0 ? `\n  return { ${uniqueExports.join(', ')} };` : '';

  return [
    `  // ==================== ${mod.rel} ====================`,
    `  const ${mod.varName} = (function () {`,
    importLines.join('\n'),
    code.trim(),
    returnStmt,
    `  })();`,
  ]
    .filter((chunk) => chunk !== '')
    .join('\n');
}

function build() {
  const missing = MODULES.filter((m) => !fs.existsSync(path.resolve(__dirname, m.rel)));
  if (missing.length > 0) {
    throw new Error(
      `[build_bundle] 缺少模块文件: ${missing.map((m) => m.rel).join(', ')}`
    );
  }

  const header = [
    '/**',
    ' * 《小鱼岛守卫战 · Word Knight》离线单包脚本（兼容 file:/// 直开与 http:// 访问）',
    ' * 由 build_bundle.mjs 从 ESM 源码自动合包生成，请勿手工修改本文件。',
    ' */',
    '(function () {',
    "  'use strict';",
    '',
  ].join('\n');

  const body = MODULES.map(transformModule).join('\n\n');
  const footer = '\n})();\n';

  const outPath = path.resolve(__dirname, OUT_REL);
  fs.writeFileSync(outPath, `${header}${body}${footer}`, 'utf8');

  execFileSync(process.execPath, ['--check', outPath], { stdio: 'inherit' });
  const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`[build_bundle] 合包完成: ${OUT_REL} (${sizeKb} KB)，语法检查通过`);
}

build();
