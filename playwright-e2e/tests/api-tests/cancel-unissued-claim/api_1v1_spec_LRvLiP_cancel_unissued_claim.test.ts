import { test } from '../../../playwright-fixtures/index';
import ClaimType from '../../../constants/cases/claim-type';

test.describe(
  '1v1 spec LR v LiP cancel unissued claim api journey',
  { tag: ['@civil-service-pr', '@api-cancel-unissued-claim'] },
  async () => {
    test('1v1 LR v LiP cancel unissued claim spec', async ({ ClaimantSolicitorSpecApiSteps }) => {
      await ClaimantSolicitorSpecApiSteps.CreateClaim({ claimType: ClaimType.ONE_VS_ONE_LIP });
      await ClaimantSolicitorSpecApiSteps.CancelUnissuedClaim();
    });
  },
);
