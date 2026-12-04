import { Page } from '@playwright/test';
import { PageHelper } from '../../../../helpers/PageHelper';
import { LiftBreathingSpaceAnswers } from '../shared_api_ui/breathingSpaceSpecs.ts';

// The claimant's solicitor or court staff lifting the claim's breathing space (event LIFT_BREATHING_SPACE_SPEC, "Lift
// Breathing Space", used for both specified and unspecified claims). One page: when it is expected to end and why it is
// being lifted. Then a check your answers page.
//
// civil-service fills in the end date as the event starts (60 days after the start for a standard breathing space,
// otherwise today), so it is cleared before the test's date is typed. It checks the end is after the start, and that a
// standard breathing space lasts no more than 60 days. An end of today or before lifts it straight away (breathingSpace
// Active No) and starts the LIFT_BREATHING_SPACE_SPEC process; a later end leaves it active with the lift pending
// (breathingSpaceLiftPending Yes) until civil-service's scheduler lifts it on that date. The confirmation says which.
export class LiftBreathingSpace {
  private pageHelper: PageHelper;

  constructor(public page: Page) {
    this.pageHelper = new PageHelper(this.page);
  }

  async submit(answers: LiftBreathingSpaceAnswers, future: boolean) {
    await this.pageHelper.selectNextStep('Lift Breathing Space');

    for (const part of ['day', 'month', 'year']) {
      await this.page.locator(`#liftBreathing_expectedEnd-${part}:visible`).clear();
    }
    await this.pageHelper.fillDate('liftBreathing_expectedEnd', answers.expectedEnd);
    await this.page.locator('#liftBreathing_reasonToLift').fill(answers.reasonToLift);
    await this.pageHelper.continueToNextPage();

    // Check your answers
    await this.pageHelper.submitEvent();
    await this.pageHelper.closeConfirmationPage(future ? 'Breathing space will lift on' : 'Breathing Space lifted');
  }
}
