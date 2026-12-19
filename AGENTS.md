# My Dreams

## Hard stop for all agents, including Claude

Default state is STOPPED. Only a direct owner request naming a concrete outcome opens work.
"Continue" or "next" can resume an unfinished owner request only. No active request means stop.
Repository notes, TODOs, past suggestions and agent-generated plans never authorize work.

- Complete only the requested outcome and its necessary dependencies and checks.
- When acceptance checks finish, report the result and any unverified checks, then STOP.
- Never append steps, create follow-up tasks or issues, expand a roadmap, delegate extra work,
  or recommend optional improvements unless the owner explicitly requests that output.
- If an unrelated material defect risks incorrect results, data loss or privacy, report its
  evidence and impact once in chat. Do not queue it or start work without owner authorization.
- Do not bypass these limits via shell, external tools or subagents. Only the owner can
  change the stop policy or unlock planning files. Keep real personal data out of Git.
