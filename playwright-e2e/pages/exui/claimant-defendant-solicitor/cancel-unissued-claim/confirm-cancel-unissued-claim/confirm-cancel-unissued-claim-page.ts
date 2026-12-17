import BasePage from '../../../../../base/base-page';
import { AllMethodsStep } from '../../../../../decorators/test-steps';
import CCDCaseData from '../../../../../models/ccd-case-data';
import ExuiPage from '../../../mixin-pages/exui-page/exui-page';
import { getFormattedCaseId } from '../../../mixin-pages/exui-page/exui-content';
import { confirmationHeading } from './confirm-cancel-unissued-claim-content';

@AllMethodsStep()
export default class ConfirmCancelUnissuedClaimPage extends ExuiPage(BasePage) {
  async verifyContent(ccdCaseData: CCDCaseData) {
    await super.runVerifications([
      super.expectCaseHeading(getFormattedCaseId(ccdCaseData.id!)),
      super.expectCaseHeading(ccdCaseData.caseNamePublic!),
      super.expectText(confirmationHeading),
    ]);
  }

  async submit() {
    await super.retryClickSubmit();
  }
}
