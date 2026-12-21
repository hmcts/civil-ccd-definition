import { test as uiActionsFactories } from './ui-actions-fixtures';
import { test as requestFactories } from '../api/request-factory-fixtures';
import { test as testUtils } from '../utils/test-utils-fixtures';
import { mergeTests } from '@playwright/test';
import CaseworkerSteps from '../../steps/ui/exui/caseworker-steps';
import ClaimantSolicitorSpecSteps from '../../steps/ui/exui/claimant-solicitor-spec-steps';
import ClaimantSolcitorSteps from '../../steps/ui/exui/claimant-solicitor-steps';
import ClaimantSolicitorGaSteps from '../../steps/ui/ga-exui/claimant-solicitor-ga-steps';
import CtscAdminSteps from '../../steps/ui/exui/ctsc-admin-steps';
import CtscTeamLeaderSteps from '../../steps/ui/exui/ctsc-team-leader-steps';
import DefendantSolicitor1SpecSteps from '../../steps/ui/exui/defendant-solicitor-1-spec-steps';
import DefendantSolicitor1Steps from '../../steps/ui/exui/defendant-solicitor-1-steps';
import HearingCenterAdminGaSteps from '../../steps/ui/ga-exui/hearing-center-admin-ga-steps';
import JudgeGaSteps from '../../steps/ui/ga-exui/judge-ga-steps';
import JudgeSteps from '../../steps/ui/exui/judge.steps';
import IdamSteps from '../../steps/ui/exui/idam-steps';
import ExuiDashboardSteps from '../../steps/ui/exui/exui-dashboard-steps';
import DefendantSolicitor2SpecSteps from '../../steps/ui/exui/defendant-solicitor-2-spec-steps';
import DefendantSolicitor2GaSteps from '../../steps/ui/ga-exui/defendant-solicitor-2-ga-steps';
import DefendantSolicitor2Steps from '../../steps/ui/exui/defendant-solicitor-2-steps';
import HearingCenterAdminSteps from '../../steps/ui/exui/hearing-center-admin-steps';
import HearingCenterAdminSpecSteps from '../../steps/ui/exui/hearing-center-admin-spec-steps';
import LegalAdvisorSteps from '../../steps/ui/exui/legal-advisor.steps';

type UiStepsFixtures = {
  IdamSteps: IdamSteps;
  ExuiDashboardSteps: ExuiDashboardSteps;
  ClaimantSolicitorSteps: ClaimantSolcitorSteps;
  ClaimantSolicitorSpecSteps: ClaimantSolicitorSpecSteps;
  ClaimantSolicitorGaSteps: ClaimantSolicitorGaSteps;
  CtscAdminSteps: CtscAdminSteps;
  CtscTeamLeaderSteps: CtscTeamLeaderSteps;
  HearingCenterAdminGaSteps: HearingCenterAdminGaSteps;
  JudgeGaSteps: JudgeGaSteps;
  DefendantSolicitor1Steps: DefendantSolicitor1Steps;
  DefendantSolicitor1SpecSteps: DefendantSolicitor1SpecSteps;
  DefendantSolicitor2Steps: DefendantSolicitor2Steps;
  DefendantSolicitor2SpecSteps: DefendantSolicitor2SpecSteps;
  DefendantSolicitor2GaSteps: DefendantSolicitor2GaSteps;
  CaseworkerSteps: CaseworkerSteps;
  HearingCenterAdminSteps: HearingCenterAdminSteps;
  HearingCenterAdminSpecSteps: HearingCenterAdminSpecSteps;
  JudgeSteps: JudgeSteps;
  LegalAdvisorSteps: LegalAdvisorSteps;
};

