const config = require('../../../config.js');
const {unAssignAllUsers} = require('../../../api/caseRoleAssignmentHelper');
let caseId;

Feature('Cancel unissued claim - 1v1 LR v LiP - unspec').tag('@civil-ccd-pr @ui-cancel-unissued-claim');

Scenario('01 Create a 1v1 LR v LiP unspec claim and do not make a payment', async ({api}) => {
  caseId = await api.createClaimWithRespondentLitigantInPerson(config.applicantSolicitorUser, 'ONE_V_ONE', true, false);
}).retry(2);

Scenario('02 Cancel the unissued claim', async ({LRspec}) => {
  await LRspec.login(config.applicantSolicitorUser);
  await LRspec.requestForCancelUnissuedClaimForUI(caseId);
}).retry(2);

AfterSuite(async ({api}) => {
  await api.cleanUp();
  await unAssignAllUsers();
});
