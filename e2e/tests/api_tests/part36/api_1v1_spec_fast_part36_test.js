const config = require('../../../config.js');

const mpScenario = 'ONE_V_ONE';
const judgeUser = config.judgeUserWithRegionId1;

Feature('1v1 spec fast track Part 36 api journeys').tag('@api-part36 @civil-service-pr');

Scenario('1v1 spec full defence - judge draws fast track WITHOUT sum of damages - claimant uploads Part 36 document', async ({api_spec}) => {
  await api_spec.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, mpScenario);
  await api_spec.defendantResponse(config.defendantSolicitorUser, 'FULL_DEFENCE', mpScenario);
  await api_spec.claimantResponse(config.applicantSolicitorUser, 'FULL_DEFENCE', mpScenario, 'JUDICIAL_REFERRAL');
  await api_spec.createSDO(judgeUser, 'CREATE_FAST_NO_SUM');
  await api_spec.evidenceUploadApplicant(config.applicantSolicitorUser, mpScenario, true);
  await api_spec.verifyPart36DocumentUploaded(config.applicantSolicitorUser);
});

AfterSuite(async ({api_spec}) => {
  await api_spec.cleanUp();
});
