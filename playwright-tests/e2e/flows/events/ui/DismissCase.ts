import { expect, Page } from '@playwright/test';
import { PageHelper } from '../../../../helpers/PageHelper';

// The hearing centre admin dismissing the case (event DISMISS_CASE, "Dismiss case"), which moves it to CASE_DISMISSED
// ("Claim Dismissed"). civil-service clears the hearing details and any requested judgment and tells the parties. The
// parties can still see the case but not act on it. The event has one page, which only explains this, and no check your
// answers page.
export class DismissCase {
  private pageHelper: PageHelper;

  constructor(public page: Page) {
    this.pageHelper = new PageHelper(this.page);
  }

  async submit() {
    await this.pageHelper.selectNextStep('Dismiss case');

    await expect(this.page.getByText('This case will be dismissed.')).toBeVisible();
    await this.pageHelper.submitEvent();

    await this.pageHelper.closeConfirmationPage('The case has been dismissed');
  }
}
