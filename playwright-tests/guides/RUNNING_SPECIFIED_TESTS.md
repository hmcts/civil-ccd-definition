# Running the specified claim journey

Example command lines for the playwright-tests specified journey (playwright-tests/e2e/tests/SpecifiedSS.test.ts), and the parameters a claim can be built with. Run every command from the repository root. Settings are environment variables put in front of the command. Add --headed to watch the browser. The unspecified journey has its own guide, RUNNING_UNSPECIFIED_TESTS.md.

Each command starts the journey from scratch: it creates a new specified (money) claim and takes it through the steps in order. A step that is switched off, that the claim type does not have, or that comes after STOP_AFTER_TEST is left out of the run, so the report only lists the steps that run. A step that turns out not to apply while the journey runs, such as one after STOP_AT_STATE, is skipped. The journey currently ends with court staff confirming the judge's final order, which moves the claim to All_FINAL_ORDERS_ISSUED. A small claim goes to mediation, then after unsuccessful mediation gets a legal adviser's small claims Standard Direction Order, the solicitors' evidence uploads and a small claims hearing notice, the claimant's solicitor pays the hearing fee and the trial bundle is created. After the hearing the judge's final order and the order review take it to All_FINAL_ORDERS_ISSUED, as on the other tracks.

To build a command without writing it by hand, run yarn run:command. It asks which journey, environment and settings you want, offering the allowed values as numbered choices, checks them as the run would, then prints the command and the steps it will run. It runs nothing. [playwright-tests/scripts/run-command.md](../scripts/run-command.md) explains the questions.

## 1. Environments

ENV picks the settings file playwright-tests/env/.env.<ENV>, exactly as for the unspecified journey (see section 1 of RUNNING_UNSPECIFIED_TESTS.md for the preview settings).

```bash
ENV=aat npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

```bash
ENV=preview PREVIEW_SERVICE=ccd PR_NUMBER=8265 npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

## 2. Steps

To see the steps a scenario or your settings run, in order, with the reason for each one left out, use yarn list:steps. It runs nothing and needs no environment. Add --running to show only the steps that run. [playwright-tests/scripts/list-steps.md](../scripts/list-steps.md) explains its output:

```bash
yarn list:steps SPEC_1v1_FAST
CLAIM_TYPE=1v2DS STAY_CASE=Yes yarn list:steps SPECIFIED
```

Steps, in the order they run:

