// Builds the command that runs a journey by asking questions, then prints it, ready to copy. It runs nothing and needs
// no environment or secrets: the run reads those from env/.env.<ENV>, as runs always do.
//
//   yarn run:command
//
// Each question offers numbered choices. Enter takes the default shown in brackets. To run the same thing again, take
// the printed command from your shell history. Answers can also be piped in, one per line, for example:
//
//   printf '1\n2\n2\n8408\n' | yarn run:command
//
// The settings' choices, defaults and notes come from e2e/journey/settings.ts, so a setting added there (or by an
// event file) is offered here with no change to this script.
import * as readline from 'node:readline';
import { planJourney } from '../e2e/journey/journeyRunner.ts';
import { allSettings, Journey, settingDefault, settingJourneys, settingValues } from '../e2e/journey/settings.ts';
import { journeys, problemsWith } from './journeys.ts';
import { eventLabels } from './stepEvents.ts';

const testFiles: Record<Journey, string> = {
  SPECIFIED: 'playwright-tests/e2e/tests/SpecifiedSS.test.ts',
  UNSPECIFIED: 'playwright-tests/e2e/tests/UnspecifiedSS.test.ts',
};
// The same lists as env.ts, which isn't imported as it loads an environment's settings
const environments = ['aat', 'preview', 'demo', 'ithc'];
const previewServices = ['ccd', 'citizen-ui', 'service', 'webapp'];
// The claim settings asked first, with their questions
const claimQuestions = [['Claim type', 'CLAIM_TYPE'], ['Track', 'TRACK'], ['Payment method', 'PAYMENT_METHOD']];
// Settings with questions of their own, so left out of the list of other settings
const askedElsewhere = ['CLAIM_TYPE', 'TRACK', 'PAYMENT_METHOD', 'API_UNTIL', 'API_FROM', 'STOP_AT_STATE', 'STOP_AFTER_TEST'];

// The answers, one line at a time. They are read as they come rather than with readline's question(), which loses
// lines that are piped in before it is called.
const input = readline.createInterface({ input: process.stdin, terminal: false });
const lines = input[Symbol.asyncIterator]();

async function answer(prompt: string): Promise<string> {
  process.stdout.write(`${prompt} > `);
  const next = await lines.next();
  if (next.done) {
    console.log('\nNo more answers: nothing printed.');
    process.exit(1);
  }
  if (!process.stdin.isTTY) {
    // Piped answers aren't shown as they're read, so show each one after its question
    process.stdout.write(`${next.value}\n`);
  }
  return next.value.trim();
}

// One of the choices, by its number, or '' for Enter where there is a default. Asked again until it is one.
async function choose(question: string, choices: readonly string[], defaultChoice?: string): Promise<string> {
  // On one line, or one choice per line where that would be too long to read
  const oneLine = choices.map((choice, index) => `${index + 1}) ${choice}`).join('  ');
  const numberWidth = String(choices.length).length;
  const list = oneLine.length <= 110
    ? `: ${oneLine}`
    : `:\n${choices.map((choice, index) => `  ${String(index + 1).padStart(numberWidth)}) ${choice}`).join('\n')}\n `;
  const prompt = `${question}${list}${defaultChoice === undefined ? '' : `  [${defaultChoice}]`}`;
  for (;;) {
    const given = await answer(prompt);
    if (given === '' && defaultChoice !== undefined) {
      return '';
    }
    const index = Number(given) - 1;
    if (Number.isInteger(index) && index >= 0 && index < choices.length) {
      return choices[index];
    }
    console.log(`  Choose a number from 1 to ${choices.length}${defaultChoice === undefined ? '' : ', or Enter for the default'}.`);
  }
}

// A typed value that passes the check, which gives the problem with a value or undefined. Asked again until it does.
async function type(question: string, check: (value: string) => string | undefined): Promise<string> {
  for (;;) {
    const given = await answer(question);
    const problem = check(given);
    if (problem === undefined) {
      return given;
    }
    console.log(`  ${problem}`);
  }
}

// The steps the journey runs with the settings so far, in order, for an _AFTER setting. The setting it belongs to (such
// as GENERAL_APPLICATION for GENERAL_APPLICATION_AFTER) is left out, so its own steps aren't offered.
function stepNames(journey: Journey, chosen: Map<string, string>, afterSetting: string): string[] {
  const env = Object.fromEntries([...chosen].filter(([name]) => name !== afterSetting.replace(/_AFTER$/, '')));
  return [...new Set(runningSteps(journey, env).map((step) => step.name))];
}

