const config = require('../../../config.js');
const {addUserCaseMapping, unAssignAllUsers} = require('../../../api/caseRoleAssignmentHelper');
const mpScenario = 'ONE_V_ONE';
let caseNumber;

Feature('Settle this Claim - after notify claim - 1v1 - unspec').tag('@ui-settle-claim @civil-ccd-pr');

Scenario('01 Prepare 1v1 unspec claim up to notify claim', async ({api, LRspec}) => {
  caseNumber = await api.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, mpScenario);
  await api.notifyClaim(config.applicantSolicitorUser);
  await LRspec.setCaseId(caseNumber);
  addUserCaseMapping(caseNumber, config.applicantSolicitorUser);
}).retry(2);

Scenario('02 Confirm settle this claim', async ({LRspec}) => {
  await LRspec.login(config.applicantSolicitorUser);
  await LRspec.requestForSettleUnspecClaimForUI();
}).retry(2);

AfterSuite(async ({api}) => {
  await api.cleanUp();
  await unAssignAllUsers();
});
