import { expect } from '@playwright/test';
import caseStates from '../enums/caseStates.ts';
import { event } from '../e2e/journey/event.ts';
import { SettleClaimUnspec } from '../e2e/flows/events/ui/SettleClaimUnspec.ts';
import { SettleClaimUnspec as SettleClaimUnspecApi } from '../e2e/flows/events/api/SettleClaimUnspec.ts';

// The claimant's solicitor settles an unspecified claim before the defendants are notified of its details, with
// "Settle this claim" (SETTLE_CLAIM_UNSPEC). It is offered once the claim is issued and until Notify claim details, so
// the run stops at CASE_ISSUED or AWAITING_CASE_DETAILS_NOTIFICATION with STOP_AT_STATE; later on, SETTLE_CLAIM=
// MARK_PAID_IN_FULL settles it. civil-service stays the case and keeps the state it was in. PR previews only: the event
// is only granted to users in the -nonprod definition files, which AAT leaves out.
export default event({
  id: 'SETTLE_CLAIM_UNSPEC',
  title: 'Claimant Solicitor settles the claim before notifying the claim details.',
  description: {
    UNSPECIFIED: 'Optional event, with STOP_AT_STATE=CASE_ISSUED or AWAITING_CASE_DETAILS_NOTIFICATION: the claimant\'s solicitor settles the claim with "Settle this claim" before the defendants are notified of its details, which stays the case (CASE_STAYED) and tells the defendant. Only on PR previews (the event is in the -nonprod definition files). Has an API version.',
  },
  user: 'claimantSolicitor',
  closesClaim: { offeredIn: [caseStates.CASE_ISSUED, caseStates.AWAITING_CASE_DETAILS_NOTIFICATION], journeys: ['UNSPECIFIED'] },
  ui: ({ page }) => new SettleClaimUnspec(page).submit(),
  api: ({ caseId }) => new SettleClaimUnspecApi().submit(caseId),
  expect: { state: caseStates.CASE_STAYED, businessProcess: 'UNSPEC_CLAIM_SETTLED_NOTIFICATION' },
  check: ({ caseData }) => {
    expect(caseData.preStayState, 'The state the claim was in was not kept').toMatch(/^(CASE_ISSUED|AWAITING_CASE_DETAILS_NOTIFICATION)$/);
  },
});
