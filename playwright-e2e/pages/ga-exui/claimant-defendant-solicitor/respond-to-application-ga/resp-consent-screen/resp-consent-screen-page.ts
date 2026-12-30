import BasePage from '../../../../../base/base-page';
import { AllMethodsStep } from '../../../../../decorators/test-steps';
import GaCCDCaseData from '../../../../../models/ga-ccd-case-data';
import GaExuiPage from '../../../mixin-pages/ga-exui-page/ga-exui-page';

@AllMethodsStep()
export default class RespConsentScreenPage extends GaExuiPage(BasePage) {
  async verifyContent(gaCaseData: GaCCDCaseData, prompt: string) {
    await super.runVerifications([
      super.verifyHeadings(gaCaseData),
      super.expectLabel(prompt),
      super.expectSelector('#gaRespondentConsent_Yes'),
      super.expectSelector('#gaRespondentConsent_No'),
    ]);
  }

  async selectYes() {
    await super.clickBySelector('#gaRespondentConsent_Yes');
  }

  async submit() {
    await super.retryClickSubmit();
  }
}
