const config = require('../../../config.js');
const {unAssignAllUsers} = require('../../../api/caseRoleAssignmentHelper');
let caseId;

Feature('Cancel unissued claim - 1v1 - unspec').tag('@civil-ccd-pr @ui-cancel-unissued-claim');

Scenario('01 Create a 1v1 unspec claim and do not make a payment', async ({api}) => {
  caseId = await api.createClaimWithoutPayment(config.applicantSolicitorUser, 'ONE_V_ONE');
}).retry(2);

Scenario('02 Cancel the unissued claim', async ({LRspec}) => {
  await LRspec.login(config.applicantSolicitorUser);
  await LRspec.requestForCancelUnissuedClaimForUI(caseId);
}).retry(2);

AfterSuite(async ({api}) => {
  await api.cleanUp();
  await unAssignAllUsers();
});
