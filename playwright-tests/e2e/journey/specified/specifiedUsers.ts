import { selectedScenarios } from '../../../scenarios/specifiedScenarios.ts';
import { SessionUserKey } from '../../../helpers/SessionHelper.ts';
import { JourneyContext, planJourney } from '../journeyRunner.ts';
import { specifiedConfig } from './specifiedConfig.ts';
import { specifiedSteps } from './specifiedSteps.ts';

// Everyone who runs a step that will actually run in any of the run's specified scenarios (a step that does not apply to a scenario's claim
// is left out)
export function specifiedSessionUsers(): Set<SessionUserKey> {
  const users = new Set<SessionUserKey>();
  for (const scenario of selectedScenarios()) {
    const steps = specifiedSteps(specifiedConfig(scenario.env), new JourneyContext(undefined));
    // Only the steps that will actually run: a step the claim leaves out (skipIf), or one after STOP_AFTER_TEST, does
    // not need its user signed in. This lets a scoped run (e.g. STOP_AFTER_TEST=RESPOND_TO_CLAIM_DEFENDANT1) avoid
    // requiring users it never reaches, such as the judge or hearing centre admin.
    for (const planned of planJourney(steps, scenario.env.STOP_AFTER_TEST).plannedSteps) {
      if (planned.leftOutBecause === undefined) {
        users.add(planned.step.user);
      }
    }
  }
  return users;
}
