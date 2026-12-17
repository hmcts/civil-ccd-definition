import { request } from '@playwright/test';
import { civilServiceUrl } from '../../../../civilConfig.ts';
import { createTempCitizen, deleteTempCitizen } from '../../../../helpers/CitizenUserHelper.ts';
import { TestingEndPointHelper } from '../../../../helpers/TestingEndPointHelper.ts';
import { TokensHelper } from '../../../../helpers/TokensHelper.ts';
import { buildDefendantResponseCuiPayload } from './payloads/defendantResponseCuiPayload.ts';

// Defendant 1, a litigant in person, responds to a specified small claim (DEFENDANT_RESPONSE_CUI) the way the citizen
// service does: through civil-service's citizen event endpoint, which submits the event to CCD as the citizen. The
// citizen's screens belong to civil-citizen-ui's own tests, so only what it sends is done here (see
// defendantResponseCuiPayload.ts).
//
// A temporary citizen is made for the response, given the case as Defendant 1, and deleted again once the response is
// submitted, as the rest of the journey does not need them.
export class DefendantResponseCui {
  async submit(caseId: string) {
    const testingEndPointHelper = new TestingEndPointHelper();
    const caseData = await testingEndPointHelper.getCaseData(caseId);
    const citizen = await createTempCitizen('Defendant Citizen');
    try {
      await testingEndPointHelper.assignCitizenDefendantToCase(caseId, citizen);
      const { accessToken, s2sToken, uid } = await new TokensHelper().getNonEventTokens(citizen);
      const context = await request.newContext();
      try {
        const response = await context.post(`${civilServiceUrl}/cases/${caseId}/citizen/${uid}/event`, {
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}`, ServiceAuthorization: s2sToken },
          data: { event: 'DEFENDANT_RESPONSE_CUI', caseDataUpdate: buildDefendantResponseCuiPayload(caseData) },
        });
        if (!response.ok()) {
          throw new Error(`DEFENDANT_RESPONSE_CUI was refused on case ${caseId} (HTTP ${response.status()}): ${(await response.text()).slice(0, 1000)}`);
        }
      } finally {
        await context.dispose();
      }
      console.log(`DEFENDANT_RESPONSE_CUI submitted through civil-service's citizen endpoint on case ${caseId}`);
    } finally {
      await deleteTempCitizen(citizen);
    }
  }
}
