const config = require('../../../config.js');
const solicitorUser = config.applicantSolicitorUser;

Feature('1v1 unspec cancel unissued claim api journey').tag('@civil-service-pr @api-cancel-unissued-claim');

Scenario('1v1 cancel unissued claim unspec', async ({api}) => {
  await api.createClaimWithoutPayment(solicitorUser, 'ONE_V_ONE');
  await api.cancelUnissuedClaim(solicitorUser);
});

AfterSuite(async  ({api}) => {
  await api.cleanUp();
});
