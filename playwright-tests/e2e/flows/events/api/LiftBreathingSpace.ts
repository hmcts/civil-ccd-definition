import { CcdApiHelper } from '../../../../helpers/CcdApiHelper.ts';
import { sessionUsers, SessionUserKey } from '../../../../helpers/SessionHelper.ts';
import { ccdDate, LiftBreathingSpaceAnswers } from '../shared_api_ui/breathingSpaceSpecs.ts';

// Lifts the claim's breathing space (LIFT_BREATHING_SPACE_SPEC, "Lift Breathing Space") as the claimant's solicitor or
// court staff through the CCD API, instead of the event's page in XUI, with the same answers as the UI. The end date
// civil-service fills in as the event starts is replaced, as the UI does.
export class LiftBreathingSpace {
  private ccdApiHelper = new CcdApiHelper();

  async submit(caseId: string, user: SessionUserKey, answers: LiftBreathingSpaceAnswers) {
    await this.ccdApiHelper.submitEventThroughPages(sessionUsers[user].credentials, 'LIFT_BREATHING_SPACE_SPEC', caseId, [
      {
        page: 'LiftBreathingSpaceInfo',
        answers: {
          liftBreathing: { expectedEnd: ccdDate(answers.expectedEnd), reasonToLift: answers.reasonToLift },
        },
      },
    ]);
    console.log(`LIFT_BREATHING_SPACE_SPEC submitted through the API as ${sessionUsers[user].credentials.name} on case ${caseId}`);
  }
}
