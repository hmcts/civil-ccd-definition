import { expect, Page } from '@playwright/test';
import { PageHelper } from '../../../../helpers/PageHelper';

// The ctsc and hearing admin can remove documents from a claim (event
// REMOVE_DOCUMENT, "Remove document"), which is offered at any state
// The event leaves the claim in its original state.
export class RemoveDocument {
  private pageHelper: PageHelper;

  constructor(public page: Page) {
    this.pageHelper = new PageHelper(this.page);
  }

  async submit(documentName: string) {
    await this.pageHelper.selectNextStep('Remove document');

    // Each listed document is a div whose ID starts documentToKeepCollection_ (documentToKeepCollection_0_0 ...). XUI
    // repeats that ID on a div inside it, so the item is the one with the title bar, which holds its Remove button.
    const item = this.page
      .locator('[id^="documentToKeepCollection_"]')
      .filter({ has: this.page.locator('.collection-title') })
      .filter({ hasText: documentName });
    await expect(item, `${documentName} must be exactly one of the documents Remove document lists`).toHaveCount(1);
    await item.getByRole('button', { name: /^Remove Document/ }).click();
    // XUI asks to confirm removing the item
    await this.page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
    await expect(item).toHaveCount(0);
    await this.pageHelper.continueToNextPage();
    await this.pageHelper.submitEventAcceptingWarning(documentName);
    await this.page.waitForURL((url) => !url.pathname.includes('/trigger/'));
  }
}
