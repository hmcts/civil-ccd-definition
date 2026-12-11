# Events missing from playwright-tests

The events in the Next step drop-down that playwright-e2e's tests run and playwright-tests does not. Found by checking
every event ID in the CCD definition against both frameworks, checking that a playwright-e2e test calls the step that
submits the event, and keeping only events a professional or staff user picks from Next step in XUI.
Compared on 2026-11-12, and again on 2026-11-19.

`RECORD_JUDGMENT` (Record Judgment) and `EDIT_JUDGMENT` (Edit Judgment) are not listed either. playwright-e2e submits them
through the API, but the definition has hidden them from every user since CIV-16299 (January 2025): their
EventEnablingCondition needs `CaseAccessCategory="DO_NOT_SHOW_IN_UI_BUT_IN_PREVIEW_SET_IT_TO_SPEC_CLAIM"`, which no claim
can have (civil-service's CaseCategory is only UNSPEC_CLAIM or SPEC_CLAIM). Nothing else opens them: no work allocation
task links to them and no business process runs them. civil-service also only allows Record Judgment in the
FULL_DEFENCE_PROCEED flow state, so not once a hearing has been listed.

The comparison is by event name, not by how much of each event is covered: an event both run may be run with more
combinations of answers in playwright-e2e. `MANAGE_DOCUMENTS` (Manage Documents) is not listed: playwright-e2e has a step
for it, but no test calls that step.

## Done since

- `ADD_DEFENDANT_LITIGATION_FRIEND`: DEFENDANT_LITIGATION_FRIEND=Yes (UI + API), passed AAT 1v2SS UI, 1v2DS API and 1v2DS UI on 2026-11-06
- `ADD_UNAVAILABLE_DATES`: ADD_UNAVAILABLE_DATES=Yes (UI + API, both journeys), passed AAT unspec 1v2DS UI and spec 1v2SS small claim API on 2026-11-06
- `CASE_PROCEEDS_IN_CASEMAN` (Case proceeds in Caseman): CASE_PROCEEDS_IN_CASEMAN=<reason> (UI + API, both journeys), passed AAT unspec 1v1 UI and API and spec 1v1 UI and API on 2026-11-12
- `JUDGMENT_PAID_IN_FULL` (Mark judgment as paid in full), `REFER_JUDGE_DEFENCE_RECEIVED` (Refer to judge-defended claim), `SET_ASIDE_JUDGMENT` (Set aside judgment): JUDGMENT_PAID_IN_FULL=Yes, REFER_JUDGE_DEFENCE_RECEIVED=Yes, SET_ASIDE_JUDGMENT=<reason> (UI + API, spec journey, after default judgment or a judgment by admission), passed AAT on 2026-11-16: spec 1v1 default judgment UI (all three, set aside after a defence, then taken offline), spec 1v1 judgment by admission API (paid in full, refer), spec 1v2DS default judgment API (set aside made in error, then taken offline)
- `NotSuitable_SDO` (Not suitable for SDO) and `TRANSFER_ONLINE_CASE` (Transfer online case): NOT_SUITABLE_SDO=CHANGE_LOCATION|OTHER_REASONS (UI + API, both journeys; the judge follows the directions task's "Not Suitable for SDO" link, and with CHANGE_LOCATION the hearing centre admin transfers the claim before the SDO is made at the new court), passed AAT on 2026-11-16: unspec 1v1 UI and spec 1v1 API (change of location, transfer, SDO), spec 1v1 UI and unspec 1v2DS API (other reason, offline). Transfer online case is only run after a change of location; playwright-e2e's UI case progression test also transfers a claim in CASE_PROGRESSION.
- `UPLOAD_MEDIATION_DOCUMENTS` (Upload mediation documents): UPLOAD_MEDIATION_DOCUMENTS=Yes (UI + API, spec small claims after unsuccessful mediation; a non-attendance statement and a referred document from each solicitor, for every party they act for), passed AAT on 2026-11-16: spec small 1v2DS UI (all three solicitors), spec small 1v2SS API (Defendants 1 and 2), spec small 2v1 UI (Claimants 1 and 2)
- Dispute resolution hearing: DISPUTE_RESOLUTION_HEARING=Yes (UI + API, both journeys; the small claims SDO lists a DRH, with the witness statement deadline filled in), passed AAT on 2026-11-16: unspec small 1v1 API to All_FINAL_ORDERS_ISSUED, unspec small 1v1 UI (judge's SDO), spec small 1v1 UI (legal adviser's SDO, then the whole journey)
- `SEND_AND_REPLY` (Send and reply to messages): SEND_AND_REPLY=Yes (UI + API, both journeys; the hearing centre admin sends a district judge a message and the judge replies, while the case is stayed with STAY_CASE=Yes, otherwise in JUDICIAL_REFERRAL), passed AAT on 2026-11-17: unspec 1v1 UI on a stayed case, spec 1v1 API in JUDICIAL_REFERRAL
- `DISMISS_CASE` (Dismiss case): DISMISS_CASE=Yes (UI + API, both journeys, a closing step like CASE_PROCEEDS_IN_CASEMAN), passed AAT on 2026-11-17: unspec 1v1 UI and spec 1v1 API, each dismissed in JUDICIAL_REFERRAL
- `AMEND_PARTY_DETAILS` (Amend party details): AMEND_PARTY_DETAILS=Yes (UI + API, both journeys; the hearing centre admin changes Defendant 1's solicitor's email, in both of the page's boxes for it, and the claimant's solicitor's email, once the defendants' solicitors are on the claim), passed AAT on 2026-11-17: unspec 1v1 UI, unspec 1v2DS API, spec 1v1 UI and API
- `ADD_OR_AMEND_CLAIM_DOCUMENTS` (Add or amend claim documents): ADD_OR_AMEND_CLAIM_DOCUMENTS=Yes (UI + API, unspec; the claimant's solicitor uploads the particulars of claim once the claim is issued, which Notify claim details then serves), passed AAT on 2026-11-17: unspec 1v1 UI and 1v2DS API, each through Notify claim details
- `RESPOND_TO_JUDGE_ADDITIONAL_INFO` (Respond to judges addn info) and `HEARING_SCHEDULED_GA` (Schedule hearing): GENERAL_APPLICATION_DECISION=REQUEST_MORE_INFO|LIST_FOR_HEARING (UI + API, both journeys; the judge or legal adviser asks the applicant for more information, which the applicant's solicitor gives by uploading a document, or lists the application for a hearing, which court staff schedule), passed AAT on 2026-11-17: unspec 1v1 UI (more information, stay) and API (hearing, extend time), unspec 1v1 UI (hearing), spec 1v1 API (more information on an application made without notice)
- `REMOVE_DOCUMENT` (Remove document): REMOVE_DOCUMENT=Yes (UI + API, both journeys; straight after the claim is created the CTSC admin removes the sealed claim form, accepting civil-service's warning that it will be removed; the rest of each journey works without it). Not run by playwright-e2e, but a Next step event the journeys did not cover. Passed AAT on 2026-11-30: spec 1v1 and unspec 1v1 UI to the final order, spec 1v1 and unspec 1v1 API, SPEC_1v1_FAST_DISMISS_CASE (API) and UNSPEC_1v1_FAST_COURT_STAFF_EVENTS (UI, with the particulars of claim also listed)
- `ENTER_BREATHING_SPACE_SPEC` (Enter Breathing Space) and `LIFT_BREATHING_SPACE_SPEC` (Lift Breathing Space): BREATHING_SPACE=STANDARD|MENTAL_HEALTH|BOTH, with BREATHING_SPACE_LIFT=TODAY|FUTURE, BREATHING_SPACE_BY=CLAIMANT_SOLICITOR|CTSC_ADMIN and BREATHING_SPACE_AFTER=<step> (UI + API, both journeys, ported from playwright-e2e after the 2026-12-04 master merge; BOTH enters and lifts a standard breathing space for Defendant 1, then a mental health one for Defendant 2, so needs a 1v2 claim; not with DEFAULT_JUDGMENT, which breathing space blocks). The events' authorisations are only in the -nonprod definition files, which AAT leaves out like prod, so the six scenarios are tagged PR only. Passed on the PR 7080 preview and in PR build 80 on 2026-12-04: spec 1v1 UI (mental health), unspec 1v2DS UI (both, CTSC admin, lift in the future), spec 1v2SS small API (both, after the SDO), unspec 1v1 API (CTSC admin)
- `CANCEL_UNISSUED_CLAIM` (Cancel unissued claim) and `SETTLE_CLAIM_UNSPEC` (Settle this claim, before Notify claim details): CANCEL_UNISSUED_CLAIM=Yes with STOP_AT_STATE=PENDING_CASE_ISSUED (both journeys, 1v1 only; CREATE_CLAIM now leaves the fee unpaid when the run stops at PENDING_CASE_ISSUED) and SETTLE_CLAIM_UNSPEC=Yes with STOP_AT_STATE=CASE_ISSUED or AWAITING_CASE_DETAILS_NOTIFICATION (unspecified only), UI + API, ported from playwright-e2e after the 2026-12-07 master merge (OCCC-294). The events' authorisations are only in the -nonprod definition files, so the three scenarios are tagged PR only. Passed on the PR 7080 preview on 2026-12-07: unspec and spec cancel in the UI after an API create, unspec cancel with the claim created in the UI, spec cancel through the API, unspec settle in the UI at AWAITING_CASE_DETAILS_NOTIFICATION and through the API at CASE_ISSUED

## Events

### General applications

| Next step | Event ID | Who | Notes |
| --- | --- | --- | --- |
| No remission HwF | `NO_REMISSION_HWF_GA` | CTSC admin (`cui-admin-profile`), on the general application | Added to playwright-e2e by DTSCCI-6726 (`api-tests/ga/ga-fees/api_LIP_ga_hwf_no_remission.test.ts`, tagged `@civil-service-master` and `@civil-service-pr`): a LiP claimant applies for a general application with Help with Fees, and the court refuses the remission, which runs civil-service's GA_NOTIFY_HWF process through NOTIFY_EVENT. Needs a LiP claimant and a citizen general application, which playwright-tests doesn't have yet. |

The other Help with Fees events on a general application (`FULL_REMISSION_HWF_GA`, `PARTIAL_REMISSION_HWF_GA`,
`INVALID_HWF_REFERENCE_GA`, `UPDATE_HELP_WITH_FEE_NUMBER_GA`, `MORE_INFORMATION_HWF_GA`) are only named in that test's
comment; no playwright-e2e test submits them.

### Not Next step events

playwright-e2e also submits these through the citizen UI's API. Citizens make them in the citizen UI, so they are not in
the Next step drop-down: `CREATE_LIP_CLAIM`, `DEFENDANT_RESPONSE_CUI`, `CLAIMANT_RESPONSE_CUI`. playwright-tests only has
LiPs as defendants, where solicitor-side events act for them.

## Features

| Feature | playwright-e2e tests | playwright-tests |
| --- | --- | --- |
| Dispute resolution hearing (small claims SDO with a DRH) | `api-tests/drh` (unspec and spec) | Done: DISPUTE_RESOLUTION_HEARING=Yes (both journeys, UI + API) |
| Automated hearing notice scheduler (HMC) | `api-tests/hearings`: 4 scheduler tests, including the duplicate defendant ones | HEARING_NOTICE_SCHEDULER=Yes (both journeys, civil-service PR previews only, where HMC is WireMock): one LISTED trial. The duplicate notice and relisting cases are not covered |
| Flight delay | `api-tests/flight-delay`, `ui-tests/flight-delay` | Done: AIRLINE_CLAIM=Yes or OTHER (spec, UI + API): the airline's or claimant's court, and the judge's flight delay SDO on small claims |
| Case offline | `api-tests/case-offline` | Done: CASE_PROCEEDS_IN_CASEMAN |

