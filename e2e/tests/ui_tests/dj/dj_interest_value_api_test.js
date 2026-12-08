const config = require('../../../config.js');
const {createAccount} = require('../../../api/idamHelper');
const {checkToggleEnabled} = require('../../../api/testingSupport');

// Pure-API interest-value coverage for DTSCCI-3923: the claim and DJ request are driven through the CCD API and
// the grant-time interest in activeJudgment.orderedAmount is asserted to the penny.
let judgmentBufferEnabled;

// API-12..22 require the scheduler and Elasticsearch, so run in AAT nightly.
// API-EXT retains Preview coverage without requiring the scheduler.
Feature('DJ interest value - pure API (DTSCCI-3923)').tag('@civil-ccd-nightly @api-judgment-interest');

BeforeSuite(async () => {
  judgmentBufferEnabled = await checkToggleEnabled('judgment-buffer');
  if (!judgmentBufferEnabled) return;
  await createAccount(config.defendantCitizenUser2.email, config.defendantCitizenUser2.password);
  await createAccount(config.applicantCitizenUser.email, config.applicantCitizenUser.password);
});

const interestValueScenario = (label, opts, claimPounds, ratePct, fromDate, expectZero = false) =>
  Scenario(label, async ({api_spec_cui}) => {
    if (!judgmentBufferEnabled) return;
    await api_spec_cui.createSpecifiedClaimWithUnrepresentedRespondent(config.applicantSolicitorUser, 'ONE_V_ONE', undefined, false, opts);
    await api_spec_cui.getCaseId();
    await api_spec_cui.amendRespondent1ResponseDeadline(config.systemupdate);
    await api_spec_cui.requestDefaultJudgmentSpecViaApi(config.applicantSolicitorUser);
    await api_spec_cui.verifyCaseState('JUDGMENT_REQUESTED');
    await api_spec_cui.verifyBufferStateInitialFields();

    // DTSCCI-3923: financial amounts are calculated at grant.
    await api_spec_cui.amendJoDJCreatedDate(144);
    await api_spec_cui.runScheduler('JudgementBuffer');
    await api_spec_cui.verifyJudgmentBufferIssued();
    await api_spec_cui.verifyJudgmentInterestValue(claimPounds, ratePct, fromDate, expectZero);
  }).retry(1).tag('@api-judgment-interest');

interestValueScenario(
  'API-12 8% same-rate to fixed submit date - exact orderedAmount 159339p',
  {withInterest: true, sameRateInterestType: 'SAME_RATE_INTEREST_8_PC', interestClaimFrom: 'FROM_A_SPECIFIC_DATE', interestFromSpecificDate: '2024-01-01', interestClaimUntil: 'UNTIL_CLAIM_SUBMIT_DATE'},
  1500, 8, '2024-01-01');

interestValueScenario(
  'API-13 5% different rate - exact orderedAmount 155943p (lower than 8%)',
  {withInterest: true, sameRateInterestType: 'SAME_RATE_INTEREST_DIFFERENT_RATE', differentRate: '5', interestClaimFrom: 'FROM_A_SPECIFIC_DATE', interestFromSpecificDate: '2024-01-01', interestClaimUntil: 'UNTIL_CLAIM_SUBMIT_DATE'},
  1500, 5, '2024-01-01');

interestValueScenario(
  'API-14 zero interest (from == submit date) - orderedAmount == claim 150000p',
  {withInterest: true, sameRateInterestType: 'SAME_RATE_INTEREST_8_PC', interestClaimFrom: 'FROM_A_SPECIFIC_DATE', interestFromSpecificDate: '2024-10-10', interestClaimUntil: 'UNTIL_CLAIM_SUBMIT_DATE'},
  1500, 8, '2024-10-10', true);

