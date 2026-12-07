import ClaimantSolicitorActionsFactory from '../../../actions/ui/exui/claimant-solicitor/claimant-solcitor-actions-factory';
import ExuiDashboardActions from '../../../actions/ui/exui/common/exui-dashboard-actions';
import IdamActions from '../../../actions/ui/idam/idam-actions';
import BaseExui from '../../../base/base-exui';
import { claimantSolicitorUser } from '../../../config/users/exui-users';
import ccdEvents from '../../../constants/ccd-events/ccd-events/ccd-events';
import CaseState from '../../../constants/cases/case-state';
import ClaimInterest from '../../../constants/ccd-events/ccd-events/create-claim/create-claim-spec/claim-interest';
import InterestClaimOption from '../../../constants/ccd-events/ccd-events/create-claim/create-claim-spec/interest-claim-option';
import SameRateInterestType from '../../../constants/ccd-events/ccd-events/create-claim/create-claim-spec/same-rate-interest-type';
import InterestClaimFromOption from '../../../constants/ccd-events/ccd-events/create-claim/create-claim-spec/interest-claim-from-option';
import InterestClaimUntilOption from '../../../constants/ccd-events/ccd-events/create-claim/create-claim-spec/interest-claim-until-option';
import { AllMethodsStep } from '../../../decorators/test-steps';
import TestData from '../../../models/test-utils/test-data';
import RequestsFactory from '../../../requests/requests-factory';

@AllMethodsStep()
export default class ClaimantSolicitorSpecSteps extends BaseExui {
  private claimantSolicitorActionsFactory: ClaimantSolicitorActionsFactory;

  constructor(
    exuiDashboardActions: ExuiDashboardActions,
    idamActions: IdamActions,
    claimantSolicitorActionsFactory: ClaimantSolicitorActionsFactory,
    requestsFactory: RequestsFactory,
    testData: TestData,
  ) {
    super(exuiDashboardActions, idamActions, requestsFactory, testData);
    this.claimantSolicitorActionsFactory = claimantSolicitorActionsFactory;
  }

  async Login() {
    await super.idamActions.exuiLogin(claimantSolicitorUser);
  }

  async NavigateToCaseDetails() {
    await super.setDebugTestData();
    await super.exuiDashboardActions.goToCaseDetails();
  }

