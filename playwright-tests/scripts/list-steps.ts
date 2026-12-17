// Prints a journey's steps in the order they run, without running anything: each step's test number, name and user,
// and for the steps the settings leave out, why. It is the list the test file builds, after the notices of change,
// general applications, queries, refunds and event files have been put in, so it shows where each of them goes.
// Needs no environment or secrets:
//
//   yarn list:steps SPEC_1v1_FAST                                 a named scenario (from scenarios/*.ts)
//   yarn list:steps UNSPECIFIED                                   the journey with the settings in your env vars,
//   CLAIM_TYPE=1v2DS STAY_CASE=Yes yarn list:steps UNSPECIFIED    as a run without SCENARIOS=Yes would use them
//   yarn list:steps SPEC_1v1_FAST --running                       only the steps that run
//
// Whether a step runs through the UI or the API (API_UNTIL, API_FROM), and steps skipped while the journey runs
// (STOP_AT_STATE, or a claim that cannot be settled in the state it reaches), are only known during the run.
import { planJourney } from '../e2e/journey/journeyRunner.ts';
import { Journey, journeys, problemsWith, Scenario } from './journeys.ts';

const args = process.argv.slice(2);
const runningOnly = args.includes('--running');
const wanted = args.find((arg) => !arg.startsWith('--'));

function scenarioFor(name: string | undefined): { journey: Journey; scenario: Scenario } | undefined {
  if (name === undefined) {
    return undefined;
  }
  const journeyByName = journeys.find((journey) => journey.name === name.toUpperCase());
  if (journeyByName !== undefined) {
    delete process.env.SCENARIOS;
    return { journey: journeyByName, scenario: journeyByName.scenarios()[0] };
  }
  process.env.SCENARIOS = 'Yes';
  for (const journey of journeys) {
    const scenario = journey.scenarios().find((candidate) => candidate.name === name);
    if (scenario !== undefined) {
      return { journey, scenario };
    }
  }
  return undefined;
}

const found = scenarioFor(wanted);
if (found === undefined) {
  process.env.SCENARIOS = 'Yes';
  console.log(wanted === undefined ? 'Name a scenario, or SPECIFIED or UNSPECIFIED.' : `${wanted} is not a scenario, or SPECIFIED or UNSPECIFIED.`);
  console.log('Usage: yarn list:steps <SCENARIO | SPECIFIED | UNSPECIFIED> [--running]');
  for (const journey of journeys) {
    console.log(`\n${journey.name} scenarios:\n  ${journey.scenarios().map((scenario) => scenario.name).join('\n  ')}`);
  }
  process.exit(1);
}

const { journey, scenario } = found;
const problems = problemsWith(journey, scenario);
const { steps } = journey.build(scenario);
const { plannedSteps } = planJourney(steps, scenario.env.STOP_AFTER_TEST);

console.log(`${scenario.name} (${journey.name.toLowerCase()} journey)`);
if (problems.length > 0) {
  console.log(`\nThe run would fail before its first step:\n  - ${problems.join('\n  - ')}`);
}
console.log('');
const nameWidth = Math.max(...plannedSteps.map(({ step }) => step.name.length));
const userWidth = Math.max(...plannedSteps.map(({ step }) => step.user.length));
let running = 0;
for (const { step, testNumber, leftOutBecause } of plannedSteps) {
  if (leftOutBecause === undefined) {
    running++;
  } else if (runningOnly) {
    continue;
  }
  const columns = [
    `test${testNumber}`.padEnd(7),
    step.name.padEnd(nameWidth),
    step.user.padEnd(userWidth),
    leftOutBecause === undefined ? '' : `left out: ${leftOutBecause}`,
  ];
  console.log(`  ${columns.join('  ')}`.trimEnd());
}
console.log(`\n${running} of ${plannedSteps.length} steps run`);
