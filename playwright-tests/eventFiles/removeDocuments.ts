import { expect } from '@playwright/test';
import { event } from '../e2e/journey/event.ts';
import { RemoveDocument } from '../e2e/flows/events/ui/RemoveDocument.ts';
import { RemoveDocument as RemoveDocumentApi } from '../e2e/flows/events/api/RemoveDocument.ts';

// The ctsc or hearing admin can remove documents from a claim

export default event({
  id: 'REMOVE_DOCUMENT',
  title: 'Remove a document from the claim.',
  description:
    'Optional event: once the claim is issued, the ctsc or hearing admin can "Remove document". The test removes the Sealed Claim Form - claims can still progress without this document. Has an API version.',
  user: 'ctscAdmin',
  after: { UNSPECIFIED: 'CREATE_CLAIM', SPECIFIED: 'CREATE_CLAIM' },
  ui: ({ page }) => new RemoveDocument(page).submit('sealed_claim_form'),
  api: ({ caseId }) => new RemoveDocumentApi().submit(caseId, 'sealed_claim_form'),
  check: ({ caseData }) => {
    const systemDocuments = (caseData.systemGeneratedCaseDocuments ?? []).map(
      (item: { value?: { documentLink?: { document_filename?: string } } }) =>
        item.value?.documentLink?.document_filename,
    );
    expect(systemDocuments.join(', '), 'The sealed claim form was not removed').not.toContain(
      'sealed_claim_form',
    );
  },
});
