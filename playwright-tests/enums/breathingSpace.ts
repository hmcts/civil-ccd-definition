// The breathing space settings (BREATHING_SPACE, BREATHING_SPACE_LIFT, BREATHING_SPACE_BY). See breathingSpaceSteps.ts.

// Which breathing space the claim enters: a standard breathing space, a mental health crisis moratorium, or both, one
// after the other. civil-service allows one breathing space for each defendant, so BOTH needs two defendants.
export enum BreathingSpace {
  STANDARD = 'STANDARD',
  MENTAL_HEALTH = 'MENTAL_HEALTH',
  BOTH = 'BOTH',
}

// When the (last) breathing space is lifted: today, which lifts it straight away, or a week from today, which leaves it
// active with the lift pending until civil-service's scheduler lifts it on that date (APPLY_PENDING_BREATHING_SPACE_LIFT)
export enum BreathingSpaceLift {
  TODAY = 'TODAY',
  FUTURE = 'FUTURE',
}

// Who enters and lifts the breathing space: the claimant's solicitor, or a CTSC admin (court staff, caseworker-civil-admin)
export enum BreathingSpaceBy {
  CLAIMANT_SOLICITOR = 'CLAIMANT_SOLICITOR',
  CTSC_ADMIN = 'CTSC_ADMIN',
}

// The CCD values of the breathing space's type (BreathingSpaceType)
export type BreathingSpaceType = 'STANDARD' | 'MENTAL_HEALTH';
