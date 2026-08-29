/* eslint-disable */
/* oxlint-disable */
// 修复 react-native-worklets@0.7.2 的 Babel 插件 bug：
// 当 worklet 捕获闭包变量时，lineOffset 会变为负数，
// 而 t.numericLiteral() 不接受负数，导致打包报错
// "NumericLiterals must be non-negative finite numbers"（白屏根因）。
// 此补丁将负的 lineOffset 改用 unaryExpression 表达。
const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'node_modules', 'react-native-worklets', 'plugin', 'index.js');
if (!fs.existsSync(target)) {
  console.log('[patch-worklets] target not found, skipping');
  process.exit(0);
}

const src = fs.readFileSync(target, 'utf8');
const needle = '            (0, types_12.numericLiteral)(lineOffset),';
const replacement =
  '            lineOffset >= 0 ? (0, types_12.numericLiteral)(lineOffset) : (0, types_12.unaryExpression)("-", (0, types_12.numericLiteral)(Math.abs(lineOffset))),';

if (src.includes(replacement)) {
  console.log('[patch-worklets] already patched');
  process.exit(0);
}
if (!src.includes(needle)) {
  console.log('[patch-worklets] needle not found (already patched or version changed), skipping');
  process.exit(0);
}

fs.writeFileSync(target, src.replace(needle, replacement));
console.log('[patch-worklets] patched successfully');