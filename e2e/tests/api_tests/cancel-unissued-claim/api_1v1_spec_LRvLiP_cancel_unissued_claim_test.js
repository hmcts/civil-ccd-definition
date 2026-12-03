const config = require('../../../config.js');
const solicitorUser = config.applicantSolicitorUser;

Feature('1v1 spec LR v LiP cancel unissued claim api journey').tag('@civil-service-pr @api-cancel-unissued-claim');

Scenario('1v1 LR v LiP cancel unissued claim spec', async ({api_spec_cui}) => {
  await api_spec_cui.createSpecifiedClaimWithUnrepresentedRespondent(solicitorUser, 'ONE_V_ONE', 'SmallClaims', false, false, false);
  await api_spec_cui.cancelUnissuedClaim(solicitorUser);
});

AfterSuite(async  ({api_spec_cui}) => {
  await api_spec_cui.cleanUp();
});
