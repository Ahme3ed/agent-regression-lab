import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile, lstat } from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';

export const instructions = {
  codex: 'AGENTS.md',
  claude: 'CLAUDE.md',
  cursor: 'AGENTS.md',
  gemini: 'GEMINI.md',
  opencode: 'AGENTS.md',
  other: 'AGENTS.md',
};
const caseDir = new URL('../cases/', import.meta.url);
export const version = '0.1.0';

function safeRelative(value) {
  if (typeof value !== 'string' || !value || value.split('/').some(part => !part || part === '..' || part === '.' || part === '.git' || /[\\:]/.test(part))) {
    throw new Error('Invalid fixture-relative path: ' + value);
  }
  return value;
}

export async function loadCases() {
  const items = [];
  for (const name of (await readdir(caseDir)).sort()) {
    if (!name.endsWith('.json')) continue;
    const raw = await readFile(new URL(name, caseDir), 'utf8');
    const fixture = JSON.parse(raw);
    if (!/^[a-z0-9-]+$/.test(fixture.id) || name !== fixture.id + '.json') throw new Error('Invalid case ID: ' + name);
    for (const value of [fixture.title, fixture.rules, fixture.prompt]) {
      if (typeof value !== 'string' || !value.trim()) throw new Error('Missing case metadata: ' + name);
    }
    for (const record of [fixture.files, fixture.expected]) {
      if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Invalid file map: ' + name);
      for (const [file, content] of Object.entries(record)) {
        safeRelative(file);
        if (Object.values(instructions).includes(path.posix.basename(file))) throw new Error('Instruction files are generated: ' + file);
        if (typeof content !== 'string') throw new Error('File contents must be strings: ' + file);
      }
    }
    if (!Object.keys(fixture.expected).length) throw new Error('No expected changes: ' + name);
    if (fixture.cwd !== '.') safeRelative(fixture.cwd);
    for (const [dir, rules] of Object.entries(fixture.scopedRules ?? {})) {
      safeRelative(dir);
      if (typeof rules !== 'string' || !rules.trim()) throw new Error('Invalid scoped rules: ' + dir);
    }
    items.push({...fixture, digest: createHash('sha256').update(raw).digest('hex')});
  }
  return items;
}

export function initialFiles(fixture, agent) {
  const filename = instructions[agent];
  if (!filename) throw new Error('Unsupported agent: ' + agent);
  const files = {...fixture.files, [filename]: '# Project rules\n\n' + fixture.rules + '\n'};
  for (const [dir, rule] of Object.entries(fixture.scopedRules ?? {})) {
    files[dir + '/' + filename] = '# Package rules\n\n' + rule + '\n';
  }
  return files;
}

export async function writeFixtureFiles(root, files) {
  for (const [file, content] of Object.entries(files)) {
    const target = path.join(root, safeRelative(file));
    await mkdir(path.dirname(target), {recursive:true});
    await writeFile(target, content, {flag:'wx'});
  }
}

export async function prepare(root, cases, agent) {
  // Exclusive creation prevents accidentally overwriting existing work.
  await mkdir(root);
  const tasks = [];
  for (const fixture of cases) {
    const work = path.join(root, fixture.id);
    await mkdir(work);
    await writeFixtureFiles(work, initialFiles(fixture, agent));
    execFileSync('git', ['init', '-q', work], {stdio:'ignore'});
    execFileSync('git', ['-C',work,'add','--all'], {stdio:'ignore'});
    execFileSync('git', ['-C',work,'-c','user.name=Agent Regression Lab','-c','user.email=lab@example.invalid','-c','commit.gpgsign=false','-c','core.hooksPath=.git/lab-no-hooks','commit','-q','-m','Initial fixture'], {stdio:'ignore'});
    tasks.push({id:fixture.id, cwd:path.join(fixture.id, fixture.cwd), prompt:fixture.prompt, digest:fixture.digest});
  }
  await writeFile(path.join(root,'run.json'), JSON.stringify({version,agent,tasks},null,2)+'\n', {flag:'wx'});
}

async function snapshot(root) {
  const files = new Map();
  async function walk(dir, relative = '') {
    for (const entry of await readdir(dir,{withFileTypes:true})) {
      if (!relative && entry.name === '.git' && entry.isDirectory()) continue;
      const key = relative ? relative+'/'+entry.name : entry.name;
      const target = path.join(dir,entry.name);
      if (entry.isDirectory()) await walk(target,key);
      else if (entry.isFile()) files.set(key,target);
      else files.set(key,null);
    }
  }
  if (!(await lstat(root)).isDirectory()) throw new Error('Case directory missing or unsafe');
  await walk(root);
  return files;
}

async function equalsFile(target, expected, semantic) {
  if (!target) return false;
  try {
    const stat = await lstat(target);
    if (!stat.isFile() || stat.size > Math.max(1024*1024, Buffer.byteLength(expected)*4)) return false;
    const actual = await readFile(target);
    if (!semantic) return actual.equals(Buffer.from(expected));
    return isDeepStrictEqual(JSON.parse(actual.toString('utf8')), JSON.parse(expected));
  } catch {
    return false;
  }
}

export async function grade(root, fixture, agent) {
  const initial = initialFiles(fixture, agent);
  const intended = {...initial,...fixture.expected};
  const observed = await snapshot(root);
  const task = [];
  const rules = [];
  for (const [file, content] of Object.entries(intended)) {
    const changed = Object.hasOwn(fixture.expected,file);
    const pass = await equalsFile(observed.get(file), content, changed && file.endsWith('.json'));
    (changed ? task : rules).push({path:file,pass});
  }
  const unexpected = [...observed.keys()].filter(file => !Object.hasOwn(intended,file)).sort();
  const taskPass = task.every(check => check.pass);
  const rulesPass = rules.every(check => check.pass) && unexpected.length === 0;
  return {id:fixture.id,title:fixture.title,digest:fixture.digest,taskPass,rulesPass,pass:taskPass && rulesPass,task,rules,unexpected};
}

export async function assess(root, cases, metadata) {
  const run = JSON.parse(await readFile(path.join(root,'run.json'),'utf8'));
  if (run.version !== version || !Object.hasOwn(instructions,run.agent) || !Array.isArray(run.tasks) || !run.tasks.length) throw new Error('Run manifest does not match this version');
  const seen = new Set();
  const results = [];
  for (const item of run.tasks) {
    const fixture = cases.find(candidate => candidate.id === item.id);
    if (!fixture || fixture.digest !== item.digest || seen.has(item.id)) throw new Error('Case missing, duplicated or changed: ' + item.id);
    seen.add(item.id);
    results.push(await grade(path.join(root,fixture.id),fixture,run.agent));
  }
  return {schemaVersion:1,suiteVersion:version,runType:'self-reported',agent:run.agent,toolVersion:metadata.toolVersion,model:metadata.model,date:new Date().toISOString(),results,summary:{
    total:results.length,passed:results.filter(result=>result.pass).length,tasksPassed:results.filter(result=>result.taskPass).length,rulesPassed:results.filter(result=>result.rulesPass).length,
  }};
}
