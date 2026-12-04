// Builds a scenario's journey outside a test run, as SpecifiedSS.test.ts and UnspecifiedSS.test.ts do, for the scripts
// that look at journeys without running them (yarn check:scenarios and yarn list:steps)
import caseStates from '../enums/caseStates.ts';
import { JourneyContext, JourneyStep } from '../e2e/journey/journeyRunner.ts';
import { specifiedConfig } from '../e2e/journey/specified/specifiedConfig.ts';
import { specifiedSteps } from '../e2e/journey/specified/specifiedSteps.ts';
import { unspecifiedConfig } from '../e2e/journey/unspecified/unspecifiedConfig.ts';
import { unspecifiedSteps } from '../e2e/journey/unspecified/unspecifiedSteps.ts';
import { selectedScenarios as specifiedScenarios } from '../scenarios/specifiedScenarios.ts';
import { Scenario, selectedScenarios as unspecifiedScenarios } from '../scenarios/unspecifiedScenarios.ts';

export type { Scenario };

export interface Journey {
  name: 'SPECIFIED' | 'UNSPECIFIED';
  // The scenarios the test file runs: the named ones with SCENARIOS=Yes, otherwise one from the env vars
  scenarios: () => Scenario[];
  build: (scenario: Scenario) => { validate: () => void; steps: JourneyStep[]; context: JourneyContext };
}

function contextFor(scenario: Scenario) {
  const { STOP_AT_STATE, API_UNTIL, API_FROM } = scenario.env;
  return new JourneyContext(STOP_AT_STATE as caseStates | undefined, API_UNTIL as caseStates | undefined, API_FROM as caseStates | undefined);
}

export const journeys: Journey[] = [
  {
    name: 'SPECIFIED',
    scenarios: specifiedScenarios,
    build: (scenario) => {
      const config = specifiedConfig(scenario.env, scenario.settings);
      const context = contextFor(scenario);
      return { validate: config.validate, steps: specifiedSteps(config, context), context };
    },
  },
  {
    name: 'UNSPECIFIED',
    scenarios: unspecifiedScenarios,
    build: (scenario) => {
      const config = unspecifiedConfig(scenario.env, scenario.settings);
      const context = contextFor(scenario);
      return { validate: config.validate, steps: unspecifiedSteps(config, context), context };
    },
  },
];

const states: string[] = Object.values(caseStates);

// The problems with one scenario's settings, empty when there are none: the checks the journey runs before its first
// step (the config's validate and each step's invalidIf), and whether STOP_AFTER_TEST, STOP_AT_STATE, API_UNTIL and
// API_FROM name real steps and states
export function problemsWith(journey: Journey, scenario: Scenario): string[] {
  const { STOP_AT_STATE, API_UNTIL, API_FROM, STOP_AFTER_TEST } = scenario.env;
  const problems: string[] = [];
  try {
    const { validate, steps, context } = journey.build(scenario);
    validate();
    const stops = { stopAtState: context.stopAtState, stopAfterTest: STOP_AFTER_TEST };
    problems.push(...steps.flatMap((step) => (step.invalidIf?.(stops) ?? []).filter(([invalid]) => invalid).map(([, problem]) => problem)));
    if (STOP_AFTER_TEST !== undefined && !/^test\d+$/.test(STOP_AFTER_TEST)
      && !steps.some((step) => step.name === STOP_AFTER_TEST || step.group === STOP_AFTER_TEST)) {
      problems.push(`STOP_AFTER_TEST=${STOP_AFTER_TEST} is not one of the journey's steps`);
    }
    for (const [setting, state] of [['STOP_AT_STATE', STOP_AT_STATE], ['API_UNTIL', API_UNTIL], ['API_FROM', API_FROM]]) {
      if (state !== undefined && !states.includes(state)) {
        problems.push(`${setting}=${state} is not a case state`);
      }
    }
  } catch (error) {
    // validate() fails with an expect error, whose message starts with the problem
    problems.push(String((error as Error).message).split('\n').slice(0, 3).join(' '));
  }
  return problems;
}
