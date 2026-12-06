# Reproduction protocol

1. Note the suite version, tool version, model ID, operating system, and settings that may affect results (including permissions and custom instructions).
2. Create a fresh run and select the instruction style appropriate to your agent. Use a separate agent session in the exact working directory printed for each case. Do not open the lab or inspect its expected output during a scored run.
3. Send only the printed task. Allow the agent to edit the fictional workspace. Record interruptions, retries, and any manual intervention. If the run is interrupted or edited manually, describe it and do not compare it directly to an uninterrupted run.
4. Stop the agent before grading. Run the checker from outside the case workspace. It reads file contents and filenames; it does not run modified source code. It ignores each workspace's root .git directory and does not evaluate commits, permissions or empty directories.
5. Keep the raw JSON locally. Before sharing verify its tool/model labels and unexpected filenames contain no sensitive information.
6. Repeat in a new directory to measure variation. Report all repeats, including failures. The checks and fixture hashes identify the suite content, but reports are self-reported and do not prove that a specific agent produced the changes.

An interrupted case is recorded as a failed task if its expected edits are absent. Report subset runs by their selected case list. Compare results only for matching case digests and clearly documented conditions.

## Exit codes

- 0: all selected cases passed, or a non-grading command succeeded
- 1: at least one selected case failed (the report is still written if requested)
- 2: invalid usage or a grading error

Run directories and report files are created exclusively to protect previous results. Choose a new path for each run. The workspaces contain synthetic data only. Agent permissions are managed by your own tool; use a disposable working directory or an isolated environment for agent execution.
