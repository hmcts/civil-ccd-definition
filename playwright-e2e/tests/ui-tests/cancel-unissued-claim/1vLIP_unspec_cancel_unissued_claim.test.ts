import { test } from '../../../playwright-fixtures';
import ClaimType from '../../../constants/cases/claim-type';

test.describe('1v1 LR v LiP unspec cancel unissued claim', { tag: ['@civil-ccd-pr', '@ui-cancel-unissued-claim'] }, () => {
  test('1v1 LR v LiP unspec - cancel unissued claim', async ({ ClaimantSolicitorApiSteps, ClaimantSolicitorSteps }) => {
    await ClaimantSolicitorApiSteps.CreateClaim({ claimType: ClaimType.ONE_VS_ONE_LIP });
    await ClaimantSolicitorSteps.Login();
    await ClaimantSolicitorSteps.CancelUnissuedClaim();
  });
});
