import { test } from '../../../playwright-fixtures/index';
import ClaimTrack from '../../../constants/cases/claim-track';
import ClaimType from '../../../constants/cases/claim-type';

test.describe(
  '1v2 unspec fast track Part 36 UI journeys',
  { tag: ['@ui-part36', '@civil-ccd-pr'] },
  async () => {
    test('1v2SS full defence unspecified - judge draws fast track - claimant uploads Part 36 document in UI', async ({
      ClaimantSolicitorApiSteps,
      CaseRoleAssignmentApiSteps,
      DefendantSolicitor1ApiSteps,
      JudgeApiSteps,
      HearingCenterAdminApiSteps,
      ClaimantSolicitorSteps,
    }) => {
      await ClaimantSolicitorApiSteps.CreateClaim({
        claimType: ClaimType.ONE_VS_TWO_SAME_SOL,
        claimTrack: ClaimTrack.FAST_CLAIM,
      });
      await ClaimantSolicitorApiSteps.MakePaymentForClaimIssue();
      await ClaimantSolicitorApiSteps.AmendClaimDocuments();
      await ClaimantSolicitorApiSteps.NotifyClaim();
      await CaseRoleAssignmentApiSteps.AssignCaseRoleToDS1();
      await ClaimantSolicitorApiSteps.NotifyClaimDetails();
      await DefendantSolicitor1ApiSteps.DefendantResponse({
        claimTrack: ClaimTrack.FAST_CLAIM,
        claimType: ClaimType.ONE_VS_TWO_SAME_SOL,
      });
      await ClaimantSolicitorApiSteps.RespondFastProceed1v2SS();
      await JudgeApiSteps.SdoFast();
      await ClaimantSolicitorSteps.Login();
      await ClaimantSolicitorSteps.EvidenceUploadPart36Fast();
      await ClaimantSolicitorApiSteps.VerifyPart36DocumentUploaded();
      await JudgeApiSteps.VerifyPart36DocumentViewable('LR');
      await HearingCenterAdminApiSteps.VerifyPart36DocumentViewable('LR');
    });

    test('1v2DS full defence unspecified - judge draws fast track - caseworker uploads Part 36 document in UI', async ({
      ClaimantSolicitorApiSteps,
      CaseRoleAssignmentApiSteps,
      DefendantSolicitor1ApiSteps,
      DefendantSolicitor2ApiSteps,
      CaseworkerApiSteps,
      JudgeApiSteps,
      HearingCenterAdminApiSteps,
      CaseworkerSteps,
    }) => {
      await ClaimantSolicitorApiSteps.CreateClaim({
        claimType: ClaimType.ONE_VS_TWO_DIFF_SOL,
        claimTrack: ClaimTrack.FAST_CLAIM,
      });
      await ClaimantSolicitorApiSteps.MakePaymentForClaimIssue();
      await ClaimantSolicitorApiSteps.AmendClaimDocuments();
      await ClaimantSolicitorApiSteps.NotifyClaim();
      await CaseRoleAssignmentApiSteps.AssignCaseRoleToDS1();
      await CaseRoleAssignmentApiSteps.AssignCaseRoleToDS2();
      await ClaimantSolicitorApiSteps.NotifyClaimDetails();
      await DefendantSolicitor1ApiSteps.DefendantResponse({ claimTrack: ClaimTrack.FAST_CLAIM });
      await DefendantSolicitor2ApiSteps.DefendantResponse({ claimTrack: ClaimTrack.FAST_CLAIM });
      await ClaimantSolicitorApiSteps.RespondFastProceed1v2DS();
      await JudgeApiSteps.SdoFast();
      await CaseworkerSteps.Login();
      await CaseworkerSteps.ManageDocumentsPart36();
      await CaseworkerApiSteps.VerifyPart36DocumentUploaded();
      await JudgeApiSteps.VerifyPart36DocumentViewable('CASEWORKER');
      await HearingCenterAdminApiSteps.VerifyPart36DocumentViewable('CASEWORKER');
    });
  },
);
