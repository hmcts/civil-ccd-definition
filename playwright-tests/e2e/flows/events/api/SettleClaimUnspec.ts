import { claimantSolicitorCredentials } from '../../../../civilConfig.ts';
import { CcdApiHelper } from '../../../../helpers/CcdApiHelper.ts';

// Settles the unspecified claim before the defendants are notified of its details (SETTLE_CLAIM_UNSPEC, "Settle this
// claim") as the claimant's solicitor through the CCD API, instead of the event's page in XUI, with the same answer as
// the UI. civil-service stays the case (CASE_STAYED).
export class SettleClaimUnspec {
  private ccdApiHelper = new CcdApiHelper();

  async submit(caseId: string) {
    await this.ccdApiHelper.submitEventThroughPages(claimantSolicitorCredentials, 'SETTLE_CLAIM_UNSPEC', caseId, [
      { page: 'ConfirmSettlement', answers: { markPaidConsent: 'YES' } },
    ]);
    console.log(`SETTLE_CLAIM_UNSPEC submitted through the API on case ${caseId}`);
  }
}
