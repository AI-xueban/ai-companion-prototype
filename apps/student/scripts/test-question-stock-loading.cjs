const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const sourcePath = path.resolve(__dirname, '../hooks/useQuestionStock.ts');
const compiled = new Module(sourcePath, module);
compiled.filename = sourcePath;
compiled.paths = Module._nodeModulePaths(path.dirname(sourcePath));
compiled.require = name => name === 'react' ? {
  useState: initial => [initial, () => {}],
  useEffect: () => {},
  useMemo: fn => fn(),
} : name === '../services/questionStock' ? {stockBookForTree: () => undefined,
  selectedStock: () => {throw new Error('Unloaded inventory accessed');},
  selectedPointCoverage: () => {throw new Error('Unloaded coverage accessed');}}
  : module.require(name);
compiled._compile(ts.transpileModule(fs.readFileSync(sourcePath, 'utf8'), {
 compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},
}).outputText, sourcePath);
const {useQuestionStock}=compiled.exports;
const pending=useQuestionStock([], []);
assert.equal(pending.status,'loading');
assert.equal(pending.counts,null);
assert.equal(pending.coveragePoints,undefined);
const demo=useQuestionStock([], [], 'empty_bank');
assert.equal(demo.status,'ready');
assert.deepEqual(demo.counts,[0,0,0,0,0]);
console.log(JSON.stringify({passed:2,result:'未解析教材与空库存演示不访问空对象'}));
