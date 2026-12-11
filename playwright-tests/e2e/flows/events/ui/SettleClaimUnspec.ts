import { expect, Page } from '@playwright/test';
import { PageHelper } from '../../../../helpers/PageHelper';

// The claimant's solicitor settling an unspecified claim before the defendants are notified of its details (event
// SETTLE_CLAIM_UNSPEC, "Settle this claim"). It is offered in CASE_ISSUED and AWAITING_CASE_DETAILS_NOTIFICATION; later
// on the claimant's solicitor's "Settle this claim" is SETTLE_CLAIM_MARK_PAID_FULL. The one page asks them to confirm
// the claim is settled; then check your answers. As for SETTLE_CLAIM_MARK_PAID_FULL, civil-service stays the case
// (CASE_STAYED), keeps the state it was in (preStayState) and tells the defendant (UNSPEC_CLAIM_SETTLED_NOTIFICATION).
// The event is only granted to users in the -nonprod definition files, so it is on PR previews but not AAT.
export class SettleClaimUnspec {
  private pageHelper: PageHelper;

  constructor(public page: Page) {
    this.pageHelper = new PageHelper(this.page);
  }

  async submit() {
    await this.pageHelper.selectNextStep('Settle this claim');

    await expect(this.page.getByText('Confirm settle this claim').first()).toBeVisible();
    await this.page.locator('#markPaidConsent-YES').check();
    await this.pageHelper.continueToNextPage();

    // Check your answers and submit
    await this.pageHelper.submitEvent();
    await this.pageHelper.closeConfirmationPage('This claim has been marked as settled');
  }
}
