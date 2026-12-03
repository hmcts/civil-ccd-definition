import { test } from '../../../playwright-fixtures';
import ClaimTrack from '../../../constants/cases/claim-track';

test.describe(
  '1v1 unspec settle claim confirm paid in full after notify claim details',
  { tag: ['@civil-ccd-pr', '@ui-settle-claim'] },
  () => {
    test('1v1 unspec - settle claim - confirm paid in full - after notify claim details', async ({
      ClaimantSolicitorApiSteps,
      CaseRoleAssignmentApiSteps,
      ClaimantSolicitorSteps,
    }) => {
      await ClaimantSolicitorApiSteps.CreateClaim({ claimTrack: ClaimTrack.FAST_CLAIM });
      await ClaimantSolicitorApiSteps.MakePaymentForClaimIssue();
      await ClaimantSolicitorApiSteps.NotifyClaim();
      await CaseRoleAssignmentApiSteps.AssignCaseRoleToDS1();
      await ClaimantSolicitorApiSteps.NotifyClaimDetails();
      await ClaimantSolicitorSteps.Login();
      await ClaimantSolicitorSteps.SettleClaimMarkPaidInFull();
    });
  },
);