// Full flow to All Final Orders Issued: financial amounts and issueDate are set at grant.
Scenario('API-15 8% interest - full flow to All_FINAL_ORDERS_ISSUED: amounts calculated at grant, issueDate=grant day', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  const interest = {withInterest: true, sameRateInterestType: 'SAME_RATE_INTEREST_8_PC', interestClaimFrom: 'FROM_A_SPECIFIC_DATE', interestFromSpecificDate: '2024-01-01', interestClaimUntil: 'UNTIL_CLAIM_SUBMIT_DATE'};
  await api_spec_cui.createSpecifiedClaimWithUnrepresentedRespondent(config.applicantSolicitorUser, 'ONE_V_ONE', undefined, false, interest);
  await api_spec_cui.getCaseId();
  await api_spec_cui.amendRespondent1ResponseDeadline(config.systemupdate);
  await api_spec_cui.requestDefaultJudgmentSpecViaApi(config.applicantSolicitorUser);
  await api_spec_cui.verifyCaseState('JUDGMENT_REQUESTED');
  await api_spec_cui.verifyBufferStateInitialFields();

  await api_spec_cui.amendJoDJCreatedDate(144);
  await api_spec_cui.runScheduler('JudgementBuffer');
  await api_spec_cui.verifyJudgmentBufferIssued(); // All_FINAL_ORDERS_ISSUED + issueDate + RTL + financial amounts
  await api_spec_cui.verifyJudgmentInterestValue(1500, 8, '2024-01-01'); // exact interest amount at grant
}).retry(2).tag('@api-judgment-interest');

// Subsequent judgment lifecycle (post-issue, pure API): drive the buffered DJ to ISSUED, then the next event -
// SET_ASIDE, CANCELLED or SATISFIED.
const fullFlowToIssued = async (api_spec_cui) => {
  const interest = {withInterest: true, sameRateInterestType: 'SAME_RATE_INTEREST_8_PC', interestClaimFrom: 'FROM_A_SPECIFIC_DATE', interestFromSpecificDate: '2024-01-01', interestClaimUntil: 'UNTIL_CLAIM_SUBMIT_DATE'};
  await api_spec_cui.createSpecifiedClaimWithUnrepresentedRespondent(config.applicantSolicitorUser, 'ONE_V_ONE', undefined, false, interest);
  await api_spec_cui.getCaseId();
  await api_spec_cui.amendRespondent1ResponseDeadline(config.systemupdate);
  await api_spec_cui.verifyCaseState('AWAITING_RESPONDENT_ACKNOWLEDGEMENT'); // pre-DJ precondition state
  await api_spec_cui.requestDefaultJudgmentSpecViaApi(config.applicantSolicitorUser);
  await api_spec_cui.verifyBufferStateInitialFields(); // pending fields + RPA/CJES suppression
  await api_spec_cui.amendJoDJCreatedDate(144);
  await api_spec_cui.runScheduler('JudgementBuffer');
  await api_spec_cui.verifyJudgmentBufferIssued();
  await api_spec_cui.verifyActiveJudgmentState('ISSUED');
};

Scenario('API-16 full flow -> SET ASIDE (judgment moves to historicJudgment, state SET_ASIDE)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await fullFlowToIssued(api_spec_cui);
  await api_spec_cui.setAsideJudgmentViaApi(config.adminUser); // JUDGE_ORDER -> SET_ASIDE
  await api_spec_cui.verifyAnyJudgmentState('SET_ASIDE');
  await api_spec_cui.verifyRpaEvent('230', true);
  await api_spec_cui.verifyRpaEvent('170', true);
}).retry(2).tag('@api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-17 full flow -> PAID same month as issue (ISSUED -> CANCELLED)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await fullFlowToIssued(api_spec_cui); // issueDate = today
  await api_spec_cui.markJudgmentPaidViaApi(config.adminUser); // paid today -> within a month -> CANCELLED
  await api_spec_cui.verifyAnyJudgmentState('CANCELLED');
  await api_spec_cui.verifyRpaDefaultJudgmentReported();
}).retry(2).tag('@api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-18 full flow -> PAID over a month after issue (ISSUED -> SATISFIED)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await fullFlowToIssued(api_spec_cui);
  await api_spec_cui.amendJudgmentIssueDate(40); // issued 40d ago so a payment today is > a month later
  await api_spec_cui.markJudgmentPaidViaApi(config.adminUser); // paid today -> SATISFIED
  await api_spec_cui.verifyAnyJudgmentState('SATISFIED');
  await api_spec_cui.verifyRpaDefaultJudgmentReported();
}).retry(2).tag('@api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-19 full flow -> EDIT JUDGMENT (ISSUED -> MODIFIED)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await fullFlowToIssued(api_spec_cui);
  await api_spec_cui.editJudgmentViaApi(config.adminUser);
  await api_spec_cui.verifyAnyJudgmentState('MODIFIED');
  await api_spec_cui.verifyRpaDefaultJudgmentReported();
}).retry(2).tag('@api-judgment-lifecycle @api-rpa-cjes');

