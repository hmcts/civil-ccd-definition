import { test as requestFactories } from '../api/request-factory-fixtures';
import { test as testUtils } from '../utils/test-utils-fixtures';
import { mergeTests } from 'playwright/test';
import CaseworkerActionsFactory from '../../actions/ui/exui/caseworker/caseworker-actions-factory';
import ClaimantSolicitorActionsFactory from '../../actions/ui/exui/claimant-solicitor/claimant-solcitor-actions-factory';
import ClaimantSolicitorGaActionsFactory from '../../actions/ui/ga-exui/claimant-solicitor/claimant-solicitor-ga-actions-factory';
import CtscAdminActionsFactory from '../../actions/ui/exui/ctsc-admin/ctsc-admin-actions-factory';
import CtscTeamLeaderActionsFactory from '../../actions/ui/exui/ctsc-team-leader/ctsc-team-leader-actions-factory';
import ExuiDashboardActions from '../../actions/ui/exui/common/exui-dashboard-actions';
import GaExuiDashboardActions from '../../actions/ui/ga-exui/common/ga-exui-dashboard-actions';
import DefendantActionsFactory from '../../actions/ui/exui/defendant-solicitor/defendant-actions-factory';
import DefendantSolicitor2GaActionsFactory from '../../actions/ui/ga-exui/defendant-solicitor/defendant-solicitor-ga-actions-factory';
import HearingCenterAdminGaActionsFactory from '../../actions/ui/ga-exui/hearing-center-admin/hearing-center-admin-ga-actions-factory';
import JudgeGaActionsFactory from '../../actions/ui/ga-exui/judge/judge-ga-actions-factory';
import JudgeLAActionsFactory from '../../actions/ui/exui/judge-la/judge-la-actions-factory';
import IdamActions from '../../actions/ui/idam/idam-actions';
import PageUtilsFactory from '../../pages/utils/page-utils-factory';
import IdamPageFactory from '../../pages/idam/idam-page-factory';
import ExuiDashboardPageFactory from '../../pages/exui/exui-dashboard/exui-dashboard-page-factory';
import GaExuiDashboardPageFactory from '../../pages/ga-exui/ga-exui-dashboard/ga-exui-dashboard-page-factory';
import RequestsFactory from '../../requests/requests-factory';
import HearingCenterAdminActionsFactory from '../../actions/ui/exui/hearing-center-admin/hearing-center-admin-actions-factory';

type UiActionsFixtures = {
  _idamActions: IdamActions;
  _exuiDashboardActions: ExuiDashboardActions;
  _gaExuiDashboardActions: GaExuiDashboardActions;
  _claimantSolicitorActionsFactory: ClaimantSolicitorActionsFactory;
  _claimantSolicitorGaActionsFactory: ClaimantSolicitorGaActionsFactory;
  _ctscAdminActionsFactory: CtscAdminActionsFactory;
  _ctscTeamLeaderActionsFactory: CtscTeamLeaderActionsFactory;
  _hearingCenterAdminGaActionsFactory: HearingCenterAdminGaActionsFactory;
  _judgeGaActionsFactory: JudgeGaActionsFactory;
  _defendantActionsFactory: DefendantActionsFactory;
  _defendantSolicitor2GaActionsFactory: DefendantSolicitor2GaActionsFactory;
  _caseworkerActionsFactory: CaseworkerActionsFactory;
  _hearingCenterAdminActionsFactory: HearingCenterAdminActionsFactory;
  _judgeLaActionsFactory: JudgeLAActionsFactory;
};

export const test = mergeTests(testUtils, requestFactories).extend<UiActionsFixtures>({
  _idamActions: async ({ page, request, _testData, _isSetupTest, _isTeardownTest }, use) => {
    await use(new IdamActions(
      new PageUtilsFactory(page),
      new IdamPageFactory(page),
      new ExuiDashboardPageFactory(page),
      new RequestsFactory(request),
      _isSetupTest,
      _isTeardownTest,
      _testData,
    ));
  },
  _exuiDashboardActions: async ({ page, request, _testData }, use) => {
    await use(new ExuiDashboardActions(new PageUtilsFactory(page), new ExuiDashboardPageFactory(page), new RequestsFactory(request), _testData));
  },
  _gaExuiDashboardActions: async ({ page, request, _testData }, use) => {
    await use(new GaExuiDashboardActions(new GaExuiDashboardPageFactory(page), new RequestsFactory(request), _testData));
  },
  _claimantSolicitorActionsFactory: async ({ page, _testData }, use) => {
    await use(new ClaimantSolicitorActionsFactory(page, _testData));
  },
  _claimantSolicitorGaActionsFactory: async ({ page, _testData }, use) => {
    await use(new ClaimantSolicitorGaActionsFactory(page, _testData));
  },
  _ctscAdminActionsFactory: async ({ page, _testData }, use) => {
    await use(new CtscAdminActionsFactory(page, _testData));
  },
  _ctscTeamLeaderActionsFactory: async ({ page, _testData }, use) => {
    await use(new CtscTeamLeaderActionsFactory(page, _testData));
  },
  _hearingCenterAdminGaActionsFactory: async ({ page, _testData }, use) => {
    await use(new HearingCenterAdminGaActionsFactory(page, _testData));
  },
  _judgeGaActionsFactory: async ({ page, _testData }, use) => {
    await use(new JudgeGaActionsFactory(page, _testData));
  },
  _defendantActionsFactory: async ({ page, _testData }, use) => {
    await use(new DefendantActionsFactory(page, _testData));
  },
  _defendantSolicitor2GaActionsFactory: async ({ page, _testData }, use) => {
    await use(new DefendantSolicitor2GaActionsFactory(page, _testData));
  },
  _caseworkerActionsFactory: async ({ page, _testData }, use) => {
    await use(new CaseworkerActionsFactory(page, _testData));
  },
  _hearingCenterAdminActionsFactory: async ({ page, _testData }, use) => {
    await use(new HearingCenterAdminActionsFactory(page, _testData));
  },
  _judgeLaActionsFactory: async ({ page, _testData }, use) => {
    await use(new JudgeLAActionsFactory(page, _testData));
  }
});
