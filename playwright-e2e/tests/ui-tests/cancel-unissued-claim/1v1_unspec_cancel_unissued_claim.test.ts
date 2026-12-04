import { test } from '../../../playwright-fixtures';

test.describe('1v1 unspec cancel unissued claim', { tag: ['@civil-ccd-pr', '@ui-cancel-unissued-claim'] }, () => {
  test('1v1 unspec - cancel unissued claim', async ({ ClaimantSolicitorApiSteps, ClaimantSolicitorSteps }) => {
    await ClaimantSolicitorApiSteps.CreateClaim();
    await ClaimantSolicitorSteps.Login();
    await ClaimantSolicitorSteps.CancelUnissuedClaim();
  });
});
