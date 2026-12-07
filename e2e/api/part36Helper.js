const {assert} = require('chai');
const apiRequest = require('./apiRequest.js');
const testingSupport = require('./testingSupport');

const PART36_DOCUMENT_DESCRIPTION = 'Part 36 offer rejection letter';
const WITHOUT_PREJUDICE_CATEGORY = 'WithoutPrejudice';
const PART36_MANAGE_DOCUMENT_TYPE = 'WITHOUT_PREJUDICE_PART_36_OFFER_OR_REJECTIONS';
const CASEWORKER_PART36_DOCUMENT_NAME = 'Part 36 offer rejection - caseworker upload';

const findCategory = (categories = [], categoryId) => {
  for (const category of categories) {
    if (category.category_id === categoryId) {
      return category;
    }
    const subCategory = findCategory(category.sub_categories, categoryId);
    if (subCategory) {
      return subCategory;
    }
  }
  return null;
};

const verifyPart36DocumentUploaded = async (user, caseId, documentField = 'documentPart36Rejection') => {
  console.log(`Verifying Part 36 document (${documentField}) for case id ${caseId}`);
  const caseDetails = await apiRequest.fetchCaseDetails(user, caseId);
  const caseData = caseDetails.case_data;

  const part36Docs = caseData[documentField];
  assert.isArray(part36Docs, `${documentField} should be saved on case ${caseId}`);
  assert.lengthOf(part36Docs, 1, `expected one Part 36 document on case ${caseId}`);

  const {documentDescription, document} = part36Docs[0].value;
  assert.equal(documentDescription, PART36_DOCUMENT_DESCRIPTION);
  assert.exists(document, 'Part 36 document should have a file attached');
  assert.isNotEmpty(document.document_url, 'document_url');
  assert.isNotEmpty(document.document_binary_url, 'document_binary_url');
  assert.isNotEmpty(document.document_filename, 'document_filename');
  assert.equal(document.category_id, WITHOUT_PREJUDICE_CATEGORY,
    'Part 36 document should be in the WithoutPrejudice category (is part36-enabled on?)');

  ['withoutPrejudiceSelectionEvidence', 'withoutPrejudiceSelectionEvidenceSmallClaim',
    'withoutPrejudiceSelectionEvidenceSmallClaimRes'].forEach(field =>
    assert.notExists(caseData[field], `${field} should be cleared after submit`));

  await assertInWithoutPrejudiceFolder(user, caseId, document.document_url);

  console.log(`Part 36 document verified for case id ${caseId}: ${document.document_filename}`);
};

const assertInWithoutPrejudiceFolder = async (user, caseId, documentUrl) => {
  const caseFileView = await apiRequest.fetchCategoriesAndDocuments(user, caseId);
  const category = findCategory(caseFileView.categories, WITHOUT_PREJUDICE_CATEGORY);
  assert.exists(category, `${WITHOUT_PREJUDICE_CATEGORY} folder should be in Case File View`);
  const inFolder = (category.documents || []).some(doc => doc.document_url === documentUrl);
  assert.isTrue(inFolder, `Part 36 document should be listed in the ${WITHOUT_PREJUDICE_CATEGORY} folder in Case File View`);
};

const uploadPart36DocumentAsCaseworker = async (caseworkerUser, caseId) => {
  console.log(`Caseworker ${caseworkerUser.email} uploading Part 36 document for case id ${caseId}`);
  await apiRequest.setupTokens(caseworkerUser);
  const eventName = 'MANAGE_DOCUMENTS';
  const caseData = await apiRequest.startEvent(eventName, caseId);
  const document = await testingSupport.uploadDocument();

  const manageDocuments = [
    ...(caseData.manageDocuments || []),
    {
      value: {
        documentName: CASEWORKER_PART36_DOCUMENT_NAME,
        documentType: PART36_MANAGE_DOCUMENT_TYPE,
        documentLink: {
          document_url: document.document_url,
          document_binary_url: document.document_binary_url,
          document_filename: document.document_filename
        }
      }
    }
  ];
  const response = await apiRequest.submitEvent(eventName, {manageDocuments}, caseId);
  assert.equal(response.status, 201, 'Manage Documents event should be submitted');
};

