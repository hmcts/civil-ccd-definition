const config = require('../../../config.js');

const mpScenario = 'ONE_V_ONE';
const judgeUser = config.judgeUserWithRegionId1;
const claimAmountJudge = '11000';

Feature('1v1 unspec fast track Part 36 UI journeys').tag('@ui-part36');

async function prepareFastTrackCase(api, sdoType) {
  await api.createClaimWithRepresentedRespondent(config.applicantSolicitorUser, mpScenario, claimAmountJudge);
  await api.amendClaimDocuments(config.applicantSolicitorUser);
  await api.notifyClaim(config.applicantSolicitorUser);
  await api.notifyClaimDetails(config.applicantSolicitorUser);
  await api.defendantResponse(config.defendantSolicitorUser, mpScenario, null, 'FAST_CLAIM');
  await api.claimantResponse(config.applicantSolicitorUser, mpScenario, 'AWAITING_APPLICANT_INTENTION', 'FOR_SDO', 'FAST_CLAIM');
  await api.createSDO(judgeUser, sdoType);
  return api.getCaseId();
}

Scenario('1v1 full defence unspecified - judge draws fast track WITH sum of damages - claimant uploads Part 36 document in UI', async ({I, api}) => {
  const caseId = await prepareFastTrackCase(api, 'CREATE_FAST');
  await I.login(config.applicantSolicitorUser);
  await I.uploadPart36DocumentAsLR(caseId, 'fast');
  await api.verifyPart36DocumentUploaded(config.applicantSolicitorUser);
  await api.evidenceUploadRespondent(config.defendantSolicitorUser, mpScenario);
  await api.scheduleHearing(config.hearingCenterAdminWithRegionId1, 'FAST_TRACK_TRIAL');
  await api.amendHearingDueDate(config.systemupdate);
  await api.hearingFeePaid(config.hearingCenterAdminWithRegionId1);
  if (['demo'].includes(config.runningEnv)) {
    await api.triggerBundle(config.systemupdate);
  }
  await api.createFinalOrder(config.judgeUserWithRegionId1, 'ASSISTED_ORDER');
});

Scenario('1v1 full defence unspecified - judge draws fast track WITHOUT sum of damages - claimant uploads Part 36 document in UI', async ({I, api}) => {
  const caseId = await prepareFastTrackCase(api, 'CREATE_FAST_NO_SUM');
  await I.login(config.applicantSolicitorUser);
  await I.uploadPart36DocumentAsLR(caseId, 'fast');
  await api.verifyPart36DocumentUploaded(config.applicantSolicitorUser);
  await api.evidenceUploadRespondent(config.defendantSolicitorUser, mpScenario);
  await api.scheduleHearing(config.hearingCenterAdminWithRegionId1, 'FAST_TRACK_TRIAL');
  await api.amendHearingDueDate(config.systemupdate);
  await api.hearingFeeUnpaid(config.hearingCenterAdminWithRegionId1);
});

AfterSuite(async ({api}) => {
  await api.cleanUp();
});
