import { expect } from '@playwright/test';
import * as ui from '../../flows/events/ui/index.ts';
import * as api from '../../flows/events/api/index.ts';
import caseStates from '../../../enums/caseStates.ts';
import { BreathingSpace, BreathingSpaceBy, BreathingSpaceLift, BreathingSpaceType } from '../../../enums/breathingSpace.ts';
import { SessionUserKey } from '../../../helpers/SessionHelper.ts';
import {
  ccdDate,
  enterBreathingSpaceAnswers,
  liftBreathingSpaceAnswers,
} from '../../flows/events/shared_api_ui/breathingSpaceSpecs.ts';
import { JourneyContext, JourneyStep, insertAfterStep } from '../journeyRunner.ts';

// The parts of a journey's settings that breathing space uses
export interface BreathingSpaceClaim {
  // BREATHING_SPACE: which breathing space the claim enters, or undefined when it does not
  breathingSpace?: string;
  // BREATHING_SPACE_LIFT: when the (last) breathing space is lifted
  breathingSpaceLift: string;
  // BREATHING_SPACE_BY: who enters and lifts it
  breathingSpaceBy: string;
  // BREATHING_SPACE_AFTER: the step it follows
  breathingSpaceAfter: string;
}

// The states Next step offers "Enter Breathing Space" in (ENTER_BREATHING_SPACE_SPEC's PreConditionState(s)).
// "Lift Breathing Space" is offered in any state.
const enterOfferedIn = [
  caseStates.AWAITING_RESPONDENT_ACKNOWLEDGEMENT,
  caseStates.AWAITING_APPLICANT_INTENTION,
  caseStates.IN_MEDIATION,
  caseStates.CASE_PROGRESSION,
  caseStates.HEARING_READINESS,
  caseStates.PREPARE_FOR_HEARING_CONDUCT_HEARING,
  caseStates.DECISION_OUTCOME,
  caseStates.All_FINAL_ORDERS_ISSUED,
];

// Adds breathing space to a journey's steps, after the BREATHING_SPACE_AFTER step: the claim enters breathing space and
// it is lifted (ENTER_BREATHING_SPACE and LIFT_BREATHING_SPACE). With BREATHING_SPACE=BOTH it then enters a second
// one, a mental health crisis moratorium, which is lifted too (ENTER_BREATHING_SPACE_2 and LIFT_BREATHING_SPACE_2).
// civil-service only allows one breathing space for each defendant, so BOTH needs two defendants (a settings rule
// checks that), and the first is lifted today, as a claim cannot enter a second while the first is active.
//
// BREATHING_SPACE_LIFT=FUTURE lifts the last breathing space a week from today, which leaves it active with the lift
// pending: the journey carries on with the claim in breathing space. Breathing space only stops default judgment, which
// cannot be used with it.
//
// The steps are done by the claimant's solicitor, or a CTSC admin with BREATHING_SPACE_BY=CTSC_ADMIN. They are skipped
// where the step they follow is, and the claim's state does not change. Without BREATHING_SPACE the journey still
// lists one ENTER_BREATHING_SPACE step, skipped with the reason, as it does for other switched-off steps.
export function withBreathingSpace(c: BreathingSpaceClaim, ctx: JourneyContext, steps: JourneyStep[]): JourneyStep[] {
  const user: SessionUserKey = c.breathingSpaceBy === BreathingSpaceBy.CTSC_ADMIN ? 'ctscAdmin' : 'claimantSolicitor';
  return insertAfterStep(steps, {
    setting: 'BREATHING_SPACE_AFTER',
    after: c.breathingSpaceAfter,
    placeholder: { name: 'ENTER_BREATHING_SPACE', title: 'The claim enters breathing space.', user },
    on: c.breathingSpace !== undefined,
    off: 'Breathing space is switched off (set BREATHING_SPACE to STANDARD, MENTAL_HEALTH or BOTH to run it)',
    build: (anchor) => {
      const futureLift = c.breathingSpaceLift === BreathingSpaceLift.FUTURE;
      if (c.breathingSpace === BreathingSpace.BOTH) {
        return [
          enterStep(ctx, user, anchor, 1, 'STANDARD'),
          liftStep(ctx, user, anchor, 1, false),
          enterStep(ctx, user, anchor, 2, 'MENTAL_HEALTH'),
          liftStep(ctx, user, anchor, 2, futureLift),
        ];
      }
      const type = c.breathingSpace as BreathingSpaceType;
      return [enterStep(ctx, user, anchor, 1, type), liftStep(ctx, user, anchor, 1, futureLift)];
    },
  });
}