const verifyPart36DocumentUploadedByCaseworker = async (caseworkerUser, caseId) => {
  console.log(`Verifying caseworker-uploaded Part 36 document for case id ${caseId}`);
  await apiRequest.setupTokens(caseworkerUser);
  const caseDetails = await apiRequest.fetchCaseDetails(caseworkerUser, caseId);
  const part36Docs = (caseDetails.case_data.manageDocuments || [])
    .filter(element => element.value.documentType === PART36_MANAGE_DOCUMENT_TYPE);
  assert.lengthOf(part36Docs, 1, `expected one Part 36 document in manageDocuments on case ${caseId}`);

  const {documentName, documentLink} = part36Docs[0].value;
  assert.equal(documentName, CASEWORKER_PART36_DOCUMENT_NAME);
  assert.exists(documentLink, 'Part 36 document should have a file attached');
  assert.isNotEmpty(documentLink.document_url, 'document_url');
  assert.isNotEmpty(documentLink.document_filename, 'document_filename');
  assert.equal(documentLink.category_id, WITHOUT_PREJUDICE_CATEGORY,
    'Part 36 document should be in the WithoutPrejudice category (is part36-enabled on?)');

  await assertInWithoutPrejudiceFolder(caseworkerUser, caseId, documentLink.document_url);

  console.log(`Caseworker Part 36 document verified for case id ${caseId}: ${documentLink.document_filename}`);
};

const verifyPart36DocumentVisibleToCitizen = async (citizenUser, caseId, documentField = 'documentPart36Rejection') => {
  console.log(`Verifying citizen ${citizenUser.email} can see Part 36 document (${documentField}) for case id ${caseId}`);
  const caseDetails = await apiRequest.fetchCaseFromCivilService(citizenUser, caseId);
  const part36Docs = caseDetails.case_data[documentField];
  assert.isArray(part36Docs, `${documentField} should be returned to the citizen for case ${caseId}`);
  assert.lengthOf(part36Docs, 1, `expected one Part 36 document visible to the citizen on case ${caseId}`);

  const {documentDescription, document} = part36Docs[0].value;
  assert.equal(documentDescription, PART36_DOCUMENT_DESCRIPTION);
  assert.isNotEmpty(document.document_filename, 'document_filename');
  assert.isNotEmpty(document.document_binary_url, 'document_binary_url');

  const documentId = (document.document_binary_url.match(/documents\/([^/]+)\/binary/) || [])[1];
  assert.isOk(documentId, `could not read a document id from ${document.document_binary_url}`);
  const download = await apiRequest.downloadDocumentFromCivilService(citizenUser, documentId, caseId);
  assert.equal(download.status, 200, 'citizen should be able to download the Part 36 document');
  assert.equal(download.headers.get('original-file-name'), document.document_filename,
    'downloaded file should be the Part 36 document');

  console.log(`Citizen can see and download Part 36 document for case id ${caseId}: ${document.document_filename}`);
};

const findPart36Document = (caseData, uploadedBy) => {
  if (uploadedBy === 'CASEWORKER') {
    const docs = (caseData.manageDocuments || [])
      .filter(element => element.value.documentType === PART36_MANAGE_DOCUMENT_TYPE);
    assert.lengthOf(docs, 1, 'expected one caseworker-uploaded Part 36 document in manageDocuments');
    return docs[0].value.documentLink;
  }
  const docs = caseData.documentPart36Rejection;
  assert.isArray(docs, 'documentPart36Rejection should be on the case');
  assert.lengthOf(docs, 1, 'expected one Part 36 document in documentPart36Rejection');
  return docs[0].value.document;
};

const verifyPart36DocumentViewableBy = async (user, caseId, uploadedBy = 'LR') => {
  console.log(`Verifying ${user.email} can view the ${uploadedBy}-uploaded Part 36 document for case id ${caseId}`);
  await apiRequest.setupTokens(user);
  const caseDetails = await apiRequest.fetchCaseDetails(user, caseId);
  const document = findPart36Document(caseDetails.case_data, uploadedBy);
  assert.exists(document, 'Part 36 document should have a file attached');
  assert.isNotEmpty(document.document_binary_url, 'document_binary_url');

  await assertInWithoutPrejudiceFolder(user, caseId, document.document_url);

  const documentId = (document.document_binary_url.match(/documents\/([^/]+)\/binary/) || [])[1];
  assert.isOk(documentId, `could not read a document id from ${document.document_binary_url}`);
  const download = await apiRequest.downloadDocumentFromCivilService(user, documentId, caseId);
  assert.equal(download.status, 200, `${user.email} should be able to open the Part 36 document`);
  assert.equal(download.headers.get('original-file-name'), document.document_filename,
    'opened file should be the Part 36 document');

  console.log(`${user.email} can view Part 36 document for case id ${caseId}: ${document.document_filename}`);
};

module.exports = {
  verifyPart36DocumentUploaded,
  verifyPart36DocumentViewableBy,
  verifyPart36DocumentVisibleToCitizen,
  uploadPart36DocumentAsCaseworker,
  verifyPart36DocumentUploadedByCaseworker
};