// Exclusion: an active/extended response deadline blocks the DJ request at the eligibility check, so the case
// never enters the buffer.
Scenario('API-EXT extension/active response deadline blocks DJ request (no buffer entry)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await api_spec_cui.createSpecifiedClaimWithUnrepresentedRespondent(config.applicantSolicitorUser, 'ONE_V_ONE', undefined, false, {withInterest: false});
  await api_spec_cui.getCaseId();
  await api_spec_cui.setResponseDeadlineExtension(config.systemupdate, 60); // live/extended response window
  await api_spec_cui.requestDefaultJudgmentSpecExpectingRejection(config.applicantSolicitorUser);
}).retry(1).tag('@ui-judgment-buffer @api-judgment-lifecycle');

// Exact CANCELLED/SATISFIED boundary (rule: DAYS.between(issueDate, paidDate) > issueDate.lengthOfMonth()).
Scenario('API-20 paid exactly at the issue-month boundary (CANCELLED, just inside)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await fullFlowToIssued(api_spec_cui);
  const expected = await api_spec_cui.amendJudgmentIssueDateBoundary(0); // daysBetween == monthLen -> CANCELLED
  await api_spec_cui.markJudgmentPaidViaApi(config.adminUser);
  await api_spec_cui.verifyAnyJudgmentState(expected);
}).retry(2).tag('@api-judgment-lifecycle');

Scenario('API-21 paid one day past the issue-month boundary (SATISFIED, just outside)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await fullFlowToIssued(api_spec_cui);
  const expected = await api_spec_cui.amendJudgmentIssueDateBoundary(1); // daysBetween == monthLen+1 -> SATISFIED
  await api_spec_cui.markJudgmentPaidViaApi(config.adminUser);
  await api_spec_cui.verifyAnyJudgmentState(expected);
}).retry(2).tag('@api-judgment-lifecycle');

// Post-issue RPA/CJES delivery proof (hybrid): grant process COMPLETED (RPA+CJES tasks ran) + the RPA/CJES payloads
// mapped from the real issued case are correct. External SendGrid/CJES receipt stays out-of-band (CS unit tests).
Scenario('API-22 post-issue RPA/CJES: grant process completed + payloads correct', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await fullFlowToIssued(api_spec_cui);
  await api_spec_cui.verifyPostIssueDelivery();
  await api_spec_cui.verifyRpaDefaultJudgmentReported();
}).retry(2).tag('@api-judgment-lifecycle @api-rpa-cjes');

// RPA feed to Caseman (DTSCCI-7226): no default judgment (230) while the buffer holds it or after it is cancelled.
const requestDjHeldInBuffer = async (api_spec_cui) => {
  await api_spec_cui.createSpecifiedClaimWithUnrepresentedRespondent(config.applicantSolicitorUser, 'ONE_V_ONE');
  const caseId = await api_spec_cui.getCaseId();
  await api_spec_cui.amendRespondent1ResponseDeadline(config.systemupdate);
  await api_spec_cui.requestDefaultJudgmentSpecViaApi(config.applicantSolicitorUser);
  await api_spec_cui.verifyCaseState('JUDGMENT_REQUESTED');
  await api_spec_cui.waitForBusinessProcessFinished();
  await api_spec_cui.verifyBufferStateInitialFields();
  return caseId;
};

