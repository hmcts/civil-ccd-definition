import BaseDataBuilder from '../../../../../base/base-data-builder';
import { AllMethodsStep } from '../../../../../decorators/test-steps';

@AllMethodsStep()
export default class SettleClaimUnspecDataBuilder extends BaseDataBuilder {
  async build() {
    return this.buildData();
  }

  protected async buildData() {
    return {
      ConfirmSettlement: {
        markPaidConsent: 'YES',
      },
    };
  }
}
