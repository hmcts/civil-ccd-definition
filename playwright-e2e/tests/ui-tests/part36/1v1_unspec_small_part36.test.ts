import { test } from '../../../playwright-fixtures/index';
import ClaimTrack from '../../../constants/cases/claim-track';

test.describe(
  '1v1 unspec small track Part 36 UI journeys',
  { tag: ['@ui-part36', '@civil-ccd-pr'] },
  async () => {
    test('1v1 full defence unspecified - judge draws small claims WITH sum of damages - claimant uploads Part 36 document in UI', async ({
      ClaimantSolicitorApiSteps,
      CaseRoleAssignmentApiSteps,
      DefendantSolicitor1ApiSteps,
      JudgeApiSteps,
      ClaimantSolicitorSteps,
    }) => {
      await ClaimantSolicitorApiSteps.CreateClaim();
      await ClaimantSolicitorApiSteps.MakePaymentForClaimIssue();
      await ClaimantSolicitorApiSteps.AmendClaimDocuments();
      await ClaimantSolicitorApiSteps.NotifyClaim();
      await CaseRoleAssignmentApiSteps.AssignCaseRoleToDS1();
      await ClaimantSolicitorApiSteps.NotifyClaimDetails();
      await DefendantSolicitor1ApiSteps.DefendantResponse({ claimTrack: ClaimTrack.SMALL_CLAIM });
      await ClaimantSolicitorApiSteps.RespondSmallProceed();
      await JudgeApiSteps.SdoSmallSum();
      await ClaimantSolicitorSteps.Login();
      await ClaimantSolicitorSteps.EvidenceUploadPart36Small();
      await ClaimantSolicitorApiSteps.VerifyPart36DocumentUploaded();
    });
  },
);
