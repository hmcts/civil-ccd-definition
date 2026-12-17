import { test } from '../../../playwright-fixtures';
import ClaimTrack from '../../../constants/cases/claim-track';

test.describe(
  '1v1 unspec settle claim after notify claim',
  { tag: ['@civil-ccd-pr', '@ui-settle-claim'] },
  () => {
    test('1v1 unspec - settle claim - after notify claim', async ({
      ClaimantSolicitorApiSteps,
      ClaimantSolicitorSteps,
    }) => {
      await ClaimantSolicitorApiSteps.CreateClaim({ claimTrack: ClaimTrack.FAST_CLAIM });
      await ClaimantSolicitorApiSteps.MakePaymentForClaimIssue();
      await ClaimantSolicitorApiSteps.NotifyClaim();
      await ClaimantSolicitorSteps.Login();
      await ClaimantSolicitorSteps.SettleClaimUnspec();
    });
  },
);
