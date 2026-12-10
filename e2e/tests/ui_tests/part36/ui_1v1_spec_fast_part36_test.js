const config = require('../../../config.js');

const mpScenario = 'ONE_V_ONE';
const judgeUser = config.judgeUserWithRegionId1;

Feature('1v1 spec fast track Part 36 UI journeys').tag('@ui-part36');

Scenario('1v1 spec full defence - judge draws fast track WITHOUT sum of damages - claimant uploads Part 36 document in UI', async ({I, api_spec}) => {
  await api_spec.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, mpScenario);
  await api_spec.defendantResponse(config.defendantSolicitorUser, 'FULL_DEFENCE', mpScenario);
  await api_spec.claimantResponse(config.applicantSolicitorUser, 'FULL_DEFENCE', mpScenario, 'JUDICIAL_REFERRAL');
  await api_spec.createSDO(judgeUser, 'CREATE_FAST_NO_SUM');
  const caseId = await api_spec.getCaseId();
  await I.login(config.applicantSolicitorUser);
  await I.uploadPart36DocumentAsLR(caseId, 'fast');
  await api_spec.verifyPart36DocumentUploaded(config.applicantSolicitorUser);
});

AfterSuite(async ({api_spec}) => {
  await api_spec.cleanUp();
});
