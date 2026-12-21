import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import ts from 'typescript';

const cache = new Map(), wxStorage = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const source = readFileSync(new URL(`../miniprogram/services/${name}.ts`, import.meta.url), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const exports = {};
  cache.set(name, exports);
  vm.runInNewContext(js, { exports, require: dependency => load(dependency.replace('./', '')), wx: { getStorageSync: key => wxStorage.get(key), setStorageSync: (key, value) => wxStorage.set(key, structuredClone(value)) } });
  return exports;
}

const roster = load('schoolDemoRoster');
const storage = new Map();
const source = readFileSync(new URL('./homework-prototype.js', import.meta.url), 'utf8')
  .replace('    renderTeacher() {', '    inspect: () => store, inspectDraft: () => draft, commitForTest: change => workflowCommit(change), renderTeacher() {');
const context = {
  document: { body: {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({setAttribute(){},remove(){}}), getElementById: () => ({appendChild(){}}) },
  MutationObserver: class { observe() {} }, setTimeout: () => 1, clearTimeout() {},
  window: { homeworkTutor: load('homeworkTutor'), addEventListener() {}, homeworkGrading: load('homeworkGrading'), homeworkFilters: load('homeworkFilters'), homeworkLearning: load('homeworkLearning'), prompt: () => '', confirm: () => true },
  schoolDemoRoster: roster, location: { search: '?review=1' }, URLSearchParams,
  localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
  teacherDesk() {}, alert() {},
};
vm.runInNewContext(readFileSync(new URL('./homework-tutor.js', import.meta.url), 'utf8'), context);
vm.runInNewContext(source, context);


const page=context.window.homeworkPrototype;
page.setScope({view:'subject',classIds:['c1','c2'],teacherId:'teacher-demo-001'});
page.newTeacherDraft();page.fillDemoPaste();page.renderTeacher();page.saveComposeDraft();
const before=JSON.stringify(page.inspectDraft()),savedBefore=JSON.stringify([...storage]);
page.openItemEditor();page.setItem(0,'title','取消不能污染草稿');page.setItemType(0,'video');page.addItem();
assert.equal(JSON.stringify(page.inspectDraft()),before);
assert.equal(JSON.stringify([...storage]),savedBefore);
context.window.confirm=()=>false;page.cancelItemEditor();assert.match(page.renderTeacher(),/hp-item-editor-sheet/);
context.window.confirm=()=>true;page.cancelItemEditor();assert.doesNotMatch(page.renderTeacher(),/hp-item-editor-sheet/);assert.equal(JSON.stringify(page.inspectDraft()),before);
page.openItemEditor();page.setItem(0,'title','');page.confirmItemEditor();assert.match(page.renderTeacher(),/请填写第 1 项/);assert.equal(JSON.stringify(page.inspectDraft()),before);
page.setItem(0,'title','完成第8页，提交视频');page.setItemType(0,'video');
const realWrite=context.localStorage.setItem;context.localStorage.setItem=()=>{throw Error('quota');};page.confirmItemEditor();assert.doesNotMatch(page.renderTeacher(),/hp-item-editor-sheet/);assert.equal(JSON.stringify([...storage]),savedBefore,'Confirm edits in memory only');page.saveComposeDraft();assert.match(page.renderTeacher(),/保存失败/);assert.equal(page.inspectDraft().items[0].title,'完成第8页，提交视频');
context.localStorage.setItem=realWrite;page.saveComposeDraft();assert.doesNotMatch(page.renderTeacher(),/hp-item-editor-sheet/);
assert.equal(page.inspectDraft().items[0].title,'完成第8页，提交视频');assert.equal(page.inspectDraft().items[0].gradingEnabled,false);
assert.match(page.inspectDraft().description,/本周复习/);assert.match(page.inspectDraft().description,/1. 完成第8页，提交视频/);
const saved=JSON.stringify(page.inspectDraft());page.openItemEditor();page.navigateTeacherBack();assert.equal(JSON.stringify(page.inspectDraft()),saved);assert.doesNotMatch(page.renderTeacher(),/hp-item-editor-sheet/);
page.openItemEditor();page.removeItem(1);page.confirmItemEditor();assert.equal(page.inspectDraft().items.length,3);assert.doesNotMatch(page.inspectDraft().description,/录制 1 分钟讲解视频/);
const mixed=JSON.stringify(page.inspectDraft());context.window.confirm=()=>false;page.cancelIndividualMode();assert.equal(JSON.stringify(page.inspectDraft()),mixed);assert.match(page.renderTeacher(),/hp-item-summary/);
context.window.confirm=()=>true;page.cancelIndividualMode();assert.doesNotMatch(page.renderTeacher(),/hp-item-summary/);assert.ok(page.inspectDraft().items.every(i=>i.type===page.inspectDraft().items[0].type));
page.openItemEditor();page.setItem(0,'title','仅改内容');page.confirmItemEditor();assert.match(page.renderTeacher(),/hp-item-summary[\s\S]*仅改内容/);
console.log('PASS item editor: isolated staging, cancel/keep, validation, save failure/retry, content sync, removal, back, uniform overwrite protection.');
