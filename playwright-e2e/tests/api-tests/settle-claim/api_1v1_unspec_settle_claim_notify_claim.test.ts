import { test } from '../../../playwright-fixtures/index';
import ClaimTrack from '../../../constants/cases/claim-track';

test.describe(
  '1v1 unspec settle claim after notify claim api journey',
  { tag: ['@civil-service-pr', '@api-settle-claim'] },
  async () => {
    test('1v1 unspec settle claim after notify claim', async ({
      ClaimantSolicitorApiSteps,
      CaseworkerApiSteps,
    }) => {
      await ClaimantSolicitorApiSteps.CreateClaim({ claimTrack: ClaimTrack.FAST_CLAIM });
      await ClaimantSolicitorApiSteps.MakePaymentForClaimIssue();
      await CaseworkerApiSteps.AddCaseNote();
      await ClaimantSolicitorApiSteps.AmendClaimDocuments();
      await ClaimantSolicitorApiSteps.NotifyClaim();
      await ClaimantSolicitorApiSteps.SettleClaimUnspec();
    });
  },
);
