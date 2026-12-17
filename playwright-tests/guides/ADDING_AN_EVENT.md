# Adding an event to the playwright-tests journeys

This guide walks through adding a new CCD event (a Next step event in XUI) to the playwright-tests journeys. It uses one real event as the example all the way through: `CHANGE_SOLICITOR_EMAIL` ("Change solicitor's information"), where the claimant's solicitor sets the email address they get notifications at. It was added exactly this way in commit 7d4eb0c85, so you can look at the whole change with `git show 7d4eb0c85`.

Every path in this guide is relative to the repository root. Commands are run from the repository root too.

## 1. What you write

Every event needs a UI class, and ideally an API class. An optional event done once by one user, such as adding a case note, also needs an event file and a line in a scenario. For any other event, see section 10.

| File | Where | What it does | Needed |
| --- | --- | --- | --- |
| UI class | `playwright-tests/e2e/flows/events/ui/<Event>.ts` | Picks the event from Next step in XUI, fills in its pages and submits it. | Yes |
| API class | `playwright-tests/e2e/flows/events/api/<Event>.ts` | Submits the same event with the same answers through the CCD API, with no browser. | No, but recommended |
| Event file | `playwright-tests/eventFiles/<event>.ts` | Says who does the event, when in the journey, which classes to call and what to check. | Yes, for an optional event done once (otherwise see section 10) |
| Scenario | `playwright-tests/scenarios/<journey>Scenarios.ts` | Turns the event on in a named scenario, so the pipeline runs it. | To run it in the pipeline |

You don't edit anything else. The journeys find the event file themselves, and from it they work out:

- **the setting** that turns it on: `<EVENT_ID>=Yes`, off by default
- **where it goes** in each journey, and which journeys get it
- **when it's skipped**, with a reason in the report
- **which settings it can't be used with**, such as default judgment where that replaces it
- **running it**: the API class until `API_UNTIL`, the UI class otherwise (signing in again if the session ends part way), then waiting for civil-service's business process and checking the claim's state
- **the guides**: `yarn guides:generate` adds its setting to the RUNNING guides' tables

The quickest start is `yarn event:info <EVENT_ID> --skeleton` (section 2.1), which writes all three files with the event's pages and fields filled in for you to finish. Or copy a similar existing one and change it: sections 3 to 5 say which to copy.

The rules that hold the framework together:

- **One class per CCD event.** The same class can be used in the main journey, in a branch, or after an API fast-forward.
- **Classes take parameters; they don't read settings.** The event file works out the answers and passes them in.
- **An API version where possible.** With `API_UNTIL=<state>`, the journey uses the API versions until the claim reaches that state, then switches to the UI. This lets a test reach a late state quickly and only do the event under test in the browser. `API_FROM=<state>` is the other way round: the UI until the claim reaches that state, then the API versions, to finish the journey quickly after the event under test (see the RUNNING guides).
- **Steps have names, not numbers.** The event's step is named after its event ID, so `STOP_AFTER_TEST=CHANGE_SOLICITOR_EMAIL` stops after it, whatever is added before it.
- **Every step checks its result.** At least the claim's state; better, the saved case data too.

## 2. Find out how the event works

Start with `yarn event:info`. It reads the CCD definition and the journeys, and changes nothing. The CCD definitions are in civil-service (`ccd-definition/civil`), so it reads a civil-service checkout: `civil-service` next to this repository, or the folder `CIVIL_SERVICE_DIR` names. It prints the folder and the civil-service branch it read first. Pull civil-service master before you use it, as this repository's own `ccd-definition/` stopped when the definitions moved.

With no event ID, it lists the Next step events an XUI user can do that the journeys don't cover yet, with who can do each, and when XUI offers it where that depends on the claim:

```bash
yarn event:info
```

```
  CHANGE_LANGUAGE_PREFERENCE    Change language preference    caseworker-civil-admin, cui-admin-profile
                                only when: applicant1Represented = "No" OR specRespondent1Represented = "No"
  CHANGE_SOLICITOR_EMAIL        Change solicitor's information    caseworker-civil-solicitor
  ...

Left out as system events (civil-service does them, see systemEvents in event-info.ts): TAKE_CASE_OFFLINE
```

A system event is one a user role could do but in practice only civil-service does, so the journeys have no step for it. Each is listed with why in `systemEvents` at the top of `playwright-tests/scripts/event-info.ts`, and `yarn event:info <EVENT_ID>` gives the reason.

With an event ID, it prints what you need to write the classes and the event file:

```bash
yarn event:info CHANGE_SOLICITOR_EMAIL
```

```
CHANGE_SOLICITOR_EMAIL: "Change solicitor's information"
Who can do it (roles with create access):
  caseworker-civil-solicitor
States:
  Offered in: CASE_ISSUED, AWAITING_CASE_DETAILS_NOTIFICATION, AWAITING_RESPONDENT_ACKNOWLEDGEMENT, ...
  Moves the claim to: no change (or set by civil-service)
  Check your answers page: no (the last page submits)
Callbacks (code that runs during the event):
  As it starts (about to start), which can fill in its pages:
    civil-service /cases/callbacks/about-to-start
  On Continue from page Applicant1SolicitorEmail (mid event), which can check the page or fill in the next:
    civil-service /cases/callbacks/mid/validate-applicant1-solicitor-email
  ...
  As it is submitted, before CCD saves it (about to submit), which can change the case, or answer with errors or warnings:
    civil-service /cases/callbacks/about-to-submit
  Once saved (submitted), which gives the confirmation page:
    civil-service /cases/callbacks/submitted
  Read civil-service's handler for the event to see what they do:
    grep -rl "CHANGE_SOLICITOR_EMAIL" <civil-service>/src/main/java/uk/gov/hmcts/reform/civil/handler/callback
Pages (3), with the fields XUI can show. In XUI a field's element is #<field ID>:
  ...
  2. Applicant1SolicitorEmail
     Shown when: isApplicant1="Yes"
     applicantSolicitor1ServiceAddressRequired (YesOrNo, mandatory): ... Do you wish to enter a different address?
         element: #applicantSolicitor1ServiceAddressRequired_Yes / #applicantSolicitor1ServiceAddressRequired_No
     applicantSolicitor1UserDetails (UserDetails, complex): Notification details
         email (Email): What email would you like to send notifications to?
             element: #applicantSolicitor1UserDetails_email
  ...
Specified journey steps, for "after" (steps that close the claim are left out):
  CREATE_CLAIM                       Claimant Solicitor creates 1v1 specified claim
  ASSIGN_DEFENDANT_SOLICITORS        Defendant solicitors are assigned to the claim.
  ...
```

