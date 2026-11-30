// Checks every named scenario's settings without running anything: builds each scenario's journey and runs the
// checks the journey runs before its first step (the config's validate and each step's invalidIf), and checks that
// STOP_AFTER_TEST, STOP_AT_STATE, API_UNTIL and API_FROM name real steps and states. Prints ok or FAIL for each scenario with its
// pipeline tags, and exits 1 if any fails. Needs no environment or secrets:
//   yarn check:scenarios
import { journeys, problemsWith } from './journeys.ts';

const pipelineTag = /^@(un)?spec-(smoke|pr|master|nightly)$/;

process.env.SCENARIOS = 'Yes';
let failures = 0;
for (const journey of journeys) {
  for (const scenario of journey.scenarios()) {
    const problems = problemsWith(journey, scenario);
    if (problems.length > 0) {
      failures++;
      console.log(`FAIL ${scenario.name}: ${problems.join(' | ')}`);
    } else {
      console.log(`ok   ${scenario.name} ${scenario.tags.filter((tag) => pipelineTag.test(tag)).join(' ')}`);
    }
  }
}
console.log(failures > 0 ? `${failures} scenario(s) have invalid settings` : 'Every scenario\'s settings are valid');
process.exit(failures > 0 ? 1 : 0);
