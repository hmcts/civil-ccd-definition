import BasePage from '../../../../../base/base-page';
import { AllMethodsStep } from '../../../../../decorators/test-steps';
import CCDCaseData from '../../../../../models/ccd-case-data';
import ExuiPage from '../../../mixin-pages/exui-page/exui-page';
import { getFormattedCaseId } from '../../../mixin-pages/exui-page/exui-content';
import { cancelUnissuedClaimReason } from '../../../../../constants/ccd-events/ccd-events/cancel-unissued-claim/cancel-unissued-claim-reason';
import { heading, inputs } from './cancel-unissued-claim-reason-content';

@AllMethodsStep()
export default class CancelUnissuedClaimReasonPage extends ExuiPage(BasePage) {
  async verifyContent(ccdCaseData: CCDCaseData) {
    await super.runVerifications([
      super.expectCaseHeading(getFormattedCaseId(ccdCaseData.id!)),
      super.expectCaseHeading(ccdCaseData.caseNamePublic!),
      super.expectHeading(heading),
      super.expectLabel(inputs.cancelUnissuedClaimReason.label),
    ]);
  }

  async enterReason() {
    await super.inputText(cancelUnissuedClaimReason, inputs.cancelUnissuedClaimReason.selector);
  }

  async submit() {
    await super.retryClickSubmit();
  }
}