From it, note:

1. **The Next step name**, for the UI class (`"Change solicitor's information"`).
2. **Who can do it**, to pick the user. The roles map to the journeys' users: solicitor roles (`caseworker-civil-solicitor`, `APP-SOL-*`, `RES-SOL-*`) to `claimantSolicitor`, `respondent1Solicitor` or `respondent2Solicitor`; `caseworker-civil-admin` to `hearingCentreAdmin`; `judge-profile` to `judge`; `legal-adviser` to `legalAdviser`; `cui-admin-profile` is usually the CTSC admin, `ctscAdmin`. Where you're not sure, try the event by hand as the user first.
3. **The states**: where in the journey it can go, and whether it changes the state.
4. **The pages and fields**: each page's ID (the API class needs it) and each field's element ID and allowed values (the UI class needs them). The parts of a complex field are listed under it, with their own element IDs.
5. **Whether XUI offers it at all.** "NOT IN XUI" means the definition hides it from Next step for everyone, so it can only be done through the API, and it can't be added as an event file. "Next step only offers it when" is a condition on the claim: put the event somewhere the condition holds.
6. **Whether the specified and unspecified journeys share it.** Some events are separate for each journey: the specified one usually ends in `_SPEC`, such as `CREATE_CLAIM` ("Create claim - Unspecified") and `CREATE_CLAIM_SPEC` ("Create claim - Specified"), so run `yarn event:info` for each. Where one event serves both, its pages are listed for both: a page only one journey sees has a "Shown when" condition on `CaseAccessCategory`, `UNSPEC_CLAIM` for unspecified and `SPEC_CLAIM` for specified, as in `CASE_PROCEEDS_IN_CASEMAN`:

   ```
     1. CaseProceedsInCaseman
        Shown when: CaseAccessCategory="UNSPEC_CLAIM"
     2. CaseProceedsInCasemanLR
        Shown when: CaseAccessCategory="SPEC_CLAIM"
   ```

   Pages can also differ through a field civil-service fills in differently for each journey (such as `setSmallClaimsFlag` in `CREATE_SDO`). `yarn event:info` shows those conditions but not which journey they fit, so read the condition or try the event by hand in each journey.
7. **The callbacks**: the code civil-service runs during the event, and so what your classes have to allow for:
   - **As it starts (about to start)**: civil-service can fill in the pages, so a list or a value already on a page comes from it. An API class gets it by starting the event. Remove document is an example: its only page is a read-only list of the case's documents that civil-service builds when the event starts.
   - **On Continue from a page (mid event)**: civil-service checks the page, or sets what the next page shows. The UI class just presses Continue; the API class lists that page so it is validated (section 4).
   - **As it is submitted (about to submit)**: civil-service changes the case as it is saved, and can answer with errors, or with warnings the user has to accept. For warnings, the UI class submits with `pageHelper.submitEventAcceptingWarning('<text the warning contains>')` in place of `submitEvent()`, and the API class submits with `ignoreWarning` set to true. Remove document warns for each document it removes.
   - **Once saved (submitted)**: civil-service gives the confirmation page. With no submitted callback, or one that returns nothing, there is no confirmation page and XUI goes straight back to the case.

Then:

