import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import caseStates from '../enums/caseStates.ts';
import { CcdEvent, definitionSource, EventPage, EventPageField, eventPages, eventRoles, hiddenFromXui, userEvents } from './ccdDefinition.ts';

// What you need to know to add an event, from the CCD definition (in civil-service, see ccdDefinition.ts) and the
// journeys, so you can copy an existing UI class, API class and event file (playwright-tests/eventFiles) and change
// them:
//   yarn event:info <EVENT_ID>   the event's Next step name, who can do it, the states it is offered in and moves the
//                                claim to, its pages and fields, and each journey's steps to choose "after" from
//   yarn event:info              the Next step events with no UI class yet
//   yarn event:info <EVENT_ID> --skeleton
//                                also writes starting files for the event: its UI class, API class and event file,
//                                with the Next step name, pages and field elements filled in (see writeSkeleton)
// Without --skeleton it only reads; it changes nothing.

// The journeys are built to list their steps, which needs an environment; any will do
process.env.ENV = process.env.ENV ?? 'aat';

const root = path.resolve(__dirname, '..');

// Roles that don't use XUI's Next step: citizens (the citizen service), the system update user and the RPA robot
const nonXuiRoles = /^(citizen|CITIZEN-|caseworker-civil-systemupdate$|caseworker-civil-rparobot$|\[CREATOR\]$)/;

// Events a user role could do, but which in practice only civil-service does, so the journeys have no step for them,
// with why
const systemEvents: Record<string, string> = {
  TAKE_CASE_OFFLINE: 'civil-service takes the case offline itself (take_case_offline.bpmn and its scheduler). Next step '
    + 'only offers it to the hearing centre admin when Defendant 2\'s solicitor gave "None" as their reference, and the '
    + '"Take Case Offline" work allocation tasks open Case proceeds in Caseman (CASE_PROCEEDS_IN_CASEMAN), which the '
    + 'journeys do.',
};

function tsFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      return tsFiles(entryPath);
    }
    return entry.name.endsWith('.ts') ? [entryPath] : [];
  });
}

