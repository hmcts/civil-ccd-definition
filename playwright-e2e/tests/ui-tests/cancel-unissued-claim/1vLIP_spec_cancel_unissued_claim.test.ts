import { test } from '../../../playwright-fixtures';
import ClaimType from '../../../constants/cases/claim-type';

test.describe('1v1 LR v LiP spec cancel unissued claim', { tag: ['@civil-ccd-pr', '@ui-cancel-unissued-claim'] }, () => {
  test('1v1 LR v LiP spec - cancel unissued claim', async ({ ClaimantSolicitorSpecApiSteps, ClaimantSolicitorSpecSteps }) => {
    await ClaimantSolicitorSpecApiSteps.CreateClaim({ claimType: ClaimType.ONE_VS_ONE_LIP });
    await ClaimantSolicitorSpecSteps.Login();
    await ClaimantSolicitorSpecSteps.CancelUnissuedClaim();
  });
});
