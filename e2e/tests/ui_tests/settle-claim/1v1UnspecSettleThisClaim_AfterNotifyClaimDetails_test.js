const config = require('../../../config.js');
const {addUserCaseMapping, unAssignAllUsers} = require('../../../api/caseRoleAssignmentHelper');
const mpScenario = 'ONE_V_ONE';
let caseNumber;

Feature('Settle this Claim - Confirm marking as paid in full - after notify claim details - 1v1 - unspec').tag('@ui-settle-claim @civil-ccd-pr');

Scenario('01 Prepare 1v1 unspec claim up to notify claim details', async ({api, LRspec}) => {
  caseNumber = await api.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, mpScenario);
  await api.notifyClaim(config.applicantSolicitorUser);
  await api.notifyClaimDetails(config.applicantSolicitorUser);
  await LRspec.setCaseId(caseNumber);
  addUserCaseMapping(caseNumber, config.applicantSolicitorUser);
}).retry(2);

Scenario('02 Confirm marking as paid in full', async ({LRspec}) => {
  await LRspec.login(config.applicantSolicitorUser);
  await LRspec.requestForSettleThisClaimForUI();
}).retry(2);

AfterSuite(async ({api}) => {
  await api.cleanUp();
  await unAssignAllUsers();
});