Scenario('API-23 DJ held in the buffer - RPA feed does not report the default judgment (DTSCCI-7226)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await requestDjHeldInBuffer(api_spec_cui);
  await api_spec_cui.verifyRpaDefaultJudgmentNotReported();
}).retry(2).tag('@ui-judgment-buffer @api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-24 case note added during the buffer - RPA feed does not report the default judgment (DTSCCI-7226)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await requestDjHeldInBuffer(api_spec_cui);
  await api_spec_cui.addCaseNote(config.adminUser);
  await api_spec_cui.verifyActiveJudgmentState('PENDING_ISSUE');
  await api_spec_cui.verifyRpaDefaultJudgmentNotReported();
}).retry(2).tag('@ui-judgment-buffer @api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-25 defendant responds during the buffer - judgment cancelled and not reported (DTSCCI-7226)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  const caseId = await requestDjHeldInBuffer(api_spec_cui);
  await api_spec_cui.performCitizenDefendantResponse(config.defendantCitizenUser2, caseId, 'SmallClaims', false, '');
  await api_spec_cui.verifyCaseState('AWAITING_APPLICANT_INTENTION');
  await api_spec_cui.verifyActiveJudgmentCancelled();
  await api_spec_cui.verifyRpaDefaultJudgmentNotReported();
}).retry(2).tag('@ui-judgment-buffer @api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-26 case stayed during the buffer - RPA feed does not report the default judgment (DTSCCI-7226)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await requestDjHeldInBuffer(api_spec_cui);
  await api_spec_cui.stayCase(config.hearingCenterAdminWithRegionId1);
  await api_spec_cui.verifyCaseState('CASE_STAYED');
  await api_spec_cui.verifyRpaDefaultJudgmentNotReported();
}).retry(2).tag('@ui-judgment-buffer @api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-27 claim discontinued during the buffer - RPA feed does not report the default judgment (DTSCCI-7226)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await requestDjHeldInBuffer(api_spec_cui);
  await api_spec_cui.discontinueClaim(config.applicantSolicitorUser, 'ONE_V_ONE_NO_P_NEEDED');
  await api_spec_cui.verifyCaseState('CASE_DISCONTINUED');
  await api_spec_cui.verifyRpaDefaultJudgmentNotReported();
}).retry(2).tag('@ui-judgment-buffer @api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-28 case dismissed during the buffer - RPA feed does not report the default judgment (DTSCCI-7226)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await requestDjHeldInBuffer(api_spec_cui);
  await api_spec_cui.dismissCase(config.hearingCenterAdminWithRegionId1);
  await api_spec_cui.verifyCaseState('CASE_DISMISSED');
  await api_spec_cui.verifyRpaDefaultJudgmentNotReported();
}).retry(2).tag('@ui-judgment-buffer @api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-29 case proceeds in Caseman during the buffer - RPA feed does not report the default judgment (DTSCCI-7226)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await requestDjHeldInBuffer(api_spec_cui);
  await api_spec_cui.caseProceedsInCaseman(config.adminUser);
  await api_spec_cui.verifyCaseState('PROCEEDS_IN_HERITAGE_SYSTEM');
  await api_spec_cui.verifyRpaDefaultJudgmentNotReported();
}).retry(2).tag('@ui-judgment-buffer @api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-30 buffer released by the scheduler - RPA feed reports one default judgment dated the issue date (DTSCCI-7226)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await requestDjHeldInBuffer(api_spec_cui);
  await api_spec_cui.verifyRpaDefaultJudgmentNotReported();
  await api_spec_cui.amendJoDJCreatedDate(144);
  await api_spec_cui.runScheduler('JudgementBuffer');
  await api_spec_cui.verifyJudgmentBufferIssued();
  await api_spec_cui.verifyRpaDefaultJudgmentReported();
}).retry(2).tag('@api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-31 non-divergent DJ (LR v LR) skips the buffer - RPA feed reports the default judgment straight away (DTSCCI-7226)', async ({api_spec, api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await api_spec.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, 'ONE_V_ONE');
  const caseId = await api_spec.getCaseId();
  await api_spec.amendRespondent1ResponseDeadline(config.systemupdate);
  await api_spec.defaultJudgmentSpec(config.applicantSolicitorUser, 'ONE_V_ONE', false);
  await api_spec_cui.verifyRpaEvent('230', true, {caseId});
}).retry(2).tag('@ui-judgment-buffer @api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-32 judgment by admission - RPA feed reports 240 once issued (DTSCCI-7226)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  const caseId = await api_spec_cui.createClaimWithUnrepresentedClaimant(config.applicantCitizenUser, 'SmallClaims', false, 'INDIVIDUAL');
  await api_spec_cui.performCitizenDefendantResponse(config.defendantCitizenUser2, caseId, 'SmallClaims', false, 'FA_SETDATE_INDIVIDUAL');
  await api_spec_cui.performCitizenClaimantResponse(config.applicantCitizenUser, caseId, undefined, false, 'FA_ACCEPT_CCJ');
  await api_spec_cui.verifyRpaEvent('240', true, {caseId});
}).retry(2).tag('@ui-judgment-buffer @api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-33 default judgment withheld only while PENDING_ISSUE (DTSCCI-7226)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await requestDjHeldInBuffer(api_spec_cui);
  await api_spec_cui.verifyRpaEvent('230', false, {activeJudgmentState: 'PENDING_ISSUE'});
  for (const activeJudgmentState of ['REQUESTED', 'ISSUED', 'MODIFIED', 'SATISFIED', 'SET_ASIDE', 'SET_ASIDE_ERROR', 'CANCELLED']) {
    await api_spec_cui.verifyRpaEvent('230', true, {activeJudgmentState});
  }
}).retry(2).tag('@ui-judgment-buffer @api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-34 default judgment granted before the buffer, with no judgment record - still reported (DTSCCI-7226)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await requestDjHeldInBuffer(api_spec_cui);
  await api_spec_cui.verifyRpaEvent('230', true, {withoutActiveJudgment: true});
}).retry(2).tag('@ui-judgment-buffer @api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-35 divergent DJ 1v2 against one defendant - case goes offline and the RPA feed reports the request (DTSCCI-7226)', async ({api_spec, api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await api_spec.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, 'ONE_V_TWO');
  const caseId = await api_spec.getCaseId();
  await api_spec.amendRespondent1ResponseDeadline(config.systemupdate);
  await api_spec.defaultJudgmentSpec(config.applicantSolicitorUser, 'ONE_V_TWO', true);
  await api_spec_cui.verifyRpaMiscEvent('Default Judgment requested and claim moved offline.', {caseId});
}).retry(2).tag('@ui-judgment-buffer @api-judgment-lifecycle @api-rpa-cjes');

