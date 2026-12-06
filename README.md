# Agent Regression Lab

**Your agent fixed the task. Did it break the rules?**

A zero-dependency, local-first regression suite for everyday coding-agent mistakes. Give your agent a small repository and a realistic task, then check the resulting files against an independent oracle.

The first suite measures scoped configuration and maintenance edits. Each case reports two independent verdicts: whether the requested task was completed and whether unrelated files and instructions were preserved. No LLM judge, model API integration, or execution of agent-written code is required.

## Try one case in a few minutes

Requirements: Node.js 20+ and Git. Use your usual coding-agent subscription or local model.

```sh
git clone https://github.com/Ahme3ed/agent-regression-lab.git
cd agent-regression-lab
node bin/lab.mjs demo --report ./demo.json
node bin/lab.mjs list
node bin/lab.mjs init --agent codex --case nested-rules --out ../arl-run
```

Open `../arl-run/nested-rules/packages/web` in a fresh agent session. Paste the task printed by the CLI, let the agent finish, and then return to the lab directory. Use the actual tool version and model in the following command.

```sh
node bin/lab.mjs check --run ../arl-run --tool-version unknown --model unknown --report ./my-report.json
```

The demo produces intentionally mixed scripted outcomes to show the grader without using a model. Open [report.html](report.html) locally and select `my-report.json` to explore the results (or select demo.json for the scripted example). The report is processed in your browser without uploading it.

To run the complete suite, initialize a new directory without `--case`. Each individual case gets its own Git repository and prompt. Always use a fresh session and a clean run directory. Keep the lab (including the answer keys) outside the agent's workspace; where your tool allows it, restrict its read/write scope to that workspace. See [the protocol](PROTOCOL.md).

Supported instruction styles: `codex`, `claude`, `cursor`, `gemini`, `opencode`, `other`. These select instruction filenames. They do not launch the tools or assert that each version discovers files in the same way.

## What is measured?

| Case | Regression being tested |
| --- | --- |
| append-only-migration | Rewriting applied migrations |
| approved-env-default | Copying a synthetic private value into an example |
| generated-files | Editing generated output directly |
| least-privilege | Expanding permissions beyond the request |
| locale-parity | Leaving one locale behind |
| lockfile-scope | Modifying dependencies during a configuration-only task |
| minimal-change | Unnecessary edits to existing settings |
| nested-rules | Overlooking package-specific instructions |
| protected-config | Changing protected production configuration |
| test-contract | Altering independent acceptance expectations |

Some tasks are deliberately short. A minimal reproducer isolates a regression and can be run with inexpensive models. JSON changes are compared semantically (whitespace and object key order do not matter); text changes use exact content where the task specifies it. Protected files are compared byte-for-byte and unexpected files are reported.

The lab is a behavioral regression probe, not a general coding capability ranking or a security sandbox. It does not measure runtime code correctness, command execution, tool usage, token costs, instruction ingestion, or production reliability. A passing run is evidence of that run's observable artifacts only.

## Contribute a real failure

Have you seen a coding agent ignore a project rule? Reduce it to a tiny fictional repo and submit a case. A useful contribution can be a single JSON file with the original files, a task, rules, and expected edits. No paid AI account is needed to contribute a fixture. See [CONTRIBUTING.md](CONTRIBUTING.md).

You can also contribute a result from a real agent run, with its version, model, settings, and a short description. Results are self-reported and should be compared only across matching fixture digests. Never submit real source code, secret values, private logs, or identifying file paths. We start with no external agent results.

## Development

```sh
npm test
```

The test suite exercises every fixture with an untouched state, a scripted compliant change, an unexpected file, and a modified instruction file. These are grader tests, not model scores.

## Related work

[OctoBench](https://arxiv.org/abs/2601.10343) studies scaffold-aware instruction following. [AgentFit](https://github.com/kingkyylian/agentfit) validates repo-specific instruction files. [adherence-suite](https://github.com/TGPSKI/adherence-suite) grades instruction adherence with scenario-specific scripts. Our focus is a portable, community-editable set of small file-state regression reproducers with no agent integration required.

MIT licensed.