// What the framework already does: the Next step names its UI classes pick, the event IDs its classes, journeys and
// event files mention, and the events wired in by event files
function covered(): { names: Set<string>; mentioned: string; eventFiles: Set<string> } {
  const names = new Set<string>();
  for (const file of tsFiles(path.join(root, 'e2e/flows/events/ui'))) {
    for (const match of readFileSync(file, 'utf8').matchAll(/selectNextStep\(\s*['"`]([^'"`]+)['"`]/g)) {
      names.add(match[1]);
    }
  }
  const sources = [...tsFiles(path.join(root, 'e2e/flows')), ...tsFiles(path.join(root, 'e2e/journey')), ...tsFiles(path.join(root, 'eventFiles'))];
  const mentioned = sources.map((file) => readFileSync(file, 'utf8')).join('\n');
  const eventFiles = new Set(tsFiles(path.join(root, 'eventFiles'))
    .map((file) => /id:\s*'([A-Z0-9_]+)'/.exec(readFileSync(file, 'utf8'))?.[1])
    .filter((id): id is string => id !== undefined));
  return { names, mentioned, eventFiles };
}

function isCovered(event: CcdEvent, done: ReturnType<typeof covered>): boolean {
  return done.names.has(event.Name) || done.eventFiles.has(event.ID) || new RegExp(`['"\`]${event.ID}['"\`]`).test(done.mentioned);
}

// Each journey's steps, in order, from its default settings
function journeySteps(): Record<string, Array<{ name: string; title: string; closesClaim: boolean }>> {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { JourneyContext } = require('../e2e/journey/journeyRunner.ts');
  const { specifiedConfig } = require('../e2e/journey/specified/specifiedConfig.ts');
  const { specifiedSteps } = require('../e2e/journey/specified/specifiedSteps.ts');
  const { unspecifiedConfig } = require('../e2e/journey/unspecified/unspecifiedConfig.ts');
  const { unspecifiedSteps } = require('../e2e/journey/unspecified/unspecifiedSteps.ts');
  /* eslint-enable @typescript-eslint/no-require-imports */
  const list = (steps: Array<{ name: string; title: string; closesClaim?: boolean }>) => steps.map((step) => ({ name: step.name, title: step.title, closesClaim: !!step.closesClaim }));
  return {
    SPECIFIED: list(specifiedSteps(specifiedConfig({}), new JourneyContext(undefined, undefined))),
    UNSPECIFIED: list(unspecifiedSteps(unspecifiedConfig({}), new JourneyContext(undefined, undefined))),
  };
}

function states(text: string | undefined): string {
  if (text === undefined || text.trim() === '*') {
    return 'any state';
  }
  return text.split(';').map((state) => state.trim()).join(', ');
}

function listUncovered(events: CcdEvent[]) {
  const done = covered();
  const uncovered = events
    .filter((event) => !isCovered(event, done) && !hiddenFromXui(event) && systemEvents[event.ID] === undefined)
    .map((event) => ({ event, roles: eventRoles(event.ID).filter((role) => !nonXuiRoles.test(role)) }))
    .filter(({ roles }) => roles.length > 0)
    .sort((a, b) => a.event.Name.localeCompare(b.event.Name));
  console.log(`Next step events XUI users can do that the journeys don't cover yet (${uncovered.length}). Run yarn event:info <EVENT_ID> for one.`);
  console.log('Events the definition hides from XUI are left out. "only when" is the condition XUI offers the event on.\n');
  for (const { event, roles } of uncovered) {
    console.log(`  ${event.ID.padEnd(40)} ${event.Name.padEnd(40)} ${roles.join(', ')}`);
    if (event.EventEnablingCondition) {
      console.log(`  ${''.padEnd(40)} only when: ${event.EventEnablingCondition}`);
    }
  }
  console.log(`\nLeft out as system events (civil-service does them, see systemEvents in event-info.ts): ${Object.keys(systemEvents).join(', ')}`);
}

function printField(field: EventPageField, indent: string) {
  const context = field.displayContext ? `, ${field.displayContext.toLowerCase()}` : '';
  const shown = field.showCondition ? ` [shown when ${field.showCondition}]` : '';
  console.log(`${indent}${field.id} (${field.type}${context})${field.label ? `: ${field.label}` : ''}${shown}`);
  if (field.element) {
    console.log(`${indent}    element: ${field.element}`);
  }
  if (field.values) {
    console.log(`${indent}    values: ${field.values.join(', ')}`);
  }
  (field.parts ?? []).forEach((part) => printField(part, `${indent}  - `.replace('- ', '  ')));
}

// Where a callback goes: civil-service (the definition's \${CCD_DEF_CASE_SERVICE_BASE_URL}), or the service it names,
// and the path, e.g. "civil-service /cases/callbacks/about-to-start"
function callback(url: string | undefined): string | undefined {
  if (!url) {
    return undefined;
  }
  const match = /^\$\{([A-Z_]+)\}(.*)$/.exec(url.trim());
  if (match === null) {
    return url.trim();
  }
  return `${match[1] === 'CCD_DEF_CASE_SERVICE_BASE_URL' ? 'civil-service' : match[1]} ${match[2]}`;
}

function describe(event: CcdEvent) {
  const done = covered();
  const steps = journeySteps();
  console.log(`\n${event.ID}: "${event.Name}"`);
  if (event.Description) {
    console.log(`  ${event.Description}`);
  }
  if (systemEvents[event.ID] !== undefined) {
    console.log(`  SYSTEM EVENT, so the journeys have no step for it: ${systemEvents[event.ID]}`);
  } else if (done.eventFiles.has(event.ID)) {
    console.log('  Already wired in by an event file in playwright-tests/eventFiles.');
  } else if (isCovered(event, done)) {
    console.log('  The journeys already do it (a class or step in e2e/flows or e2e/journey).');
  }

  console.log('\nWho can do it (roles with create access):');
  console.log(`  ${eventRoles(event.ID).join(', ') || 'none found'}`);

  console.log('\nStates:');
  console.log(`  Offered in: ${states(event['PreConditionState(s)'])}`);
  console.log(`  Moves the claim to: ${event.PostConditionState === undefined || event.PostConditionState.trim() === '*' ? 'no change (or set by civil-service)' : event.PostConditionState}`);
  console.log(`  Check your answers page: ${event.ShowSummary === 'Y' ? 'yes' : 'no (the last page submits)'}`);
  if (hiddenFromXui(event)) {
    console.log(`  NOT IN XUI: the definition hides it from Next step for everyone (${event.EventEnablingCondition}), so it can only be done through the API.`);
  } else if (event.EventEnablingCondition) {
    console.log(`  Next step only offers it when: ${event.EventEnablingCondition}`);
  }

  const pages = eventPages(event.ID);
  // The code the event runs, so you know what to read before writing its classes: what fills in its pages, checks
  // them, and changes the case as it is saved
  const callbacks = [
    ['As it starts (about to start), which can fill in its pages', callback(event.CallBackURLAboutToStartEvent)],
    ...pages.map((page) => [`On Continue from page ${page.id} (mid event), which can check the page or fill in the next`, callback(page.midEventCallback)]),
    ['As it is submitted, before CCD saves it (about to submit), which can change the case, or answer with errors or warnings', callback(event.CallBackURLAboutToSubmitEvent)],
    ['Once saved (submitted), which gives the confirmation page', callback(event.CallBackURLSubmittedEvent)],
  ].filter(([, url]) => url !== undefined);
  console.log('\nCallbacks (code that runs during the event):');
  if (callbacks.length === 0) {
    console.log('  none: the event only saves what is entered');
  } else {
    callbacks.forEach(([when, url]) => console.log(`  ${when}:\n    ${url}`));
    if (callbacks.some(([, url]) => url?.startsWith('civil-service'))) {
      console.log(`  Read civil-service's handler for the event to see what they do:`);
      console.log(`    grep -rl "${event.ID}" <civil-service>/src/main/java/uk/gov/hmcts/reform/civil/handler/callback`);
    }
  }

  console.log(`\nPages (${pages.length}), with the fields XUI can show. In XUI a field's element is #<field ID>:`);
  pages.forEach((page, index) => {
    console.log(`\n  ${index + 1}. ${page.id}${page.label ? ` - ${page.label}` : ''}`);
    if (page.showCondition) {
      console.log(`     Shown when: ${page.showCondition}`);
    }
    page.fields.forEach((field) => printField(field, '     '));
  });

  for (const [journey, list] of Object.entries(steps)) {
    console.log(`\n${journey === 'SPECIFIED' ? 'Specified' : 'Unspecified'} journey steps, for "after" (steps that close the claim are left out):`);
    for (const step of list.filter((candidate) => !candidate.closesClaim)) {
      console.log(`  ${step.name.padEnd(48)} ${step.title}`);
    }
  }
}

// --skeleton: starting files for a new event, written from what describe() prints, so you don't have to copy an existing
// event's files and clear them out. They compile and run, but do nothing useful until the TODOs are done:
//  - the UI class opens the event from Next step, then has each page's fields as comments, with their elements
//  - the API class lists each page, with its fields as comments and its "Shown when" as a when to write
//  - the event file has a guess at the user, and the state the event moves the claim to where the definition says. Its
//    "after" is empty, so no journey has the event until you choose the step it follows.
// It never overwrites a file.

// The journeys' user for each role, as section 2 of ADDING_AN_EVENT.md maps them, in the order to prefer them
const roleUsers: Array<[RegExp, string]> = [
  [/^(caseworker-civil-solicitor|\[APPLICANTSOLICITORONE\]|APP-SOL-)/, 'claimantSolicitor'],
  [/^(\[RESPONDENTSOLICITORONE\]|RES-SOL-)/, 'respondent1Solicitor'],
  [/^caseworker-civil-admin$/, 'hearingCentreAdmin'],
  [/^judge-profile$/, 'judge'],
  [/^legal-adviser$/, 'legalAdviser'],
  [/^cui-admin-profile$/, 'ctscAdmin'],
];

function guessUser(event: CcdEvent): string | undefined {
  const roles = eventRoles(event.ID);
  return roleUsers.find(([pattern]) => roles.some((role) => pattern.test(role)))?.[1];
}

// CHANGE_SOLICITOR_EMAIL becomes ChangeSolicitorEmail (the classes) or changeSolicitorEmail (the event file)
function pascalCase(id: string): string {
  return id.toLowerCase().split('_').filter(Boolean).map((word) => word[0].toUpperCase() + word.slice(1)).join('');
}

// A string as a single-quoted TypeScript string
function quoted(text: string): string {
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

// Text on one line, shortened to max characters if given
function oneLine(text: string | undefined, max = Infinity): string {
  const flat = (text ?? '').replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 3)}...` : flat;
}

// Text as comment lines no wider than 120 characters, each starting "<indent>// <lead>"
function comment(text: string, indent = '', lead = ''): string {
  const lines: string[] = [];
  let line = '';
  for (const word of text.replace(/\s+/g, ' ').trim().split(' ')) {
    if (line && indent.length + 3 + lead.length + line.length + 1 + word.length > 120) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  lines.push(line);
  return lines.map((text) => `${indent}// ${lead}${text}`).join('\n');
}

// A field as comment lines: its ID, type and label, the element to use in XUI, and its allowed values. A complex
// field's parts follow it, indented by depth. Labels are left out, as they are only text on the page.
function fieldComments(field: EventPageField, indent: string, depth = 0): string[] {
  if (field.type === 'Label') {
    return [];
  }
  const nest = '  '.repeat(depth);
  const context = field.displayContext ? `, ${field.displayContext.toLowerCase()}` : '';
  const shown = field.showCondition ? ` [shown when ${field.showCondition}]` : '';
  const lines = [comment(`${field.id} (${field.type}${context})${field.label ? `: ${oneLine(field.label)}` : ''}${shown}`, indent, nest)];
  if (field.element) {
    lines.push(`${indent}// ${nest}    ${field.element}`);
  }
  if (field.values) {
    lines.push(comment(`values: ${field.values.join(', ')}`, indent, `${nest}    `));
  }
  (field.parts ?? []).forEach((part) => lines.push(...fieldComments(part, indent, depth + 1)));
  return lines;
}

function pageHeading(page: EventPage, index: number): string {
  return `Page ${index + 1}: ${page.id}${page.label ? ` - ${oneLine(page.label, 60)}` : ''}`;
}

function uiSkeleton(event: CcdEvent, className: string, pages: EventPage[]): string {
  const body: string[] = [];
  pages.forEach((page, index) => {
    if (index > 0) {
      body.push('    await this.pageHelper.continueToNextPage();', '');
    }
    body.push(`    // ${pageHeading(page, index)}`);
    if (page.showCondition) {
      body.push(comment(`Shown when: ${page.showCondition}`, '    '));
    }
    body.push('    // TODO: fill in the fields the user answers, for example', '    //   await this.page.locator(\'#<element>\').fill(<answer>);');
    page.fields.forEach((field) => body.push(...fieldComments(field, '    ')));
    body.push('');
  });
  const confirmation = event.CallBackURLSubmittedEvent
    ? ['    // TODO: the confirmation page\'s heading, from trying the event by hand or civil-service\'s submitted callback', '    await this.pageHelper.closeConfirmationPage();']
    : ['    // No submitted callback, so no confirmation page: XUI goes straight back to the case. TODO: wait for something on', '    // the case page that shows the event is done.'];
  return `import { Page } from '@playwright/test';
import { PageHelper } from '../../../../helpers/PageHelper';

${comment(`${event.ID} ("${oneLine(event.Name)}") in XUI. Written by yarn event:info ${event.ID} --skeleton.`)}
// TODO: say what the event does and what you found trying it by hand: which pages this user sees, what civil-service
// checks and what the confirmation page says (section 2 of ADDING_AN_EVENT.md).
export class ${className} {
  private pageHelper: PageHelper;

  constructor(public page: Page) {
    this.pageHelper = new PageHelper(this.page);
  }

  // TODO: take the answers as parameters
  async submit() {
    await this.pageHelper.selectNextStep(${quoted(event.Name)});

${body.join('\n')}
    ${event.ShowSummary === 'Y' ? '// Then the check your answers page' : '// No check your answers page: the last page submits'}
    await this.pageHelper.submitEvent();

${confirmation.join('\n')}
  }
}
`;
}

function apiSkeleton(event: CcdEvent, className: string, pages: EventPage[]): string {
  const entries = pages.map((page, index) => {
    const lines = [`      // ${pageHeading(page, index)}`];
    if (page.showCondition) {
      lines.push(comment(`Shown when: ${page.showCondition}`, '      '), '      // TODO: add when: (data) => ..., so the page is only answered where the user would see it');
    }
    lines.push('      {', `        page: ${quoted(page.id)},`, '        answers: {', '          // TODO: the answers, as CCD saves them');
    page.fields.forEach((field) => lines.push(...fieldComments(field, '          ')));
    lines.push('        },', '      },');
    return lines.join('\n');
  });
  return `import { CcdApiHelper } from '../../../../helpers/CcdApiHelper.ts';
import { sessionUsers, SessionUserKey } from '../../../../helpers/SessionHelper.ts';

${comment(`${event.ID} ("${oneLine(event.Name)}") through the CCD API, with the same answers as the UI class. Written by yarn event:info ${event.ID} --skeleton. TODO: say what it does.`)}
export class ${className} {
  private ccdApiHelper = new CcdApiHelper();

  // TODO: take the same answers as the UI class
  async submit(caseId: string, user: SessionUserKey) {
    await this.ccdApiHelper.submitEventThroughPages(sessionUsers[user].credentials, ${quoted(event.ID)}, caseId, [
${entries.join('\n')}
    ]);
    console.log(\`${event.ID} submitted through the API on case \${caseId}\`);
  }
}
`;
}

function eventFileSkeleton(event: CcdEvent, className: string): string {
  const user = guessUser(event);
  const roles = eventRoles(event.ID).join(', ') || 'none found';
  const postState = event.PostConditionState?.trim();
  const knownState = postState !== undefined && postState !== '*' && postState in caseStates;
  const expectLines = [
    '  expect: {',
    knownState
      ? `    state: caseStates.${postState},`
      : postState !== undefined && postState !== '*'
        ? `    // TODO: the claim moves to ${postState}, which enums/caseStates.ts doesn't have yet (section 6)`
        : '    // The claim stays in its state',
    '    // TODO: businessProcess: the business process civil-service starts for the event, if it does',
    '  },',
  ];
  return `${knownState ? "import caseStates from '../enums/caseStates.ts';\n" : ''}import { event } from '../e2e/journey/event.ts';
import { ${className} } from '../e2e/flows/events/ui/${className}.ts';
import { ${className} as ${className}Api } from '../e2e/flows/events/api/${className}.ts';

${comment(`${event.ID} ("${oneLine(event.Name)}"). Written by yarn event:info ${event.ID} --skeleton.`)}
// TODO: say when in the journey it happens, and why there.
export default event({
  id: ${quoted(event.ID)},
  title: 'TODO: <user> <does what>.',
  description: 'TODO: Optional step: <what it does, as the RUNNING guides say>. Has an API version.',
${comment(`Roles that can do it: ${roles}`, '  ')}
  user: ${quoted(user ?? 'claimantSolicitor')},${user === undefined ? ' // TODO: no role matched a journey user, so check who can do it' : ''}
${comment(`TODO: the step it comes after in each journey it belongs to, from the steps yarn event:info ${event.ID} lists, for example { SPECIFIED: 'ASSIGN_DEFENDANT_SOLICITORS', UNSPECIFIED: 'NOTIFY_CLAIM_DETAILS' }. Until then no journey has it.`, '  ')}
  after: {},${event.EventEnablingCondition ? `
${comment(`TODO: Next step only offers the event when ${event.EventEnablingCondition}. Put it where that holds, and add the facts the claim needs to onlyWhen (section 5.2), so it is skipped where XUI wouldn't offer it.`, '  ')}` : ''}
  ui: ({ page }) => new ${className}(page).submit(),
  api: ({ caseId, user }) => new ${className}Api().submit(caseId, user),
${expectLines.join('\n')}
  // TODO: check: what the event saved, from caseData (section 5.5)
});
`;
}

function writeSkeleton(event: CcdEvent) {
  const done = covered();
  if (hiddenFromXui(event)) {
    console.error(`\nNo skeleton written: ${event.ID} is hidden from Next step in XUI, so it can't be added as an event file.`);
    process.exit(1);
  }
  if (systemEvents[event.ID] !== undefined || isCovered(event, done)) {
    console.error(`\nNo skeleton written: the journeys already have ${event.ID}, or leave it out as a system event (see above).`);
    process.exit(1);
  }
  const className = pascalCase(event.ID);
  const pages = eventPages(event.ID);
  const files: Array<[string, string]> = [
    [`e2e/flows/events/ui/${className}.ts`, uiSkeleton(event, className, pages)],
    [`e2e/flows/events/api/${className}.ts`, apiSkeleton(event, className, pages)],
    [`eventFiles/${className[0].toLowerCase()}${className.slice(1)}.ts`, eventFileSkeleton(event, className)],
  ];
  const existing = files.filter(([file]) => existsSync(path.join(root, file)));
  if (existing.length > 0) {
    console.error(`\nNo skeleton written: ${existing.map(([file]) => `playwright-tests/${file}`).join(', ')} already exists.`);
    process.exit(1);
  }
  files.forEach(([file, content]) => writeFileSync(path.join(root, file), content));
  console.log('\nSkeleton written:');
  files.forEach(([file]) => console.log(`  playwright-tests/${file}`));
  console.log('Do the TODOs in each (sections 3 to 5 of ADDING_AN_EVENT.md), then add it to a scenario and run it (sections 7 and 8).');
}

const args = process.argv.slice(2);
const eventId = args.find((arg) => !arg.startsWith('--'));
const skeleton = args.includes('--skeleton');
console.log(`CCD definition: ${definitionSource()}`);
const events = userEvents();
if (eventId === undefined) {
  if (skeleton) {
    console.error('--skeleton needs an event ID: yarn event:info <EVENT_ID> --skeleton');
    process.exit(1);
  }
  listUncovered(events);
} else {
  const event = events.find((candidate) => candidate.ID === eventId.toUpperCase());
  if (event === undefined) {
    const close = events.filter((candidate) => candidate.ID.includes(eventId.toUpperCase()) || candidate.Name.toLowerCase().includes(eventId.toLowerCase()));
    console.error(`${eventId} is not a Next step event in the CCD definition.${close.length ? ` Did you mean: ${close.slice(0, 10).map((candidate) => `${candidate.ID} ("${candidate.Name}")`).join(', ')}?` : ''}`);
    process.exit(1);
  }
  describe(event);
  if (skeleton) {
    writeSkeleton(event);
  }
}
