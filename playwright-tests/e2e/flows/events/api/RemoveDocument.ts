import { expect } from '@playwright/test';
import { ctscAdminCredentials } from '../../../../civilConfig.ts';
import { CcdApiHelper } from '../../../../helpers/CcdApiHelper.ts';

// Removes documents from a claim (REMOVE_DOCUMENT, "Remove document") as a ctsc or hearing admin
// through the CCD API, instead of the event's page in XUI
// It will only remove the
export class RemoveDocument {
  private ccdApiHelper = new CcdApiHelper();

  async submit(caseId: string, documentName: string) {
    const started = await this.ccdApiHelper.startEvent(
      ctscAdminCredentials,
      'REMOVE_DOCUMENT',
      caseId,
    );
    const listed: Array<Record<string, any>> = started.caseData.documentToKeepCollection ?? [];
    const matches = (item: Record<string, any>) =>
      item.value?.documentId === documentName ||
      (item.value?.caseDocumentToKeep?.document_filename ?? '').includes(documentName);

    const toRemove = listed.filter(matches);
    expect(
      toRemove,
      `${documentName} must match exactly one of the documents Remove document lists: ` +
        listed.map((item) => item.value?.caseDocumentToKeep?.document_filename).join(', '),
    ).toHaveLength(1);

    await this.ccdApiHelper.submitEvent(
      ctscAdminCredentials,
      'REMOVE_DOCUMENT',
      started.token,
      { documentToKeepCollection: listed.filter((item) => !matches(item)) },
      caseId,
      true,
    );
    console.log(
      `REMOVE_DOCUMENT submitted through the API on case ${caseId}: removed ${toRemove[0].value?.caseDocumentToKeep?.document_filename}`,
    );
  }
}