Scenario('API-36 unspec interlocutory judgment - RPA feed still reports 252 (DTSCCI-7226)', async ({api, api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await api.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, 'ONE_V_ONE');
  await api.notifyClaim(config.applicantSolicitorUser, 'ONE_V_ONE');
  await api.notifyClaimDetails(config.applicantSolicitorUser);
  const caseId = await api.getCaseId();
  await api.amendRespondent1ResponseDeadline(config.systemupdate);
  await api.defaultJudgment(config.applicantSolicitorUser);
  await api_spec_cui.verifyRpaEvent('252', true, {caseId, unspec: true});
}).retry(2).tag('@ui-judgment-buffer @api-judgment-lifecycle @api-rpa-cjes');

// Judgment buffer release date (DTSCCI-3663 AC1, DTSCCI-7209): a judgment requested on any day is released by the
// scheduler run on the 3rd working day after it (weekends and England and Wales bank holidays excluded).
const londonToday = () => new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/London'}).format(new Date());

const addDays = (date, days) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const getBankHolidays = async () => {
  const response = await fetch('https://www.gov.uk/bank-holidays.json');
  const bankHolidays = await response.json();
  return new Set(bankHolidays['england-and-wales'].events.map(e => e.date));
};

const releaseDate = (requestDate, bankHolidays) => {
  let date = requestDate;
  let workingDays = 0;
  while (workingDays < 3) {
    date = addDays(date, 1);
    const day = new Date(`${date}T00:00:00Z`).getUTCDay();
    if (day !== 0 && day !== 6 && !bankHolidays.has(date)) {
      workingDays++;
    }
  }
  return date;
};

