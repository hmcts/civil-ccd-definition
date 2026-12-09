const config = require('../../../config.js');
const {unAssignAllUsers} = require('../../../api/caseRoleAssignmentHelper');

const mpScenario = 'ONE_V_ONE';

// For today's date
const today = new Date().toISOString().split('T')[0];

//For next weeks date
const date1 = new Date();
date1.setDate(date1.getDate() + 7);
const nextWeekDate = date1.toISOString().split('T')[0];

const breathingSpaceDetailsMentalHealth = [
  'Mental Health Crises Moratorium',
  today,
  'refMental1234'
];

const liftBreathingSpaceDetails = [
  nextWeekDate,
  'test reason'
];

let caseId;

// OCCC-862: breathing space is spec-only, so these unspec scenarios are skipped (unspec claims can no longer enter breathing space).
Feature('Enter into BS Mental Health and then Exit  - 1v1 - UnSpec').tag('@civil-ccd-pr @ui-breathing-space');

Scenario.skip('01 1v1 UnSpec with state as Awaiting Defendant Response', async ({api}) => {
  caseId = await api.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, mpScenario);
  await api.notifyClaim(config.applicantSolicitorUser);
  await api.notifyClaimDetails(config.applicantSolicitorUser);
}).retry(2);

Scenario.skip('02 Applicant solicitor enter into BS Mental Health', async ({I}) => {
  await I.login(config.applicantSolicitorUser);
  await I.enterIntoBS(breathingSpaceDetailsMentalHealth, caseId);
});

Scenario.skip('03 Lift BS Mental Health', async ({I}) => {
  const futureExit = true;
  await I.login(config.applicantSolicitorUser);
  await I.liftBS(liftBreathingSpaceDetails, caseId, futureExit);
});

AfterSuite(async () => {
  await unAssignAllUsers();
});