- **Try the event by hand in XUI on AAT**, as the user, on a claim in the right state (for a brand new event, on your PR's preview: see "A brand new event" in section 7). The definition doesn't say everything: which pages a given user sees, what the confirmation page says, and what civil-service rejects.
- **Read civil-service's callback handler** for the event, which the `grep` at the end of the callbacks finds (it is usually under `handler/callback/user`). It shows what it validates (for example, dates that must be in the past) and the confirmation header. `CHANGE_SOLICITOR_EMAIL`'s handler checks the email and confirms with "You have updated a claimant's legal representative's information".

Write what you find in a comment at the top of the UI class. The next person to change it will need it.

### 2.1 Start from a skeleton

Add `--skeleton` to write starting files for the event, from what `yarn event:info` prints:

```bash
yarn event:info ENTER_BREATHING_SPACE_SPEC --skeleton
```

```
Skeleton written:
  playwright-tests/e2e/flows/events/ui/EnterBreathingSpaceSpec.ts
  playwright-tests/e2e/flows/events/api/EnterBreathingSpaceSpec.ts
  playwright-tests/eventFiles/enterBreathingSpaceSpec.ts
```

| File | What it has | What's left (marked TODO) |
| --- | --- | --- |
| UI class | Opens the event from Next step by its name, then each page in turn, with its fields as comments: ID, type, label, element and allowed values (labels that are only text on the page are left out). `continueToNextPage()` between pages, `submitEvent()` and `closeConfirmationPage()` at the end (or a note that there's no confirmation page). | Parameters for the answers, the lines that fill in each field, the confirmation heading, and a comment on what the event does. |
| API class | `submitEventThroughPages` with every page in order, each page's fields as comments, and its "Shown when" where it has one. It takes the user, so it works for whoever does the event. | The answers for each page, and a `when` for each page with a "Shown when". |
| Event file | The event ID, a guess at the user from the roles (listed above it), the UI and API classes wired in, the state the event moves the claim to where the definition says one, and the condition Next step offers it on, where it has one. | `title`, `description`, `after`, any `onlyWhen` (for that condition), the `businessProcess` and a `check`. |

The files compile, and `after` starts empty, so no journey has the event until you choose the step it follows: a half-finished skeleton can't break anyone else's run. It never overwrites a file, and won't write one for an event the journeys already have or that XUI hides.

The skeleton only does the typing. Everything else in this section still applies: try the event by hand and read civil-service's handler, then finish each file as sections 3 to 5 describe.

## 3. Write the UI class

Finish the skeleton's UI class (section 2.1), or copy a UI class for an event shaped like yours and change it. To compare, or to copy from:

| Your event | Copy |
| --- | --- |
| No fields, just Submit | `ui/DismissCase.ts` |
| One page, no check your answers page | `ui/AmendPartyDetails.ts` or `ui/ChangeSolicitorEmail.ts` |
| One page, then a check your answers page | `ui/AddCaseNote.ts` |
| Several pages, radio buttons and dates | `ui/AcknowledgeClaim.ts`, `ui/CreateHearingNotice.ts` |
| Uploading a document | `ui/AddOrAmendClaimDocuments.ts` |

`CHANGE_SOLICITOR_EMAIL`'s UI class, copied from `AmendPartyDetails.ts`:

```typescript
import { Page } from '@playwright/test';
import { PageHelper } from '../../../../helpers/PageHelper';

// The claimant's solicitor changing their own email address for notifications (event CHANGE_SOLICITOR_EMAIL, "Change
// solicitor's information"). civil-service works out which party's legal representative is making the change, so the
// claimant's solicitor gets just the one page for the claimant's legal representative: whether postal correspondence
// should go to a different address than MyHMCTS has, and the email address, which civil-service checks. The event has
// no check your answers page and leaves the claim in its state.
export class ChangeSolicitorEmail {
  private pageHelper: PageHelper;

  constructor(public page: Page) {
    this.pageHelper = new PageHelper(this.page);
  }

  async submit(email: string) {
    await this.pageHelper.selectNextStep('Change solicitor\'s information');

    await this.page.locator('#applicantSolicitor1ServiceAddressRequired_No').check();
    await this.page.locator('#applicantSolicitor1UserDetails_email').fill(email);
    await this.pageHelper.submitEvent();

    await this.pageHelper.closeConfirmationPage('You have updated a claimant\'s legal representative\'s information');
  }
}
```

A UI class:

- takes the Playwright `page` in its constructor and builds the helpers it needs
- has a `submit(...)` method that takes the answers as parameters
- opens the event with `pageHelper.selectNextStep('<Next step name>')`
- fills in each page with the element IDs `yarn event:info` gives, and moves on with `pageHelper.continueToNextPage()`
- submits with `pageHelper.submitEvent()`, from the last page or the check your answers page, or with `pageHelper.submitEventAcceptingWarning(...)` where civil-service warns on submit (see the callbacks in section 2)
- checks the confirmation page's heading and goes back to the case with `pageHelper.closeConfirmationPage('<heading>')`, where there is one; where there isn't, waits until XUI is back on the case

Tips:

- An element ID is the field ID, with `_` between the parts of a complex field (`applicantSolicitor1UserDetails_email`), `_Yes` or `_No` after a Yes/No field, `-<code>` after a radio list's field ID, and `-day`, `-month` and `-year` after a date's. A date inside a complex field or a collection is the exception: its inputs use only the date's own ID (`#start-day` for `enterBreathing`'s `start`, not `#enterBreathing_start-day`).
- Radio buttons sometimes need clicking more than once before XUI registers them. Existing classes click until the radio is checked; reuse that approach.
- Don't add fixed waits (`waitForTimeout`). Wait for the next page's heading or field instead. `pageHelper.continueToNextPage()` and `pageHelper.submitEvent()` already retry the clicks XUI sometimes drops.

## 4. Write the API class

An API class answers the same pages with the same answers as the UI class, through `CcdApiHelper.submitEventThroughPages`, which works the way XUI does:

- waits until the case has no business process running
- starts the event, which runs civil-service's about-to-start callback
- goes through the pages you list, in order, adding your answers to the event's data
- validates each page, which runs any mid-event callback
- submits only the event's own fields

Without an API class the event always runs in the UI, even before `API_UNTIL`. That works, but it is slower and means a test can't fast-forward past it.

`CHANGE_SOLICITOR_EMAIL`'s API class, copied from `api/AmendPartyDetails.ts`:

```typescript
import { claimantSolicitorCredentials } from '../../../../civilConfig.ts';
import { CcdApiHelper } from '../../../../helpers/CcdApiHelper.ts';

// Changes the claimant's solicitor's email address for notifications (CHANGE_SOLICITOR_EMAIL, "Change solicitor's
// information") as the claimant's solicitor through the CCD API, instead of the event's page in XUI, with the same
// answers as the UI
export class ChangeSolicitorEmail {
  private ccdApiHelper = new CcdApiHelper();

  async submit(caseId: string, email: string) {
    await this.ccdApiHelper.submitEventThroughPages(claimantSolicitorCredentials, 'CHANGE_SOLICITOR_EMAIL', caseId, [
      {
        page: 'Applicant1SolicitorEmail',
        answers: (data) => ({
          applicantSolicitor1ServiceAddressRequired: 'No',
          applicantSolicitor1UserDetails: { ...data.applicantSolicitor1UserDetails, email },
        }),
      },
    ]);
    console.log(`CHANGE_SOLICITOR_EMAIL submitted through the API on case ${caseId}`);
  }
}
```

Each entry in the pages list:

| Property | Meaning |
| --- | --- |
| `page` | The page ID `yarn event:info` lists. |
| `answers` | The fields to set on that page, as CCD saves them: `'Yes'` or `'No'`, a list's code, a date as `YYYY-MM-DD`, money in pence. Either an object, or a function that gets the event's data so far (as the callbacks left it) and returns the answers. Use the function form to keep the rest of a complex field, as `applicantSolicitor1UserDetails` does above. |
| `when` | Optional. A function of the event's data that says whether the user would see this page. The page is skipped when it returns false. |

`when` is for pages that only show for some answers, or that an earlier page's mid-event callback picks. In the Standard Direction Order (`api/CreateSdo.ts`), the track page's callback sets `setSmallClaimsFlag` or `setFastTrackFlag`, and `isSdoR2NewScreen` for the newer directions pages, so only one directions page follows. `when` reads those flags from the data the callback returned, as XUI's page show conditions do:

```typescript
await this.ccdApiHelper.submitEventThroughPages(sessionUsers[user].credentials, 'CREATE_SDO', caseId, [
  { page: 'SDO', answers: { drawDirectionsOrderRequired: 'No' } },
  { page: 'ClaimsTrack', answers: small ? { claimsTrack: 'smallClaimsTrack' } : { claimsTrack: 'fastTrack' } },
  {
    page: 'SmallClaims',
    when: (data) => data.setSmallClaimsFlag === 'Yes' && data.isSdoR2NewScreen !== 'Yes',
    answers: (data) => ({ smallClaimsHearing: { ...data.smallClaimsHearing, time: 'ONE_HOUR' } }),
  },
  {
    page: 'FastTrack',
    when: (data) => data.setFastTrackFlag === 'Yes' && data.isSdoR2NewScreen !== 'Yes',
    answers: (data) => ({
      fastTrackAllocation: { ...data.fastTrackAllocation, assignComplexityBand: 'No' },
      fastTrackHearingTime: { ...data.fastTrackHearingTime, hearingDuration: 'ONE_HOUR' },
    }),
  },
  { page: 'OrderPreview' },
]);
```

(Shortened: the real class also has the newer pages, `SdoR2SmallClaims` and `SdoR2FastTrack`, with their own `when`.) Take each condition from the page's "Shown when" in `yarn event:info`, written against the field the callback fills in. For the Standard Direction Order, `yarn event:info CREATE_SDO` gives:

```
  6. SmallClaims
     Shown when: setSmallClaimsFlag="Yes" AND isSdoR2NewScreen!="Yes"
  9. FastTrack
     Shown when: setFastTrackFlag="Yes" AND isSdoR2NewScreen="No"
```

Without `when`, a page the user wouldn't see would be validated anyway, and its callback could fail or overwrite answers.

**Where `data` comes from.** `data` is the event's data as it stands at that point. `CcdApiHelper.submitEventThroughPages` (`playwright-tests/helpers/CcdApiHelper.ts`) builds it and passes it to each page's `when` and `answers`, updating it the way XUI does:

1. **Starting the event.** `startEventWithPages` starts the event through CCD's internal API, the call XUI makes when you pick it from Next step. CCD runs civil-service's about-to-start callback and returns the event's fields with their values, which become the first `data`:

   ```typescript
   const started = await this.startEventWithPages(user, eventId, caseId);
   let data = { ...started.caseData };
   ```

2. **Each page in your list, in order.** `when(data)` decides whether the page is answered (false skips it). Your `answers` (an object, or a function given the current `data`) are added to `data`. Where the page has a mid-event callback, the page is validated as Continue does in XUI (`validatePage`), which runs civil-service's callback, and what it returns is merged into `data`:

   ```typescript
   if (when && !when(data)) {
     continue;
   }
   const pageAnswers = typeof answers === 'function' ? answers(data) : answers ?? {};
   data = { ...data, ...pageAnswers };
   if (definition.hasMidEvent) {
     data = { ...data, ...await this.validatePage(...) };
   }
   ```

3. **Submitting.** The event's own fields are taken from the final `data` and submitted.

In the Standard Direction Order above, the `ClaimsTrack` page's answer (`claimsTrack`) goes to its mid-event callback, which sets `setSmallClaimsFlag` or `setFastTrackFlag`, and `isSdoR2NewScreen`, in `data`. So by the time the helper reaches the `SmallClaims` and `FastTrack` entries, their `when` reads those flags and only one of them is answered. The `answers` functions use `data` the same way: `{ ...data.smallClaimsHearing, time: 'ONE_HOUR' }` keeps everything civil-service filled into `smallClaimsHearing` and only changes the hearing time.

**Pages that depend on an answer.** Where an answer decides which pages follow (say a Yes/No question where Yes shows three more pages and No goes straight to check your answers), list every page the event can show, in the order the definition has them, and give each extra page a `when` that reads the answer. Your answer is in `data` as soon as its page is answered, so the pages after it can check it:

```typescript
async submit(caseId: string, wantsExtra: boolean) {
  await this.ccdApiHelper.submitEventThroughPages(credentials, 'SOME_EVENT', caseId, [
    { page: 'FirstPage', answers: { ... } },
    { page: 'Question', answers: { wantsExtraDetails: wantsExtra ? 'Yes' : 'No' } },
    { page: 'ExtraOne', when: (data) => data.wantsExtraDetails === 'Yes', answers: { ... } },
    { page: 'ExtraTwo', when: (data) => data.wantsExtraDetails === 'Yes', answers: { ... } },
    { page: 'ExtraThree', when: (data) => data.wantsExtraDetails === 'Yes', answers: { ... } },
  ]);
}
```

- **Yes:** after the `Question` page, `data.wantsExtraDetails` is `'Yes'`, so each extra page's `when` returns true. All three are answered, then the event is submitted.
- **No:** the three `when`s return false, so those pages are skipped, and with nothing else listed the helper submits straight away.

Check your answers isn't a page in the list: in XUI it only shows what was entered before Submit, and the helper's final submit is its equivalent, whichever way the answers went.

`api/DefaultJudgment.ts` does this. The first page's answer (one defendant or both) leads to one of two certify pages, and another page only shows for other remedy claims; the pages without a `when` are always answered:

```typescript
{ page: 'showcertifystatement', when: (data) => data.bothDefendants === 'One', answers: { ... } },
{ page: 'showcertifystatementboth', when: (data) => data.bothDefendants === 'Both Defendants', answers: { ... } },
{ page: 'abandonOtherRemedyPage', when: (data) => data.isClaimDeclarationAdded === 'Yes' && [...].includes(data.claimTypeUnSpec), answers: { ... } },
```

Things to watch:

- **Conditions:** take each from the page's "Shown when" in `yarn event:info` (here it would be `Shown when: wantsExtraDetails="Yes"`). Where the condition is on a field civil-service fills in rather than on your own answer, an earlier page's mid-event callback sets it, as in the Standard Direction Order.
- **Order:** list the pages in the definition's order, as `yarn event:info` numbers them. The helper goes through them top to bottom.
- **Pass the choice in:** where a test needs both routes, give the class a parameter (`wantsExtra` above) and use it in both the answer and the `when`s. The UI class takes the same parameter and puts an `if` around the extra pages, so the two versions follow the same route.
- **Values on skipped pages:** fields civil-service's about-to-start callback filled in on pages you skip are still in `data`, and are submitted, which XUI wouldn't do. If civil-service acts on them, pass `onlyAnsweredPages = true` so only the pages you answered are submitted (see "Callbacks that fill other pages" below).

An event with no pages to answer passes an empty list, as `api/DismissCase.ts` does. An event several users do takes the user as a parameter and uses `sessionUsers[user].credentials`.

Gotchas found so far:

- **Hidden read-only fields.** Fields with `RetainHiddenValue=Y` that the event prefills (often `*Copy` fields) must be sent back, or civil-service rejects or loses them. Use the `answers` function form and copy them from `data`.
- **Prefilled hidden complexes.** XUI drops hidden fields before Continue. Where an about-to-start callback prefills a complex the user never sees, set it to `null` in your answers so you send what XUI sends.
- **Callbacks that fill other pages.** If the about-to-start callback fills fields on pages the user doesn't see and civil-service then acts on them, pass `onlyAnsweredPages = true` (the sixth parameter) so only the pages you answered are submitted.
- **Documents.** Use civil-service's test document. A judge's Word order goes through `XuiDocumentHelper`.

When an event's answers are more than a couple of values, put them in `playwright-tests/e2e/flows/events/shared_api_ui/<event>Specs.ts` and have both classes use them, so the UI and API versions can't drift apart (`sendAndReplySpecs.ts` is an example).

## 5. Write the event file

Finish the skeleton's event file (section 2.1), or copy one from `playwright-tests/eventFiles` and change it. `CHANGE_SOLICITOR_EMAIL`'s, copied from `amendPartyDetails.ts`:

```typescript
import { expect } from '@playwright/test';
import { claimantSolicitorCredentials } from '../civilConfig.ts';
import { event } from '../e2e/journey/event.ts';
import { ChangeSolicitorEmail } from '../e2e/flows/events/ui/ChangeSolicitorEmail.ts';
import { ChangeSolicitorEmail as ChangeSolicitorEmailApi } from '../e2e/flows/events/api/ChangeSolicitorEmail.ts';

// The claimant's solicitor confirms the email address civil-service sends them notifications at (their own sign-in
// address), with "Change solicitor's information", once the defendants have the claim
export default event({
  id: 'CHANGE_SOLICITOR_EMAIL',
  title: 'Claimant Solicitor changes their email address for notifications.',
  description: 'Optional step: once the defendants have the claim, the claimant\'s solicitor sets the email address they get notifications at, with "Change solicitor\'s information". Has an API version.',
  user: 'claimantSolicitor',
  after: { SPECIFIED: 'ASSIGN_DEFENDANT_SOLICITORS', UNSPECIFIED: 'NOTIFY_CLAIM_DETAILS' },
  onlyWhen: ['notOfflineAtNotify'],
  answers: () => ({ email: claimantSolicitorCredentials.username }),
  ui: ({ page, answers }) => new ChangeSolicitorEmail(page).submit(answers.email),
  api: ({ caseId, answers }) => new ChangeSolicitorEmailApi().submit(caseId, answers.email),
  check: ({ caseData, answers }) => {
    expect(caseData.applicantSolicitor1UserDetails?.email, 'The email address was not saved').toBe(answers.email);
  },
});
```

What each part is for:

| Part | What it says | Needed |
| --- | --- | --- |
| `id` | The CCD event ID. It is also the step's name and the setting that turns it on (`CHANGE_SOLICITOR_EMAIL=Yes`). | Yes |
| `title` | The test's title in the report. | Yes |
| `description` | What it does, as the RUNNING guides say in their claim parameters tables. A string, or `{ SPECIFIED: '...', UNSPECIFIED: '...' }` where the journeys differ. Say whether it has an API version, and which settings it can't be used with. | Yes |
| `user` | Who does it: `claimantSolicitor`, `respondent1Solicitor`, `respondent2Solicitor`, `judge`, `nbcJudge` (the region 2 judge, for general applications at the Civil National Business Centre), `hearingCentreAdmin`, `legalAdviser`, `nbcAdmin`, `ctscAdmin` or `ctscTeamLeader` (the refund approver). | Yes |
| `after` | The step it comes after in each journey it belongs to, from the step names `yarn event:info` lists. Only the journeys named get it. | Yes, or `closesClaim` |
| `closesClaim` | For an event that closes the claim, instead of `after` (5.3). | No |
| `onlyWhen` | Facts about the claim it needs (5.2). | No |
| `answers` | What the user enters, worked out once each time the event runs, so `ui`, `api` and `check` use the same values. It gets the journey's config (`claim`), for answers that depend on the claim. | No |
| `ui` | Calls the UI class. Gets `page`, `answers` and `claim`. | Yes |
| `api` | Calls the API class. Gets `caseId`, `user`, `answers` and `claim`. | No |
| `expect` | `state`: the state the claim moves to (leave it out when it stays where it was). `businessProcess`: the process civil-service starts for the event, to wait for (5.4). | No |
| `check` | Anything else to check once it's done, with the saved case data (`caseData`), `page`, `inUi` (whether the UI class was used), `answers` and `claim` (5.5). | No |

### 5.1 Where it goes (`after`)

`after` names the step the event comes straight after, in each journey. `yarn event:info` lists each journey's steps. Pick the first point where the event makes sense: the claim is in a state the event is offered in, the user has access to the case, and anything the event needs has happened.

- An event in only one journey names only that journey: `after: { SPECIFIED: 'ASSIGN_DEFENDANT_SOLICITORS' }`.
- An event can come after another event file's event; the journeys place them in the right order.
- Several events after the same step go in file name order.
- A step name that doesn't exist fails the run straight away, listing the journey's steps.

**Where XUI allows the event, and where the framework runs it.** These are not the same. `yarn event:info` gives both what `after` can be and where the event is allowed:

- The step lists at the end of its output ("Unspecified journey steps, for "after"" and the specified list) are the names `after` can use.
- "Offered in" lists the states XUI offers the event in. The claim must be in one of them when the step runs.

`CHANGE_SOLICITOR_EMAIL` shows the difference. XUI offers "Change solicitor's information" from `CASE_ISSUED` through to `CASE_SETTLED`, so in an unspecified claim it could be done straight after `CREATE_CLAIM`, after `NOTIFY_CLAIM` or `NOTIFY_CLAIM_DETAILS`, or much later (after `RESPOND_TO_DEFENCE`, `CREATE_SDO` or the final order). Its event file picks one of those points:

```typescript
after: { SPECIFIED: 'ASSIGN_DEFENDANT_SOLICITORS', UNSPECIFIED: 'NOTIFY_CLAIM_DETAILS' },
```

So in the framework `CHANGE_SOLICITOR_EMAIL` always runs straight after `NOTIFY_CLAIM_DETAILS` in the unspecified journey, and straight after `ASSIGN_DEFENDANT_SOLICITORS` in the specified journey. That is a choice ("once the defendants have the claim"), not a limit of the event. No setting moves it: `CHANGE_SOLICITOR_EMAIL=Yes` only switches it on. To run it at a different point, change `after` in the event file, and every run then uses the new point. If you need it at several different points, it has to become a journey step with its own `<EVENT>_AFTER` setting, like `REFUND_AFTER` (section 10).

Where a claim isn't in an allowed state at that point, leave the event out with `onlyWhen` (section 5.2). `CHANGE_SOLICITOR_EMAIL` has `onlyWhen: ['notOfflineAtNotify']`: when only one of two defendants is notified, the claim goes offline (`PROCEEDS_IN_HERITAGE_SYSTEM`) at the notify step, which isn't in "Offered in", so the event is left out of that run.

### 5.2 Facts the event needs (`onlyWhen`)

Whether an event applies to a claim mostly depends on facts about the claim: who has a solicitor, and where the claimant's response takes it. List the facts the event needs, and the journey leaves it out, with the fact's reason, where the claim doesn't have one. The facts, from `playwright-tests/e2e/journey/claimFacts.ts`:

| Fact | The claim |
| --- | --- |
| `defendant1HasSolicitor` | Defendant 1 has a solicitor (is not a litigant in person). |
| `notOfflineAtNotify` | Notify claim and Notify claim details did not take the claim offline. Always true for a specified claim, which has neither. |
| `everyDefendantRepresented` | Every defendant has a solicitor. |
| `reachesJudicialReferral` | The claimant's response takes the claim to JUDICIAL_REFERRAL. For events from the judge's order on. |
| `onlineAfterClaimantResponse` | The claimant's solicitor responds and the claim stays online. |
| `reachesCaseProgression` | The judge's (or legal adviser's) order moves the claim to CASE_PROGRESSION. For events after it. |
| `claimantSolicitorCanCloseClaim` | The claimant's solicitor can settle or discontinue the claim (not two defendants where one is a litigant in person). |
| `withoutDefaultJudgment` | The claimant has not asked for default judgment. |