const lastRequestDateReleasedToday = (today, bankHolidays) => {
  let date = addDays(today, -1);
  while (releaseDate(date, bankHolidays) > today) {
    date = addDays(date, -1);
  }
  return date;
};

const lastWeekendBefore = (today) => {
  let date = addDays(today, -1);
  while (new Date(`${date}T00:00:00Z`).getUTCDay() !== 6) {
    date = addDays(date, -1);
  }
  return date;
};

// Requests are listed with the expected outcome of today's run. The last one must be released, so the scheduler
// is known to have run with every case indexed before the held ones are checked.
const runSchedulerForRequests = async (api_spec_cui, requests) => {
  const cases = [];
  for (const request of requests) {
    const caseId = await requestDjHeldInBuffer(api_spec_cui);
    await api_spec_cui.setJoDJCreatedDate(request.requestedAt);
    cases.push({caseId, ...request});
  }
  await api_spec_cui.runScheduler('JudgementBuffer');
  await api_spec_cui.verifyJudgmentBufferIssued();
  for (const c of cases) {
    console.log(`requested ${c.requestedAt}, today ${londonToday()}, expected released: ${c.released}`);
    await api_spec_cui.verifyJudgmentReleasedByScheduler(c.caseId, c.released);
    await api_spec_cui.verifyRpaEvent('230', c.released, {caseId: c.caseId});
  }
};

Scenario('API-38 scheduler releases a request made on the last day due today and holds one made at midnight after it (DTSCCI-7209)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  const bankHolidays = await getBankHolidays();
  const lastDay = lastRequestDateReleasedToday(londonToday(), bankHolidays);
  await runSchedulerForRequests(api_spec_cui, [
    {requestedAt: `${addDays(lastDay, 1)}T00:00:00`, released: false},
    {requestedAt: `${lastDay}T23:59:59`, released: true},
  ]);
}).retry(1).tag('@api-judgment-lifecycle');

Scenario('API-39 scheduler releases Friday and weekend requests on the 3rd working day after them, not before (DTSCCI-7209)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  const bankHolidays = await getBankHolidays();
  const today = londonToday();
  const saturday = lastWeekendBefore(today);
  const requests = [`${addDays(saturday, -1)}T00:00:00`, `${saturday}T12:00:00`, `${addDays(saturday, 1)}T23:59:59`]
    .map(requestedAt => ({requestedAt, released: releaseDate(requestedAt.slice(0, 10), bankHolidays) <= today}));
  const control = {requestedAt: `${addDays(saturday, -7)}T12:00:00`, released: true};
  await runSchedulerForRequests(api_spec_cui, [...requests, control]);
}).retry(1).tag('@api-judgment-lifecycle');

// Skipped until DTSCCI-7241 is fixed.
Scenario.skip('API-37 judgment cancelled during the buffer - DJ request data cleared from the case (DTSCCI-7241)', async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  const caseId = await requestDjHeldInBuffer(api_spec_cui);
  await api_spec_cui.performCitizenDefendantResponse(config.defendantCitizenUser2, caseId, 'SmallClaims', false, '');
  await api_spec_cui.verifyActiveJudgmentCancelled();
  await api_spec_cui.verifyDjRequestDataCleared();
}).tag('@api-judgment-lifecycle');

AfterSuite(async ({api_spec_cui}) => {
  if (!judgmentBufferEnabled) return;
  await api_spec_cui.cleanUp();
});
