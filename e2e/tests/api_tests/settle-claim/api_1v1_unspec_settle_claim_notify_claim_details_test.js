const config = require('../../../config.js');
const mpScenario = 'ONE_V_ONE';

Feature('1v1 unspec settle claim after notify claim details api journey').tag('@civil-service-pr @api-settle-claim');

Scenario('1v1 unspec settle claim after notify claim details', async ({api}) => {
  await api.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, mpScenario);
  await api.addCaseNote(config.adminUser);
  await api.amendClaimDocuments(config.applicantSolicitorUser);
  await api.notifyClaim(config.applicantSolicitorUser);
  await api.notifyClaimDetails(config.applicantSolicitorUser);
  await api.settleClaimMarkPaidFull(config.applicantSolicitorUser);
});

AfterSuite(async  ({api}) => {
  await api.cleanUp();
});