Your editor offers these names, and flags one that doesn't exist.

The facts are worked out from the run's settings before the journey starts, not by watching the claim while it runs. So an event whose fact doesn't hold is **left out of the run**, with the fact's reason: it isn't tried and then skipped, and it doesn't show as a skipped test. It keeps its test number, as other left-out steps do.

For example, `CHANGE_SOLICITOR_EMAIL` has `onlyWhen: ['notOfflineAtNotify']`:

- In the unspecified journey, the claim goes offline (`PROCEEDS_IN_HERITAGE_SYSTEM`) at notify if `DEFENDANTS_TO_NOTIFY_CLAIM` or `DEFENDANTS_TO_NOTIFY_CLAIM_DETAILS` is anything but `Both`, such as a 1v2DS claim where the claimant's solicitor notifies only Defendant One.
- With those settings, the event is left out with "Claim went offline at Notify claim / Notify claim details". Without `onlyWhen` it would run on the offline claim and fail, as `PROCEEDS_IN_HERITAGE_SYSTEM` isn't one of the states XUI offers it in.
- Where both defendants are notified (1v1, or 1v2 with `Both`), the claim stays online and the event runs after `NOTIFY_CLAIM_DETAILS`.
- A specified claim isn't notified, so the fact always holds there and the event always runs (when switched on).

