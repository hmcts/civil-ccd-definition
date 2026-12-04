import { test } from '../../../playwright-fixtures';

test.describe('1v1 spec cancel unissued claim', { tag: ['@civil-ccd-pr', '@ui-cancel-unissued-claim'] }, () => {
  test('1v1 spec - cancel unissued claim', async ({ ClaimantSolicitorSpecApiSteps, ClaimantSolicitorSpecSteps }) => {
    await ClaimantSolicitorSpecApiSteps.CreateClaim();
    await ClaimantSolicitorSpecSteps.Login();
    await ClaimantSolicitorSpecSteps.CancelUnissuedClaim();
  });
});