- CREATE_CLAIM: the claimant's solicitor creates the claim and pays the claim fee. The claim is then issued and waits for the defendants (AWAITING_RESPONDENT_ACKNOWLEDGEMENT).
- REFUND (group: REFUND_OVERPAYMENT, REFUND_REQUEST, REFUND_RETURN, REFUND_RESUBMIT, REFUND_DECISION, optional): the claim fee is paid a second time through the payment API, a CTSC admin asks for it back from the Service Request tab, and a CTSC team leader, who has the refund approver role, approves, rejects or returns it from the refund list (REFUND, see section 13). By default this comes here, or after the step REFUND_AFTER names. It is always done in the UI, apart from the second payment.
- ADD_CASE_NOTE (optional): the hearing centre admin adds a case note with "Add a case note" straight after the claim is issued (ADD_CASE_NOTE=Yes). The test checks it shows on the Notes tab (through the API, that it is in the case's saved notes). The claim stays in AWAITING_RESPONDENT_ACKNOWLEDGEMENT. It has an API version.
- MOVE_RESPONSE_DEADLINE, DEFAULT_JUDGMENT (optional): instead of the defendants responding, once the claim is issued (and any case note added) the response deadlines are moved to yesterday through civil-service's testing support, and the claimant's solicitor requests default judgment against every defendant with "Request Default Judgment": nothing paid, no fixed costs, paid immediately (DEFAULT_JUDGMENT=Yes). civil-service records the judgment through Judgments Online, which moves the claim to All_FINAL_ORDERS_ISSUED, or to JUDGMENT_REQUESTED where its judgment buffer is switched on. The defendants' steps and everything after them are skipped, apart from settling the claim. It has an API version.
- ASSIGN_DEFENDANT_SOLICITORS: the defendants' solicitors are given access to the claim. A specified claim has no Notify claim or Notify claim details steps.
- AMEND_PARTY_DETAILS (optional): the hearing centre admin changes the legal representatives' email addresses with "Amend party details" (AMEND_PARTY_DETAILS=Yes): Defendant 1's solicitor's (in both of the page's boxes for it) to the address they sign in with, and the claimant's solicitor's to theirs. The test checks they were saved and the claim stays in AWAITING_RESPONDENT_ACKNOWLEDGEMENT. It is skipped where Defendant 1 is a litigant in person. It has an API version.
- NOTICE_OF_CHANGE (group: _CLAIMANT_1, _DEFENDANT_1, _DEFENDANT_2, optional): a solicitor takes over each party in NOTICE_OF_CHANGE from the "Notice of change" link on the case list (see section 10). By default this comes here, or after the step NOTICE_OF_CHANGE_AFTER names. It has an API version.
- INFORM_AGREED_EXTENSION_DEFENDANT1, INFORM_AGREED_EXTENSION_DEFENDANT2 (optional): each defendant's solicitor tells the court about an agreed extension, which moves their response deadline back.
- RESPOND_TO_CLAIM_DEFENDANT1, RESPOND_TO_CLAIM_DEFENDANT2: each defendant's solicitor responds with a full defence, a full or part admission, or a counterclaim.
- DEFENDANT_RESPONSE_CUI: in a 1v1LIP small claim, the defendant, a litigant in person, defends all of the claim because they dispute it, with CARM's mediation questions. It is done the way the citizen service does it, through civil-service's citizen API, as civil-citizen-ui tests its own screens: a temporary citizen is made in IDAM, given the case as the defendant, submits the response and is deleted again. The claim waits for the claimant (AWAITING_APPLICANT_INTENTION). Only a full defence is covered (RESPONDENT1_RESPONSE=FULL_DEFENCE).
- ENTER_BREATHING_SPACE, LIFT_BREATHING_SPACE (group BREATHING_SPACE, optional): the claim enters breathing space with "Enter Breathing Space" and it is lifted with "Lift Breathing Space", by the claimant's solicitor or a CTSC admin; with two defendants, BREATHING_SPACE=BOTH adds a second one (ENTER_BREATHING_SPACE_2, LIFT_BREATHING_SPACE_2). By default this comes after RESPOND_TO_CLAIM_DEFENDANT1, or after the step BREATHING_SPACE_AFTER names (see section 14). The claim's state does not change. It has an API version.
- RESPOND_TO_DEFENCE: the claimant's solicitor responds to the defence or the admission. It runs whenever the claim is still online once every defendant has responded (AWAITING_APPLICANT_INTENTION).
- QUERY_MANAGEMENT (group, optional): each solicitor in QUERY_MANAGEMENT raises a query from the case's "Raise a new query" screen and a CTSC admin answers it from their task, optionally with a follow-up question that CTSC answers too (see section 11). By default this comes after RESPOND_TO_DEFENCE, or after the step QUERY_MANAGEMENT_AFTER names. The claim's state does not change. It has an API version.
- GENERAL_APPLICATION (group, optional): a solicitor makes a general application with the types in GENERAL_APPLICATION and pays its fee, the other side responds where it is made with notice, and a judge, legal adviser or court staff approves it (see section 12). Optionally a judge first sends an application made without notice to the other side, and the applicant pays the extra fee. By default this comes after RESPOND_TO_DEFENCE (and any queries), or after the step GENERAL_APPLICATION_AFTER names. The application is a case of its own, so the claim's state does not change. It has an API version.
- CREATE_CASE_FLAGS, MAKE_CASE_FLAG_INACTIVE (optional): once the claimant has responded and the claim is still online, the hearing centre admin adds each flag in CASE_FLAGS with "Create case flags", then makes the first one inactive with "Manage case flags" (see section 8). The test checks each flag was saved, and the claim stays in the state the claimant's response left it in. It has an API version.
- MANAGE_CONTACT_INFORMATION (group, optional): once the claimant has responded and the claim is still online, each run in MANAGE_CONTACT_INFORMATION updates contact details with "Manage Contact Information", as the admin or a solicitor (see section 9). The test checks each change was saved, and the claim stays in the state the claimant's response left it in. It has an API version.
- ADD_UNAVAILABLE_DATES (group, optional): once the claimant's response has taken the claim to JUDICIAL_REFERRAL or IN_MEDIATION, each solicitor on the claim adds a single date and a date range their parties cannot attend a hearing with "Add Unavailable Dates", then the hearing centre admin adds some for a defendant. The test checks each run's dates were saved on the parties they were added to, and the claim stays in its state. It has an API version.
- STAY_CASE, MANAGE_STAY_REQUEST_UPDATE, LIFT_STAY (optional): once the claimant's response has taken the claim to JUDICIAL_REFERRAL, the hearing centre admin stays the case with "Stay case" (CASE_STAYED), asks the parties for an update with "Manage stay", then lifts the stay, which takes the claim back to JUDICIAL_REFERRAL for the judge's order (STAY_CASE=Yes). It has an API version.
- SEND_MESSAGE, REPLY_TO_MESSAGE (group SEND_AND_REPLY, optional): once the claimant's response has taken the claim to JUDICIAL_REFERRAL, the hearing centre admin sends a district judge a message with "Send and reply to messages" and the judge replies (SEND_AND_REPLY=Yes). With STAY_CASE=Yes they run while the case is stayed, between MANAGE_STAY_REQUEST_UPDATE and LIFT_STAY. The test checks the message and the reply on the case's messages. It has an API version.
- MEDIATION_SUCCESSFUL (optional): when the claimant's response took a small claim to mediation (IN_MEDIATION), the hearing centre admin records with "Mediation Successful" that the claim settled today and uploads the mediation agreement. civil-service stays the case (CASE_STAYED), which ends the journey: MEDIATION_UNSUCCESSFUL and every step after it are skipped (MEDIATION_SUCCESSFUL=Yes). It has an API version.
- MEDIATION_UNSUCCESSFUL: when the claimant's response took a small claim to mediation (IN_MEDIATION) and MEDIATION_SUCCESSFUL is not Yes, the hearing centre admin records with "Mediation Unsuccessful" that a party withdrew. civil-service moves the claim to JUDICIAL_REFERRAL for the judge's directions. It has an API version.
- UPLOAD_MEDIATION_DOCUMENTS (group: _CLAIMANT_SOLICITOR, _DEFENDANT1_SOLICITOR, _DEFENDANT2_SOLICITOR, optional): once mediation on a small claim has been unsuccessful and the claim is back in JUDICIAL_REFERRAL, each solicitor uploads a non-attendance statement and a document referred to in it with "Upload mediation documents" (UPLOAD_MEDIATION_DOCUMENTS=Yes), dated yesterday, for every party they act for ("Claimants 1 and 2" for 2v1, "Defendants 1 and 2" for 1v2SS; Defendant 2's own solicitor only for 1v2DS). Each party's documents are counted before and after. It has an API version.
- NOT_SUITABLE_SDO, TRANSFER_ONLINE_CASE (optional): instead of making the order, the judge claims the same directions task and follows its "Not Suitable for SDO" link, the only way users reach "Not suitable for SDO". Only a judge can use it, so it cannot be used on a small claim where the legal adviser makes the order (the run fails before it starts). Sending the claim to another hearing centre (NOT_SUITABLE_SDO=CHANGE_LOCATION) leaves it in JUDICIAL_REFERRAL and gives the hearing centre admin a task, who then moves it with "Transfer online case" to the first London court in a fixed list that is not its current one (Clerkenwell, then Central London and others), so the region 1 judge can still act. The court change is checked, and the new court's directions task is used for CREATE_SDO. Another reason (OTHER_REASONS) takes the claim offline (PROCEEDS_IN_HERITAGE_SYSTEM) and every later step is skipped apart from those that close the claim. Both have API versions.
- CREATE_SDO: the judge makes a Standard Direction Order, moving the claim from JUDICIAL_REFERRAL to CASE_PROGRESSION. It runs on the fast track when the claimant's response took the claim to JUDICIAL_REFERRAL, and on the small claims track after unsuccessful mediation, where work allocation gives the directions task to a legal adviser, who makes the order (a one hour hearing, in person at the court civil-service fills in). A flight delay small claim (AIRLINE_CLAIM) gets the judge's "Initial Directions (Flight Delay)" task instead, and the judge adds the flight delay directions, which are checked on the case. In the UI the judge opens the event by its URL. The directions task is claimed first where work allocation needs one, for the API version too.
- REQUEST_FOR_RECONSIDERATION, DECISION_ON_RECONSIDERATION_REQUEST (optional): straight after the legal adviser's small claims order, a party's solicitor asks for it to be reconsidered with "Request for Reconsideration" (REQUEST_FOR_RECONSIDERATION=CLAIMANT, DEFENDANT_1 or DEFENDANT_2). civil-service only allows this on a claim of £10,000 or less, within 7 days of an order a legal adviser drew. Work allocation gives a judge the "Decision on Reconsideration Request" task, and the judge decides with "Decision on reconsideration" (RECONSIDERATION_DECISION): the order stands (UPHOLD, the default, which issues a decision document), a new Standard Direction Order is needed (CREATE_SDO) or the order needs amending with a general order (CREATE_GENERAL_ORDER). The decision is not in the Next step list, so the judge's task is claimed and the event opened by its URL, as the task's link does. The claim stays in CASE_PROGRESSION throughout, so the journey carries on to the evidence. Both have an API version.
- MAKE_DIRECTIONS_ORDER: on the intermediate and multi tracks, which have no Standard Direction Order, the judge makes a directions order with "Make an order" instead, also moving the claim from JUDICIAL_REFERRAL to CASE_PROGRESSION. The judge keeps the claim on its track, chooses the blank template for an order before a hearing and uploads the completed order (playwright-tests/documents/TEST_ORDER.docx; the page only takes Word documents). The track allocation task is claimed first where work allocation needs one. It has an API version.
- UPLOAD_EVIDENCE (group: _CLAIMANT_SOLICITOR, _DEFENDANT1_SOLICITOR, _DEFENDANT2_SOLICITOR): once the judge's order has moved the claim to CASE_PROGRESSION, each solicitor uploads a disclosure list with "Upload Your Documents", or on the small claims track, which has no disclosure, documentary evidence for the hearing (once the small claims order is made) (the second defendant's solicitor only for 1v2DS). A solicitor acting for two parties uploads it for both. The claim stays in CASE_PROGRESSION. It has an API version.
- CREATE_HEARING_NOTICE: once the evidence is in, the hearing centre admin lists the trial with "Create a hearing notice" (a first listing of a "Trial (Fast, Intermediate and Multi track)" notice at Clerkenwell, 8 weeks ahead). A small claim gets a "Small claims hearing" notice instead, straight after its Standard Direction Order. This stands in for HMC returning a listed hearing. civil-service works out the hearing fee and moves the claim to HEARING_READINESS. It has an API version.
- PAY_HEARING_FEE: the claimant's solicitor pays the hearing fee from the Service Request tab, by PBA or card (PAYMENT_METHOD). If the payment service has not told civil-service about the payment within a minute, the test does. The test then runs HEARING_FEE_PAID, which civil-service's scheduler would otherwise run later, moving the claim to PREPARE_FOR_HEARING_CONDUCT_HEARING. It is always done in the UI.
- TRIAL_READY_CHECK: on the fast track only, the parties are asked to confirm they are ready for trial. civil-service's scheduler does this once the hearing is less than 3 weeks away; the hearing is 8 weeks ahead, so the test runs the event itself and checks it was recorded on the case. The claim stays in PREPARE_FOR_HEARING_CONDUCT_HEARING.
- CONFIRM_TRIAL_ARRANGEMENTS (group: _CLAIMANT_SOLICITOR, _DEFENDANT1_SOLICITOR, _DEFENDANT2_SOLICITOR): each solicitor confirms with "Confirm trial arrangements" that the case is ready for trial, with no change to the hearing requirements (the second defendant's solicitor only for 1v2DS). A solicitor acting for two parties confirms for both. Like the trial ready check it is fast track only (XUI does not offer it on the intermediate or multi tracks), and it has to be done more than 3 weeks before the hearing. The claim stays in PREPARE_FOR_HEARING_CONDUCT_HEARING. It has an API version.
- CREATE_TRIAL_BUNDLE: the trial bundle is created. civil-service's scheduler does this about 3 weeks before the hearing, for every track except intermediate and multi (small claims have bundles too), so the test asks civil-service to do it now, waits for the bundle to be stitched into one document and checks the claimant's solicitor sees it on the Bundles tab. The claim stays in PREPARE_FOR_HEARING_CONDUCT_HEARING.
- MOVE_TO_DECISION_OUTCOME: once the hearing date has passed, civil-service's scheduler moves the claim to DECISION_OUTCOME to wait for the judge's decision, on every track. The hearing is weeks away, so the test runs the event itself.
- MAKE_FINAL_ORDER: the judge makes the final order with "Make an order" (FINAL_ORDER, see section 16). On the small claims and fast tracks the judge writes a free form or an assisted order on the page. On the intermediate and multi tracks the judge keeps the claim on its track, picks a template (for the after-hearing template, giving today as the hearing date), and uploads the completed order (playwright-tests/documents/TEST_ORDER.docx). The test checks the order was added to the case and its notifications sent. The claim stays in DECISION_OUTCOME. It has an API version.
- CONFIRM_ORDER_REVIEW: the hearing centre admin reviews the order with "Confirm order review": no date a party must do something by, a final order, and nothing left to do. This closes the claim on any track, moving it to All_FINAL_ORDERS_ISSUED. It has an API version.
- JUDGMENT_PAID_IN_FULL (optional): once a default judgment (DEFAULT_JUDGMENT=Yes) or a judgment by admission (a 1v1 claimant accepting the defendant's date or repayment plan) has left the claim in All_FINAL_ORDERS_ISSUED, the claimant's solicitor marks the judgment as paid in full with "Mark judgment as paid in full", paid today (JUDGMENT_PAID_IN_FULL=Yes). civil-service marks the judgment satisfied, or cancelled where it was paid within a month of the judgment. The claim stays in All_FINAL_ORDERS_ISSUED. It has an API version.
- REFER_JUDGE_DEFENCE_RECEIVED (optional): after either judgment, the hearing centre admin refers the claim to a judge with "Refer to judge-defended claim", as a defence was received in time (REFER_JUDGE_DEFENCE_RECEIVED=Yes). civil-service changes nothing on the claim. It has an API version.
- SET_ASIDE_JUDGMENT (optional): after default judgment, the hearing centre admin sets it aside with "Set aside judgment": made in error (SET_ASIDE_JUDGMENT=JUDGMENT_ERROR), or by a judge's order today following an application (ORDER_AFTER_APPLICATION) or a defence received (ORDER_AFTER_DEFENCE), dated yesterday. civil-service moves it to the claim's historic judgments, so there is no longer a live judgment, and the claim stays in All_FINAL_ORDERS_ISSUED, from where CASE_PROCEEDS_IN_CASEMAN can take it offline. It has an API version.
- SETTLE_CLAIM_MARK_PAID_FULL (optional): once the rest of the journey has run, or where STOP_AT_STATE or STOP_AFTER_TEST stops it, the claimant's solicitor settles the claim with "Settle this claim", marking it paid in full (SETTLE_CLAIM=MARK_PAID_IN_FULL). civil-service stays the case (CASE_STAYED) and tells the defendants. With two claimants it is for both. It has an API version.
- SETTLE_CLAIM (optional): once the rest of the journey has run, or where it is stopped, the hearing centre admin records with court staff's own "Settle this claim" that the claim settled following a judge's order (SETTLE_CLAIM=JUDGE_ORDER) or an approved consent order (CONSENT_ORDER), which moves it to CASE_SETTLED. Court staff can also settle a stayed case. It has an API version.
- DISCONTINUE_CLAIM, VALIDATE_DISCONTINUANCE (optional): once the rest of the journey has run, or where it is stopped, the claimant's solicitor fully discontinues the claim with "Discontinue this claim", for every claimant and against every defendant. Without the court's permission (DISCONTINUE_CLAIM=NO_PERMISSION_NEEDED) civil-service discontinues the claim (CASE_DISCONTINUED). With permission a judge gave today (PERMISSION_GRANTED), the hearing centre admin then claims the work allocation task and validates the discontinuance with "Validate discontinuance", which discontinues the claim. It is not offered once the final orders are issued or while the case is stayed. Both have API versions.
- CASE_PROCEEDS_IN_CASEMAN (optional): once the rest of the journey has run, or where it is stopped, the hearing centre admin takes the claim offline with "Case proceeds in Caseman", giving today as the date it was transferred to Caseman and the reason for proceeding on paper (CASE_PROCEEDS_IN_CASEMAN=APPLICATION, JUDGEMENT_REQUEST, DEFENDANT_DOES_NOT_CONSENT, CASE_SETTLED or OTHER). civil-service moves the claim to PROCEEDS_IN_HERITAGE_SYSTEM. It is skipped where the claim has already gone offline. It has an API version.
- DISMISS_CASE (optional): once the rest of the journey has run, or where it is stopped, the hearing centre admin dismisses the case with "Dismiss case" (DISMISS_CASE=Yes), which moves it to CASE_DISMISSED and tells the parties. It is offered in the same states as "Settle this claim", but not CASE_STAYED. It has an API version.
- CANCEL_UNISSUED_CLAIM (optional): with STOP_AT_STATE=PENDING_CASE_ISSUED, which makes CREATE_CLAIM stop before paying the claim fee, the claimant's solicitor cancels the claim before it is issued with "Cancel unissued claim", giving a reason (CANCEL_UNISSUED_CLAIM=Yes). civil-service only allows it on a 1v1 claim, and moves the claim to UNISSUED_CLAIM_CANCELLED. It is not on AAT yet: the event is only granted to users in -nonprod definition files, which AAT leaves out, so it only runs on a preview, demo or ITHC, and its scenario is in the PR set only. It has an API version.

The Defendant 2 steps only run for 1v2DS, where Defendant 2 has their own solicitor. In a 1v2SS claim the one solicitor answers for both defendants in Defendant 1's steps. Where a defendant is a litigant in person (1v1LIP, 2v1LIP, 1v2LIPS, 1v2LRLIP, 1v2LIPLR) the solicitors' response steps are skipped, as they respond through the citizen service. Only a 1v1LIP small claim's response is covered (DEFENDANT_RESPONSE_CUI), after which the claimant's solicitor responds and the claim goes to mediation; every other LIP claim stops once it is issued. The steps after mediation that need the defendant's solicitor are skipped, so a 1v1LIP small claim ends in JUDICIAL_REFERRAL after MEDIATION_UNSUCCESSFUL.

A specified claim is not acknowledged: the CCD definition only gives a defendant's solicitor read access to Acknowledgement of Service, so XUI does not offer it.

## 3. API only, UI only, or a mix

Every event step has an API version except PAY_HEARING_FEE, which is paid in the UI's Service Request tab (ASSIGN_DEFENDANT_SOLICITORS, TRIAL_READY_CHECK, CREATE_TRIAL_BUNDLE and MOVE_TO_DECISION_OUTCOME are done through APIs whatever API_UNTIL is). An API version answers the same pages as the UI with the same answers. Where a page runs a civil-service callback when Continue is pressed (to fill in a list such as the hearing court, or to generate an order document), the API version has CCD run it too, as XUI does, and it submits only the event's own fields. Documents are civil-service's test document, except a judge's completed order, which must be a Word document: TEST_ORDER.docx is uploaded through XUI as the judge. With API_UNTIL=<state> they go through the CCD API until the claim reaches that state, and every step after it goes through the UI. Leave API_UNTIL unset to do everything through the UI.

Everything that has an API version through the API (All_FINAL_ORDERS_ISSUED is the last state the journey reaches, so every step that has an API version uses it):

```bash
ENV=aat API_UNTIL=All_FINAL_ORDERS_ISSUED npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

Create the claim through the API, then do the extension and the responses through the UI:

```bash
ENV=aat API_UNTIL=AWAITING_RESPONDENT_ACKNOWLEDGEMENT INFORM_AGREED_EXTENSION=Yes npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium --headed
```

### API_FROM: the UI first, then the API

API_FROM=<state> is the other way round from API_UNTIL. The steps go through the UI until the claim is confirmed to be in that state, and from the next step on, the steps with an API version go through the API. Use it to do the start of a journey in the UI and finish the rest quickly, for example to check a change to an early event without spending 15 to 20 minutes on the later steps in the browser.

How the switch happens:

- A step checks the claim's state once its event is done. When that check confirms the API_FROM state, the run logs "Case <id> has reached <state>, so the remaining steps use the API (API_FROM)".
- That step has already run in the UI. The API starts with the next step.
- Steps with no API version (PAY_HEARING_FEE) and card payments still use the UI.
- If the claim never reaches the state, every step uses the UI and the run ends with a warning: "API_FROM <state> was never reached".

Do a 1v2DS claim in the UI up to and including the claimant's response, which is the step that confirms JUDICIAL_REFERRAL, then the rest of the journey through the API:

```bash
ENV=aat CLAIM_TYPE=1v2DS API_FROM=JUDICIAL_REFERRAL npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

API_UNTIL and API_FROM can be used together: the steps go through the API until API_UNTIL, the UI between the two, and the API again from API_FROM, so API_FROM must be a later state. For example, get to the order quickly, make the Standard Direction Order in the UI, and finish the journey through the API once it moves the claim to CASE_PROGRESSION:

```bash
ENV=aat API_UNTIL=JUDICIAL_REFERRAL API_FROM=CASE_PROGRESSION npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

A step that goes through the API checks the claim's state and what it saved, but doesn't open the event's pages, so use API_FROM after the event you are checking, not before it.

## 4. Stop at a state or an event

STOP_AT_STATE=<state> stops as soon as the claim is in that state, and STOP_AFTER_TEST=<step> stops after that step. Add KEEP_CASE_ASSIGNMENTS=Yes to keep the solicitors assigned so you can carry on with the case by hand.

Settling, discontinuing, taking the claim offline or dismissing it (SETTLE_CLAIM, DISCONTINUE_CLAIM, CASE_PROCEEDS_IN_CASEMAN, DISMISS_CASE) still runs where the journey is stopped, so the claim can be closed at any point. An invalid combination of settings fails the run before the first test, with every problem listed: for example more than one of SETTLE_CLAIM, DISCONTINUE_CLAIM, CASE_PROCEEDS_IN_CASEMAN, DISMISS_CASE and CANCEL_UNISSUED_CLAIM, settling or discontinuing as the claimant's solicitor against two defendants where one is a litigant in person, or closing the claim where the journey ends in a state the event is not offered in (such as SETTLE_CLAIM=MARK_PAID_IN_FULL after successful mediation, or DISCONTINUE_CLAIM on a journey that runs to All_FINAL_ORDERS_ISSUED).

```bash
ENV=aat STOP_AFTER_TEST=ASSIGN_DEFENDANT_SOLICITORS KEEP_CASE_ASSIGNMENTS=Yes npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

STOP_AT_STATE=AWAITING_RESPONDENT_ACKNOWLEDGEMENT stops as soon as the claim is issued, while it waits for the defendants to respond. The defendants' solicitors are assigned to the claim before the run stops, as ASSIGN_DEFENDANT_SOLICITORS is skipped, so you can carry on as them by hand. A defendant who is a litigant in person has no solicitor, so is not assigned. This only happens when STOP_AT_STATE is set to AWAITING_RESPONDENT_ACKNOWLEDGEMENT. Add KEEP_CASE_ASSIGNMENTS=Yes, or the clean-up at the end of the run takes the case away from them again.

```bash
ENV=aat CLAIM_TYPE=1v2DS API_UNTIL=AWAITING_RESPONDENT_ACKNOWLEDGEMENT STOP_AT_STATE=AWAITING_RESPONDENT_ACKNOWLEDGEMENT KEEP_CASE_ASSIGNMENTS=Yes npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

States the journey reaches: PENDING_CASE_ISSUED, AWAITING_RESPONDENT_ACKNOWLEDGEMENT, AWAITING_APPLICANT_INTENTION, JUDICIAL_REFERRAL, CASE_PROGRESSION, HEARING_READINESS, PREPARE_FOR_HEARING_CONDUCT_HEARING, DECISION_OUTCOME, IN_MEDIATION, CASE_STAYED, All_FINAL_ORDERS_ISSUED, PROCEEDS_IN_HERITAGE_SYSTEM.

## 5. Inform an agreed extension date

INFORM_AGREED_EXTENSION=Yes runs the extension steps. The new deadline is 14 days after the current one, moved to a working day (weekends and GOV.UK England and Wales bank holidays are skipped). The test checks the response deadline is the agreed date afterwards, and in a 1v2SS claim that Defendant 2's deadline moved too.

```bash
ENV=aat CLAIM_TYPE=1v2DS INFORM_AGREED_EXTENSION=Yes npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

## 6. Defendant responses: defences, admissions and counterclaims

RESPONDENT1_RESPONSE and RESPONDENT2_RESPONSE set each response: FULL_DEFENCE (the default), FULL_ADMISSION, PART_ADMISSION or COUNTER_CLAIM. In a 2v1 claim RESPONDENT2_RESPONSE is the defendant's response to Claimant 2. In a 1v2SS claim the solicitor gives the two defendants separate responses when the settings differ.

What the test answers:

- Full defence: the defendant disputes the whole claim.
- Part admission: the defendant has not paid and admits £1,000.
- Full or part admission: ADMISSION_PAYMENT_ROUTE picks when they will pay. IMMEDIATELY (the default), BY_SET_DATE (a month from today) or SUGGESTION_OF_REPAYMENT_PLAN (£100 a month, starting a month from today). The defendant's financial details are filled in wherever XUI asks for them: an individual or sole trader not paying immediately owns their home, has no partner, children, dependants, debts or court orders, and is retired or self-employed (RESPONDENT1_EMPLOYMENT and RESPONDENT2_EMPLOYMENT). A self-employed defendant is a plumber with a £30,000 turnover who is not behind on their tax.
- Counterclaim: the defendant makes a counterclaim.

Where the claim goes once every response is in:

| Claim type | Stays online (AWAITING_APPLICANT_INTENTION) | Goes offline (PROCEEDS_IN_HERITAGE_SYSTEM) |
| --- | --- | --- |
| 1v1 | A full defence, full admission or part admission | A counterclaim |
| 2v1, 1v2SS | Both responses the same, and not a counterclaim | Different responses, or a counterclaim |
| 1v2DS | Both full defences | Anything else |

In a 1v2DS claim the claim stays in AWAITING_RESPONDENT_ACKNOWLEDGEMENT after Defendant 1's response, until Defendant 2 responds.

In a 1v2DS claim Defendant 2's solicitor should only see Defendant 2's financial pages. If they are shown one of Defendant 1's (DefendantSelfEmployment, DefendantIncomeExpenses or DefendantIncomeExpensesFullAdmission, which hold Defendant 1's answers), the step fails. Those pages' show conditions in the CCD definition need isRespondent1 = "Yes"; until that fix is deployed, a 1v2DS claim where both defendants admit and pay later fails at Defendant 2's response.

```bash
ENV=aat RESPONDENT1_RESPONSE=FULL_ADMISSION ADMISSION_PAYMENT_ROUTE=BY_SET_DATE npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

```bash
ENV=aat RESPONDENT1_RESPONSE=PART_ADMISSION ADMISSION_PAYMENT_ROUTE=SUGGESTION_OF_REPAYMENT_PLAN npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

```bash
ENV=aat RESPONDENT1_RESPONSE=PART_ADMISSION ADMISSION_PAYMENT_ROUTE=SUGGESTION_OF_REPAYMENT_PLAN RESPONDENT1_EMPLOYMENT=SELF_EMPLOYED npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

```bash
ENV=aat CLAIM_TYPE=1v2DS RESPONDENT1_RESPONSE=FULL_DEFENCE RESPONDENT2_RESPONSE=COUNTER_CLAIM npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

Through the API:

```bash
ENV=aat CLAIM_TYPE=1v2SS RESPONDENT1_RESPONSE=FULL_DEFENCE RESPONDENT2_RESPONSE=PART_ADMISSION API_UNTIL=JUDICIAL_REFERRAL npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

Through the API, a 2v1 defendant can only give the two claimants different responses when one of them is a full defence. Other combinations stop with an error; use the UI for them.

## 7. The claimant's response

Once every defendant has responded and the claim is still online (AWAITING_APPLICANT_INTENTION, see the table in section 6), the claimant's solicitor responds in RESPOND_TO_DEFENCE ("View and respond to defence").

### After full defences

A specified claim asks one question whatever the parties: whether the claimant proceeds with the claim (both claimants in a 2v1 claim, against both defendants in a 1v2 claim). CLAIMANT_PROCEED=Yes (the default) or No answers it.

Proceeding, the claimant uploads a response to the defence and answers the directions questionnaire: no experts or other witnesses, no unavailable dates, English, Clerkenwell as the preferred court and no support needs. A small claim asks for mediation contact details and availability instead of the fast track questions, and intermediate and multi track claims upload draft directions.

| Claimant | Small claim | Fast, intermediate or multi track |
| --- | --- | --- |
| Proceeds (CLAIMANT_PROCEED=Yes) | IN_MEDIATION, then JUDICIAL_REFERRAL after unsuccessful mediation (CASE_STAYED if it was successful) | JUDICIAL_REFERRAL |
| Does not proceed (CLAIMANT_PROCEED=No) | PROCEEDS_IN_HERITAGE_SYSTEM | PROCEEDS_IN_HERITAGE_SYSTEM |

```bash
ENV=aat CLAIM_TYPE=1v2DS npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

```bash
ENV=aat TRACK=SMALL_CLAIM CLAIMANT_PROCEED=No API_UNTIL=All_FINAL_ORDERS_ISSUED npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

### After admissions (1v1)

After a 1v1 full or part admission the claimant is not asked whether they proceed. Instead:

- CLAIMANT_ACCEPTS_AMOUNT=Yes (the default) or No: whether they accept the amount a defendant admits (part admission only). Rejecting it disputes the claim, so the claimant answers the directions questionnaire as after a defence.
- CLAIMANT_ACCEPTS_PLAN=Yes (the default) or No: whether they accept the date or repayment plan the defendant offers (ADMISSION_PAYMENT_ROUTE BY_SET_DATE or SUGGESTION_OF_REPAYMENT_PLAN). Accepting it, the claimant asks for judgment with nothing paid yet.
- CLAIMANT_SUGGESTED_PAYMENT=IMMEDIATELY (the default), SET_DATE (a month from today) or REPAYMENT_PLAN (£100 a month, starting two months from today): how the claimant suggests the defendant pays when they reject the date or plan.

A full admission paid immediately asks nothing: the claimant only sees when the defendant will pay.

| Defendant | Claimant | Where the claim goes |
| --- | --- | --- |
| Admits all of it, paying immediately | (nothing to answer) | Stays in AWAITING_APPLICANT_INTENTION, waiting for the payment |
| Admits part of it, paying immediately | Accepts the amount | Stays in AWAITING_APPLICANT_INTENTION, waiting for the payment |
| Admits part of it | Rejects the amount | JUDICIAL_REFERRAL, or IN_MEDIATION for a small claim |
| Admits all or part, by a set date or a repayment plan | Accepts the amount and the date or plan | All_FINAL_ORDERS_ISSUED (judgment by admission) |
| Admits all of it, by a set date or a repayment plan | Rejects the date or plan | PROCEEDS_IN_HERITAGE_SYSTEM |
| Admits part of it, by a set date or a repayment plan | Accepts the amount, rejects the date or plan | JUDICIAL_REFERRAL |

```bash
ENV=aat RESPONDENT1_RESPONSE=PART_ADMISSION ADMISSION_PAYMENT_ROUTE=SUGGESTION_OF_REPAYMENT_PLAN npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

```bash
ENV=aat RESPONDENT1_RESPONSE=FULL_ADMISSION ADMISSION_PAYMENT_ROUTE=BY_SET_DATE CLAIMANT_ACCEPTS_PLAN=No CLAIMANT_SUGGESTED_PAYMENT=REPAYMENT_PLAN API_UNTIL=All_FINAL_ORDERS_ISSUED npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

Through the API, asking for judgment (accepting a date or plan) only works without interest or fixed commencement costs; use the UI for those.

### After admissions (2v1 and 1v2SS)

When the defendants make the same admission in a 2v1 or 1v2SS claim, the claimant is only asked whether they proceed (CLAIMANT_PROCEED), and either way the claim goes offline (PROCEEDS_IN_HERITAGE_SYSTEM).

The step is skipped when the claim went offline once the defendants responded (a counterclaim, different responses, or anything other than two full defences in a 1v2DS claim), and when a defendant is a litigant in person.

## 8. Case flags

CASE_FLAGS switches on the case flag steps. Once the claimant has responded and the claim is still online (JUDICIAL_REFERRAL, IN_MEDIATION for a small claim, or after an admission AWAITING_APPLICANT_INTENTION or All_FINAL_ORDERS_ISSUED), the hearing centre admin adds each flag, then makes the first one inactive.

- representative: a hearing loop for Claimant 1 (RA0043, the longest route through the flag pages), evidence by live link for Defendant 1 (SM0003) and vulnerable user for Defendant 2 (PF0002), leaving out a flag for a party the claim does not have.
- A list of holder:code, e.g. CASE:CF0002,DEFENDANT_1:RA0012. A third part gives the language for an interpreter flag (CLAIMANT_1:PF0015:Spanish) or the description for an "Other" flag (OT0001).

The holders are CASE, CLAIMANT_1, CLAIMANT_2 (2v1) and DEFENDANT_1, DEFENDANT_2 (1v2). A specified claim's directions questionnaires name no experts or witnesses, so they cannot be flagged. A holder the claim does not have stops the run before it starts.

```bash
ENV=aat CASE_FLAGS=representative STOP_AFTER_TEST=MAKE_CASE_FLAG_INACTIVE npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

```bash
ENV=aat CLAIM_TYPE=1v2DS API_UNTIL=JUDICIAL_REFERRAL CASE_FLAGS='CASE:CF0002,DEFENDANT_2:PF0015:Spanish' STOP_AFTER_TEST=MAKE_CASE_FLAG_INACTIVE npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

## 9. Manage Contact Information

MANAGE_CONTACT_INFORMATION switches on the contact information steps, which run once the claimant has responded and the claim is still online.

- representative: the claimant's solicitor changes Claimant 1's details and adds someone attending for their firm, each defendant's solicitor changes their client's details, and the admin adds a witness for Defendant 1. A run for a party or solicitor the claim does not have is left out.
- A list of user:party, one run of the event each. The users are admin, claimantSolicitor, respondent1Solicitor and respondent2Solicitor; the parties are the event's options, e.g. CLAIMANT_1, DEFENDANT_1_LR_INDIVIDUALS or DEFENDANT_2_ORGANISATION_INDIVIDUALS (a company or organisation defendant).

A party's email and first address line are changed, someone attending for an organisation or its solicitor is added, and the admin adds a witness or expert. A solicitor only sees their own client's side. A specified claim names no witnesses or experts and has no litigation friends, so a solicitor cannot choose witnesses or experts, and no one can choose a litigation friend. A run the claim does not allow stops the run before it starts.

civil-service does not let a solicitor manage contact information while a claim waits in AWAITING_APPLICANT_INTENTION (a 1v1 full admission paid immediately), so a solicitor's run is skipped then; the admin's still runs.

```bash
ENV=aat MANAGE_CONTACT_INFORMATION=representative STOP_AFTER_TEST=MANAGE_CONTACT_INFORMATION npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

```bash
ENV=aat CLAIM_TYPE=1v2DS DEFENDANT_TYPE=COMPANY API_UNTIL=JUDICIAL_REFERRAL MANAGE_CONTACT_INFORMATION='admin:CLAIMANT_1,respondent1Solicitor:DEFENDANT_1_ORGANISATION_INDIVIDUALS,respondent2Solicitor:DEFENDANT_2' STOP_AFTER_TEST=MANAGE_CONTACT_INFORMATION npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

## 10. Notice of change

A solicitor takes over a party from the "Notice of change" link on the case list, as in the unspecified journey (see section 7 of RUNNING_UNSPECIFIED_TESTS.md for the pages, the checks and the API version). NOTICE_OF_CHANGE lists the parties (CLAIMANT_1, DEFENDANT_1, DEFENDANT_2):

- A defendant who is a LIP gets the solicitor the claim would have given them: Defendant 1 gets the Respondent1 Solicitor (Organisation 2) and Defendant 2 the Respondent2 Solicitor (Organisation 3). The journey then carries on as the represented claim type, so the solicitor responds through XUI instead of the defendant responding through the citizen service: a 1v1LIP claim carries on as 1v1.
- A represented party (the claimant or a defendant) moves to the Respondent2 Solicitor (Organisation 3), the only test organisation that can have no other part in the claim. So only one represented party can change solicitor in a claim (in a 1v2SS claim, both defendants together), and not in a claim where Organisation 3 already acts for Defendant 2. That party's later steps run as the new solicitor, and the test title says so.

A specified claim is not notified, so the earliest the notices of change can come is once the defendants' solicitors are assigned (ASSIGN_DEFENDANT_SOLICITORS). That is where they go by default, and the only place a LIP can be given a solicitor, so the solicitor can respond. NOTICE_OF_CHANGE_AFTER moves them later, for example to RESPOND_TO_DEFENCE.

A LIP defendant gets a solicitor once the claim is issued, and the solicitor responds:

```bash
ENV=aat CLAIM_TYPE=1v1LIP NOTICE_OF_CHANGE=DEFENDANT_1 STOP_AFTER_TEST=RESPOND_TO_DEFENCE npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

The claimant changes solicitor once they have responded:

```bash
ENV=aat NOTICE_OF_CHANGE=CLAIMANT_1 NOTICE_OF_CHANGE_AFTER=RESPOND_TO_DEFENCE npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

The same settings fail the run before the first test as in the unspecified journey, with ASSIGN_DEFENDANT_SOLICITORS in place of NOTIFY_CLAIM_DETAILS.

## 11. Query management

Queries work as in the unspecified journey (see section 7 of RUNNING_UNSPECIFIED_TESTS.md for the screens, the checks, the API version and the settings that fail the run). QUERY_MANAGEMENT lists whose solicitors raise one (claimant, defendant1, defendant2), QUERY_MANAGEMENT_HEARING_RELATED=Yes makes them about a hearing and QUERY_MANAGEMENT_FOLLOW_UP=Yes adds a follow-up question to each. Work allocation gives a specified claim's queries to CTSC Stoke.

They come after RESPOND_TO_DEFENCE by default. QUERY_MANAGEMENT_AFTER moves them, but a defendant's solicitor can only raise one once they have the claim (ASSIGN_DEFENDANT_SOLICITORS).

```bash
ENV=aat CLAIM_TYPE=1v1 API_UNTIL=JUDICIAL_REFERRAL QUERY_MANAGEMENT=claimant,defendant1 QUERY_MANAGEMENT_FOLLOW_UP=Yes STOP_AFTER_TEST=QUERY_MANAGEMENT npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

## 12. General applications

General applications work as in the unspecified journey (see "General applications" in section 7 of RUNNING_UNSPECIFIED_TESTS.md for the steps, who decides, the API version and the settings that fail the run). GENERAL_APPLICATION lists the types, GENERAL_APPLICATION_BY whose solicitor applies (claimant, defendant1 or defendant2), and GENERAL_APPLICATION_AGREED, GENERAL_APPLICATION_WITH_NOTICE, GENERAL_APPLICATION_URGENT, GENERAL_APPLICATION_REFER_TO_JUDGE and GENERAL_APPLICATION_SEND_TO_OTHER_PARTY shape it. GENERAL_APPLICATION_DECISION chooses whether the judge or legal adviser approves it, asks the applicant for more information (which the applicant then gives) or lists it for a hearing (which court staff then schedule).

The application comes after RESPOND_TO_DEFENCE by default, which on the small claims track leaves the claim in mediation (IN_MEDIATION). GENERAL_APPLICATION_AFTER moves it, but a defendant's solicitor can only apply or respond once they have the claim (ASSIGN_DEFENDANT_SOLICITORS).

```bash
ENV=aat CLAIM_TYPE=1v1 API_UNTIL=JUDICIAL_REFERRAL GENERAL_APPLICATION=EXTEND_TIME STOP_AFTER_TEST=GENERAL_APPLICATION npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

A stay application made without notice, which the judge sends to the other side before deciding it:

```bash
ENV=aat CLAIM_TYPE=1v1 API_UNTIL=JUDICIAL_REFERRAL GENERAL_APPLICATION=STAY_THE_CLAIM GENERAL_APPLICATION_WITH_NOTICE=No GENERAL_APPLICATION_SEND_TO_OTHER_PARTY=Yes STOP_AFTER_TEST=GENERAL_APPLICATION npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

## 13. Paying fees by PBA or card

PAYMENT_METHOD picks how the claimant's solicitor pays the claim fee and the hearing fee, and how the applicant pays a general application's fees. PBA (the default) pays from their PBA account. CARD pays on GOV.UK Pay's pages with a test card, always in the UI, even when the claim is created through the API. Use CARD when PBA payments fail on the environment, for example with "Unable to retrieve account information".

```bash
ENV=aat PAYMENT_METHOD=CARD API_UNTIL=JUDICIAL_REFERRAL npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

### Refunds

Refunds work as in the unspecified journey (see "Refunds" in section 7 of RUNNING_UNSPECIFIED_TESTS.md for the screens, who does what and the settings). REFUND is APPROVE, REJECT or RETURN, and REFUND_AFTER moves the refund from straight after CREATE_CLAIM.

```bash
ENV=aat API_UNTIL=AWAITING_RESPONDENT_ACKNOWLEDGEMENT REFUND=APPROVE STOP_AFTER_TEST=REFUND npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

## 14. Breathing space

Breathing space works as in the unspecified journey (see "Breathing space" in section 7 of RUNNING_UNSPECIFIED_TESTS.md for the steps, the checks and the settings that fail the run). BREATHING_SPACE is STANDARD, MENTAL_HEALTH or BOTH (two defendants), BREATHING_SPACE_LIFT is TODAY or FUTURE, BREATHING_SPACE_BY is CLAIMANT_SOLICITOR or CTSC_ADMIN, and BREATHING_SPACE_AFTER moves it from after RESPOND_TO_CLAIM_DEFENDANT1. A specified claim can enter it as soon as it is issued (after CREATE_CLAIM), while it waits for the claimant (AWAITING_APPLICANT_INTENTION), in mediation (IN_MEDIATION), and from CASE_PROGRESSION on, but not in JUDICIAL_REFERRAL. Like the unspecified journey's, it only runs on a preview, demo or ITHC until breathing space is released to AAT.

```bash
ENV=aat API_UNTIL=AWAITING_RESPONDENT_ACKNOWLEDGEMENT BREATHING_SPACE=STANDARD BREATHING_SPACE_BY=CTSC_ADMIN BREATHING_SPACE_AFTER=CREATE_CLAIM BREATHING_SPACE_LIFT=FUTURE STOP_AFTER_TEST=BREATHING_SPACE npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium
```

## 15. Named scenarios

Run a named scenario from playwright-tests/scenarios/specifiedScenarios.ts, or use a test:SPEC_* script in package.json:

```bash
ENV=aat SCENARIOS=Yes npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium --grep '@SPEC_1v2DS_FAST\b'
```

The `\b` after the name stops --grep also picking the scenarios whose names start with it.

The pipeline sets are picked by tag, each run by a project of the same name (with SCENARIOS=Yes, headless):

| Tag and project | Runs | Scenarios |
| --- | --- | --- |
| spec-smoke | The smoke test, before the PR and master sets | SPEC_1v1_SMOKE: a 1v1 claim, stopped once issued |
| unspec-pr, spec-pr | On every PR, against its preview | 10 unspecified and 9 specified, including default judgment, a general application, and breathing space, cancelling an unissued claim and settling before the claim details (which are not on AAT) |
| unspec-master, spec-master | On master, against AAT | The PR sets plus 1v2SS and the specified LIP claims (fast, and small to mediation) |
| unspec-nightly, spec-nightly | Each weekday at 08:00 (Jenkinsfile_nightly), against AAT | Every scenario except the smoke test |

On the pipelines playwright-tests/scripts/pipeline/run-journeys.sh runs them (yarn test:journeys:smoke:ci, test:journeys:functional:ci and test:journeys:nightly:ci). It runs every project of the set in one Playwright run, fills in the settings the Jenkinsfiles do not set (WORKERS=8 on a preview and 4 elsewhere, PAYMENT_METHOD=CARD, AAT's Camunda and WA task monitor), sends the PR set through the CCD API (SCENARIO_API_UNTIL, default All_FINAL_ORDERS_ISSUED) apart from UNSPEC_1v1_FAST, which stays in the UI (ui: true) as the nightly set has the full UI journeys, and the scenarios matched to the playwright-e2e PR tests they replaced: a scenario's prApiUntil goes through the API only until that state on a PR (the default judgments, the small claims SDO and the general application orders), and its prApiFrom does the start in the UI and goes through the API from that state on (API_FROM; the 1v2DS full defence journeys, from JUDICIAL_REFERRAL). Master and nightly runs ignore both, so those scenarios run fully in the UI there, and does not repeat work a build of the same commit has done: a set that passed is skipped, and a set that failed only runs its failed scenarios again, from the start of each journey. The Allure report is playwright-allure-journeys-results (yarn test:journeys:generate-report), with one test per scenario: after the run, playwright-tests/scripts/pipeline/merge-allure-scenarios.ts merges each scenario's journey steps into one Allure test with the steps (and their screenshots and videos) inside it, and the setup and teardown into one more. On a PR's preview, Jenkins' smoke and functional stages run it (yarn test:smoke and yarn test:functional choose the playwright-tests journeys when ENVIRONMENT is preview), in place of the playwright-e2e tests, so a failure fails the PR's build. On AAT those stages still run the playwright-e2e tests, and Jenkinsfile_nightly runs the nightly set in a stage of its own.

To run a set yourself:

```bash
ENV=aat SCENARIOS=Yes WORKERS=4 npx playwright test --project unspec-nightly --project spec-nightly
```

yarn check:scenarios checks every named scenario's settings without running anything (the checks a journey makes before its first step), so run it after changing a scenario. Give it a set (smoke, pr, master or nightly), for example yarn check:scenarios master, to check and list only that set's scenarios.

The default judgment scenarios are SPEC_1v1_DEFAULT_JUDGMENT and SPEC_1v2DS_DEFAULT_JUDGMENT:

```bash
ENV=aat SCENARIOS=Yes npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium --grep '@SPEC_1v1_DEFAULT_JUDGMENT\b'
```

The notice of change scenarios are SPEC_1v1_LIP_FAST_NOTICE_OF_CHANGE, where a LIP defendant gets a solicitor (yarn test:SPEC_1v1_LIP_FAST_NOTICE_OF_CHANGE), and SPEC_1v1_FAST_NOTICE_OF_CHANGE, where both parties change solicitor after the claimant's response (yarn test:SPEC_1v1_FAST_NOTICE_OF_CHANGE):

```bash
ENV=aat SCENARIOS=Yes npx playwright test playwright-tests/e2e/tests/SpecifiedSS.test.ts --project chromium --grep '@SPEC_1v1_FAST_NOTICE_OF_CHANGE\b'
```

The counterclaim scenarios (SPEC_1v1_FAST_COUNTER_CLAIM, SPEC_1v2SS_FAST_COUNTER_CLAIM, SPEC_2v1_FAST_COUNTER_CLAIM and the same three on the small claims track through the API) have every defendant respond with a counterclaim, which takes the claim offline. The interest scenarios create a claim with interest: the statutory 8%, a breakdown and a different rate from a specific date in the UI (SPEC_1v1_SMALL_INTEREST_*), and 8% from a specific date through the API, to the final order (SPEC_1v1_FAST_INTEREST_FROM_DATE).

SPEC_1v1_LIP_SMALL_MEDIATION is a 1v1LIP small claim: the defendant, a litigant in person, defends it through the citizen service's API (DEFENDANT_RESPONSE_CUI), the claimant's solicitor proceeds, which takes it to mediation (CARM), and the hearing centre admin records that mediation was unsuccessful, which ends the journey in JUDICIAL_REFERRAL. It runs on master and nightly.

SPEC_1v1_FAST_QUERY_MANAGEMENT has both solicitors raise a query about the hearing once the claimant has responded, with a follow-up question each, all answered by CTSC (yarn test:SPEC_1v1_FAST_QUERY_MANAGEMENT, section 11). SPEC_1v1_FAST_REFUND has a refund returned, changed and then approved straight after the claim is issued (yarn test:SPEC_1v1_FAST_REFUND, section 13).

## 16. Claim parameters

<!-- The claim parameters below are written from e2e/journey/settings.ts by yarn guides:generate: change them there, not here -->

Defaults apply when a parameter is not set. Every on/off parameter takes Yes or No. A value a parameter does not take stops the run before it starts, listing the values it does take.

| Parameter | Values | Default | Notes |
| --- | --- | --- | --- |
| `CLAIM_TYPE` | 1v1, 2v1, 1v2SS, 1v2DS, 1v1LIP, 2v1LIP, 1v2LIPS, 1v2LRLIP, 1v2LIPLR | 1v1 | SS = one solicitor for both defendants, DS = a solicitor each. LIP = litigant in person. |
| `CLAIMANT_TYPE` | INDIVIDUAL, COMPANY, ORGANISATION, SOLE_TRADER | INDIVIDUAL | Any other value is treated as INDIVIDUAL. |
| `DEFENDANT_TYPE` | INDIVIDUAL, COMPANY, ORGANISATION, SOLE_TRADER | INDIVIDUAL | Any other value is treated as INDIVIDUAL. |
| `TRACK` | SMALL_CLAIM, FAST_CLAIM, INTERMEDIATE_CLAIM, MULTI_CLAIM | FAST_CLAIM | Sets the claim amount. |
| `PAYMENT_METHOD` | PBA, CARD | PBA | How the claim fee and the hearing fee are paid. CARD is always paid in the UI. Any other value stops the run. |
| `TIMELINE` | UPLOAD, MANUAL | MANUAL | Whether the timeline of events is typed in or uploaded as a document, by the claimant and by each defendant. |
| `AIRLINE_CLAIM` | Yes, No, OTHER | No | A claim for a delayed or cancelled flight, with an airline from the list (Yes: Jet2.com) or one that is not on it (OTHER: the airline's name is typed in). The claim is checked to be saved as a flight delay claim, with the airline's court for Yes. On a small claim the claimant's response is checked to move the claim to the airline's court (for OTHER, the court the claimant asked for), and work allocation gives the directions task, "Initial Directions (Flight Delay)", to a judge rather than a legal adviser, who adds the flight delay directions (related claims and legal arguments, filled in by civil-service) to the Standard Direction Order. On a small claim it cannot be used with REQUEST_FOR_RECONSIDERATION (only a legal adviser's order can be reconsidered) or DISPUTE_RESOLUTION_HEARING. Has an API version. |
| `INTEREST_REQUIRED` | Yes, No | No | The claimant claims interest. |
| `INTEREST_TYPE` | SAME_RATE_INTEREST, BREAK_DOWN_INTEREST | SAME_RATE_INTEREST | One rate over the whole period, or a total the claimant has broken down. |
| `INTEREST_RATE` | A number | 8 | With the same rate, 8 is the statutory rate and any other rate needs a reason. With a breakdown, the total interest in pounds. |
| `INTEREST_FROM` | FROM_CLAIM_SUBMIT_DATE, FROM_A_SPECIFIC_DATE | FROM_CLAIM_SUBMIT_DATE | The date interest is claimed from. A specific date is six months ago, with a reason. Needs INTEREST_REQUIRED=Yes. Through the API the interest built up since that date (worked out as civil-service does) is added to the amount the claim fee is for. Has an API version. |
| `INTEREST_UNTIL` | UNTIL_SETTLED_OR_JUDGEMENT_MADE, UNTIL_CLAIM_SUBMIT_DATE | UNTIL_SETTLED_OR_JUDGEMENT_MADE | With INTEREST_FROM=FROM_A_SPECIFIC_DATE, when the interest is claimed until. Has an API version. |
| `FIXED_COMMENCEMENT_COSTS` | Yes, No | No | The claimant claims fixed commencement costs. |
| `RESPONDENT1_RESPONSE` | FULL_DEFENCE, FULL_ADMISSION, PART_ADMISSION, COUNTER_CLAIM | FULL_DEFENCE | Defendant 1's response. |
| `RESPONDENT2_RESPONSE` | FULL_DEFENCE, FULL_ADMISSION, PART_ADMISSION, COUNTER_CLAIM | FULL_DEFENCE | Defendant 2's response, or in a 2v1 claim the defendant's response to Claimant 2. |
| `ADMISSION_PAYMENT_ROUTE` | IMMEDIATELY, BY_SET_DATE, SUGGESTION_OF_REPAYMENT_PLAN | IMMEDIATELY | When a defendant who admits all or part of the claim will pay. |
| `RESPONDENT1_EMPLOYMENT` | RETIRED, SELF_EMPLOYED | RETIRED | What Defendant 1 says about their work when they give their finances (an individual or sole trader admitting and not paying immediately). |
| `RESPONDENT2_EMPLOYMENT` | RETIRED, SELF_EMPLOYED | RETIRED | The same for Defendant 2. |
| `CLAIMANT_PROCEED` | Yes, No | Yes | Whether the claimant proceeds with the claim after the defendants' full defences, or after a 2v1 or 1v2SS admission. Any other value stops the run. |
| `CLAIMANT_ACCEPTS_AMOUNT` | Yes, No | Yes | Whether the claimant accepts the amount a 1v1 defendant admits (part admission). |
| `CLAIMANT_ACCEPTS_PLAN` | Yes, No | Yes | Whether the claimant accepts a 1v1 defendant's payment date or repayment plan. |
| `CLAIMANT_SUGGESTED_PAYMENT` | IMMEDIATELY, SET_DATE, REPAYMENT_PLAN | IMMEDIATELY | How the claimant suggests the defendant pays when they reject the date or plan. |
| `SDO_TRACK` | SMALL_CLAIM | None | Optional: the judge's Standard Direction Order puts a fast track claim on the small claims track (SMALL_CLAIM), and the steps after it follow the small claims track: small claims evidence and hearing notice, and no trial ready check or trial arrangements. Needs TRACK=FAST_CLAIM and the claim to reach CREATE_SDO. Has an API version. |
| `FINAL_ORDER` | Small and fast: FREE_FORM_ORDER, ASSISTED_ORDER. Intermediate: BLANK_TEMPLATE_AFTER_HEARING, BLANK_TEMPLATE_BEFORE_HEARING, FIX_A_DATE_FOR_CMC. Multi: those three and FIX_A_DATE_FOR_CCMC | First order for the track | FREE_FORM_ORDER on small and fast, BLANK_TEMPLATE_AFTER_HEARING on intermediate and multi. Any other value stops the run. |
| `DISPUTE_RESOLUTION_HEARING` | Yes, No | No | Optional: the small claims Standard Direction Order lists a dispute resolution hearing (DRH) instead of a small claims hearing. "Dispute resolution hearing" is chosen among the small claims directions, and civil-service fills in the DRH page apart from when witness statements are due (42 days away, 14 days before the hearing's first open date 56 days away). The DRH is checked on the case; the rest of the journey is unchanged. Needs TRACK=SMALL_CLAIM and the claim to reach CREATE_SDO. Has an API version. |
| `HEARING_NOTICE_SCHEDULER` | Yes, No | No | Optional: civil-service's automated hearing notice scheduler lists the trial instead of the hearing centre admin's "Create a hearing notice". HMC is stubbed in WireMock to return a LISTED trial 40 working days ahead, the specified scheduler is run, and its NOTIFY_HEARING_PARTIES process sends the notice. The claim is checked to reach HEARING_READINESS with the hearing date, a hearing fee and a new hearing notice document; the rest of the journey is unchanged. Only on a civil-service PR preview (ENV=preview PREVIEW_SERVICE=service), the only environment where HMC is WireMock (WIREMOCK_URL, worked out from URL); anywhere else the admin's notice is used, with a warning, so the scheduler never runs against AAT's real HMC. Needs the claim to reach the hearing notice. |
| `NOT_SUITABLE_SDO` | CHANGE_LOCATION, OTHER_REASONS | None | Optional steps instead of the Standard Direction Order: the judge (the legal adviser for a small claim) decides the claim is not suitable for one. CHANGE_LOCATION sends it to another hearing centre, which the hearing centre admin transfers it to before the order is made there; OTHER_REASONS takes it offline. Needs the claim to reach CREATE_SDO (fast or small claims track, every defendant represented, the claimant's response taking it to JUDICIAL_REFERRAL or mediation, no default judgment). Has API versions. |
| `UPLOAD_MEDIATION_DOCUMENTS` | Yes, No | No | Optional steps: once mediation on a small claim has been unsuccessful, each solicitor uploads a non-attendance statement and a document referred to in it for every party they act for. Needs TRACK=SMALL_CLAIM, every defendant represented and the claimant's response taking the claim to mediation (the defaults), and cannot be used with MEDIATION_SUCCESSFUL or DEFAULT_JUDGMENT. Has an API version. |
| `REQUEST_FOR_RECONSIDERATION` | CLAIMANT, DEFENDANT_1, DEFENDANT_2 | None | Optional steps: that party's solicitor asks for the legal adviser's small claims order to be reconsidered, and a judge decides it. Needs TRACK=SMALL_CLAIM, every defendant represented and the claimant's response taking the claim to mediation (the defaults), and cannot be used with MEDIATION_SUCCESSFUL or DEFAULT_JUDGMENT. DEFENDANT_2 needs CLAIM_TYPE=1v2DS. |
| `RECONSIDERATION_DECISION` | UPHOLD, CREATE_SDO, CREATE_GENERAL_ORDER | UPHOLD | What the judge decides on the request for reconsideration. Needs REQUEST_FOR_RECONSIDERATION. |
| `ADD_UNAVAILABLE_DATES` | Yes, No | No | Optional steps: once the claimant's response has taken the claim to JUDICIAL_REFERRAL or IN_MEDIATION, each solicitor adds unavailable dates for the parties they represent, then the hearing centre admin adds some for the defendant (Defendants for 1v2SS, Defendant 2 for 1v2DS). Each run's dates are checked on the case. Cannot be used with DEFAULT_JUDGMENT. Has an API version. |
| `INFORM_AGREED_EXTENSION` | Yes, No | No | Optional steps: each defendant's solicitor informs the court of an agreed extension before responding. |
| `STAY_CASE` | Yes, No | No | Optional steps: stay the case once it reaches JUDICIAL_REFERRAL, ask for an update and lift the stay. |
| `SEND_AND_REPLY` | Yes, No | No | Optional steps: once the claim reaches JUDICIAL_REFERRAL, the hearing centre admin sends a district judge a message and the judge replies; while the case is stayed with STAY_CASE=Yes. Cannot be used with DEFAULT_JUDGMENT. Has an API version. |
| `DEFAULT_JUDGMENT` | Yes, No | No | Optional steps instead of the defendants responding: the response deadlines are moved to yesterday and the claimant's solicitor requests default judgment against every defendant, which records the judgment (All_FINAL_ORDERS_ISSUED, or JUDGMENT_REQUESTED with the judgment buffer). Cannot be used with INFORM_AGREED_EXTENSION, AMEND_PARTY_DETAILS, STAY_CASE, SEND_AND_REPLY, MEDIATION_SUCCESSFUL, REQUEST_FOR_RECONSIDERATION, CASE_FLAGS, MANAGE_CONTACT_INFORMATION, ADD_UNAVAILABLE_DATES or DISCONTINUE_CLAIM. |
| `JUDGMENT_PAID_IN_FULL` | Yes, No | No | Optional step: the claimant's solicitor marks the judgment as paid in full. Needs DEFAULT_JUDGMENT=Yes or a judgment by admission (CLAIM_TYPE=1v1, a full or part admission paid by a set date or a repayment plan, which the claimant accepts). Has an API version. |
| `REFER_JUDGE_DEFENCE_RECEIVED` | Yes, No | No | Optional step: the hearing centre admin refers the claim to a judge as a defence was received in time. Needs the same judgment as JUDGMENT_PAID_IN_FULL. Has an API version. |
| `SET_ASIDE_JUDGMENT` | JUDGMENT_ERROR, ORDER_AFTER_APPLICATION, ORDER_AFTER_DEFENCE | None | Optional step: the hearing centre admin sets aside the default judgment, made in error or by a judge's order following an application or a defence received. Needs DEFAULT_JUDGMENT=Yes. Has an API version. |
| `CASE_FLAGS` | representative, or a list of holder:code[:detail] | None | Optional steps: add flags once the claimant has responded, then make the first inactive (section 8). Holders: CASE, CLAIMANT_1, CLAIMANT_2, DEFENDANT_1, DEFENDANT_2. The detail is the language for an interpreter flag or the description for an OT0001 flag. |
| `MANAGE_CONTACT_INFORMATION` | representative, or a list of user:party | None | Optional steps: Manage Contact Information once the claimant has responded, one run per entry, each checked against the saved case data (section 9). Users: admin, claimantSolicitor, respondent1Solicitor, respondent2Solicitor. Parties: CLAIMANT_1/2, DEFENDANT_1/2, each with _ORGANISATION_INDIVIDUALS, and CLAIMANT_1/DEFENDANT_1/DEFENDANT_2 with _LR_INDIVIDUALS; the admin can also add _WITNESSES or _EXPERTS. Has an API version. |
| `NOTICE_OF_CHANGE` | A list of CLAIMANT_1, DEFENDANT_1, DEFENDANT_2 | None | Optional steps: a solicitor takes over each party with a notice of change (section 10). A LIP defendant gets the solicitor the represented claim type would have, and the journey carries on as that claim type. A represented party moves to a solicitor of another organisation, who runs that party's later steps. Has an API version. |
| `NOTICE_OF_CHANGE_AFTER` | A step name, from ASSIGN_DEFENDANT_SOLICITORS on | ASSIGN_DEFENDANT_SOLICITORS | The step the notices of change follow, for example RESPOND_TO_DEFENCE. A LIP can only be given a solicitor after ASSIGN_DEFENDANT_SOLICITORS. |
| `GENERAL_APPLICATION` | A list of ADJOURN_HEARING, AMEND_A_STMT_OF_CASE, EXTEND_TIME, RELIEF_FROM_SANCTIONS, SET_ASIDE_JUDGEMENT, SETTLE_BY_CONSENT, STAY_THE_CLAIM, STRIKE_OUT, SUMMARY_JUDGEMENT, UNLESS_ORDER, VARY_ORDER, OTHER | None | Optional steps: a solicitor makes a general application with these types and pays its fee, the other side responds where it is made with notice, and a judge, legal adviser or court staff approves it (section 12). The claim's state does not change. Has an API version. |
| `GENERAL_APPLICATION_AFTER` | A step name | RESPOND_TO_DEFENCE | The step the application follows. Not CREATE_CLAIM, or a step that closes the claim. |
| `GENERAL_APPLICATION_AGREED` | Yes, No | No | The other side has agreed to the application, so it counts as made with notice. SETTLE_BY_CONSENT needs Yes. |
| `GENERAL_APPLICATION_WITH_NOTICE` | Yes, No | Yes | Where it is not agreed, whether the application is made with notice to the other side. Without notice, the other side does not respond. |
| `GENERAL_APPLICATION_URGENT` | Yes, No | No | The application is urgent, so it goes straight to the court once paid and the other side does not respond. |
| `GENERAL_APPLICATION_BY` | claimant, defendant1, defendant2 | claimant | Whose solicitor makes the application. defendant2 needs 1v2DS. The other parties' solicitors respond. |
| `GENERAL_APPLICATION_REFER_TO_JUDGE` | Yes, No | No | A legal adviser given the decision refers the application to a judge, who decides it. |
| `GENERAL_APPLICATION_SEND_TO_OTHER_PARTY` | Yes, No | No | For an application made without notice (needs GENERAL_APPLICATION_WITH_NOTICE=No, not agreed, not urgent): the judge or legal adviser first sends it to the other side, the applicant pays the extra fee, and the other side responds before it is decided. |
| `GENERAL_APPLICATION_ORDER` | FREE_FORM_ORDER, ASSISTED_ORDER | None | Optional: once the application's hearing is scheduled, a judge makes an order on it ("Make an order"): a free form order (recitals and what it orders) or an assisted order (not made following a hearing, costs in the case, no further hearing or appeal, no reasons). The application is checked to reach ORDER_MADE with the order type saved and a new order document. Needs GENERAL_APPLICATION_DECISION=LIST_FOR_HEARING. Has an API version. |
| `GENERAL_APPLICATION_DECISION` | APPROVE, REQUEST_MORE_INFO, LIST_FOR_HEARING | APPROVE | What the judge or legal adviser decides: approve the order sought, ask the applicant for more information (by a date a week away), which the applicant's solicitor then gives by uploading a document, or list the application for a 15 minute video hearing, which court staff then schedule. Has an API version. |
| `QUERY_MANAGEMENT` | A list of claimant, defendant1, defendant2 | None | Optional steps: each solicitor raises a query and a CTSC admin answers it (section 11). Has an API version. |
| `QUERY_MANAGEMENT_AFTER` | A step name | RESPOND_TO_DEFENCE | The step the queries follow. A defendant's solicitor can only raise one after ASSIGN_DEFENDANT_SOLICITORS. |
| `QUERY_MANAGEMENT_HEARING_RELATED` | Yes, No | No | The queries are about a hearing, ten days from today. |
| `QUERY_MANAGEMENT_FOLLOW_UP` | Yes, No | No | Each solicitor asks a follow-up question once CTSC has answered, which CTSC answers too. |
| `REFUND` | APPROVE, REJECT, RETURN | None | Optional steps: a refund of a second payment of the claim fee, which the CTSC admin asks for and the CTSC team leader approves, rejects, or returns to be changed before approving it (section 13). Always in the UI, apart from the second payment. |
| `REFUND_AFTER` | A step name | CREATE_CLAIM | The step the refund follows. |
| `BREATHING_SPACE` | STANDARD, MENTAL_HEALTH, BOTH | None | Optional steps: the claim enters breathing space (a standard breathing space or a mental health crisis moratorium) with "Enter Breathing Space", and it is lifted with "Lift Breathing Space". BOTH enters a standard one, lifts it today, then enters a mental health one and lifts that; it needs two defendants, as civil-service allows one breathing space for each. The claim's state does not change. Cannot be used with DEFAULT_JUDGMENT=Yes. Has an API version. |
| `BREATHING_SPACE_LIFT` | TODAY, FUTURE | TODAY | When the (last) breathing space is lifted. TODAY lifts it straight away. FUTURE gives an end a week from today, which leaves it active with the lift pending, so the rest of the journey runs in breathing space. |
| `BREATHING_SPACE_BY` | CLAIMANT_SOLICITOR, CTSC_ADMIN | CLAIMANT_SOLICITOR | Who enters and lifts the breathing space: the claimant's solicitor, or a CTSC admin. |
| `BREATHING_SPACE_AFTER` | A step name | RESPOND_TO_CLAIM_DEFENDANT1 | The step the breathing space follows. It must leave the claim in a state "Enter Breathing Space" is offered in: AWAITING_RESPONDENT_ACKNOWLEDGEMENT, AWAITING_APPLICANT_INTENTION, IN_MEDIATION, or from CASE_PROGRESSION on (not JUDICIAL_REFERRAL). |
| `SETTLE_CLAIM` | MARK_PAID_IN_FULL, JUDGE_ORDER, CONSENT_ORDER | None | Optional step, once the rest of the journey has run or where it is stopped: the claimant's solicitor marks the claim paid in full with "Settle this claim", which stays the case (CASE_STAYED), or the hearing centre admin records it settled after a judge's order or a consent order (CASE_SETTLED). |
| `DISCONTINUE_CLAIM` | NO_PERMISSION_NEEDED, PERMISSION_GRANTED | None | Optional steps, once the rest of the journey has run or where it is stopped: the claimant's solicitor fully discontinues the claim, without the court's permission (CASE_DISCONTINUED) or with a judge's permission, which the hearing centre admin then validates (CASE_DISCONTINUED). |
| `CASE_PROCEEDS_IN_CASEMAN` | APPLICATION, JUDGEMENT_REQUEST, DEFENDANT_DOES_NOT_CONSENT, CASE_SETTLED, OTHER | None | Optional step, once the rest of the journey has run or where it is stopped: the hearing centre admin takes the claim offline with "Case proceeds in Caseman" for this reason (DEFENDANT_DOES_NOT_CONSENT: the defendant's solicitor does not consent to accept service through MyHMCTS), which moves it to PROCEEDS_IN_HERITAGE_SYSTEM. Cannot be used with SETTLE_CLAIM or DISCONTINUE_CLAIM. |
| `ADD_CASE_NOTE` | Yes, No | No | Optional step: the hearing centre admin adds a case note after the claim is issued. |
| `AMEND_PARTY_DETAILS` | Yes, No | No | Optional step: once the defendants' solicitors are assigned, the hearing centre admin changes the legal representatives' email addresses with "Amend party details". Cannot be used with DEFAULT_JUDGMENT. Has an API version. |
| `CANCEL_UNISSUED_CLAIM` | Yes, No | No | Optional event, with STOP_AT_STATE=PENDING_CASE_ISSUED, which stops the run before the claim fee is paid: the claimant's solicitor cancels the claim with "Cancel unissued claim", giving a reason, which moves it to UNISSUED_CLAIM_CANCELLED. 1v1 claims only. Only on PR previews (the event is in the -nonprod definition files). Has an API version. |
| `CHANGE_SOLICITOR_EMAIL` | Yes, No | No | Optional step: once the defendants have the claim, the claimant's solicitor sets the email address they get notifications at, with "Change solicitor's information". Has an API version. |
| `DISMISS_CASE` | Yes, No | No | Optional step, once the rest of the journey has run or where it is stopped: the hearing centre admin dismisses the case with "Dismiss case", which moves it to CASE_DISMISSED. Cannot be used with SETTLE_CLAIM, DISCONTINUE_CLAIM or CASE_PROCEEDS_IN_CASEMAN. Has an API version. |
| `MEDIATION_SUCCESSFUL` | Yes, No | No | Optional step: mediation settles a small claim, which stays the case (CASE_STAYED) and ends the journey, instead of mediation being unsuccessful. |
| `REMOVE_DOCUMENT` | Yes, No | No | Optional event: once the claim is issued, the ctsc or hearing admin can "Remove document". The test removes the Sealed Claim Form - claims can still progress without this document. Has an API version. |

<!-- End of the claim parameters written from e2e/journey/settings.ts -->

## 17. Run settings

ENV, PREVIEW_SERVICE, PR_NUMBER, API_UNTIL, API_FROM, STOP_AT_STATE, STOP_AFTER_TEST, KEEP_CASE_ASSIGNMENTS, SCENARIOS, WORKERS, PREFLIGHT and AAC_API_URL work as described in section 11 of RUNNING_UNSPECIFIED_TESTS.md.