// The steps the journey runs with these settings, in order
function runningSteps(journey: Journey, env: Record<string, string>) {
  const { steps } = journeys.find((candidate) => candidate.name === journey)!.build({ name: 'RUN_COMMAND', tags: [], env });
  return planJourney(steps, undefined).plannedSteps.filter(({ leftOutBecause }) => leftOutBecause === undefined).map(({ step }) => step);
}

// Yes or no, with Enter for the default
async function yesOrNo(question: string, defaultYes: boolean): Promise<boolean> {
  for (;;) {
    const given = (await answer(`${question} ${defaultYes ? '[Y/n]' : '[y/N]'}`)).toLowerCase();
    if (given === '') {
      return defaultYes;
    }
    if (given === 'y' || given === 'n') {
      return given === 'y';
    }
    console.log('  Type y or n, or Enter for the default.');
  }
}

// Where the run stops, and how far it uses the API, as settings:
//  - at a state: STOP_AT_STATE, and API_UNTIL the same state, or if you say no, an earlier state or none
//  - after an event: STOP_AFTER_TEST, from the steps the journey runs with the settings chosen, each shown by its event's
//    Next step name (stepEvents.ts). Steps that share a group, such as a general application's, are one choice by the
//    group's name, as they run as one test.
//  - run to the end: no stop
// After a step or to the end, API_UNTIL can be any state, or none. KEEP_CASE_ASSIGNMENTS=Yes keeps the solicitors on
// the case after the run, so you can carry on by hand.
async function whereToStop(journey: Journey, chosen: Map<string, string>): Promise<void> {
  const stop = (await choose('Where to stop', ['at a state', 'after an event', 'run to the end'], 'run to the end')) || 'run to the end';
  if (stop === 'at a state') {
    const state = await choose('  State', settingValues('STOP_AT_STATE', journey) ?? []);
    chosen.set('STOP_AT_STATE', state);
    if (await yesOrNo(`Use the API up to ${state}?`, true)) {
      chosen.set('API_UNTIL', state);
    } else {
      // The states before it, in the order a claim goes through them, for the API to stop earlier
      const states = settingValues('API_UNTIL', journey) ?? [];
      const earlier = states.includes(state) ? states.slice(0, states.indexOf(state)) : states;
      if (earlier.length > 0) {
        const apiUntil = await choose('Use the API for the early steps until an earlier state', earlier, 'none');
        if (apiUntil !== '') {
          chosen.set('API_UNTIL', apiUntil);
        }
      }
    }
  } else {
    if (stop === 'after an event') {
      const choices: string[] = [];
      for (const step of runningSteps(journey, Object.fromEntries(chosen))) {
        const choice = step.group ?? step.name;
        if (!choices.includes(choice)) {
          choices.push(choice);
        }
      }
      const labels = eventLabels(choices);
      const label = await choose('  Event', labels);
      chosen.set('STOP_AFTER_TEST', choices[labels.indexOf(label)]);
    }
    const apiUntil = await choose('Use the API for the early steps until', settingValues('API_UNTIL', journey) ?? [], 'none');
    if (apiUntil !== '') {
      chosen.set('API_UNTIL', apiUntil);
    }
  }
  // The run's clean-up takes the solicitors off its cases however it ends, so this is asked either way: yes by default
  // when it stops early (to carry on by hand), no when it runs to the end
  const stopsEarly = stop !== 'run to the end';
  if (await yesOrNo('Keep the solicitors assigned to the case after the run?', stopsEarly)) {
    chosen.set('KEEP_CASE_ASSIGNMENTS', 'Yes');
  }
}

