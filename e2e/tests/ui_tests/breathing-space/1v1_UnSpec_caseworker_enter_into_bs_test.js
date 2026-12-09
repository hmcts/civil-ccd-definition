const config = require('../../../config.js');
const {unAssignAllUsers} = require('../../../api/caseRoleAssignmentHelper');

const mpScenario = 'ONE_V_ONE';

//For last weeks date
const date = new Date();
date.setDate(date.getDate() - 7);
const lastWeekDate = date.toISOString().split('T')[0];

//For next weeks date
const date1 = new Date();
date1.setDate(date1.getDate() + 7);
const nextWeekDate = date1.toISOString().split('T')[0];

const breathingSpaceDetailsStandard = [
  'Standard Breathing Space',
  lastWeekDate,
  'refStandard1234'
];

const liftBreathingSpaceDetails = [
  nextWeekDate,
  'test reason'
];

let caseId;

// OCCC-862: breathing space is spec-only, so these unspec scenarios are skipped (unspec claims can no longer enter breathing space).
Feature('Case Worker enter into BS Standard and then Exit  - 1v1 - UnSpec').tag('@ui-breathing-space');

Scenario.skip('01 1v1 UnSpec with state as Awaiting Claimant Intention', async ({api}) => {
  caseId = await api.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, mpScenario);
  await api.notifyClaim(config.applicantSolicitorUser);
  await api.notifyClaimDetails(config.applicantSolicitorUser);
  await api.defendantResponse(config.defendantSolicitorUser, mpScenario);
}).retry(2);

Scenario.skip('02 Case Worker enter into BS Standard', async ({I}) => {
  await I.login(config.ctscAdminUser);
  await I.enterIntoBS(breathingSpaceDetailsStandard, caseId);
});

Scenario.skip('03 Lift BS Standard', async ({I}) => {
  const futureExit = true;
  await I.login(config.ctscAdminUser);
  await I.liftBS(liftBreathingSpaceDetails, caseId, futureExit);
});

AfterSuite(async () => {
  await unAssignAllUsers();
});
