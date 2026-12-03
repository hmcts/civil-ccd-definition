import { test } from '../../../playwright-fixtures/index';

test.describe(
  '1v1 spec cancel unissued claim api journey',
  { tag: ['@civil-service-pr', '@api-cancel-unissued-claim', '@test'] },
  async () => {
    test('1v1 cancel unissued claim spec', async ({ ClaimantSolicitorSpecApiSteps }) => {
      await ClaimantSolicitorSpecApiSteps.CreateClaim();
      await ClaimantSolicitorSpecApiSteps.CancelUnissuedClaim();
    });
  },
);