  async UploadMediationDocuments() {
    const { uploadMediationDocumentsActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await uploadMediationDocumentsActions.explanation();
        await uploadMediationDocumentsActions.selectClaimant1();
        await uploadMediationDocumentsActions.selectDocumentTypes();
        await uploadMediationDocumentsActions.uploadBothDocuments();
        await uploadMediationDocumentsActions.submitUploadMediationDocuments();
      },
      async () => {
        await uploadMediationDocumentsActions.confirmUploadMediationDocuments();
      },
      ccdEvents.UPLOAD_MEDIATION_DOCUMENTS,
      { verifySuccessEvent: false, expectedState: CaseState.CASE_PROGRESSION },
    );
  }

  async UploadMediationDocuments2v1() {
    const { uploadMediationDocumentsActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await uploadMediationDocumentsActions.explanation();
        await uploadMediationDocumentsActions.selectBothClaimants();
        await uploadMediationDocumentsActions.selectDocumentTypes();
        await uploadMediationDocumentsActions.uploadBothDocuments();
        await uploadMediationDocumentsActions.submitUploadMediationDocuments();
      },
      async () => {
        await uploadMediationDocumentsActions.confirmUploadMediationDocuments();
      },
      ccdEvents.UPLOAD_MEDIATION_DOCUMENTS,
      { verifySuccessEvent: false, expectedState: CaseState.JUDICIAL_REFERRAL },
    );
  }

  async CreateClaimFast1v1() {
    const { createClaimSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await createClaimSpecActions.checklist();
        await createClaimSpecActions.eligibiltySpec();
        await createClaimSpecActions.references();
        await createClaimSpecActions.claimant();
        await createClaimSpecActions.noAddAnotherClaimant();
        await createClaimSpecActions.claimantDetails();
        await createClaimSpecActions.defendant();
        await createClaimSpecActions.defendantDetails();
        await createClaimSpecActions.noAddAnotherDefendant();
        await createClaimSpecActions.flightDelayClaimNo();
        await createClaimSpecActions.claimDetailsFastTrack();
        await createClaimSpecActions.statementOfTruthCreateClaim();
        await createClaimSpecActions.submitCreateClaim();
      },
      async () => {
        await createClaimSpecActions.confirmCreateClaimSpec();
      },
      ccdEvents.CREATE_CLAIM_SPEC,

      {
        verifySuccessEvent: false,
        expectedState: CaseState.PENDING_CASE_ISSUED,
      },
    );
  }

  async CreateClaimSmall1v1() {
    const { createClaimSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await createClaimSpecActions.checklist();
        await createClaimSpecActions.eligibiltySpec();
        await createClaimSpecActions.references();
        await createClaimSpecActions.claimant();
        await createClaimSpecActions.noAddAnotherClaimant();
        await createClaimSpecActions.claimantDetails();
        await createClaimSpecActions.defendant();
        await createClaimSpecActions.defendantDetails();
        await createClaimSpecActions.noAddAnotherDefendant();
        await createClaimSpecActions.flightDelayClaimNo();
        await createClaimSpecActions.claimDetailsSmallTrack();
        await createClaimSpecActions.statementOfTruthCreateClaim();
        await createClaimSpecActions.submitCreateClaim();
      },
      async () => {
        await createClaimSpecActions.confirmCreateClaimSpec();
      },
      ccdEvents.CREATE_CLAIM_SPEC,
      {
        verifySuccessEvent: false,
        expectedState: CaseState.PENDING_CASE_ISSUED,
      },
    );
  }

  async CreateClaimSmall1v1Interest() {
    const { createClaimSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await createClaimSpecActions.checklist();
        await createClaimSpecActions.eligibiltySpec();
        await createClaimSpecActions.references();
        await createClaimSpecActions.claimant();
        await createClaimSpecActions.noAddAnotherClaimant();
        await createClaimSpecActions.claimantDetails();
        await createClaimSpecActions.defendant();
        await createClaimSpecActions.defendantDetails();
        await createClaimSpecActions.noAddAnotherDefendant();
        await createClaimSpecActions.flightDelayClaimNo();
        await createClaimSpecActions.claimDetailsSmallTrack({
          claimInterest: ClaimInterest.YES,
          interestClaimOption: InterestClaimOption.SAME_RATE_INTEREST,
          sameRateInterestType: SameRateInterestType.EIGHT_PERCENT,
          interestClaimFrom: InterestClaimFromOption.FROM_CLAIM_SUBMIT_DATE,
        });
        await createClaimSpecActions.statementOfTruthCreateClaim();
        await createClaimSpecActions.submitCreateClaim();
      },
      async () => {
        await createClaimSpecActions.confirmCreateClaimSpec();
      },
      ccdEvents.CREATE_CLAIM_SPEC,
      {
        verifySuccessEvent: false,
        expectedState: CaseState.PENDING_CASE_ISSUED,
      },
    );
  }

  async CreateClaimSmall1v1BreakDownInterest() {
    const { createClaimSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await createClaimSpecActions.checklist();
        await createClaimSpecActions.eligibiltySpec();
        await createClaimSpecActions.references();
        await createClaimSpecActions.claimant();
        await createClaimSpecActions.noAddAnotherClaimant();
        await createClaimSpecActions.claimantDetails();
        await createClaimSpecActions.defendant();
        await createClaimSpecActions.defendantDetails();
        await createClaimSpecActions.noAddAnotherDefendant();
        await createClaimSpecActions.flightDelayClaimNo();
        await createClaimSpecActions.claimDetailsSmallTrack({
          claimInterest: ClaimInterest.YES,
          interestClaimOption: InterestClaimOption.BREAK_DOWN_INTEREST,
          interestClaimFrom: InterestClaimFromOption.FROM_CLAIM_SUBMIT_DATE,
        });
        await createClaimSpecActions.statementOfTruthCreateClaim();
        await createClaimSpecActions.submitCreateClaim();
      },
      async () => {
        await createClaimSpecActions.confirmCreateClaimSpec();
      },
      ccdEvents.CREATE_CLAIM_SPEC,
      {
        verifySuccessEvent: false,
        expectedState: CaseState.PENDING_CASE_ISSUED,
      },
    );
  }

  async CreateClaimSmall1v1DifferentRateInterestFromSpecificDate() {
    const { createClaimSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await createClaimSpecActions.checklist();
        await createClaimSpecActions.eligibiltySpec();
        await createClaimSpecActions.references();
        await createClaimSpecActions.claimant();
        await createClaimSpecActions.noAddAnotherClaimant();
        await createClaimSpecActions.claimantDetails();
        await createClaimSpecActions.defendant();
        await createClaimSpecActions.defendantDetails();
        await createClaimSpecActions.noAddAnotherDefendant();
        await createClaimSpecActions.flightDelayClaimNo();
        await createClaimSpecActions.claimDetailsSmallTrack({
          claimInterest: ClaimInterest.YES,
          interestClaimOption: InterestClaimOption.SAME_RATE_INTEREST,
          sameRateInterestType: SameRateInterestType.DIFFERENT_RATE,
          interestClaimFrom: InterestClaimFromOption.FROM_A_SPECIFIC_DATE,
          interestClaimUntil: InterestClaimUntilOption.UNTIL_SETTLED_OR_JUDGEMENT_MADE,
        });
        await createClaimSpecActions.statementOfTruthCreateClaim();
        await createClaimSpecActions.submitCreateClaim();
      },
      async () => {
        await createClaimSpecActions.confirmCreateClaimSpec();
      },
      ccdEvents.CREATE_CLAIM_SPEC,
      {
        verifySuccessEvent: false,
        expectedState: CaseState.PENDING_CASE_ISSUED,
      },
    );
  }

  async CreateClaimSmall2v1() {
    const { createClaimSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await createClaimSpecActions.checklist();
        await createClaimSpecActions.eligibiltySpec();
        await createClaimSpecActions.references();
        await createClaimSpecActions.claimant();
        await createClaimSpecActions.addAnotherClaimant();
        await createClaimSpecActions.secondClaimant();
        await createClaimSpecActions.claimantDetails();
        await createClaimSpecActions.defendant();
        await createClaimSpecActions.defendantDetails();
        await createClaimSpecActions.flightDelayClaimNo();
        await createClaimSpecActions.claimDetailsSmallTrack();
        await createClaimSpecActions.statementOfTruthCreateClaim();
        await createClaimSpecActions.submitCreateClaim();
      },
      async () => {
        await createClaimSpecActions.confirmCreateClaimSpec();
      },
      ccdEvents.CREATE_CLAIM_SPEC,
      {
        verifySuccessEvent: false,
        expectedState: CaseState.PENDING_CASE_ISSUED,
      },
    );
  }

  async CreateClaimSmall1v2SS() {
    const { createClaimSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await createClaimSpecActions.checklist();
        await createClaimSpecActions.eligibiltySpec();
        await createClaimSpecActions.references();
        await createClaimSpecActions.claimant();
        await createClaimSpecActions.noAddAnotherClaimant();
        await createClaimSpecActions.claimantDetails();
        await createClaimSpecActions.defendant();
        await createClaimSpecActions.defendantDetails();
        await createClaimSpecActions.addAnotherDefendant();
        await createClaimSpecActions.secondDefendant();
        await createClaimSpecActions.secondDefedantSSDetails();
        await createClaimSpecActions.flightDelayClaimNo();
        await createClaimSpecActions.claimDetailsSmallTrack();
        await createClaimSpecActions.statementOfTruthCreateClaim();
        await createClaimSpecActions.submitCreateClaim();
      },
      async () => {
        await createClaimSpecActions.confirmCreateClaimSpec();
      },
      ccdEvents.CREATE_CLAIM_SPEC,
      {
        verifySuccessEvent: false,
        expectedState: CaseState.PENDING_CASE_ISSUED,
      },
    );
  }

  async CreateClaimSmall1v2DS() {
    const { createClaimSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await createClaimSpecActions.checklist();
        await createClaimSpecActions.eligibiltySpec();
        await createClaimSpecActions.references();
        await createClaimSpecActions.claimant();
        await createClaimSpecActions.noAddAnotherClaimant();
        await createClaimSpecActions.claimantDetails();
        await createClaimSpecActions.defendant();
        await createClaimSpecActions.defendantDetails();
        await createClaimSpecActions.addAnotherDefendant();
        await createClaimSpecActions.secondDefendant();
        await createClaimSpecActions.secondDefendantDSDetails();
        await createClaimSpecActions.flightDelayClaimNo();
        await createClaimSpecActions.claimDetailsSmallTrack();
        await createClaimSpecActions.statementOfTruthCreateClaim();
        await createClaimSpecActions.submitCreateClaim();
      },
      async () => {
        await createClaimSpecActions.confirmCreateClaimSpec();
      },
      ccdEvents.CREATE_CLAIM_SPEC,
      {
        verifySuccessEvent: false,
        expectedState: CaseState.PENDING_CASE_ISSUED,
      },
    );
  }

  async CreateClaimFast1v2DS() {
    const { createClaimSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await createClaimSpecActions.checklist();
        await createClaimSpecActions.eligibiltySpec();
        await createClaimSpecActions.references();
        await createClaimSpecActions.claimant();
        await createClaimSpecActions.noAddAnotherClaimant();
        await createClaimSpecActions.claimantDetails();
        await createClaimSpecActions.defendant();
        await createClaimSpecActions.defendantDetails();
        await createClaimSpecActions.addAnotherDefendant();
        await createClaimSpecActions.secondDefendant();
        await createClaimSpecActions.secondDefendantDSDetails();
        await createClaimSpecActions.flightDelayClaimNo();
        await createClaimSpecActions.claimDetailsFastTrack();
        await createClaimSpecActions.statementOfTruthCreateClaim();
        await createClaimSpecActions.submitCreateClaim();
      },
      async () => {
        await createClaimSpecActions.confirmCreateClaimSpec();
      },
      ccdEvents.CREATE_CLAIM_SPEC,
      {
        verifySuccessEvent: false,
        expectedState: CaseState.PENDING_CASE_ISSUED,
      },
    );
  }

  async CreateClaimFast1v2DSFlightDelay() {
    const { createClaimSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await createClaimSpecActions.checklist();
        await createClaimSpecActions.eligibiltySpec();
        await createClaimSpecActions.references();
        await createClaimSpecActions.claimant();
        await createClaimSpecActions.noAddAnotherClaimant();
        await createClaimSpecActions.claimantDetails();
        await createClaimSpecActions.organisationDefendant();
        await createClaimSpecActions.defendantDetails();
        await createClaimSpecActions.addAnotherDefendant();
        await createClaimSpecActions.secondOrganisationDefendant();
        await createClaimSpecActions.secondDefendantDSDetails();
        await createClaimSpecActions.flightDelayClaimYes();
        await createClaimSpecActions.claimDetailsFastTrack();
        await createClaimSpecActions.statementOfTruthCreateClaim();
        await createClaimSpecActions.submitCreateClaim();
      },
      async () => {
        await createClaimSpecActions.confirmCreateClaimSpec();
      },
      ccdEvents.CREATE_CLAIM_SPEC,
      { verifySuccessEvent: false, expectedState: CaseState.PENDING_CASE_ISSUED },
    );
  }

  async CreateClaimFast1v2SS() {
    const { createClaimSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await createClaimSpecActions.checklist();
        await createClaimSpecActions.eligibiltySpec();
        await createClaimSpecActions.references();
        await createClaimSpecActions.claimant();
        await createClaimSpecActions.noAddAnotherClaimant();
        await createClaimSpecActions.claimantDetails();
        await createClaimSpecActions.defendant();
        await createClaimSpecActions.defendantDetails();
        await createClaimSpecActions.addAnotherDefendant();
        await createClaimSpecActions.secondDefendant();
        await createClaimSpecActions.secondDefedantSSDetails();
        await createClaimSpecActions.flightDelayClaimNo();
        await createClaimSpecActions.claimDetailsFastTrack();
        await createClaimSpecActions.statementOfTruthCreateClaim();
        await createClaimSpecActions.submitCreateClaim();
      },
      async () => {
        await createClaimSpecActions.confirmCreateClaimSpec();
      },
      ccdEvents.CREATE_CLAIM_SPEC,
      {
        verifySuccessEvent: false,
        expectedState: CaseState.PENDING_CASE_ISSUED,
      },
    );
  }

  async CreateClaimFast2v1() {
    const { createClaimSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await createClaimSpecActions.checklist();
        await createClaimSpecActions.eligibiltySpec();
        await createClaimSpecActions.references();
        await createClaimSpecActions.claimant();
        await createClaimSpecActions.addAnotherClaimant();
        await createClaimSpecActions.secondClaimant();
        await createClaimSpecActions.claimantDetails();
        await createClaimSpecActions.defendant();
        await createClaimSpecActions.defendantDetails();
        await createClaimSpecActions.flightDelayClaimNo();
        await createClaimSpecActions.claimDetailsFastTrack();
        await createClaimSpecActions.statementOfTruthCreateClaim();
        await createClaimSpecActions.submitCreateClaim();
      },
      async () => {
        await createClaimSpecActions.confirmCreateClaimSpec();
      },
      ccdEvents.CREATE_CLAIM_SPEC,

      {
        verifySuccessEvent: false,
        expectedState: CaseState.PENDING_CASE_ISSUED,
      },
    );
  }

  async CreateClaimMulti1v2SS() {
    const { createClaimSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await createClaimSpecActions.checklist();
        await createClaimSpecActions.eligibiltySpec();
        await createClaimSpecActions.references();
        await createClaimSpecActions.claimant();
        await createClaimSpecActions.noAddAnotherClaimant();
        await createClaimSpecActions.claimantDetails();
        await createClaimSpecActions.defendant();
        await createClaimSpecActions.defendantDetails();
        await createClaimSpecActions.addAnotherDefendant();
        await createClaimSpecActions.secondDefendant();
        await createClaimSpecActions.secondDefedantSSDetails();
        await createClaimSpecActions.flightDelayClaimNo();
        await createClaimSpecActions.claimDetailsMultiTrack();
        await createClaimSpecActions.statementOfTruthCreateClaim();
        await createClaimSpecActions.submitCreateClaim();
      },
      async () => {
        await createClaimSpecActions.confirmCreateClaimSpec();
      },
      ccdEvents.CREATE_CLAIM_SPEC,
      {
        verifySuccessEvent: false,
        expectedState: CaseState.PENDING_CASE_ISSUED,
      },
    );
  }

  async RespondFastProceed1v1() {
    const { claimantResponseSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await claimantResponseSpecActions.respondentResponseSpec();
        await claimantResponseSpecActions.defenceDocumentSpec();
        await claimantResponseSpecActions.dqFastTrack();
        await claimantResponseSpecActions.application();
        await claimantResponseSpecActions.statementOfTruthClaimantResponse();
        await claimantResponseSpecActions.submitClaimantResponse();
      },
      async () => {
        await claimantResponseSpecActions.confirm();
      },
      ccdEvents.CLAIMANT_RESPONSE_SPEC,
      { verifySuccessEvent: false, expectedState: CaseState.JUDICIAL_REFERRAL },
    );
  }

  async RespondFastProceed2v1() {
    const { claimantResponseSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await claimantResponseSpecActions.respondentResponse2v1Spec();
        await claimantResponseSpecActions.defenceDocumentSpec();
        await claimantResponseSpecActions.dqFastTrack();
        await claimantResponseSpecActions.application();
        await claimantResponseSpecActions.statementOfTruthClaimantResponse();
        await claimantResponseSpecActions.submitClaimantResponse();
      },
      async () => {
        await claimantResponseSpecActions.confirm();
      },
      ccdEvents.CLAIMANT_RESPONSE_SPEC,
      { verifySuccessEvent: false, expectedState: CaseState.JUDICIAL_REFERRAL },
    );
  }

  async RespondSmallProceed1v1() {
    const { claimantResponseSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await claimantResponseSpecActions.respondentResponseSpec();
        await claimantResponseSpecActions.defenceDocumentSpec();
        await claimantResponseSpecActions.mediationClaimantResponseSpec();
        await claimantResponseSpecActions.smallClaimExperts();
        await claimantResponseSpecActions.determinationWithoutHearing();
        await claimantResponseSpecActions.dqSmallTrack();
        await claimantResponseSpecActions.statementOfTruthClaimantResponse();
        await claimantResponseSpecActions.submitClaimantResponse();
      },
      async () => {
        await claimantResponseSpecActions.confirm();
      },
      ccdEvents.CLAIMANT_RESPONSE_SPEC,
      {
        verifySuccessEvent: false,
        expectedState: [CaseState.JUDICIAL_REFERRAL, CaseState.IN_MEDIATION],
      },
    );
  }

  async RespondSmallProceed2v1() {
    const { claimantResponseSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await claimantResponseSpecActions.respondentResponse2v1Spec();
        await claimantResponseSpecActions.defenceDocumentSpec();
        await claimantResponseSpecActions.mediationClaimantResponseSpec();
        await claimantResponseSpecActions.smallClaimExperts2v1();
        await claimantResponseSpecActions.determinationWithoutHearing();
        await claimantResponseSpecActions.dqSmallTrack();
        await claimantResponseSpecActions.statementOfTruthClaimantResponse();
        await claimantResponseSpecActions.submitClaimantResponse();
      },
      async () => {
        await claimantResponseSpecActions.confirm();
      },
      ccdEvents.CLAIMANT_RESPONSE_SPEC,
      { verifySuccessEvent: false, expectedState: CaseState.IN_MEDIATION },
    );
  }

  async RespondSmallProceed1v2SS() {
    const { claimantResponseSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await claimantResponseSpecActions.respondentResponse1v2SSSpec();
        await claimantResponseSpecActions.defenceDocumentSpec();
        await claimantResponseSpecActions.mediationClaimantResponseSpec();
        await claimantResponseSpecActions.smallClaimExperts();
        await claimantResponseSpecActions.determinationWithoutHearing();
        await claimantResponseSpecActions.dqSmallTrack();
        await claimantResponseSpecActions.statementOfTruthClaimantResponse();
        await claimantResponseSpecActions.submitClaimantResponse();
      },
      async () => {
        await claimantResponseSpecActions.confirm();
      },
      ccdEvents.CLAIMANT_RESPONSE_SPEC,
      { verifySuccessEvent: false, expectedState: CaseState.IN_MEDIATION },
    );
  }

  async RespondSmallProceed1v2DS() {
    const { claimantResponseSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await claimantResponseSpecActions.respondentResponse1v2DSSpec();
        await claimantResponseSpecActions.defenceDocumentSpec();
        await claimantResponseSpecActions.mediationClaimantResponseSpec();
        await claimantResponseSpecActions.smallClaimExperts();
        await claimantResponseSpecActions.determinationWithoutHearing();
        await claimantResponseSpecActions.dqSmallTrack();
        await claimantResponseSpecActions.statementOfTruthClaimantResponse();
        await claimantResponseSpecActions.submitClaimantResponse();
      },
      async () => {
        await claimantResponseSpecActions.confirm();
      },
      ccdEvents.CLAIMANT_RESPONSE_SPEC,
      { verifySuccessEvent: false, expectedState: CaseState.IN_MEDIATION },
    );
  }

  async RequestDefaultJudgment() {
    const { defaultJudgementSpecActions } = this.claimantSolicitorActionsFactory;
    await this.retryCCDEvent(
      async () => {
        await defaultJudgementSpecActions.defendantDetails();
        await defaultJudgementSpecActions.showCertifyStatement();
        await defaultJudgementSpecActions.claimPartialPayment();
        await defaultJudgementSpecActions.fixedCostsOnEntry();
        await defaultJudgementSpecActions.paymentBySetDate();
        await defaultJudgementSpecActions.submitDefaultJudgment();
      },
      async () => {
        await defaultJudgementSpecActions.confirmDefaultJudgmentSpec();
      },
      ccdEvents.DEFAULT_JUDGEMENT_SPEC,
      { verifySuccessEvent: false, expectedState: CaseState.All_FINAL_ORDERS_ISSUED },
    );
  }

  async RequestDefaultJudgment1v2() {
    const { defaultJudgementSpecActions } = this.claimantSolicitorActionsFactory;
    await this.retryCCDEvent(
      async () => {
        await defaultJudgementSpecActions.defendantDetails1v2();
        await defaultJudgementSpecActions.showCertifyStatementMultipleDefendants();
        await defaultJudgementSpecActions.claimPartialPayment1v2();
        await defaultJudgementSpecActions.fixedCostsOnEntry();
        await defaultJudgementSpecActions.paymentWithRepayment1v2();
        await defaultJudgementSpecActions.submitDefaultJudgment();
      },
      async () => {
        await defaultJudgementSpecActions.confirmDefaultJudgmentSpec();
      },
      ccdEvents.DEFAULT_JUDGEMENT_SPEC,
      { verifySuccessEvent: false, expectedState: CaseState.All_FINAL_ORDERS_ISSUED },
    );
  }

  async RespondFastProceed1v2DS() {
    const { claimantResponseSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await claimantResponseSpecActions.respondentResponse1v2DSSpec();
        await claimantResponseSpecActions.defenceDocumentSpec();
        await claimantResponseSpecActions.dqFastTrack();
        await claimantResponseSpecActions.application();
        await claimantResponseSpecActions.statementOfTruthClaimantResponse();
        await claimantResponseSpecActions.submitClaimantResponse();
      },
      async () => {
        await claimantResponseSpecActions.confirm();
      },
      ccdEvents.CLAIMANT_RESPONSE_SPEC,
      { verifySuccessEvent: false, expectedState: CaseState.JUDICIAL_REFERRAL },
    );
  }

  async RespondFastProceed1v2SS() {
    const { claimantResponseSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await claimantResponseSpecActions.respondentResponse1v2SSSpec();
        await claimantResponseSpecActions.defenceDocumentSpec();
        await claimantResponseSpecActions.dqFastTrack();
        await claimantResponseSpecActions.application();
        await claimantResponseSpecActions.statementOfTruthClaimantResponse();
        await claimantResponseSpecActions.submitClaimantResponse();
      },
      async () => {
        await claimantResponseSpecActions.confirm();
      },
      ccdEvents.CLAIMANT_RESPONSE_SPEC,
      { verifySuccessEvent: false, expectedState: CaseState.JUDICIAL_REFERRAL },
    );
  }

  async RespondInterProceed1vLIP() {
    const { claimantResponseSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await claimantResponseSpecActions.respondentResponseSpec();
        await claimantResponseSpecActions.defenceDocumentSpec();
        await claimantResponseSpecActions.dqIntermediateTrack();
        await claimantResponseSpecActions.statementOfTruthClaimantResponse();
        await claimantResponseSpecActions.submitClaimantResponse();
      },
      async () => {
        await claimantResponseSpecActions.confirm();
      },
      ccdEvents.CLAIMANT_RESPONSE_SPEC,
      { verifySuccessEvent: false, expectedState: CaseState.AWAITING_APPLICANT_INTENTION },
    );
  }

  async RespondMultiProceed1vLIP() {
    const { claimantResponseSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await claimantResponseSpecActions.respondentResponseSpec();
        await claimantResponseSpecActions.defenceDocumentSpec();
        await claimantResponseSpecActions.dqMultiTrack1vLIP();
        await claimantResponseSpecActions.statementOfTruthClaimantResponse();
        await claimantResponseSpecActions.submitClaimantResponse();
      },
      async () => {
        await claimantResponseSpecActions.confirm();
      },
      ccdEvents.CLAIMANT_RESPONSE_SPEC,
      { verifySuccessEvent: false, expectedState: CaseState.AWAITING_APPLICANT_INTENTION },
    );
  }

  async RespondMultiProceed1v2SS() {
    const { claimantResponseSpecActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await claimantResponseSpecActions.respondentResponse1v2SSSpec();
        await claimantResponseSpecActions.defenceDocumentSpec();
        await claimantResponseSpecActions.dqMultiTrack();
        await claimantResponseSpecActions.application();
        await claimantResponseSpecActions.statementOfTruthClaimantResponse();
        await claimantResponseSpecActions.submitClaimantResponse();
      },
      async () => {
        await claimantResponseSpecActions.confirm();
      },
      ccdEvents.CLAIMANT_RESPONSE_SPEC,
      { verifySuccessEvent: false, expectedState: CaseState.JUDICIAL_REFERRAL },
    );
  }

  async RequestForReconsideration() {
    const { requestForReconsiderationActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await requestForReconsiderationActions.enterReason();
        await requestForReconsiderationActions.submitRequestForReconsideration();
      },
      async () => {
        await requestForReconsiderationActions.confirmRequestForReconsideration();
      },
      ccdEvents.REQUEST_FOR_RECONSIDERATION,
      {
        verifySuccessEvent: false,
        expectedState: CaseState.CASE_PROGRESSION,
      },
    );
  }

  async SettleClaimMarkPaidInFull() {
    const { settleClaimMarkPaidFullActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await settleClaimMarkPaidFullActions.singleClaimant();
        await settleClaimMarkPaidFullActions.submitSettleClaim();
      },
      async () => {
        await settleClaimMarkPaidFullActions.confirmSettleClaimMarkPaidFull();
      },
      ccdEvents.SETTLE_CLAIM_MARK_PAID_FULL,
      { verifySuccessEvent: false, expectedState: CaseState.CASE_STAYED },
    );
  }

  async SettleClaimMarkPaidInFull2v1() {
    const { settleClaimMarkPaidFullActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await settleClaimMarkPaidFullActions.multipleClaimants();
        await settleClaimMarkPaidFullActions.submitSettleClaim();
      },
      async () => {
        await settleClaimMarkPaidFullActions.confirmSettleClaimMarkPaidFull();
      },
      ccdEvents.SETTLE_CLAIM_MARK_PAID_FULL,
      { verifySuccessEvent: false, expectedState: CaseState.CASE_STAYED },
    );
  }

  async EvidenceUploadPart36Fast() {
    const { evidenceUploadApplicantActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await evidenceUploadApplicantActions.evidenceUpload();
        await evidenceUploadApplicantActions.documentSelectionFastTrackPart36();
        await evidenceUploadApplicantActions.documentUploadPart36();
        await evidenceUploadApplicantActions.submitEvidenceUpload();
      },
      async () => {
        await evidenceUploadApplicantActions.evidenceUploadConfirm();
      },
      ccdEvents.EVIDENCE_UPLOAD_APPLICANT,
      { verifySuccessEvent: false, expectedState: CaseState.CASE_PROGRESSION },
    );
  }

  async EvidenceUploadSmall() {
    const { evidenceUploadApplicantActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await evidenceUploadApplicantActions.evidenceUpload();
        await evidenceUploadApplicantActions.documentSelectionSmallClaim();
        await evidenceUploadApplicantActions.documentUpload();
        await evidenceUploadApplicantActions.submitEvidenceUpload();
      },
      async () => {
        await evidenceUploadApplicantActions.evidenceUploadConfirm();
      },
      ccdEvents.EVIDENCE_UPLOAD_APPLICANT,
      {
        verifySuccessEvent: false,
        expectedState: CaseState.CASE_PROGRESSION,
      },
    );
  }

  async DiscontinueClaim1v1() {
    const { discontinueClaimClaimantActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await discontinueClaimClaimantActions.courtPermissionYes();
        await discontinueClaimClaimantActions.permissionGrantedYes();
        await discontinueClaimClaimantActions.fullDiscontinuance();
        await discontinueClaimClaimantActions.submitDiscontinueClaimPage();
      },
      async () => {
        await discontinueClaimClaimantActions.confirmDiscontinueClaimPage();
      },
      ccdEvents.DISCONTINUE_CLAIM_CLAIMANT,
      { verifySuccessEvent: false, expectedState: CaseState.IN_MEDIATION },
    );
  }

  async DiscontinueClaim1v2DS() {
    const { discontinueClaimClaimantActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await discontinueClaimClaimantActions.courtPermissionYes();
        await discontinueClaimClaimantActions.permissionGrantedYes();
        await discontinueClaimClaimantActions.selectDiscontinueAgainstBothDefendantsYes();
        await discontinueClaimClaimantActions.fullDiscontinuance();
        await discontinueClaimClaimantActions.submitDiscontinueClaimPage();
      },
      async () => {
        await discontinueClaimClaimantActions.confirmDiscontinueClaimPage();
      },
      ccdEvents.DISCONTINUE_CLAIM_CLAIMANT,
      { verifySuccessEvent: false, expectedState: CaseState.IN_MEDIATION },
    );
  }

  async DiscontinueClaim2v1() {
    const { discontinueClaimClaimantActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await discontinueClaimClaimantActions.selectBothClaimantsDiscontinuing();
        await discontinueClaimClaimantActions.courtPermissionYes();
        await discontinueClaimClaimantActions.permissionGrantedYes();
        await discontinueClaimClaimantActions.fullDiscontinuance();
        await discontinueClaimClaimantActions.submitDiscontinueClaimPage();
      },
      async () => {
        await discontinueClaimClaimantActions.confirmDiscontinueClaimPage();
      },
      ccdEvents.DISCONTINUE_CLAIM_CLAIMANT,
      { verifySuccessEvent: false, expectedState: CaseState.IN_MEDIATION },
    );
  }

  async EvidenceUploadFast() {
    const { evidenceUploadApplicantActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await evidenceUploadApplicantActions.evidenceUpload();
        await evidenceUploadApplicantActions.documentSelectionFastTrack();
        await evidenceUploadApplicantActions.documentUpload();
        await evidenceUploadApplicantActions.submitEvidenceUpload();
      },
      async () => {
        await evidenceUploadApplicantActions.evidenceUploadConfirm();
      },
      ccdEvents.EVIDENCE_UPLOAD_APPLICANT,
      {
        verifySuccessEvent: false,
        expectedState: CaseState.CASE_PROGRESSION,
      },
    );
  }

  async EvidenceUploadBundle() {
    const { evidenceUploadApplicantActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await evidenceUploadApplicantActions.evidenceUpload();
        await evidenceUploadApplicantActions.documentSelectionFastTrackBundle();
        await evidenceUploadApplicantActions.documentUploadBundle();
        await evidenceUploadApplicantActions.submitEvidenceUpload();
      },
      async () => {
        await evidenceUploadApplicantActions.evidenceUploadConfirm();
      },
      ccdEvents.EVIDENCE_UPLOAD_APPLICANT,
      { verifySuccessEvent: false, expectedState: CaseState.PREPARE_FOR_HEARING_CONDUCT_HEARING },
    );
  }

  async RaiseANewQuery() {
    const { queryManagementActions } = this.claimantSolicitorActionsFactory;
    await super.retryQueryManagementEvent(
      async () => {
        await queryManagementActions.raiseANewQuery();
        await queryManagementActions.enterQueryDetailsNew();
        await queryManagementActions.reviewQueryDetails();
      },
      async () => {
        await queryManagementActions.confirmQuery();
      },
      ccdEvents.QUERY_MANAGEMENT_RAISE,
      { expectedState: CaseState.CASE_PROGRESSION },
    );
  }

  async RaiseANewQueryWithHearing() {
    const { queryManagementActions } = this.claimantSolicitorActionsFactory;
    await super.retryQueryManagementEvent(
      async () => {
        await queryManagementActions.raiseANewQuery();
        await queryManagementActions.enterQueryDetailsHearing();
        await queryManagementActions.reviewQueryDetails();
      },
      async () => {
        await queryManagementActions.confirmQuery();
      },
      ccdEvents.QUERY_MANAGEMENT_RAISE,
      { expectedState: CaseState.CASE_PROGRESSION },
    );
  }

  async RaiseFollowUpQuery() {
    const { queryManagementActions } = this.claimantSolicitorActionsFactory;
    await super.retryQueryManagementEvent(
      async () => {
        await queryManagementActions.askFollowUpQuestion();
        await queryManagementActions.enterQueryDetailsFollowup();
        await queryManagementActions.reviewQueryDetailsFollowup();
      },
      async () => {
        await queryManagementActions.confirmQuery();
      },
    );
  }

  async CancelUnissuedClaim() {
    const { cancelUnissuedClaimActions } = this.claimantSolicitorActionsFactory;
    await super.retryCCDEvent(
      async () => {
        await cancelUnissuedClaimActions.cancelUnissuedClaimReason();
        await cancelUnissuedClaimActions.submitCancelUnissuedClaim();
      },
      async () => {
        await cancelUnissuedClaimActions.confirmCancelUnissuedClaim();
      },
      ccdEvents.CANCEL_UNISSUED_CLAIM,
      { verifySuccessEvent: false, expectedState: CaseState.UNISSUED_CLAIM_CANCELLED },
    );
  }
}
