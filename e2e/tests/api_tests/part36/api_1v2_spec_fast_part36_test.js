const config = require('../../../config.js');

const judgeUser = config.judgeUserWithRegionId1;

Feature('1v2 spec fast track Part 36 api journeys').tag('@api-part36');

Scenario('1v2SS spec full defence - judge draws fast track WITHOUT sum of damages - claimant uploads Part 36 document', async ({api_spec}) => {
  const mpScenario = 'ONE_V_TWO';
  await api_spec.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, 'ONE_V_TWO_SAME_SOL');
  await api_spec.defendantResponse(config.defendantSolicitorUser, 'FULL_DEFENCE', mpScenario);
  await api_spec.claimantResponse(config.applicantSolicitorUser, 'FULL_DEFENCE', mpScenario, 'JUDICIAL_REFERRAL');
  await api_spec.createSDO(judgeUser, 'CREATE_FAST_NO_SUM');
  await api_spec.evidenceUploadApplicant(config.applicantSolicitorUser, mpScenario, true);
  await api_spec.verifyPart36DocumentUploaded(config.applicantSolicitorUser);
});

Scenario('1v2DS spec full defence - judge draws fast track WITHOUT sum of damages - caseworker uploads Part 36 document', async ({api_spec}) => {
  await api_spec.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, 'ONE_V_TWO');
  await api_spec.defendantResponse(config.defendantSolicitorUser, 'FULL_DEFENCE1', 'ONE_V_ONE_DIF_SOL', 'AWAITING_RESPONDENT_ACKNOWLEDGEMENT');
  await api_spec.defendantResponse(config.secondDefendantSolicitorUser, 'FULL_DEFENCE2', 'ONE_V_ONE_DIF_SOL', 'AWAITING_APPLICANT_INTENTION');
  // 1v2 different solicitors: the claimant response uses the single-response data (as the 1v2DS mediation journey does)
  await api_spec.claimantResponse(config.applicantSolicitorUser, 'FULL_DEFENCE', 'ONE_V_ONE', 'JUDICIAL_REFERRAL');
  await api_spec.createSDO(judgeUser, 'CREATE_FAST_NO_SUM');
  await api_spec.uploadPart36DocumentAsCaseworker(config.adminUser);
  await api_spec.verifyPart36DocumentUploadedByCaseworker(config.adminUser);
});

AfterSuite(async ({api_spec}) => {
  await api_spec.cleanUp();
});
