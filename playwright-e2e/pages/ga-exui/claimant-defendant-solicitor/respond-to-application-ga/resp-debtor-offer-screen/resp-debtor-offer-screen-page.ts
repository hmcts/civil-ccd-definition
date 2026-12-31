import BasePage from '../../../../../base/base-page';
import { AllMethodsStep } from '../../../../../decorators/test-steps';
import GaCCDCaseData from '../../../../../models/ga-ccd-case-data';
import GaExuiPage from '../../../mixin-pages/ga-exui-page/ga-exui-page';
import { debtorOffer } from './resp-debtor-offer-screen-content';

@AllMethodsStep()
export default class RespDebtorOfferScreenPage extends GaExuiPage(BasePage) {
  async verifyContent(gaCaseData: GaCCDCaseData) {
    await super.runVerifications([
      super.verifyHeadings(gaCaseData),
      super.expectLabel(debtorOffer.question),
      super.expectLabel(debtorOffer.accept),
      super.expectLabel(debtorOffer.decline),
    ]);
  }

  async acceptOffer() {
    await super.clickByLabel(debtorOffer.accept);
  }

  async submit() {
    await super.retryClickSubmit();
  }
}