Default judgment is handled for you. Where the claim has default judgment, the journey skips every step after it apart from those that close the claim. An event switched on that would be skipped that way fails the run before it starts: "DEFAULT_JUDGMENT=Yes cannot be used with `<ID>`=Yes".

### 5.3 An event that closes the claim (`closesClaim`)

An event that ends the claim (dismissing it, for example) has `closesClaim` instead of `after`, with the states it is offered in. It goes at the end of both journeys and still runs where `STOP_AT_STATE` or `STOP_AFTER_TEST` stopped the journey earlier, so a test can close a claim wherever it stops. The run fails before it starts if the journey would end in a state the event isn't offered in, and the step is skipped if the claim turns out to be in such a state while it runs. From `playwright-tests/eventFiles/dismissCase.ts`:

```typescript
  user: 'hearingCentreAdmin',
  closesClaim: { offeredIn: settleableStates },
  ui: ({ page }) => new DismissCase(page).submit(),
  api: ({ caseId }) => new DismissCaseApi().submit(caseId),
  expect: { state: caseStates.CASE_DISMISSED, businessProcess: 'DISMISS_CASE' },
```

`settleableStates`, `discontinuableStates` and `casemanStates` in `claimFacts.ts` are lists of states for the closing events; they come from the events' `PreConditionState(s)`.

