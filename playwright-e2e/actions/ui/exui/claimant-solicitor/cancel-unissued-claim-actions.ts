import BaseTestData from '../../../../base/base-test-data';
import { AllMethodsStep } from '../../../../decorators/test-steps';
import TestData from '../../../../models/test-utils/test-data';
import CancelUnissuedClaimPageFactory from '../../../../pages/exui/claimant-defendant-solicitor/cancel-unissued-claim/cancel-unissued-claim-page-factory';

@AllMethodsStep()
export default class CancelUnissuedClaimActions extends BaseTestData {
  private cancelUnissuedClaimPageFactory: CancelUnissuedClaimPageFactory;

  constructor(cancelUnissuedClaimPageFactory: CancelUnissuedClaimPageFactory, testData: TestData) {
    super(testData);
    this.cancelUnissuedClaimPageFactory = cancelUnissuedClaimPageFactory;
  }

  async cancelUnissuedClaimReason() {
    const { cancelUnissuedClaimReasonPage } = this.cancelUnissuedClaimPageFactory;
    await cancelUnissuedClaimReasonPage.verifyContent(this.ccdCaseData);
    await cancelUnissuedClaimReasonPage.enterReason();
    await cancelUnissuedClaimReasonPage.submit();
  }

  async submitCancelUnissuedClaim() {
    const { submitCancelUnissuedClaimPage } = this.cancelUnissuedClaimPageFactory;
    await submitCancelUnissuedClaimPage.verifyContent(this.ccdCaseData);
    await submitCancelUnissuedClaimPage.submit();
  }

  async confirmCancelUnissuedClaim() {
    const { confirmCancelUnissuedClaimPage } = this.cancelUnissuedClaimPageFactory;
    await confirmCancelUnissuedClaimPage.verifyContent(this.ccdCaseData);
    await confirmCancelUnissuedClaimPage.submit();
  }
}