export const test = mergeTests(testUtils, uiActionsFactories, requestFactories).extend<UiStepsFixtures>({
  IdamSteps: async ({ _idamActions }, use) => {
    await use(new IdamSteps(_idamActions));
  },
  ExuiDashboardSteps: async ({ _exuiDashboardActions, _idamActions, _requestsFactory, _testData }, use) => {
    await use(new ExuiDashboardSteps(_exuiDashboardActions, _idamActions, _requestsFactory, _testData));
  },
  ClaimantSolicitorSteps: async ({ _exuiDashboardActions, _idamActions, _claimantSolicitorActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new ClaimantSolcitorSteps(_exuiDashboardActions, _idamActions, _claimantSolicitorActionsFactory, _requestsFactory, _testData));
  },
  ClaimantSolicitorSpecSteps: async ({ _exuiDashboardActions, _idamActions, _claimantSolicitorActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new ClaimantSolicitorSpecSteps(_exuiDashboardActions, _idamActions, _claimantSolicitorActionsFactory, _requestsFactory, _testData));
  },
  ClaimantSolicitorGaSteps: async ({ _gaExuiDashboardActions, _idamActions, _claimantSolicitorGaActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new ClaimantSolicitorGaSteps(_gaExuiDashboardActions, _idamActions, _claimantSolicitorGaActionsFactory, _requestsFactory, _testData));
  },
  CtscAdminSteps: async ({ _exuiDashboardActions, _idamActions, _ctscAdminActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new CtscAdminSteps(_exuiDashboardActions, _idamActions, _ctscAdminActionsFactory, _requestsFactory, _testData));
  },
  CtscTeamLeaderSteps: async ({ _exuiDashboardActions, _idamActions, _ctscTeamLeaderActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new CtscTeamLeaderSteps(_exuiDashboardActions, _idamActions, _ctscTeamLeaderActionsFactory, _requestsFactory, _testData));
  },
  HearingCenterAdminGaSteps: async ({ _gaExuiDashboardActions, _idamActions, _hearingCenterAdminGaActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new HearingCenterAdminGaSteps(_gaExuiDashboardActions, _idamActions, _hearingCenterAdminGaActionsFactory, _requestsFactory, _testData));
  },
  JudgeGaSteps: async ({ _gaExuiDashboardActions, _idamActions, _judgeGaActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new JudgeGaSteps(_gaExuiDashboardActions, _idamActions, _judgeGaActionsFactory, _requestsFactory, _testData));
  },
  DefendantSolicitor1Steps: async ({ _exuiDashboardActions, _idamActions, _defendantActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new DefendantSolicitor1Steps(_exuiDashboardActions, _idamActions, _defendantActionsFactory, _requestsFactory, _testData));
  },
  DefendantSolicitor1SpecSteps: async ({ _exuiDashboardActions, _idamActions, _defendantActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new DefendantSolicitor1SpecSteps(_exuiDashboardActions, _idamActions, _defendantActionsFactory, _requestsFactory, _testData));
  },
  DefendantSolicitor2Steps: async ({ _exuiDashboardActions, _idamActions, _defendantActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new DefendantSolicitor2Steps(_exuiDashboardActions, _idamActions, _defendantActionsFactory, _requestsFactory, _testData));
  },
  DefendantSolicitor2SpecSteps: async ({ _exuiDashboardActions, _idamActions, _defendantActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new DefendantSolicitor2SpecSteps(_exuiDashboardActions, _idamActions, _defendantActionsFactory, _requestsFactory, _testData));
  },
  DefendantSolicitor2GaSteps: async ({ _gaExuiDashboardActions, _idamActions, _defendantSolicitor2GaActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new DefendantSolicitor2GaSteps(_gaExuiDashboardActions, _idamActions, _defendantSolicitor2GaActionsFactory, _requestsFactory, _testData));
  },
  CaseworkerSteps: async ({ _exuiDashboardActions, _idamActions, _caseworkerActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new CaseworkerSteps(_exuiDashboardActions, _idamActions, _caseworkerActionsFactory, _requestsFactory, _testData));
  },
  HearingCenterAdminSteps: async ({ _exuiDashboardActions, _idamActions, _hearingCenterAdminActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new HearingCenterAdminSteps(_exuiDashboardActions, _idamActions, _hearingCenterAdminActionsFactory, _requestsFactory, _testData));
  },
  HearingCenterAdminSpecSteps: async ({ _exuiDashboardActions, _idamActions, _hearingCenterAdminActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new HearingCenterAdminSpecSteps(_exuiDashboardActions, _idamActions, _hearingCenterAdminActionsFactory, _requestsFactory, _testData));
  },
  JudgeSteps: async ({ _exuiDashboardActions, _idamActions, _judgeLaActionsFactory: _judgeLaActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new JudgeSteps(_exuiDashboardActions, _idamActions, _judgeLaActionsFactory, _requestsFactory, _testData));
  },
  LegalAdvisorSteps: async ({ _exuiDashboardActions, _idamActions, _judgeLaActionsFactory: _judgeLaActionsFactory, _requestsFactory, _testData }, use) => {
    await use(new LegalAdvisorSteps(_exuiDashboardActions, _idamActions, _judgeLaActionsFactory, _requestsFactory, _testData));
  }
});
