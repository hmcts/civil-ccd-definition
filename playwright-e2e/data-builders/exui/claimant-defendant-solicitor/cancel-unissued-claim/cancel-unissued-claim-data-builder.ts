import BaseDataBuilder from '../../../../base/base-data-builder';
import { AllMethodsStep } from '../../../../decorators/test-steps';
import { cancelUnissuedClaimReason } from '../../../../constants/ccd-events/ccd-events/cancel-unissued-claim/cancel-unissued-claim-reason';

@AllMethodsStep()
export default class CancelUnissuedClaimDataBuilder extends BaseDataBuilder {
  async build() {
    return this.buildData();
  }

  protected async buildData() {
    return {
      CancelUnissuedClaimReason: {
        cancelUnissuedClaimReason,
      },
    };
  }
}
