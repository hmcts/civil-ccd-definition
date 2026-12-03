const config = require('../../../config.js');
const solicitorUser = config.applicantSolicitorUser;

Feature('1v1 unspec LR v LiP cancel unissued claim api journey').tag('@civil-service-pr @api-cancel-unissued-claim');

Scenario('1v1 LR v LiP cancel unissued claim unspec', async ({api}) => {
  await api.createClaimWithRespondentLitigantInPerson(solicitorUser, 'ONE_V_ONE', true, false);
  await api.cancelUnissuedClaim(solicitorUser);
});

AfterSuite(async  ({api}) => {
  await api.cleanUp();
});
