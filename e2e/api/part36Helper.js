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

// Checks that one Part 36 rejection document was saved on the case by an evidence upload,
// filed under the "Without prejudice/Part 36 offers or rejections" category.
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
  // civil-service only sets the category when the part36-enabled flag is on
  assert.equal(document.category_id, WITHOUT_PREJUDICE_CATEGORY,
    'Part 36 document should be in the WithoutPrejudice category (is part36-enabled on?)');

  // civil-service clears the "Without prejudice" tick boxes once the upload is submitted
  ['withoutPrejudiceSelectionEvidence', 'withoutPrejudiceSelectionEvidenceSmallClaim',
    'withoutPrejudiceSelectionEvidenceSmallClaimRes'].forEach(field =>
    assert.notExists(caseData[field], `${field} should be cleared after submit`));

  await assertInWithoutPrejudiceFolder(user, caseId, document.document_url);

  console.log(`Part 36 document verified for case id ${caseId}: ${document.document_filename}`);
};

// Case File View: the document should sit in the Without prejudice folder
const assertInWithoutPrejudiceFolder = async (user, caseId, documentUrl) => {
  const caseFileView = await apiRequest.fetchCategoriesAndDocuments(user, caseId);
  const category = findCategory(caseFileView.categories, WITHOUT_PREJUDICE_CATEGORY);
  assert.exists(category, `${WITHOUT_PREJUDICE_CATEGORY} folder should be in Case File View`);
  const inFolder = (category.documents || []).some(doc => doc.document_url === documentUrl);
  assert.isTrue(inFolder, `Part 36 document should be listed in the ${WITHOUT_PREJUDICE_CATEGORY} folder in Case File View`);
};

// A caseworker uploads a Part 36 document through the Manage Documents event.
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

// Checks one caseworker-uploaded Part 36 document is on the case and filed under WithoutPrejudice.
// manageDocuments is only readable by caseworker roles and citizens, so check as the caseworker.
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
  // civil-service only sets the category when the part36-enabled flag is on
  assert.equal(documentLink.category_id, WITHOUT_PREJUDICE_CATEGORY,
    'Part 36 document should be in the WithoutPrejudice category (is part36-enabled on?)');

  await assertInWithoutPrejudiceFolder(caseworkerUser, caseId, documentLink.document_url);

  console.log(`Caseworker Part 36 document verified for case id ${caseId}: ${documentLink.document_filename}`);
};

// Checks a citizen (LiP) gets the Part 36 document the way civil-citizen-ui does: the case from
// civil-service with the citizen's token (CUI builds its "Without Prejudice" documents section from
// this), then the file itself through civil-service's document download.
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

// Finds the uploaded Part 36 document's file: 'LR' = legal rep evidence upload (documentPart36Rejection),
// 'CASEWORKER' = Manage Documents upload (manageDocuments with the Part 36 document type).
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

// Checks another user (e.g. a judge or hearing centre admin) can view the uploaded Part 36 document:
// it is on the case for them, listed in their Case File View Without prejudice folder, and they can open the file.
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
