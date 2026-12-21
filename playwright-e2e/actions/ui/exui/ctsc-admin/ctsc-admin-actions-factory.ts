import BasePageActionsFactory from '../../../../base/base-page-actions-factory';
import QueryManagementPageFactory from '../../../../pages/exui/common/query-management/query-management-page-factory';
import QueryManagementActions from '../common/query-management/query-management-actions';
import RefundPageFactory from '../../../../pages/exui/common/refunds/refund-page-factory';
import RefundActions from '../common/refunds/refund-actions';

export default class CtscAdminActionsFactory extends BasePageActionsFactory {
  get queryManagementActions() {
    return new QueryManagementActions(new QueryManagementPageFactory(this.page), this.testData);
  }

  get refundActions() {
    return new RefundActions(new RefundPageFactory(this.page), this.testData);
  }
}