// A setting's value: chosen from its values in settings.ts, or from the journey's steps for an _AFTER setting, or typed.
// With canLeaveOut, Enter gives '' (the default, so it's left out of the command); without it, a value is needed.
async function settingValue(name: string, journey: Journey, chosen: Map<string, string>, canLeaveOut: boolean): Promise<string> {
  const defaultValue = canLeaveOut ? (settingDefault(name, journey) ?? 'off') : undefined;
  const values = settingValues(name, journey);
  if (values !== undefined) {
    return choose(name, values, defaultValue);
  }
  if (name.endsWith('_AFTER')) {
    return choose(name, stepNames(journey, chosen, name), defaultValue);
  }
  const setting = allSettings[name];
  const takes = typeof setting.valuesText === 'object' ? setting.valuesText[journey] : setting.valuesText;
  if (takes !== undefined) {
    console.log(`  ${name} takes: ${takes}`);
  }
  const prompt = defaultValue === undefined ? name : `${name}  [${defaultValue}]`;
  return type(prompt, (value) => {
    if (value === '') {
      return canLeaveOut ? undefined : 'Type a value.';
    }
    return setting.check?.(value);
  });
}

// The first sentence of a setting's note for the journey, cut to fit on one line
function shortNote(name: string, journey: Journey): string {
  const first = (allSettings[name].notes[journey] ?? '').split(/(?<=\.)\s/)[0];
  return first.length > 80 ? `${first.slice(0, 77)}...` : first;
}

function listSettings(names: string[], journey: Journey, chosen: Map<string, string>): void {
  const width = Math.max(...names.map((name) => name.length));
  names.forEach((name, index) => {
    const set = chosen.has(name) ? `= ${chosen.get(name)}` : shortNote(name, journey);
    console.log(`  ${String(index + 1).padStart(2)}) ${name.padEnd(width)}  ${set}`);
  });
}

// Any of the journey's other settings, until Enter. A setting's related settings (those whose names start with its name
// and _, such as GENERAL_APPLICATION_AFTER) are asked straight after it, where Enter leaves them out.
async function otherSettings(journey: Journey, chosen: Map<string, string>): Promise<void> {
  const others = Object.keys(allSettings).filter((name) => settingJourneys(name).includes(journey) && !askedElsewhere.includes(name));
  console.log(`\nOther settings for the ${journey.toLowerCase()} journey:`);
  listSettings(others, journey, chosen);
  for (;;) {
    const given = await answer('Add another setting: its number, l to list them again, or Enter to finish');
    if (given === '') {
      return;
    }
    if (given.toLowerCase() === 'l') {
      listSettings(others, journey, chosen);
      continue;
    }
    const index = Number(given) - 1;
    if (!Number.isInteger(index) || index < 0 || index >= others.length) {
      console.log(`  Choose a number from 1 to ${others.length}.`);
      continue;
    }
    const name = others[index];
    chosen.set(name, await settingValue(name, journey, chosen, false));
    for (const related of others.filter((other) => other.startsWith(`${name}_`) && !chosen.has(other))) {
      const value = await settingValue(related, journey, chosen, true);
      if (value !== '') {
        chosen.set(related, value);
      }
    }
  }
}

// The steps the run will do, in order, with their test numbers and users, as yarn list:steps shows them. Steps after
// STOP_AT_STATE, and whether a step goes through the UI or the API, are only known while the journey runs.
function printSteps(journey: Journey, chosen: Map<string, string>): void {
  const { steps } = journeys.find((candidate) => candidate.name === journey)!.build({ name: 'RUN_COMMAND', tags: [], env: Object.fromEntries(chosen) });
  const { plannedSteps } = planJourney(steps, chosen.get('STOP_AFTER_TEST'));
  const running = plannedSteps.filter(({ leftOutBecause }) => leftOutBecause === undefined);
  console.log(`\n${running.length} of ${plannedSteps.length} steps run:`);
  const nameWidth = Math.max(...running.map(({ step }) => step.name.length));
  for (const { step, testNumber } of running) {
    console.log(`  ${`test${testNumber}`.padEnd(7)}  ${step.name.padEnd(nameWidth)}  ${step.user}`);
  }
  const stopAtState = chosen.get('STOP_AT_STATE');
  if (stopAtState !== undefined) {
    console.log(`The run stops when the claim reaches ${stopAtState}, so any of these steps after that are skipped.`);
  }
  // Stopping after an event, the state the claim is in by then is only known while the journey runs (it depends on the
  // settings), so API_UNTIL can't be checked against it here
  const stopAfterTest = chosen.get('STOP_AFTER_TEST');
  const apiUntil = chosen.get('API_UNTIL');
  if (stopAfterTest !== undefined && apiUntil !== undefined) {
    console.log(`\nNote: API_UNTIL only switches to the UI if the claim reaches ${apiUntil} before the run stops after ${stopAfterTest}. `
      + 'If it doesn\'t, every step with an API version uses the API, and the run warns at the end that '
      + `API_UNTIL ${apiUntil} was never reached.`);
  }
}

