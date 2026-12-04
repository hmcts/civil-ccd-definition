import { Page } from '@playwright/test';
import { PageHelper } from '../../../../helpers/PageHelper';
import { EnterBreathingSpaceAnswers } from '../shared_api_ui/breathingSpaceSpecs.ts';

// The claimant's solicitor or court staff putting the claim into breathing space (event ENTER_BREATHING_SPACE_SPEC,
// "Enter Breathing Space", which despite its name is used for both specified and unspecified claims). One page: the
// type (standard or mental health crisis moratorium), a reference and when it started, which civil-service checks is
// today or before. Then a check your answers page.
//
// civil-service refuses to start the event while the claim is in breathing space, or once every defendant has had one
// (one breathing space per defendant). It adds the breathing space to storedBreathingSpace, sets breathingSpaceActive,
// and starts the ENTER_BREATHING_SPACE_SPEC process to notify the parties. The claim's state does not change.
export class EnterBreathingSpace {
  private pageHelper: PageHelper;

  constructor(public page: Page) {
    this.pageHelper = new PageHelper(this.page);
  }

  async submit(answers: EnterBreathingSpaceAnswers) {
    await this.pageHelper.selectNextStep('Enter Breathing Space');

    await this.pageHelper.checkUntilChecked(this.page.locator(`#enterBreathing_type-${answers.type}`));
    await this.page.locator('#enterBreathing_reference').fill(answers.reference);
    await this.pageHelper.fillDate('enterBreathing_start', answers.start);
    await this.pageHelper.continueToNextPage();

    // Check your answers
    await this.pageHelper.submitEvent();
    await this.pageHelper.closeConfirmationPage('Breathing Space Entered');
  }
}
