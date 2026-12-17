import CaseworkerActionsFactory from '../../../actions/ui/exui/caseworker/caseworker-actions-factory';
import ExuiDashboardActions from '../../../actions/ui/exui/common/exui-dashboard-actions';
import IdamActions from '../../../actions/ui/idam/idam-actions';
import BaseExui from '../../../base/base-exui';
import { AllMethodsStep } from '../../../decorators/test-steps';
import TestData from '../../../models/test-utils/test-data.ts';
import RequestsFactory from '../../../requests/requests-factory';
import { civilAdminUser } from '../../../config/users/exui-users.ts';
import ccdEvents from '../../../constants/ccd-events/ccd-events/ccd-events.ts';
import CaseState from '../../../constants/cases/case-state';

@AllMethodsStep()
export default class CaseworkerSteps extends BaseExui {
  private caseworkerActionsFactory: CaseworkerActionsFactory;

  constructor(
    exuiDashboardActions: ExuiDashboardActions,
    idamActions: IdamActions,
    caseworkerActionsFactory: CaseworkerActionsFactory,
    requestsFactory: RequestsFactory,
    testData: TestData,
  ) {
    super(exuiDashboardActions, idamActions, requestsFactory, testData);
    this.caseworkerActionsFactory = caseworkerActionsFactory;
  }

  async Login() {
    await super.idamActions.exuiLogin(civilAdminUser);
  }

  async CaseProceedsInCaseman() {
    const { caseProceedsInCasemanActions } = this.caseworkerActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await caseProceedsInCasemanActions.caseSettled();
      },
      async () => {},
      ccdEvents.CASE_PROCEEDS_IN_CASEMAN,
      { verifySuccessEvent: false, expectedState: CaseState.PROCEEDS_IN_HERITAGE_SYSTEM },
    );
  }

  async CaseProceedsInCasemanSpec() {
    const { caseProceedsInCasemanActions } = this.caseworkerActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await caseProceedsInCasemanActions.caseSettledSpec();
      },
      async () => {},
      ccdEvents.CASE_PROCEEDS_IN_CASEMAN,
      { verifySuccessEvent: false, expectedState: CaseState.PROCEEDS_IN_HERITAGE_SYSTEM },
    );
  }

  async ManageDocuments() {
    const { manageDocumentsActions } = this.caseworkerActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await manageDocumentsActions.addDocuments();
      },
      async () => {},
      ccdEvents.MANAGE_DOCUMENTS,
      { verifySuccessEvent: false },
    );
  }

  async ManageDocumentsPart36() {
    const { manageDocumentsActions } = this.caseworkerActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await manageDocumentsActions.addPart36Document();
      },
      async () => {},
      ccdEvents.MANAGE_DOCUMENTS,
      { verifySuccessEvent: false },
    );
  }

  async ManageContactInformation() {
    const { manageContactInformationActions } = this.caseworkerActionsFactory;

    await super.retryCCDEvent(
      async () => {
        await manageContactInformationActions.partySelectionClaimant1();
        await manageContactInformationActions.applicantParty1();
        await manageContactInformationActions.manageContactInformationSubmit();
      },
      async () => {
        await manageContactInformationActions.manageContactInformationConfirm();
      },
      ccdEvents.MANAGE_CONTACT_INFORMATION,
      { verifySuccessEvent: false },
    );
  }

  async ManageContactInformationSpec() {
    const { manageContactInformationActions } = this.caseworkerActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await manageContactInformationActions.partySelectionSpecDefendant1();
        await manageContactInformationActions.defendantParty1();
        await manageContactInformationActions.manageContactInformationSubmit();
      },
      async () => {
        await manageContactInformationActions.manageContactInformationConfirm();
      },
      ccdEvents.MANAGE_CONTACT_INFORMATION,
      { verifySuccessEvent: false },
    );
  }

  async MediationUnsuccessful() {
    const { mediationUnsuccessfulActions } = this.caseworkerActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await mediationUnsuccessfulActions.mediationUnsuccessful();
      },
      async () => {},
      ccdEvents.MEDIATION_UNSUCCESSFUL,
      { expectedState: CaseState.JUDICIAL_REFERRAL },
    );
  }

}
