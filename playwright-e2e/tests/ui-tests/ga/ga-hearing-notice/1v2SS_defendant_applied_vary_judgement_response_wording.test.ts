import { test } from '../../../../playwright-fixtures';
import ClaimTrack from '../../../../constants/cases/claim-track';
import ClaimType from '../../../../constants/cases/claim-type';
import RespondentAgreed from '../../../../constants/ccd-events/ccd-events/initiate-general-application/respondent-agreed';

test.describe(
  '1v2 same solicitor defendant-applied Vary Payment Terms response',
  { tag: ['@civil-service-pr', '@ui-ga-hearing-notice', '@ui-ga-response-wording'] },
  () => {
    test('does not show two-defendant response wording when defendants applied', async ({
      ClaimantSolicitorApiSteps,
      CaseRoleAssignmentApiSteps,
      DefendantSolicitor1ApiSteps,
      DefendantSolicitor1GaApiSteps,
      ClaimantSolicitorGaSteps,
    }) => {
      await ClaimantSolicitorApiSteps.CreateClaim({
        claimType: ClaimType.ONE_VS_TWO_SAME_SOL,
        claimTrack: ClaimTrack.FAST_CLAIM,
      });
      await ClaimantSolicitorApiSteps.MakePaymentForClaimIssue();
      await ClaimantSolicitorApiSteps.NotifyClaim();
      await CaseRoleAssignmentApiSteps.AssignCaseRoleToDS1();
      await ClaimantSolicitorApiSteps.NotifyClaimDetails();
      await DefendantSolicitor1ApiSteps.DefendantResponse({
        claimTrack: ClaimTrack.FAST_CLAIM,
        claimType: ClaimType.ONE_VS_TWO_SAME_SOL,
      });
      await ClaimantSolicitorApiSteps.RespondFastProceed1v2SS();

      await DefendantSolicitor1ApiSteps.InitiateGeneralApplicationVaryJudgementWithNotice(
        RespondentAgreed.NO,
      );
      await DefendantSolicitor1GaApiSteps.MakePaymentForClaimIssued();

      await ClaimantSolicitorGaSteps.Login();
      await ClaimantSolicitorGaSteps.RespondToApplication(undefined, true, false, false);
    });
  },
);
