import { test } from '../../../playwright-fixtures/index';
import ClaimTrack from '../../../constants/cases/claim-track';

test.describe(
  '1v1 unspec small track Part 36 api journeys',
  { tag: ['@api-part36', '@civil-service-pr'] },
  async () => {
    test('1v1 full defence unspecified - judge draws small claims WITH sum of damages - claimant uploads Part 36 document', async ({
      ClaimantSolicitorApiSteps,
      CaseRoleAssignmentApiSteps,
      DefendantSolicitor1ApiSteps,
      JudgeApiSteps,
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
      await ClaimantSolicitorApiSteps.EvidenceUploadPart36Small();
      await ClaimantSolicitorApiSteps.VerifyPart36DocumentUploaded();
    });
  },
);