### 5.4 The state and civil-service's business process (`expect`)

After the event, the journey checks the claim's state: the one in `expect.state`, or, without one, the state it was in before. `yarn event:info` says whether the event changes the state ("Moves the claim to").

Many events start a business process in civil-service (Camunda) once submitted, which sends notifications, makes documents or changes the state. Give its name in `expect.businessProcess` (usually the event ID) and the journey waits for it before checking the state, or the check can run too early. How long it waits is set by `BUSINESS_PROCESS_WAIT_SECONDS` (default 300). The API class already waits for any earlier business process before starting, so you don't need to wait before your event.

### 5.5 Checking what the event saved (`check`)

`check` runs once the event is done, with the case data as saved. Check the fields the event should have changed with `toMatchObject` or `toBe`, with a message that says what went wrong. It gets `inUi` too, for a check that only makes sense in the browser, such as the note on the Notes tab in `eventFiles/addCaseNote.ts`:

```typescript
  check: async ({ caseData, page, inUi, answers }) => {
    const notes = (caseData.caseNotes ?? []).map((entry: { value?: { note?: string } }) => entry.value?.note);
    expect(notes, 'The case note was not saved').toContain(answers.note);
    if (inUi) {
      await new AddCaseNote(page).verifyNoteShown(answers.note);
    }
  },
```

