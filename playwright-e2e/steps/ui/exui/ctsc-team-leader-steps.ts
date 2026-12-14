import CtscTeamLeaderActionsFactory from '../../../actions/ui/exui/ctsc-team-leader/ctsc-team-leader-actions-factory';
import ExuiDashboardActions from '../../../actions/ui/exui/common/exui-dashboard-actions';
import IdamActions from '../../../actions/ui/idam/idam-actions';
import BaseExui from '../../../base/base-exui';
import { ctscTeamLeaderUser } from '../../../config/users/exui-users';
import { AllMethodsStep } from '../../../decorators/test-steps';
import TestData from '../../../models/test-utils/test-data';
import RequestsFactory from '../../../requests/requests-factory';

@AllMethodsStep()
export default class CtscTeamLeaderSteps extends BaseExui {
  private ctscTeamLeaderActionsFactory: CtscTeamLeaderActionsFactory;

  constructor(
    exuiDashboardActions: ExuiDashboardActions,
    idamActions: IdamActions,
    ctscTeamLeaderActionsFactory: CtscTeamLeaderActionsFactory,
    requestsFactory: RequestsFactory,
    testData: TestData,
  ) {
    super(exuiDashboardActions, idamActions, requestsFactory, testData);
    this.ctscTeamLeaderActionsFactory = ctscTeamLeaderActionsFactory;
  }

  async Login() {
    await super.idamActions.exuiLogin(ctscTeamLeaderUser);
  }

  async ReturnRefund() {
    const { refundActions } = this.ctscTeamLeaderActionsFactory;
    await super.retryRefundEvent(
      async () => {
        await refundActions.processRefund();
        await refundActions.returnToCaseworker();
      },
      async () => {
        await refundActions.refundConfirmReturnedPage();
      },
    );
  }

  async ApproveRefund() {
    const { refundActions } = this.ctscTeamLeaderActionsFactory;
    await super.retryRefundEvent(
      async () => {
        await refundActions.processRefund();
        await refundActions.approve();
      },
      async () => {
        await refundActions.refundConfirmApprovedPage();
      },
    );
  }

  async RejectRefund() {
    const { refundActions } = this.ctscTeamLeaderActionsFactory;
    await super.retryRefundEvent(
      async () => {
        await refundActions.processRefund();
        await refundActions.reject();
      },
      async () => {
        await refundActions.refundConfirmRejectedPage();
      },
    );
  }
}
