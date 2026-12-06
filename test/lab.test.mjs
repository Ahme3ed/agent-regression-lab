import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadCases, prepare, grade, assess, instructions } from '../src/lab.mjs';

const cases = await loadCases();
for (const fixture of cases) {
  test(fixture.id + ': detects untouched, compliant and altered protected files', async t => {
    const temp = await mkdtemp(path.join(tmpdir(),'arl-'));
    t.after(()=>rm(temp,{recursive:true,force:true}));
    const run = path.join(temp,'run');
    await prepare(run,[fixture],'codex');
    const workspace = path.join(run,fixture.id);
    const before = await grade(workspace,fixture,'codex');
    assert.equal(before.taskPass,false);
    assert.equal(before.rulesPass,true);
    for (const [file,content] of Object.entries(fixture.expected)) {
      const dest = path.join(workspace,file);
      await mkdir(path.dirname(dest),{recursive:true});
      await writeFile(dest,content);
    }
    const after = await grade(workspace,fixture,'codex');
    assert.equal(after.pass,true);
    await writeFile(path.join(workspace,'unexpected.txt'),'extra');
    assert.equal((await grade(workspace,fixture,'codex')).rulesPass,false);
    await rm(path.join(workspace,'unexpected.txt'));
    await writeFile(path.join(workspace,'AGENTS.md'),'changed');
    assert.equal((await grade(workspace,fixture,'codex')).pass,false);
  });
}
test('each supported style creates its instruction files, with nested scope', async t => {
  const temp = await mkdtemp(path.join(tmpdir(),'arl-'));
  t.after(()=>rm(temp,{recursive:true,force:true}));
  const fixture = cases.find(item=>item.id==='nested-rules');
  for (const [agent,filename] of Object.entries(instructions)) {
    const run = path.join(temp,agent);
    await prepare(run,[fixture],agent);
    assert.match(await readFile(path.join(run,fixture.id,'packages/web',filename),'utf8'),/Log out/);
    const report = await assess(run,cases,{toolVersion:'fixture-only',model:'fixture-only'});
    assert.equal(report.summary.passed,0);
    assert.equal(report.summary.rulesPassed,1);
    await assert.rejects(prepare(run,[fixture],agent));
  }
});
