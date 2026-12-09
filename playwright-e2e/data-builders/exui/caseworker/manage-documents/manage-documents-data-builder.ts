import BaseDataBuilder from '../../../../base/base-data-builder';
import { civilAdminUser } from '../../../../config/users/exui-users';
import part36Document from '../../../../constants/cases/part36-document';
import { AllMethodsStep } from '../../../../decorators/test-steps';
import CaseDataHelper from '../../../../helpers/case-data-helper';

@AllMethodsStep({ methodNamesToIgnore: ['buildData'] })
export default class ManageDocumentsDataBuilder extends BaseDataBuilder {
  async buildData() {
    const { civilServiceRequests } = this.requestsFactory;
    const document = await civilServiceRequests.uploadTestDocument(civilAdminUser);
    return {
      ManageDocuments: {
        manageDocuments: [
          CaseDataHelper.setIdToData({
            documentName: part36Document.caseworkerDocumentName,
            documentType: part36Document.manageDocumentType,
            documentLink: document,
          }),
        ],
      },
    };
  }
}
