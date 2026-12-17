import BasePageActionsFactory from '../../../../base/base-page-actions-factory';
import RefundPageFactory from '../../../../pages/exui/common/refunds/refund-page-factory';
import RefundActions from '../common/refunds/refund-actions';

export default class CtscTeamLeaderActionsFactory extends BasePageActionsFactory {
  get refundActions() {
    return new RefundActions(new RefundPageFactory(this.page), this.testData);
  }
}