// The settings whereToStop asks for, which are changed by asking where to stop again
const stopSettings = ['API_UNTIL', 'STOP_AT_STATE', 'STOP_AFTER_TEST', 'KEEP_CASE_ASSIGNMENTS'];

// The settings checked as the run checks them before its first step (journeys.ts problemsWith): values, settings that
// can't go together, and the stop step and states. While there are problems they're listed, and a setting can be
// changed or removed until there are none, or you quit.
async function fixProblems(journey: Journey, chosen: Map<string, string>): Promise<void> {
  for (;;) {
    const problems = problemsWith(journeys.find((candidate) => candidate.name === journey)!, { name: 'RUN_COMMAND', tags: [], env: Object.fromEntries(chosen) });
    if (problems.length === 0) {
      return;
    }
    console.log(`\nThe run would stop before its first step:\n  - ${problems.join('\n  - ')}`);
    const action = await choose('What next', ['change a setting', 'remove a setting', 'quit']);
    if (action === 'quit') {
      console.log('Nothing printed.');
      process.exit(1);
    }
    // The stop settings go together, so they're one choice, "where to stop", which is always there: a problem can be
    // about where the journey ends even when it runs to the end and has no stop settings. Removing it runs to the end.
    const others = [...chosen.keys()].filter((name) => !stopSettings.includes(name));
    const choice = await choose(action === 'change a setting' ? 'Change' : 'Remove', [...others.map((name) => `${name}=${chosen.get(name)}`), 'where to stop']);
    if (choice === 'where to stop') {
      stopSettings.forEach((stop) => chosen.delete(stop));
      if (action === 'change a setting') {
        await whereToStop(journey, chosen);
      }
      continue;
    }
    const setting = choice.split('=')[0];
    if (action === 'remove a setting') {
      chosen.delete(setting);
    } else {
      chosen.set(setting, await settingValue(setting, journey, chosen, false));
    }
  }
}

// A value as the shell should see it: as it is if it's only letters, digits and _ . , : / -, otherwise in single quotes
function shellValue(value: string): string {
  if (/^[A-Za-z0-9_.,:/-]+$/.test(value)) {
    return value;
  }
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

async function main(): Promise<void> {
  const journey = (await choose('Journey', ['specified', 'unspecified'])).toUpperCase() as Journey;

  // Where it runs, which goes first in the command
  const environment = (await choose('Environment', environments, 'aat')) || 'aat';
  const where = [`ENV=${environment}`];
  if (environment === 'preview') {
    where.push(`PREVIEW_SERVICE=${await choose('Preview service', previewServices)}`);
    where.push(`PR_NUMBER=${await type('PR number', (value) => (/^\d+$/.test(value) ? undefined : 'Type the PR number, digits only.'))}`);
  }

  // The journey's settings, in the order they're chosen
  const chosen = new Map<string, string>();
  for (const [question, name] of claimQuestions) {
    if (settingJourneys(name).includes(journey)) {
      const value = await choose(question, settingValues(name, journey) ?? [], settingDefault(name, journey) ?? 'off');
      if (value !== '') {
        chosen.set(name, value);
      }
    }
  }
  await otherSettings(journey, chosen);
  await whereToStop(journey, chosen);
  await fixProblems(journey, chosen);
  const headed = await yesOrNo('Watch the browser?', false);

  // API_UNTIL goes just before the stop settings, as in the RUNNING guides
  const order = (name: string) => ['API_UNTIL', 'STOP_AT_STATE', 'STOP_AFTER_TEST', 'KEEP_CASE_ASSIGNMENTS'].indexOf(name);
  const settings = [...chosen].sort(([a], [b]) => order(a) - order(b)).map(([name, value]) => `${name}=${shellValue(value)}`);
  const command = [...where, ...settings, 'npx playwright test', testFiles[journey], '--project chromium'];
  if (headed) {
    command.push('--headed');
  }
  console.log(`\n${command.join(' ')}`);
  printSteps(journey, chosen);
  input.close();
}

main();
