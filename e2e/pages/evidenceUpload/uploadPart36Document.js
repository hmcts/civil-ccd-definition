const {I} = inject();
const config = require('../../config.js');

const PART36_DOCUMENT_DESCRIPTION = 'Part 36 offer rejection letter';
const CASEWORKER_PART36_DOCUMENT_NAME = 'Part 36 offer rejection - caseworker upload';
const PART36_MANAGE_DOCUMENT_TYPE_LABEL = 'Without prejudice/part 36 offer or rejections';

module.exports = {

  fields: {
    part36SelectionFast: '#withoutPrejudiceSelectionEvidence-PART36_REJECTION',
    part36SelectionSmall: '#withoutPrejudiceSelectionEvidenceSmallClaim-PART36_REJECTION',
    documentPart36Rejection: {
      id: '#documentPart36Rejection',
      addNewButton: locate('button').withText('Add new').inside('#documentPart36Rejection').first(),
      description: '#documentPart36Rejection_0_documentDescription',
      document: '#documentPart36Rejection_0_document'
    },
    manageDocuments: {
      id: '#manageDocuments',
      addNewButton: locate('button').withText('Add new').inside('#manageDocuments').first(),
      name: '#manageDocuments_0_documentName',
      type: '#manageDocuments_0_documentType',
      document: '#manageDocuments_0_documentLink'
    }
  },

  async openEvent(caseId, eventId, expectedText) {
    await I.amOnPage(config.url.manageCase + '/cases/case-details/' + caseId);
    await I.waitForText('Summary');
    await I.amOnPage(`${config.url.manageCase}/cases/case-details/${caseId}/trigger/${eventId}/${eventId}`);
    await I.waitForText(expectedText);
  },

  async openEvidenceUpload(caseId) {
    await this.openEvent(caseId, 'EVIDENCE_UPLOAD_APPLICANT', 'Upload Your Documents');
    await I.clickContinue();
  },

  // Ticks only "Without prejudice/Part 36 offers or rejections" on the fast or small track selection page
  async selectPart36Rejection(track = 'fast') {
    const checkbox = track === 'small' ? this.fields.part36SelectionSmall : this.fields.part36SelectionFast;
    await I.waitForElement(checkbox, 30);
    await I.checkOption(checkbox);
    await I.clickContinue();
  },

  async uploadPart36Rejection(file) {
    await I.waitForElement(this.fields.documentPart36Rejection.id, 30);
    await I.click(this.fields.documentPart36Rejection.addNewButton);
    await I.waitForElement(this.fields.documentPart36Rejection.description, 10);
    await I.fillField(this.fields.documentPart36Rejection.description, PART36_DOCUMENT_DESCRIPTION);
    await I.attachFile(this.fields.documentPart36Rejection.document, file);
    await I.waitForInvisible(locate('.error-message').withText('Uploading...'), 20);
    await I.clickContinue();
  },

  async openManageDocuments(caseId) {
    await this.openEvent(caseId, 'MANAGE_DOCUMENTS', 'Manage Documents');
  },

  async uploadPart36AsCaseworker(file) {
    await I.waitForElement(this.fields.manageDocuments.id, 30);
    await I.click(this.fields.manageDocuments.addNewButton);
    await I.waitForElement(this.fields.manageDocuments.name, 10);
    await I.fillField(this.fields.manageDocuments.name, CASEWORKER_PART36_DOCUMENT_NAME);
    await I.selectOption(this.fields.manageDocuments.type, PART36_MANAGE_DOCUMENT_TYPE_LABEL);
    await I.attachFile(this.fields.manageDocuments.document, file);
    await I.waitForInvisible(locate('.error-message').withText('Uploading...'), 20);
    await I.clickContinue();
  }
};
