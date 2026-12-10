const config = require('../../../config.js');

const mpScenario = 'ONE_V_ONE';
const judgeUser = config.judgeUserWithRegionId1;
const claimAmountJudge = '11000';

Feature('1v1 unspec small track Part 36 UI journeys').tag('@ui-part36  @civil-ccd-pr');

Scenario('1v1 full defence unspecified - judge draws small claims WITH sum of damages - claimant uploads Part 36 document in UI', async ({I, api}) => {
  await api.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, mpScenario, claimAmountJudge);
  await api.amendClaimDocuments(config.applicantSolicitorUser);
  await api.notifyClaim(config.applicantSolicitorUser);
  await api.notifyClaimDetails(config.applicantSolicitorUser);
  await api.defendantResponse(config.defendantSolicitorUser, mpScenario, null, 'FAST_CLAIM');
  await api.claimantResponse(config.applicantSolicitorUser, mpScenario, 'AWAITING_APPLICANT_INTENTION', 'FOR_SDO', 'FAST_CLAIM');
  await api.createSDO(judgeUser, 'CREATE_SMALL');
  const caseId = await api.getCaseId();
  await I.login(config.applicantSolicitorUser);
  await I.uploadPart36DocumentAsLR(caseId, 'small');
  await api.verifyPart36DocumentUploaded(config.applicantSolicitorUser);
});

AfterSuite(async ({api}) => {
  await api.cleanUp();
});
