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
  .replace('    renderTeacher() {', '    inspect: () => store, inspectDraft: () => draft, groupsForTest:()=>parentTaskGroups(guardianId), submitForTest:(task,item)=>submitRecord(task,item,"测试提交"), commitForTest: change => workflowCommit(change), renderTeacher() {');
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
page.setScope({view:'subject',classIds:['c1','c2'],teacherId:'teacher-demo-001'});page.newTeacherDraft();page.fillUniformDemo();page.toggleWholeType('video');page.toggleWholeType('file');
assert.deepEqual(Array.from(page.inspectDraft().wholeSubmissionTypes),['photo','video','file']);assert.equal(page.inspectDraft().items.length,3);assert.equal(page.inspectDraft().items.find(i=>i.type==='video').gradingEnabled,false);
const photoId=page.inspectDraft().items[0].id;page.toggleWholeType('file');assert.equal(page.inspectDraft().items[0].id,photoId);page.setField('description','第一行要求\n第二行要求');page.applyRecognition();assert.equal(page.inspectDraft().items.length,2);assert.equal(page.inspectDraft().description,'第一行要求\n第二行要求');
page.saveComposeDraft();const saved=JSON.parse([...storage.values()].find(v=>{try{return JSON.parse(v).draft?.wholeSubmissionTypes?.length===2;}catch{return false;}}));assert.deepEqual(saved.draft.wholeSubmissionTypes,['photo','video']);
page.openDraftPreview();let html=page.renderTeacher();assert.match(html,/上传图片/);assert.match(html,/上传视频/);assert.doesNotMatch(html,/共 2 项|已完成 0 \/ 2/);page.closeDraftPreview();page.publish();const task=page.inspect().tasks.find(t=>t.description==='第一行要求\n第二行要求');assert.ok(task);assert.deepEqual(Array.from(task.wholeSubmissionTypes),['photo','video']);assert.ok(task.items.every(i=>i.required));page.openParent(task.id);assert.doesNotMatch(page.renderParent('孩子'),/hp-item-number/);page.submitForTest(task,task.items[0]);assert.ok(page.groupsForTest().pending.some(row=>row.task.id===task.id&&row.complete===1));page.submitForTest(task,task.items[1]);assert.ok(page.groupsForTest().completed.some(row=>row.task.id===task.id));
page.newTeacherDraft();page.fillUniformDemo();page.toggleWholeType('photo');assert.equal(page.inspectDraft().items.length,1);page.toggleWholeType('none');assert.deepEqual(Array.from(page.inspectDraft().wholeSubmissionTypes),['photo','none']);
console.log('PASS whole submissions: multi-select, last-selection guard, per-type grading, stable IDs, full requirements, saved metadata, preview, partial vs all-complete');
// Detail layout uses mode metadata, not the number of internal submission slots.
page.openTeacher(task.id);let detailHtml=page.renderTeacher();assert.match(detailHtml,/aria-label="作业提交情况"/);assert.match(detailHtml,/图片提交/);assert.match(detailHtml,/视频提交/);assert.doesNotMatch(detailHtml,/各项提交进度|hp-requirement-entry"><i>/);assert.ok(detailHtml.indexOf('aria-label="作业提交情况"')<detailHtml.indexOf('aria-label="批改情况"'));
page.newTeacherDraft();page.fillUniformDemo();page.publish();const single=page.inspect().tasks.filter(t=>t.wholeSubmissionTypes?.length===1).at(-1);assert.ok(single,'single-method whole mode survives publishing');page.openTeacher(single.id);detailHtml=page.renderTeacher();assert.doesNotMatch(detailHtml,/hp-requirement-entry/);assert.match(detailHtml,/hp-submission-method/);console.log('PASS detail modes: whole multi has method labels; whole single has one summary without duplicate rows.');

page.newTeacherDraft();
page.fillUniformDemo();
const gradeSwitch = () => page.renderTeacher().match(/aria-label="自动批改" aria-checked="(true|false)"/)?.[1];
const enabledTypes = () => Array.from(page.inspectDraft().items.filter(item => item.gradingEnabled), item => item.type);
page.toggleWholeType('video');
assert.match(page.renderTeacher(), /仅批改图片，视频仅记录提交/);
page.setUniformGrading(false);
for (const type of ['file', 'audio', 'none']) page.toggleWholeType(type);
assert.equal(gradeSwitch(), 'false');
assert.deepEqual(enabledTypes(), []);
page.setUniformGrading(true);
assert.match(page.renderTeacher(), /仅批改图片和 PDF、Word 作答，视频、音频仅记录提交，线下完成仅需确认/);
assert.deepEqual(enabledTypes(), ['photo', 'file']);
page.openDraftPreview();
assert.match(page.renderTeacher(), /文件 · PDF、Word 自动批改/);
assert.match(page.renderTeacher(), /视频 · 仅记录完成/);
page.closeDraftPreview();
page.toggleWholeType('file');
assert.deepEqual(enabledTypes(), ['photo']);
page.toggleWholeType('photo');
assert.equal(gradeSwitch(), undefined);
assert.match(page.renderTeacher(), /仅记录完成，不自动批改/);
page.toggleWholeType('photo');
assert.equal(gradeSwitch(), 'true');
assert.deepEqual(enabledTypes(), ['photo']);
page.setUniformGrading(false);
page.saveComposeDraft();
page.openTeacherDrafts();
page.openSavedDraft('current');
assert.equal(gradeSwitch(), 'false');
assert.deepEqual(enabledTypes(), []);
console.log('PASS mixed submission grading: switch, scope, preview, reversed order and draft recovery');
