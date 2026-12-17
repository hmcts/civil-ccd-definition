import BasePageFactory from '../../../../base/base-page-factory';
import CancelUnissuedClaimReasonPage from './cancel-unissued-claim-reason/cancel-unissued-claim-reason-page';
import ConfirmCancelUnissuedClaimPage from './confirm-cancel-unissued-claim/confirm-cancel-unissued-claim-page';
import SubmitCancelUnissuedClaimPage from './submit-cancel-unissued-claim/submit-cancel-unissued-claim-page';

export default class CancelUnissuedClaimPageFactory extends BasePageFactory {
  get cancelUnissuedClaimReasonPage() {
    return new CancelUnissuedClaimReasonPage(this.page);
  }

  get submitCancelUnissuedClaimPage() {
    return new SubmitCancelUnissuedClaimPage(this.page);
  }

  get confirmCancelUnissuedClaimPage() {
    return new ConfirmCancelUnissuedClaimPage(this.page);
  }
}
