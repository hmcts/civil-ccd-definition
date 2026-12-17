import BaseDataBuilderFactory from '../../../base/base-data-builder-factory';
import AcknowledgeClaimDataBuilder from './acknowledge-claim/unspec/acknowledge-claim-data-builder';
import AddDefendantLitigationFriendDataBuilder from './add-defendant-litigation-friend/unspec/add-defendant-litigation-friend-data-builder';
import AddOrAmendClaimDocumentsDataBuilder from './add-or-amend-claim-documents/unspec/add-or-amend-claim-documents-data-builder';
import ClaimantResponseDataBuilder from './claimant-response/unspec/claimant-response-data-builder';
import ClaimantResponseSpecDataBuilder from './claimant-response/lr-spec/claimant-response-spec-data-builder';
import CreateAPBAPaymentDataBuilder from '../common/create-apba-payment/create-apba-payment-data-builder.ts';
import DefendantResponseDataBuilder from './defendant-response/unspec/defendant-response-data-builder';
import DefendantResponseSpecDataBuilder from './defendant-response/lr-spec/defendant-response-spec-data-builder';
import EvidenceUploadApplicantDataBuilder from './evidence-upload-applicant/evidence-upload-applicant-data-builder';
import EvidenceUploadRespondentDataBuilder from './evidence-upload-respondent/evidence-upload-respondent-data-builder';
import CreateClaimSpecDataBuilder from './create-claim/lr-spec/create-claim-spec-data-builder';
import CreateClaimDataBuilder from './create-claim/unspec/create-claim-data-builder';
import InformAgreedExtensionDateDataBuilder from './inform-agreed-extension-date/unspec/inform-agreed-extension-date-data-builder';
import InformAgreedExtensionDateSpecDataBuilder from './inform-agreed-extension-date/lr-spec/inform-agreed-extension-date-spec-data-builder';
import InitiateGeneralApplicationDataBuilder from './initiate-general-application/initiate-general-application-data-builder';
import ManageContactInformationDataBuilder from '../common/manage-contact-information/manage-contact-information-data-builder';
import NoticeOfChangeDataBuilder from './notice-of-change/notice-of-change-data-builder';
import NotifyClaimDataBuilder from './notify-claim/unspec/notify-claim-data-builder';
import NotifyClaimDetailsDataBuilder from './notify-claim-details/unspec/notify-claim-details-data-builder';
import QueryManagementRaiseDataBuilder from '../common/query-management-raise/query-management-raise-data-builder';
import QueryManagementRespondDataBuilder from '../common/query-management-respond/query-management-respond-data-builder';
import RequestForReconsiderationDataBuilder from './request-for-reconsideration/lr-spec/request-for-reconsideration-data-builder';
import CreateClaimSpecAfterPaymentDataBuilder from './create-claim-after-payment/lr-spec/create-claim-spec-after-payment-data-builder';
import CreateClaimAfterPaymentDataBuilder from './create-claim-after-payment/unspec/create-claim-after-payment-data-builder';
import DefaultJudgementDataBuilder from './default-judgement/unspec/default-judgement-data-builder.ts';
import DefaultJudgementSpecDataBuilder from './default-judgement/lr-spec/default-judgement-spec-data-builder.ts';
import JudgmentPaidInFullDataBuilder from './judgment-paid-in-full/lr-spec/judgment-paid-in-full-data-builder';
import SettleClaimDataBuilder from './settle-claim/lr-spec/settle-claim-data-builder';
import SettleClaimUnspecDataBuilder from './settle-claim/unspec/settle-claim-unspec-data-builder';
import CancelUnissuedClaimDataBuilder from './cancel-unissued-claim/cancel-unissued-claim-data-builder';
import DiscontinueClaimDataBuilder from './discontinue-claim/lr-spec/discontinue-claim-data-builder';
import UploadMediationDocumentsDataBuilder from './upload-mediation-documents/lr-spec/upload-mediation-documents-data-builder';
import TrialReadinessDataBuilder from './trial-readiness/trial-readiness-data-builder';

export default class ClaimantDefendantSolicitorDataBuilderFactory extends BaseDataBuilderFactory {
  get acknowledgeClaimDataBuilder() {
    return new AcknowledgeClaimDataBuilder(this.requestsFactory, this.testData);
  }

  get addOrAmendClaimDocumentsDataBuilder() {
    return new AddOrAmendClaimDocumentsDataBuilder(this.requestsFactory, this.testData);
  }

