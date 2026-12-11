import { claimantSolicitorCredentials } from '../../../../civilConfig.ts';
import { CcdApiHelper } from '../../../../helpers/CcdApiHelper.ts';

// Cancels the unissued claim (CANCEL_UNISSUED_CLAIM, "Cancel unissued claim") as the claimant's solicitor through the
// CCD API, instead of the event's page in XUI, with the same answer as the UI
export class CancelUnissuedClaim {
  private ccdApiHelper = new CcdApiHelper();

  async submit(caseId: string, reason: string) {
    await this.ccdApiHelper.submitEventThroughPages(claimantSolicitorCredentials, 'CANCEL_UNISSUED_CLAIM', caseId, [
      { page: 'CancelUnissuedClaimReason', answers: { cancelUnissuedClaimReason: reason } },
    ]);
    console.log(`CANCEL_UNISSUED_CLAIM submitted through the API on case ${caseId}`);
  }
}
