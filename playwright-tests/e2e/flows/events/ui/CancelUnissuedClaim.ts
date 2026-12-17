import { expect, Page } from '@playwright/test';
import { PageHelper } from '../../../../helpers/PageHelper';

// The claimant's solicitor cancelling a claim before it is issued (event CANCEL_UNISSUED_CLAIM, "Cancel unissued
// claim"). It is only offered in PENDING_CASE_ISSUED, while the claim fee is unpaid, and civil-service only allows it
// on a 1v1 claim with no business process running. The one page warns that a cancelled claim is not issued and can't
// be acted on, and asks for an optional reason (up to 200 characters); then check your answers. civil-service saves the
// reason and today's date, and its CANCEL_UNISSUED_CLAIM business process moves the claim to UNISSUED_CLAIM_CANCELLED.
// The event is only granted to users in the -nonprod definition files, so it is on PR previews but not AAT.
export class CancelUnissuedClaim {
  private pageHelper: PageHelper;

  constructor(public page: Page) {
    this.pageHelper = new PageHelper(this.page);
  }

  async submit(reason: string) {
    await this.pageHelper.selectNextStep('Cancel unissued claim');

    await expect(this.page.getByText('If you cancel the claim it will not be issued.')).toBeVisible();
    await this.page.locator('#cancelUnissuedClaimReason').fill(reason);
    await this.pageHelper.continueToNextPage();

    // Check your answers and submit
    await this.pageHelper.submitEvent();
    await this.pageHelper.closeConfirmationPage('This claim has been cancelled');
  }
}
