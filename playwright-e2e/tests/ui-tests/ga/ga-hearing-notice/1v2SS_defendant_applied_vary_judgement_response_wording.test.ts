import { test } from '../../../../playwright-fixtures';
import ClaimTrack from '../../../../constants/cases/claim-track';
import ClaimType from '../../../../constants/cases/claim-type';
import RespondentAgreed from '../../../../constants/ccd-events/ccd-events/initiate-general-application/respondent-agreed';

const defaultConsentPrompt =
  'The applicant has confirmed that you have agreed to the order that the applicant has requested the court to make. Is this correct?';

test.describe(
  '1v2 same solicitor defendant-applied Vary Payment Terms response wording',
  { tag: ['@civil-service-pr', '@ui-ga-hearing-notice', '@ui-ga-response-wording'] },
  () => {
    test('shows claimant response wording when defendants applied', async ({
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
        RespondentAgreed.YES,
      );
      await DefendantSolicitor1GaApiSteps.MakePaymentForClaimIssued();

      await ClaimantSolicitorGaSteps.Login();
      await ClaimantSolicitorGaSteps.RespondToApplication(defaultConsentPrompt, true);
    });
  },
);
