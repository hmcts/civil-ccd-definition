import { test } from '../../../playwright-fixtures/index';

test.describe(
  '1v1 unspec cancel unissued claim api journey',
  { tag: ['@api-cancel-unissued-claim'] },
  async () => {
    test('1v1 cancel unissued claim unspec', async ({ ClaimantSolicitorApiSteps }) => {
      await ClaimantSolicitorApiSteps.CreateClaim();
      await ClaimantSolicitorApiSteps.CancelUnissuedClaim();
    });
  },
);
