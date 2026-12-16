# Building the command to run a journey

`run-command.ts` asks you a few questions, then prints the command that runs the journey you described, ready to copy, followed by the steps it will run. You choose from numbered lists, so you don't need to remember setting names or values. It runs nothing and needs no environment, VPN or secrets. Run it from the repository root:

```
yarn run:command
```

To run the same thing again, take the printed command from your shell history. You don't need to answer the questions again.

## An example

Each question offers numbered choices. Enter takes the default shown in brackets.

```
Journey: 1) specified  2) unspecified > 1
Environment: 1) aat  2) preview  3) demo  4) ithc  [aat] > 2
Preview service: 1) ccd  2) citizen-ui  3) service  4) webapp > 2
PR number > 8408
Claim type: 1) 1v1  2) 2v1  3) 1v2SS  4) 1v2DS  5) 1v1LIP ...  [1v1] > 1
Track: 1) SMALL_CLAIM  2) FAST_CLAIM  3) INTERMEDIATE_CLAIM  4) MULTI_CLAIM  [FAST_CLAIM] > 1
Payment method: 1) PBA  2) CARD  [PBA] > 2

Other settings for the specified journey:
   1) CLAIMANT_TYPE         Any other value is treated as INDIVIDUAL.
  ...
Add another setting: its number, l to list them again, or Enter to finish >
Where to stop: 1) at a state  2) after an event  3) run to the end  [run to the end] > 1
  State: ... 7) IN_MEDIATION ... > 7
Use the API up to IN_MEDIATION? [Y/n] >
Keep the solicitors assigned to the case after the run? [Y/n] >
Watch the browser? [y/N] >
```

prints:

```
ENV=preview PREVIEW_SERVICE=citizen-ui PR_NUMBER=8408 CLAIM_TYPE=1v1 TRACK=SMALL_CLAIM PAYMENT_METHOD=CARD API_UNTIL=IN_MEDIATION STOP_AT_STATE=IN_MEDIATION KEEP_CASE_ASSIGNMENTS=Yes npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium

14 of 58 steps run:
  test1    CREATE_CLAIM                          claimantSolicitor
  test7    ASSIGN_DEFENDANT_SOLICITORS           claimantSolicitor
  ...
The run stops when the claim reaches IN_MEDIATION, so any of these steps after that are skipped.
```

## The questions

| Question | What it gives |
|---|---|
| Journey | The test file: `SpecifiedSS.test.ts` or `UnspecifiedSS.test.ts` |
| Environment | `ENV` |
| Preview service and PR number (preview only) | `PREVIEW_SERVICE` and `PR_NUMBER` |
| Claim type, track, payment method | `CLAIM_TYPE`, `TRACK`, `PAYMENT_METHOD` |
| Other settings | Any other setting of the journey (see below) |
| Where to stop | `STOP_AT_STATE` or `STOP_AFTER_TEST`, with `API_UNTIL` and `KEEP_CASE_ASSIGNMENTS` (see below) |
| Watch the browser | `--headed` |

**Defaults:** pressing Enter for a setting's default leaves the setting out of the command, as the run uses the default anyway. Choosing the default's number puts it in.

**Choices come from the registry:** the choices, defaults and notes come from `playwright-tests/e2e/journey/settings.ts`. A setting added there, or by an event file, is offered here with no change to the script.

### Other settings

The journey's other settings are listed once, numbered, each with the first sentence of its note. Type a setting's number to add it, `l` to show the list again, or Enter to finish. Settings you've chosen show their value in the list, and choosing one again changes it.

A setting's value is asked in one of three ways:

- **Numbered choices,** where `settings.ts` lists its values, such as Yes or No for `STAY_CASE`.
- **The journey's steps,** for a setting ending in `_AFTER`. These are the steps the journey runs with your settings so far, leaving out the setting's own steps. For example, `GENERAL_APPLICATION_AFTER` doesn't offer the application's steps.
- **Typed,** for anything else. It first shows what the setting takes, and a value that fails the setting's check is asked again.

**Related settings:** after you add a setting, the settings whose names start with its name and `_` are asked straight away, and Enter leaves each one out. Adding `GENERAL_APPLICATION`, for example, asks `GENERAL_APPLICATION_AFTER`, `GENERAL_APPLICATION_WITH_NOTICE` and the rest of its group.

### Where to stop

- **At a state:** choose the state. "Use the API up to there?" (default yes) adds `API_UNTIL` for the same state. If you answer no, you're offered the states before it, in the order a claim goes through them, to use the API until one of those, or Enter for none. The list can include states this journey doesn't pass through, such as `IN_MEDIATION` on the unspecified journey.
- **After an event:** choose from the events the journey runs with your settings, by their names in XUI's Next step list, such as "Notify claim" or "Respond to claim (Defendant 1 Solicitor)". Events that run together as one test, such as a general application's, are one choice. Steps that aren't a Next step event say what they do, such as "Pay the hearing fee (Service Request tab, not an event)". The command gets `STOP_AFTER_TEST` with the step's name, such as `RESPOND_TO_CLAIM_DEFENDANT1`, or its group's, such as `GENERAL_APPLICATION`. The names shown come from `scripts/stepEvents.ts`: when you add a step, add its event there, or it's shown by its step name.
- **Run to the end:** no stop settings.

After an event or to the end, "Use the API for the early steps until" adds `API_UNTIL` for any state, or none. When you stop after an event with `API_UNTIL` set, a note under the step list reminds you that `API_UNTIL` only switches to the UI if the claim reaches that state before the run stops. If it doesn't, every step with an API version uses the API. The generator can't check this, as the state the claim is in by then depends on your settings and is only known while the journey runs.

**Keeping the solicitors assigned:** "Keep the solicitors assigned to the case after the run?" adds `KEEP_CASE_ASSIGNMENTS=Yes`, so the solicitors stay on the case and you can carry on with it by hand. Without it, the run's clean-up takes them off the case however the run ends. It's asked every time: the default is yes when the run stops early, and no when it runs to the end.

## Checks

Before printing, the settings are checked as the run checks them before its first step: the values, the settings that can't go together, and the stop step and states. These are the same checks as `yarn check:scenarios`. If the run would refuse the settings, the problems are listed and you choose what to do:

```
The run would stop before its first step:
  - DISCONTINUE_CLAIM=NO_PERMISSION_NEEDED cannot be used where the journey ends in All_FINAL_ORDERS_ISSUED: ...
What next: 1) change a setting  2) remove a setting  3) quit
```

- **Change a setting:** asks a setting's value again.
- **Remove a setting:** takes a setting out.
- **Quit:** prints nothing and exits with code 1.

"Where to stop" is always one of the settings you can change or remove. A problem can be about where the journey ends even when it runs to the end. Removing it runs to the end.

The checks repeat until there are no problems, then the command is printed.

## The step list

The steps under the command are the ones the run will do, with their test numbers and users, as `yarn list:steps` shows them. Two things are only known while the journey runs:

- the steps skipped once the claim reaches `STOP_AT_STATE`
- whether each step goes through the UI or the API

## Piping the answers in

The answers can also be piped in, one per line, which is how the script is tested:

```
printf '1\n2\n2\n8408\n1\n1\n2\n\n1\n7\n\n\n\n' | yarn run:command
```

Each answer is shown after its question. If the answers run out before the command is built, it prints "No more answers: nothing printed" and exits with code 1.

## What it doesn't do

- **Run the command.** Copy it and run it yourself.
- **Named scenarios.** The RUNNING guides show the short command for those (`SCENARIOS=Yes ... --grep '@NAME\b'`).
- **Remember your last answers.**
