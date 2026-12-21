const config = require('../../../config.js');

const judgeUser = config.judgeUserWithRegionId1;
const claimAmountJudge = '11000';

Feature('1v2 unspec fast track Part 36 api journeys').tag('@api-part36');

Scenario('1v2SS full defence unspecified - judge draws fast track - claimant uploads Part 36 document', async ({api}) => {
  const mpScenario = 'ONE_V_TWO_ONE_LEGAL_REP';
  await api.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, mpScenario, claimAmountJudge);
  await api.amendClaimDocuments(config.applicantSolicitorUser);
  await api.notifyClaim(config.applicantSolicitorUser);
  await api.notifyClaimDetails(config.applicantSolicitorUser);
  await api.defendantResponse(config.defendantSolicitorUser, mpScenario, null, 'FAST_CLAIM');
  await api.claimantResponse(config.applicantSolicitorUser, mpScenario, 'AWAITING_APPLICANT_INTENTION', 'FOR_SDO', 'FAST_CLAIM');
  await api.createSDO(judgeUser, 'CREATE_FAST');
  await api.evidenceUploadApplicant(config.applicantSolicitorUser, mpScenario, null, true);
  await api.verifyPart36DocumentUploaded(config.applicantSolicitorUser);
  await api.verifyPart36DocumentViewableBy(judgeUser, 'LR');
  await api.verifyPart36DocumentViewableBy(config.hearingCenterAdminWithRegionId1, 'LR');
});

Scenario('1v2DS full defence unspecified - judge draws fast track - caseworker uploads Part 36 document', async ({api}) => {
  const mpScenario = 'ONE_V_TWO_TWO_LEGAL_REP';
  await api.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, mpScenario, claimAmountJudge);
  await api.notifyClaim(config.applicantSolicitorUser, mpScenario);
  await api.notifyClaimDetails(config.applicantSolicitorUser);
  await api.defendantResponse(config.defendantSolicitorUser, mpScenario, 'solicitorOne');
  await api.defendantResponse(config.secondDefendantSolicitorUser, mpScenario, 'solicitorTwo');
  await api.claimantResponse(config.applicantSolicitorUser, mpScenario, 'AWAITING_APPLICANT_INTENTION', 'FOR_SDO');
  await api.createSDO(judgeUser, 'CREATE_FAST');
  await api.uploadPart36DocumentAsCaseworker(config.adminUser);
  await api.verifyPart36DocumentUploadedByCaseworker(config.adminUser);
  await api.verifyPart36DocumentViewableBy(judgeUser, 'CASEWORKER');
  await api.verifyPart36DocumentViewableBy(config.hearingCenterAdminWithRegionId1, 'CASEWORKER');
});

AfterSuite(async ({api}) => {
  await api.cleanUp();
});