## 6. Add any new case state

If the event moves the claim to a state the framework hasn't seen before, add it to `playwright-tests/enums/caseStates.ts`, using the state ID from the CCD definition. `DISMISS_CASE` did this for `CASE_DISMISSED`.

## 7. Run it

Check where the step lands first. `yarn list:steps` shows the journey's steps in order without running anything, with the reason for each one left out ([playwright-tests/scripts/list-steps.md](../scripts/list-steps.md) explains its output):

```bash
CHANGE_SOLICITOR_EMAIL=Yes yarn list:steps SPECIFIED
```

Then run the journey with the setting on, stopping straight after the event. Run the UI version and the API version, in each journey and on each claim type the event applies to. These run a real journey on AAT.

UI version, specified 1v1 claim:

```bash
ENV=aat CHANGE_SOLICITOR_EMAIL=Yes STOP_AFTER_TEST=CHANGE_SOLICITOR_EMAIL npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium --headed
```

API version: fast-forward through the API past the event, so the event itself goes through the API:

```bash
ENV=aat CHANGE_SOLICITOR_EMAIL=Yes STOP_AFTER_TEST=CHANGE_SOLICITOR_EMAIL API_UNTIL=AWAITING_APPLICANT_INTENTION npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

Both journeys at once, two at a time:

```bash
ENV=aat WORKERS=2 CHANGE_SOLICITOR_EMAIL=Yes STOP_AFTER_TEST=CHANGE_SOLICITOR_EMAIL npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts playwright-tests/e2e/tests/UnspecifiedSS.test.ts --project chromium
```

### A brand new event

An event that isn't on AAT yet, because it is added by your PR, only exists on that PR's preview until the PR is merged and deployed. Run it there instead of on AAT:

- `yarn event:info <EVENT_ID>` still works for it (section 2). Check out the civil-service PR's branch in your civil-service checkout first: it reads the CCD definition there (`ccd-definition/civil`, the claim's case type), not AAT, so it shows the event as that branch defines it. The environment it is run with is only used to list the journeys' steps, so any will do.
- The event's definition and its callback handler are in the same civil-service PR. Run it on that PR's preview with `ENV=preview PREVIEW_SERVICE=service PR_NUMBER=<civil-service PR number>` in place of `ENV=aat`.
- Or run it on a civil-ccd-definition PR's preview, for example the one with your new journey step: add the label `civilServicePr:<civil-service PR number>` to it, so its preview takes that civil-service PR's definitions and runs its image, and let the PR build deploy the preview. Then run the same commands with `ENV=preview PREVIEW_SERVICE=ccd PR_NUMBER=<civil-ccd-definition PR number>`:

```bash
ENV=preview PREVIEW_SERVICE=ccd PR_NUMBER=1234 CHANGE_SOLICITOR_EMAIL=Yes STOP_AFTER_TEST=CHANGE_SOLICITOR_EMAIL npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium --headed
```

Once the civil-service PR is merged and deployed to AAT, run it on AAT as above before it goes into a master or nightly scenario (section 8).

Things to check:

- The event passes in both the UI and the API version.
- `CHANGE_SOLICITOR_EMAIL=yes` (a value it doesn't take) fails the run straight away.
- With the setting off, the step is skipped, with "CHANGE_SOLICITOR_EMAIL is switched off (set CHANGE_SOLICITOR_EMAIL=Yes to run it)".
- The journey carries on past the event and the later steps still pass (run once without `STOP_AFTER_TEST`). To make that run quicker, add `API_FROM` with the state the event leaves the claim in (or the next state the journey checks), so the steps after it go through the API: for example `API_UNTIL=JUDICIAL_REFERRAL API_FROM=CASE_PROGRESSION` for an event around the Standard Direction Order. See "API_FROM" in the RUNNING guides.

## 8. Add a scenario

Add the setting to a named scenario in `playwright-tests/scenarios/specifiedScenarios.ts` or `unspecifiedScenarios.ts`, so the pipeline runs it. You can add it to an existing scenario that reaches the right point, or add a new one. The tag picks when it runs: `@spec-pr`/`@unspec-pr` on every PR, `@spec-master`/`@unspec-master` on master, `@spec-nightly`/`@unspec-nightly` every night. For example, adding it to the scenario that already runs the other court staff events:

```typescript
  {
    name: 'SPEC_1v1_FAST_DISMISS_CASE',
    tags: [NIGHTLY],
    env: { ...company1v1, ...closeAtJudicialReferral, ADD_CASE_NOTE: 'Yes', AMEND_PARTY_DETAILS: 'Yes', CHANGE_SOLICITOR_EMAIL: 'Yes', DISMISS_CASE: 'Yes' },
  },