const typeLabel = (type: BreathingSpaceType) => (type === 'STANDARD' ? 'a standard breathing space' : 'a mental health crisis moratorium');
const stepName = (base: string, number: 1 | 2) => (number === 1 ? base : `${base}_2`);

// The claim enters breathing space. The first is saved for Defendant 1 and the second for Defendant 2.
function enterStep(ctx: JourneyContext, user: SessionUserKey, anchor: JourneyStep, number: 1 | 2, type: BreathingSpaceType): JourneyStep {
  return {
    name: stepName('ENTER_BREATHING_SPACE', number),
    group: 'BREATHING_SPACE',
    title: `The claim enters ${typeLabel(type)}.`,
    user,
    skipIf: anchor.skipIf,
    run: async ({ page, storageState }) => {
      const stateBefore = ctx.lastStateReached;
      expect(
        stateBefore === undefined || enterOfferedIn.includes(stateBefore),
        `A claim in ${stateBefore} cannot enter breathing space. Set BREATHING_SPACE_AFTER to a step that leaves it in one of ${enterOfferedIn.join(', ')}.`,
      ).toBeTruthy();
      const answers = enterBreathingSpaceAnswers(type);
      await ctx.submitEvent(page, storageState, {
        api: () => new api.EnterBreathingSpace().submit(ctx.caseId, user, answers),
        ui: () => new ui.EnterBreathingSpace(page).submit(answers),
        businessProcess: 'ENTER_BREATHING_SPACE_SPEC',
        expectState: stateBefore,
      });

      const caseData = await ctx.testingEndpointHelper.getCaseData(ctx.caseId);
      const saved = { type: answers.type, reference: answers.reference, start: ccdDate(answers.start) };
      expect(caseData.breathingSpaceActive, 'The claim is not in breathing space').toBe('Yes');
      expect(caseData.storedBreathingSpace ?? [], 'The breathing space was not added to the claim\'s breathing spaces').toHaveLength(number);
      expect(caseData[`breathingSpaceDefendant${number}Details`], `The breathing space was not saved for Defendant ${number}`).toMatchObject(saved);
    },
  };
}

// The claim's breathing space is lifted, today or (future) a week from today
function liftStep(ctx: JourneyContext, user: SessionUserKey, anchor: JourneyStep, number: 1 | 2, future: boolean): JourneyStep {
  return {
    name: stepName('LIFT_BREATHING_SPACE', number),
    group: 'BREATHING_SPACE',
    title: future ? 'The breathing space is lifted from a week today.' : 'The breathing space is lifted.',
    user,
    skipIf: anchor.skipIf,
    run: async ({ page, storageState }) => {
      const stateBefore = ctx.lastStateReached;
      const answers = liftBreathingSpaceAnswers(future);
      await ctx.submitEvent(page, storageState, {
        api: () => new api.LiftBreathingSpace().submit(ctx.caseId, user, answers),
        ui: () => new ui.LiftBreathingSpace(page).submit(answers, future),
        // A future lift starts no process: civil-service's scheduler lifts it on the day
        businessProcess: future ? undefined : 'LIFT_BREATHING_SPACE_SPEC',
        expectState: stateBefore,
      });

      const caseData = await ctx.testingEndpointHelper.getCaseData(ctx.caseId);
      if (future) {
        expect(caseData.breathingSpaceActive, 'The breathing space should stay active until it lifts').toBe('Yes');
        expect(caseData.breathingSpaceLiftPending, 'The breathing space has no lift pending').toBe('Yes');
      } else {
        expect(caseData.breathingSpaceActive, 'The breathing space was not lifted').toBe('No');
        expect(caseData.breathingSpaceLiftPending, 'The breathing space still has a lift pending').toBe('No');
      }
      expect(caseData[`breathingSpaceDefendant${number}Details`], `The lift was not saved for Defendant ${number}'s breathing space`).toMatchObject({
        expectedEnd: ccdDate(answers.expectedEnd),
        reasonToLift: answers.reasonToLift,
      });
    },
  };
}
