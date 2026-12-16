import { test } from '../../../playwright-fixtures/index';
import ClaimTrack from '../../../constants/cases/claim-track';
import ClaimType from '../../../constants/cases/claim-type';

test.describe(
  '1v1 LR v LIP spec Part 36 UI journeys',
  { tag: ['@ui-part36', '@civil-ccd-pr'] },
  async () => {
    test('1v1 LR v LiP - claimant LR uploads Part 36 document in UI and the defendant LiP can see it', async ({
      ClaimantSolicitorSpecApiSteps,
      DefendantCitizenApiSteps,
      CaseRoleAssignmentApiSteps,
      JudgeApiSteps,
      HearingCenterAdminApiSteps,
      ClaimantSolicitorSpecSteps,
    }) => {
      await ClaimantSolicitorSpecApiSteps.CreateClaim({
        claimTrack: ClaimTrack.FAST_CLAIM,
        claimType: ClaimType.ONE_VS_ONE_LIP,
      });
      await ClaimantSolicitorSpecApiSteps.MakePaymentForClaimIssue();
      await CaseRoleAssignmentApiSteps.AssignCaseRoleToDC();
      await DefendantCitizenApiSteps.RespondFastFullDefence();
      await ClaimantSolicitorSpecApiSteps.RespondFastRejectFullDefence();
      await JudgeApiSteps.SdoFast();
      await ClaimantSolicitorSpecSteps.Login();
      await ClaimantSolicitorSpecSteps.EvidenceUploadPart36Fast();
      await ClaimantSolicitorSpecApiSteps.VerifyPart36DocumentUploaded();
      await DefendantCitizenApiSteps.VerifyPart36DocumentVisible();
      await HearingCenterAdminApiSteps.ScheduleHearingFastTrialWA();
      await ClaimantSolicitorSpecApiSteps.MakePaymentForHearingFee();
      await DefendantCitizenApiSteps.TrailReadiness();
      await JudgeApiSteps.GenerateDirectionsOrderFreeForm();
    });
  },
);