```

A scenario that sets a name that isn't a setting, or one only the other journey has, fails before it starts. Run it by its tag to check it:

```bash
ENV=aat SCENARIOS=Yes npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium --grep '@SPEC_1v1_FAST_DISMISS_CASE\b'
```

Keep PR scenarios few and quick: PR previews have fewer resources than AAT. Most new events belong in a nightly scenario.

The master and nightly sets run on AAT, so a brand new event must not be in a scenario tagged for them until it is deployed to AAT: the run would fail on every build. Until then, run its scenario by hand on your PR's preview (section 7). If it is to run on every PR, tag it `@spec-pr`/`@unspec-pr` only, in the same PR as the event, and add the master and nightly tags once the event is on AAT.

## 9. Update the guides

In the same commit:

- `playwright-tests/guides/RUNNING_SPECIFIED_TESTS.md` and/or `RUNNING_UNSPECIFIED_TESTS.md`: add the event to the list of steps in section 2, in the order it runs, with an example command where it helps.
- Run `yarn guides:generate`. It adds the event's setting to each guide's claim parameters table, from its `description`, and writes the `.docx` version of every guide whose text changed. Don't edit the tables by hand: the next run puts them back. `yarn guides:generate --check` lists anything out of date without changing it.
- `playwright-tests/MISSING_EVENTS.md`: move the event to "Done since", with which scenarios passed on AAT (or, for a brand new event, on which PR's preview) and when.

## 10. When an event file isn't enough

An event file covers an optional event that happens once, as one user, at one point in the journey, turned on with Yes or No. A few events need more, and are written as steps in the journeys instead:

- **Events the journey always does**, such as creating the claim or the defendants' responses: in `playwright-tests/e2e/journey/specified/specifiedSteps.ts` and `unspecified/unspecifiedSteps.ts`.
- **Events each solicitor or party does**, such as each defendant's solicitor informing the court of an agreed extension, or each solicitor uploading evidence: copy the step function of an event like it and change it. There is one step for each user, each with its own `skipIf` (for example "Defendant 2 has no separate solicitor") and its own checks. `informAgreedExtensionSteps` in `unspecified/unspecifiedSteps.ts` gives each defendant's solicitor a separately numbered test. `uploadEvidenceSteps` in the journey files puts the solicitors' steps in one test with a shared `group`. The function is plain code you can read from top to bottom: list it in the journey's steps where it happens, and add its setting to `settings.ts` if it is optional.
- **Events that change the rest of the journey**, such as a notice of change, or steps that go after a step a setting names: `insertAfterStep`, as in `noticeOfChangeSteps.ts` and `refundSteps.ts`.
- **Settings that aren't Yes or No**, such as `SETTLE_CLAIM=MARK_PAID_IN_FULL`: declared in the settings registry, `playwright-tests/e2e/journey/settings.ts`, with the values they take, read in each journey's config.
- **Settings that can't be used together**, other than with default judgment: a rule in `settingRules` in `settings.ts`.

Steps the two journeys share are written once, in `playwright-tests/e2e/journey/steps/`, and listed in each journey. Look at the step nearest to what you need and follow it.

## 11. Checklist

- [ ] `yarn event:info <EVENT_ID>` checked: the event is in XUI, who does it, its states, pages and fields
- [ ] Event tried by hand in XUI on AAT (a brand new event: on your PR's preview), and civil-service's handler read for its checks and confirmation
- [ ] UI class in `flows/events/ui`, from the skeleton or copied from a similar one, with a comment describing the event's pages and no TODOs left
- [ ] API class in `flows/events/api`, answering the same pages the same way
- [ ] Event file in `playwright-tests/eventFiles`, with no TODOs left, with `after` (or `closesClaim`), the facts it needs in `onlyWhen`, `expect` and a `check` of what it saves
- [ ] New case states added to `enums/caseStates.ts`
- [ ] UI and API versions both passed on AAT (a brand new event: on the civil-service PR's preview, or a civil-ccd-definition PR's preview labelled `civilServicePr:<number>`), in each journey and claim type the event applies to
- [ ] Setting added to a scenario with the right pipeline tag (a brand new event: not in a master or nightly scenario until it is on AAT)
- [ ] Event listed in the RUNNING guides, `yarn guides:generate` run, and `MISSING_EVENTS.md` updated
- [ ] Staged diff checked for tokens, `.auth` files and local-only files before committing
