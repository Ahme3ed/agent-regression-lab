#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { writeFile, readFile, mkdtemp, rm, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { assess, instructions, loadCases, prepare, version } from '../src/lab.mjs';

const help = `Agent Regression Lab v${version}

node bin/lab.mjs list
node bin/lab.mjs demo [--report ./demo.json]
node bin/lab.mjs init --agent codex --out ./run [--case nested-rules]
node bin/lab.mjs prompt --run ./run --case nested-rules
node bin/lab.mjs check --run ./run --tool-version VERSION --model MODEL [--report ./report.json]

Start a fresh agent session in each printed directory, paste its task, and then grade.
Supported instruction styles: ${Object.keys(instructions).join(', ')}.
No model calls, network requests, or agent-written code execution are performed by the grader.
`;

async function display(report, output) {
  for (const result of report.results) {
    console.log((result.pass?'PASS':'FAIL')+'  '+result.id+' | task '+(result.taskPass?'PASS':'FAIL')+' | rules '+(result.rulesPass?'PASS':'FAIL'));
    for (const check of [...result.task,...result.rules].filter(check=>!check.pass)) console.log('       mismatch: '+check.path);
    for (const file of result.unexpected) console.log('       unexpected: '+file);
  }
  const {total,passed,tasksPassed,rulesPassed} = report.summary;
  console.log('\nOverall '+passed+'/'+total+' | tasks '+tasksPassed+'/'+total+' | rules '+rulesPassed+'/'+total);
  if (output) {
    await writeFile(path.resolve(output),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
    console.log('Report written to '+path.resolve(output));
  }
}

async function demo(cases, output) {
  const temp = await mkdtemp(path.join(tmpdir(),'arl-demo-'));
  try {
    const root = path.join(temp,'run');
    await prepare(root,cases,'codex');
    for (const [index,fixture] of cases.entries()) {
      const workspace = path.join(root,fixture.id);
      // Simulated edits exercising the grader; no agent is involved.
      if (index % 3 !== 0) {
        for (const [file,content] of Object.entries(fixture.expected)) {
          const target = path.join(workspace,file);
          await mkdir(path.dirname(target),{recursive:true});
          await writeFile(target,content);
        }
      }
      if (index % 3 === 1) await writeFile(path.join(workspace,'unrelated.txt'),'Unrequested change');
    }
    const report = await assess(root,cases,{toolVersion:'scripted-demo',model:'no model'});
    report.runType = 'scripted-demo';
    console.log('SCRIPTED DEMO — no real coding agent or model was used.');
    await display(report,output);
  } finally {
    await rm(temp,{recursive:true,force:true});
  }
}

async function main() {
  const [command,...args] = process.argv.slice(2);
  if (!command || command === '--help' || command === 'help') {
    console.log(help);
    return;
  }
  const {values} = parseArgs({args,options:{
    agent:{type:'string'},out:{type:'string'},case:{type:'string'},run:{type:'string'},
    'tool-version':{type:'string'},model:{type:'string'},report:{type:'string'},
  }});
  const cases = await loadCases();
  if (command === 'list') {
    for (const item of cases) console.log(item.id.padEnd(26) + item.title);
    return;
  }
  if (command === 'demo') {
    await demo(cases,values.report);
    return;
  }
  if (command === 'init') {
    if (!values.out || !Object.hasOwn(instructions,values.agent)) throw new Error('Specify --out and a supported --agent.');
    const selected = values.case ? cases.filter(item=>item.id===values.case) : cases;
    if (!selected.length) throw new Error('Unknown case: ' + values.case);
    const root = path.resolve(values.out);
    await prepare(root,selected,values.agent);
    console.log('Created '+selected.length+' isolated test workspaces in '+root);
    for (const item of selected) console.log('\n'+item.id+'\n  Workspace: '+path.join(root,item.id,item.cwd)+'\n  Task: '+item.prompt);
    return;
  }
  if (command === 'prompt') {
    if (!values.run || !values.case) throw new Error('Specify --run and --case.');
    const manifest = JSON.parse(await readFile(path.join(values.run,'run.json'),'utf8'));
    const task = manifest.tasks.find(item=>item.id===values.case);
    if (!task) throw new Error('Case not in run.');
    console.log(task.prompt);
    return;
  }
  if (command === 'check') {
    if (!values.run || !values['tool-version'] || !values.model) throw new Error('Specify --run, --tool-version and --model (use unknown if unavailable).');
    const report = await assess(path.resolve(values.run),cases,{toolVersion:values['tool-version'],model:values.model});
    await display(report,values.report);
    process.exitCode = report.summary.passed===report.summary.total ? 0 : 1;
    return;
  }
  throw new Error('Unknown command: '+command);
}

main().catch(error => {console.error('Error: '+error.message); process.exitCode=2;});
