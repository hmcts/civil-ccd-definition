// The event each journey step does, as run-command.ts offers it for "Where to stop: after an event". A step is shown by
// the name of its event in XUI's Next step list (as its UI class in e2e/flows/events/ui chooses it), with who does it
// where the same event is done by several steps. Steps that run together as one test are one choice, by their group.
// Steps that are not a Next step event (set-up, payments and civil-service schedulers run through testing support)
// say what they do instead.
//
// The choice still gives STOP_AFTER_TEST the step's name (or group). A step missing here is shown by its name, so add
// a new step's event here when adding the step.
const stepEvents: Record<string, string> = {
  // Both journeys
  CREATE_CLAIM: 'Create claim',
  DEFAULT_JUDGMENT: 'Request Default Judgment',
  MOVE_RESPONSE_DEADLINE: 'Response deadline passes (testing support, not an event)',
  RESPOND_TO_CLAIM_DEFENDANT1: 'Respond to claim (Defendant 1 Solicitor)',
  RESPOND_TO_CLAIM_DEFENDANT2: 'Respond to claim (Defendant 2 Solicitor)',
  INFORM_AGREED_EXTENSION_DEFENDANT1: 'Inform agreed extension date (Defendant 1 Solicitor)',
  INFORM_AGREED_EXTENSION_DEFENDANT2: 'Inform agreed extension date (Defendant 2 Solicitor)',
  RESPOND_TO_DEFENCE: 'View and respond to defence',
  CREATE_SDO: 'Standard Direction Order (from the directions task)',
  NOT_SUITABLE_SDO: 'Not suitable for SDO (from the directions task)',
  TRANSFER_ONLINE_CASE: 'Transfer online case',
  CREATE_HEARING_NOTICE: 'Create a hearing notice',
  PAY_HEARING_FEE: 'Pay the hearing fee (Service Request tab, not an event)',
  TRIAL_READY_CHECK: 'Trial ready check (testing support, not an event)',
  UPLOAD_EVIDENCE: 'Upload Your Documents (each solicitor)',
  CONFIRM_TRIAL_ARRANGEMENTS: 'Confirm trial arrangements (each solicitor)',
  CREATE_TRIAL_BUNDLE: 'Trial bundle is created (testing support, not an event)',
  MOVE_TO_DECISION_OUTCOME: 'Hearing date passes (testing support, not an event)',
  MAKE_DIRECTIONS_ORDER: 'Make an order (directions order)',
  MAKE_FINAL_ORDER: 'Make an order (final order)',
  CONFIRM_ORDER_REVIEW: 'Confirm order review',
  STAY_CASE: 'Stay case',
  MANAGE_STAY_REQUEST_UPDATE: 'Manage stay (request an update)',
  LIFT_STAY: 'Manage stay (lift the stay)',
  CREATE_CASE_FLAGS: 'Create case flags',
  MAKE_CASE_FLAG_INACTIVE: 'Manage case flags (make a flag inactive)',
  MANAGE_CONTACT_INFORMATION: 'Manage Contact Information',
  ADD_UNAVAILABLE_DATES: 'Add Unavailable Dates',
  SEND_AND_REPLY: 'Send and reply to messages',
  QUERY_MANAGEMENT: 'Raise a new query and Respond to a query',
  NOTICE_OF_CHANGE: 'Notice of change (link above the case list, not a Next step event)',
  GENERAL_APPLICATION: 'Make an application, and the application\'s events',
  REFUND: 'Refund (payment screens, not an event)',
  SETTLE_CLAIM: 'Settle this claim (Hearing Centre Admin)',
  SETTLE_CLAIM_MARK_PAID_FULL: 'Settle this claim (Claimant Solicitor marks it paid in full)',
  DISCONTINUE_CLAIM: 'Discontinue this claim',
  VALIDATE_DISCONTINUANCE: 'Validate discontinuance',
  CASE_PROCEEDS_IN_CASEMAN: 'Case proceeds in Caseman',

  // Unspecified journey
  NOTIFY_CLAIM: 'Notify claim',
  NOTIFY_CLAIM_DETAILS: 'Notify claim details',
  STANDARD_DIRECTION_ORDER_DJ: 'Directions Order (Judgment) (from the judge\'s task)',
  ACKNOWLEDGE_CLAIM_DEFENDANT1: 'Acknowledge claim (Defendant 1 Solicitor)',
  ACKNOWLEDGE_CLAIM_DEFENDANT2: 'Acknowledge claim (Defendant 2 Solicitor)',
  ADD_DEFENDANT_LITIGATION_FRIEND_DEFENDANT1: 'Add litigation friend (Defendant 1 Solicitor)',
  ADD_DEFENDANT_LITIGATION_FRIEND_DEFENDANT2: 'Add litigation friend (Defendant 2 Solicitor)',

  // Specified journey
  ASSIGN_DEFENDANT_SOLICITORS: 'Defendant solicitors are assigned (testing support, not an event)',
  DEFENDANT_RESPONSE_CUI: 'Respond to claim (Defendant 1 in the citizen service)',
  BREATHING_SPACE: 'Enter Breathing Space and Lift Breathing Space',
  ENTER_BREATHING_SPACE: 'Enter Breathing Space',
  MEDIATION_UNSUCCESSFUL: 'Mediation Unsuccessful',
  UPLOAD_MEDIATION_DOCUMENTS: 'Upload mediation documents (each solicitor)',
  REQUEST_FOR_RECONSIDERATION: 'Request for Reconsideration',
  DECISION_ON_RECONSIDERATION_REQUEST: 'Decision on reconsideration (from the judge\'s task)',
  JUDGMENT_PAID_IN_FULL: 'Mark judgment as paid in full',
  REFER_JUDGE_DEFENCE_RECEIVED: 'Refer to judge-defended claim',
  SET_ASIDE_JUDGMENT: 'Set aside judgment',

  // Events from playwright-tests/eventFiles, whose step names are their CCD event IDs
  ADD_CASE_NOTE: 'Add a case note',
  ADD_OR_AMEND_CLAIM_DOCUMENTS: 'Add or amend claim documents',
  AMEND_PARTY_DETAILS: 'Amend party details',
  CANCEL_UNISSUED_CLAIM: 'Cancel unissued claim',
  CHANGE_SOLICITOR_EMAIL: 'Change solicitor\'s information',
  DISMISS_CASE: 'Dismiss case',
  MEDIATION_SUCCESSFUL: 'Mediation Successful',
  REMOVE_DOCUMENT: 'Remove document',
  SETTLE_CLAIM_UNSPEC: 'Settle this claim (before the claim details are notified)',
};

// The label for each step or group name, in the same order. A name with no event here is shown as it is, and two
// choices that would read the same get their step names added, so every choice can be told apart.
export function eventLabels(names: string[]): string[] {
  const labels = names.map((name) => stepEvents[name] ?? name);
  return labels.map((label, index) => (labels.indexOf(label) !== labels.lastIndexOf(label) ? `${label} [${names[index]}]` : label));
}
