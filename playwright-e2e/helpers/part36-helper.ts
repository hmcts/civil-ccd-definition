import { expect } from '@playwright/test';
import part36Document from '../constants/cases/part36-document';
import User from '../models/users/user';
import RequestsFactory from '../requests/requests-factory';

type UploadedBy = 'LR' | 'CASEWORKER';

type DocumentLink = {
  document_url: string;
  document_binary_url?: string;
  document_filename: string;
  category_id?: string;
};

const getDocumentId = (document: DocumentLink) => document.document_url.split('/').pop();

const findCategory = (categories: any[] = [], categoryId: string): any => {
  for (const category of categories) {
    if (category.category_id === categoryId) return category;
    const found = findCategory(category.sub_categories, categoryId);
    if (found) return found;
  }
  return undefined;
};

const findPart36Document = (caseData: Record<string, any>, uploadedBy: UploadedBy) => {
  if (uploadedBy === 'CASEWORKER') {
    const manageDocuments: any[] = caseData.manageDocuments ?? [];
    const item = manageDocuments.find(
      (doc) => doc.value?.documentType === part36Document.manageDocumentType,
    );
    expect(item, 'Caseworker Part 36 document should be in manageDocuments').toBeDefined();
    expect(item.value.documentName).toBe(part36Document.caseworkerDocumentName);
    return item.value.documentLink as DocumentLink;
  }
  const part36Rejections: any[] = caseData.documentPart36Rejection ?? [];
  expect(part36Rejections, 'One Part 36 document should be uploaded').toHaveLength(1);
  expect(part36Rejections[0].value.documentDescription).toBe(part36Document.description);
  return part36Rejections[0].value.document as DocumentLink;
};

const expectInWithoutPrejudiceFolder = async (
  requestsFactory: RequestsFactory,
  user: User,
  caseId: number,
  document: DocumentLink,
) => {
  const { ccdRequests } = requestsFactory;
  const categoriesAndDocuments = await ccdRequests.fetchCategoriesAndDocuments(user, caseId);
  const category = findCategory(categoriesAndDocuments.categories, part36Document.category);
  expect(category, 'Without Prejudice folder should be in Case File View').toBeDefined();
  const documentUrls = (category.documents ?? []).map((doc: any) => doc.document_url);
  expect(documentUrls, 'Part 36 document should be in the Without Prejudice folder').toContain(
    document.document_url,
  );
};

const expectDownloadable = async (
  requestsFactory: RequestsFactory,
  user: User,
  caseId: number,
  document: DocumentLink,
) => {
  const { civilServiceRequests } = requestsFactory;
  const response = await civilServiceRequests.downloadDocument(
    user,
    getDocumentId(document),
    caseId,
  );
  expect(response.status()).toBe(200);
  expect(response.headers()['original-file-name']).toBe(document.document_filename);
};

export default class Part36Helper {
  // Claimant LR upload: one document, WithoutPrejudice category, selection fields cleared, Case File View folder
  static async verifyUploaded(
    requestsFactory: RequestsFactory,
    user: User,
    caseId: number,
    uploadedBy: UploadedBy = 'LR',
  ) {
    console.log(`Verifying Part 36 document (${uploadedBy}) for case id ${caseId}`);
    const { ccdRequests } = requestsFactory;
    const caseData = await ccdRequests.fetchCCDCaseData(user, caseId);
    const document = findPart36Document(caseData, uploadedBy);
    expect(document.document_filename).toBeTruthy();
    expect(document.category_id).toBe(part36Document.category);
    if (uploadedBy === 'LR') {
      expect(caseData.withoutPrejudiceSelectionEvidence ?? []).toHaveLength(0);
      expect(caseData.withoutPrejudiceSelectionEvidenceSmallClaim ?? []).toHaveLength(0);
    }
    await expectInWithoutPrejudiceFolder(requestsFactory, user, caseId, document);
    console.log(`Part 36 document verified for case id ${caseId}: ${document.document_filename}`);
  }

  // Another user (e.g. judge, hearing centre admin) can see the document in case data and Case File View and download it
  static async verifyViewableBy(
    requestsFactory: RequestsFactory,
    user: User,
    caseId: number,
    uploadedBy: UploadedBy,
  ) {
    console.log(`Verifying ${user.name} can view the Part 36 document for case id ${caseId}`);
    const { ccdRequests } = requestsFactory;
    const caseData = await ccdRequests.fetchCCDCaseData(user, caseId);
    const document = findPart36Document(caseData, uploadedBy);
    await expectInWithoutPrejudiceFolder(requestsFactory, user, caseId, document);
    await expectDownloadable(requestsFactory, user, caseId, document);
    console.log(`${user.name} can view the Part 36 document for case id ${caseId}`);
  }

  // The citizen sees the document as civil-citizen-ui does: civil-service GET /cases/{id}, then download
  static async verifyVisibleToCitizen(
    requestsFactory: RequestsFactory,
    citizenUser: User,
    caseId: number,
  ) {
    console.log(`Verifying the citizen can see the Part 36 document for case id ${caseId}`);
    const { civilServiceRequests } = requestsFactory;
    const caseDetails = await civilServiceRequests.fetchCaseFromCivilService(citizenUser, caseId);
    const caseData = caseDetails.case_data ?? caseDetails.caseData ?? caseDetails;
    const document = findPart36Document(caseData, 'LR');
    await expectDownloadable(requestsFactory, citizenUser, caseId, document);
    console.log(`Citizen can see the Part 36 document for case id ${caseId}`);
  }
}