  get addDefendantLitigationFriendDataBuilder() {
    return new AddDefendantLitigationFriendDataBuilder(this.requestsFactory, this.testData);
  }

  get createClaimDataBuilder() {
    return new CreateClaimDataBuilder(this.requestsFactory, this.testData);
  }

  get createClaimSpecDataBuilder() {
    return new CreateClaimSpecDataBuilder(this.requestsFactory, this.testData);
  }

  get notifyClaimDataBuilder() {
    return new NotifyClaimDataBuilder(this.requestsFactory, this.testData);
  }

  get notifyClaimDetailsDataBuilder() {
    return new NotifyClaimDetailsDataBuilder(this.requestsFactory, this.testData);
  }

  get defendantResponseDataBuilder() {
    return new DefendantResponseDataBuilder(this.requestsFactory, this.testData);
  }

  get defendantResponseSpecDataBuilder() {
    return new DefendantResponseSpecDataBuilder(this.requestsFactory, this.testData);
  }

  get evidenceUploadApplicantDataBuilder() {
    return new EvidenceUploadApplicantDataBuilder(this.requestsFactory, this.testData);
  }

  get evidenceUploadRespondentDataBuilder() {
    return new EvidenceUploadRespondentDataBuilder(this.requestsFactory, this.testData);
  }

  get claimantResponseDataBuilder() {
    return new ClaimantResponseDataBuilder(this.requestsFactory, this.testData);
  }

  get claimantResponseSpecDataBuilder() {
    return new ClaimantResponseSpecDataBuilder(this.requestsFactory, this.testData);
  }

  get informAgreedExtensionDateDataBuilder() {
    return new InformAgreedExtensionDateDataBuilder(this.requestsFactory, this.testData);
  }

  get informAgreedExtensionDateSpecDataBuilder() {
    return new InformAgreedExtensionDateSpecDataBuilder(this.requestsFactory, this.testData);
  }

  get initiateGeneralApplicationDataBuilder() {
    return new InitiateGeneralApplicationDataBuilder(this.requestsFactory, this.testData);
  }

  get manageContactInformationDataBuilder() {
    return new ManageContactInformationDataBuilder(this.requestsFactory, this.testData);
  }

  get noticeOfChangeDataBuilder() {
    return new NoticeOfChangeDataBuilder(this.requestsFactory, this.testData);
  }

  get queryManagementRaiseDataBuilder() {
    return new QueryManagementRaiseDataBuilder(this.requestsFactory, this.testData);
  }

  get queryManagementRespondDataBuilder() {
    return new QueryManagementRespondDataBuilder(this.requestsFactory, this.testData);
  }

  get createClaimAfterPaymentDataBuilder() {
    return new CreateClaimAfterPaymentDataBuilder(this.requestsFactory, this.testData);
  }

  get createClaimSpecAfterPaymentDataBuilder() {
    return new CreateClaimSpecAfterPaymentDataBuilder(this.requestsFactory, this.testData);
  }

  get createAPBAPaymentDataBuilder() {
    return new CreateAPBAPaymentDataBuilder(this.requestsFactory, this.testData);
  }

  get defaultJudgementDataBuilder() {
    return new DefaultJudgementDataBuilder(this.requestsFactory, this.testData);
  }

  get defaultJudgementSpecDataBuilder() {
    return new DefaultJudgementSpecDataBuilder(this.requestsFactory, this.testData);
  }

  get judgmentPaidInFullDataBuilder() {
    return new JudgmentPaidInFullDataBuilder(this.requestsFactory, this.testData);
  }

  get uploadMediationDocumentsDataBuilder() {
    return new UploadMediationDocumentsDataBuilder(this.requestsFactory, this.testData);
  }

  get trialReadinessDataBuilder() {
    return new TrialReadinessDataBuilder(this.requestsFactory, this.testData);
  }

  get settleClaimDataBuilder() {
    return new SettleClaimDataBuilder(this.requestsFactory, this.testData);
  }

  get settleClaimUnspecDataBuilder() {
    return new SettleClaimUnspecDataBuilder(this.requestsFactory, this.testData);
  }

  get cancelUnissuedClaimDataBuilder() {
    return new CancelUnissuedClaimDataBuilder(this.requestsFactory, this.testData);
  }

  get discontinueClaimDataBuilder() {
    return new DiscontinueClaimDataBuilder(this.requestsFactory, this.testData);
  }

  get requestForReconsiderationDataBuilder() {
    return new RequestForReconsiderationDataBuilder(this.requestsFactory, this.testData);
  }
}
