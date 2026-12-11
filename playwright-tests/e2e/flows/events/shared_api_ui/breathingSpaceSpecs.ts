import moment from 'moment';
import { BreathingSpaceType } from '../../../../enums/breathingSpace.ts';

// What is entered for a breathing space and its lift (ENTER_BREATHING_SPACE_SPEC and LIFT_BREATHING_SPACE_SPEC), the
// same in the UI and API versions.
//
// civil-service checks the dates: a breathing space must have started today or before, its end must be after its
// start, and a standard one cannot last more than 60 days. So each breathing space started a week ago, which lets it be
// lifted today or a week from today.

export interface EnterBreathingSpaceAnswers {
  type: BreathingSpaceType;
  reference: string;
  start: moment.Moment;
}

export interface LiftBreathingSpaceAnswers {
  expectedEnd: moment.Moment;
  reasonToLift: string;
}

export function enterBreathingSpaceAnswers(type: BreathingSpaceType): EnterBreathingSpaceAnswers {
  return {
    type,
    reference: type === 'STANDARD' ? 'refStandard1234' : 'refMental1234',
    start: moment().subtract(7, 'days'),
  };
}

export function liftBreathingSpaceAnswers(future: boolean): LiftBreathingSpaceAnswers {
  return {
    expectedEnd: future ? moment().add(7, 'days') : moment(),
    reasonToLift: 'Breathing space has ended',
  };
}

// A date as CCD saves it
export function ccdDate(date: moment.Moment): string {
  return date.format('YYYY-MM-DD');
}
