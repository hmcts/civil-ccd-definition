import { expect } from '@playwright/test';
import caseStates from '../enums/caseStates.ts';
import { event } from '../e2e/journey/event.ts';
import { CancelUnissuedClaim } from '../e2e/flows/events/ui/CancelUnissuedClaim.ts';
import { CancelUnissuedClaim as CancelUnissuedClaimApi } from '../e2e/flows/events/api/CancelUnissuedClaim.ts';

// The claimant's solicitor cancels the claim before it is issued, with "Cancel unissued claim". It is only offered while
// the claim fee is unpaid (PENDING_CASE_ISSUED), so the run stops there with STOP_AT_STATE=PENDING_CASE_ISSUED, which
// leaves the fee unpaid. civil-service only allows it on a 1v1 claim. PR previews only: the event is only granted to
// users in the -nonprod definition files, which AAT leaves out.
export default event({
  id: 'CANCEL_UNISSUED_CLAIM',
  title: 'Claimant Solicitor cancels the unissued claim.',
  description: 'Optional event, with STOP_AT_STATE=PENDING_CASE_ISSUED, which stops the run before the claim fee is paid: the claimant\'s solicitor cancels the claim with "Cancel unissued claim", giving a reason, which moves it to UNISSUED_CLAIM_CANCELLED. 1v1 claims only. Only on PR previews (the event is in the -nonprod definition files). Has an API version.',
  user: 'claimantSolicitor',
  closesClaim: { offeredIn: [caseStates.PENDING_CASE_ISSUED] },
  onlyWhen: ['oneVOne'],
  answers: () => ({ reason: 'The claimant and defendant settled before the claim was issued.' }),
  ui: ({ page, answers }) => new CancelUnissuedClaim(page).submit(answers.reason),
  api: ({ caseId, answers }) => new CancelUnissuedClaimApi().submit(caseId, answers.reason),
  expect: { state: caseStates.UNISSUED_CLAIM_CANCELLED, businessProcess: 'CANCEL_UNISSUED_CLAIM' },
  check: ({ caseData, answers }) => {
    expect(caseData.cancelUnissuedClaimReason, 'The reason for cancelling was not saved').toBe(answers.reason);
    expect(caseData.cancelUnissuedClaimDate, 'The date the claim was cancelled was not saved').toBe(new Date().toISOString().slice(0, 10));
  },
});
