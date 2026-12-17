// Checks every named scenario's settings without running anything: builds each scenario's journey and runs the
// checks the journey runs before its first step (the config's validate and each step's invalidIf), and checks that
// STOP_AFTER_TEST, STOP_AT_STATE, API_UNTIL and API_FROM name real steps and states. Prints ok or FAIL for each scenario with its
// pipeline tags, and exits 1 if any fails. Needs no environment or secrets:
//   yarn check:scenarios           every scenario
//   yarn check:scenarios master    only one pipeline set's scenarios (smoke, pr, master or nightly)
import { journeys, problemsWith } from './journeys.ts';

const pipelineTag = /^@(un)?spec-(smoke|pr|master|nightly)$/;
const sets = ['smoke', 'pr', 'master', 'nightly'];

const set = process.argv[2];
if (set !== undefined && !sets.includes(set)) {
  console.log(`Unknown set '${set}': use one of ${sets.join(', ')}, or nothing for every scenario`);
  process.exit(1);
}

process.env.SCENARIOS = 'Yes';
let checked = 0;
let failures = 0;
for (const journey of journeys) {
  for (const scenario of journey.scenarios()) {
    const tags = scenario.tags.filter((tag) => pipelineTag.test(tag));
    if (set !== undefined && !tags.some((tag) => tag.endsWith(`-${set}`))) {
      continue;
    }
    checked++;
    const problems = problemsWith(journey, scenario);
    if (problems.length > 0) {
      failures++;
      console.log(`FAIL ${scenario.name}: ${problems.join(' | ')}`);
    } else {
      console.log(`ok   ${scenario.name} ${tags.join(' ')}`);
    }
  }
}
const which = set === undefined ? 'scenarios' : `${set} scenarios`;
console.log(failures > 0
  ? `${failures} of ${checked} ${which} have invalid settings`
  : `All ${checked} ${which} have valid settings`);
process.exit(failures > 0 ? 1 : 0);
