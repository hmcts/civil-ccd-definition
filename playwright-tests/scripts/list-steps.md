# Listing a journey's steps

`list-steps.ts` prints the steps a journey runs, in order, without running anything. For each step it shows the test number, the step's name and the user who does it. For each step the settings leave out, it shows why.

The journey's steps are put together from several places: the journey's own list, then the notices of change, general applications, queries, refunds and event files put in after the steps they follow. This shows the result, so you can see where a step goes and whether it runs before you start a run. It needs no environment, VPN or secrets. Run every command from the repository root.

## Commands

A named scenario, from `playwright-tests/scenarios/specifiedScenarios.ts` or `unspecifiedScenarios.ts`:

```
yarn list:steps SPEC_1v1_FAST
```

A journey with the settings in your env vars, as a run without `SCENARIOS=Yes` uses them:

```
yarn list:steps SPECIFIED
CLAIM_TYPE=1v2DS STAY_CASE=Yes yarn list:steps UNSPECIFIED
```

Only the steps that run:

```
yarn list:steps SPEC_1v1_FAST --running
```

With no name, or a name that is not a scenario, it lists every scenario name.

## Output

```
SPEC_1v1_FAST (specified journey)

  test1    CREATE_CLAIM                                     claimantSolicitor
  test2    REFUND                                           claimantSolicitor     left out: Refunds are switched off (set REFUND to APPROVE, REJECT or RETURN to run one)
  test3    ADD_CASE_NOTE                                    hearingCentreAdmin    left out: ADD_CASE_NOTE is switched off (set ADD_CASE_NOTE=Yes to run it)
  ...
  test33   UPLOAD_EVIDENCE_CLAIMANT_SOLICITOR               claimantSolicitor
  test33   UPLOAD_EVIDENCE_DEFENDANT1_SOLICITOR             respondent1Solicitor
  test33   UPLOAD_EVIDENCE_DEFENDANT2_SOLICITOR             respondent2Solicitor  left out: Skipping as Defendant 2 has no separate solicitor
  ...

16 of 54 steps run
```

- **Test number**: the `testN` in the report and in `STOP_AFTER_TEST=testN`. Steps that share a number, such as each solicitor's evidence upload, run as one test. A step left out keeps its number, so test12 is the same step whatever else is switched on.
- **Name**: the step's name, which `STOP_AFTER_TEST` and the `..._AFTER` settings (such as `GENERAL_APPLICATION_AFTER`) take.
- **User**: who the step runs as.
- **left out**: why the step is not in the run: its setting is off, the claim does not have something the step needs (such as Defendant 2's own solicitor), or it comes after `STOP_AFTER_TEST`.

Where the settings can't be used together, the problems are listed first, as the run would fail with them before its first step:

```
SPEC_1v1 (specified journey)

The run would fail before its first step:
  - DEFAULT_JUDGMENT=Yes cannot be used with AMEND_PARTY_DETAILS=Yes: the claim has default judgment instead of the defendants responding
```

## What it can't show

Some things are only known while the journey runs:

- whether a step goes through the UI or the API (`API_UNTIL`, `API_FROM`): that depends on the states the claim reaches
- steps skipped by `STOP_AT_STATE`, once the claim reaches that state
- steps skipped because of the state the claim is in, such as settling a claim in a state settling is not offered in

## How it works

It builds the journey exactly as the test files (`playwright-tests/e2e/tests/SpecifiedSS.test.ts` and `UnspecifiedSS.test.ts`) do, through `playwright-tests/scripts/journeys.ts`, which `yarn check:scenarios` uses too. The test numbers and the steps left out come from `planJourney` in `playwright-tests/e2e/journey/journeyRunner.ts`, the same function the test files use to define the tests, so the list is what a run does.
