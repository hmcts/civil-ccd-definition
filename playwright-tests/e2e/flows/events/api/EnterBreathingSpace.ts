import { CcdApiHelper } from '../../../../helpers/CcdApiHelper.ts';
import { sessionUsers, SessionUserKey } from '../../../../helpers/SessionHelper.ts';
import { ccdDate, EnterBreathingSpaceAnswers } from '../shared_api_ui/breathingSpaceSpecs.ts';

// Puts the claim into breathing space (ENTER_BREATHING_SPACE_SPEC, "Enter Breathing Space") as the claimant's
// solicitor or court staff through the CCD API, instead of the event's page in XUI, with the same answers as the UI
export class EnterBreathingSpace {
  private ccdApiHelper = new CcdApiHelper();

  async submit(caseId: string, user: SessionUserKey, answers: EnterBreathingSpaceAnswers) {
    await this.ccdApiHelper.submitEventThroughPages(sessionUsers[user].credentials, 'ENTER_BREATHING_SPACE_SPEC', caseId, [
      {
        page: 'EnterBreathingSpaceInfo',
        answers: {
          enterBreathing: { type: answers.type, reference: answers.reference, start: ccdDate(answers.start) },
        },
      },
    ]);
    console.log(`ENTER_BREATHING_SPACE_SPEC submitted through the API as ${sessionUsers[user].credentials.name} on case ${caseId}`);
  }
}
