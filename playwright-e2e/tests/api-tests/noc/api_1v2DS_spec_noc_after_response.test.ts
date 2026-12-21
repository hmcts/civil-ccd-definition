import { expect } from '@playwright/test';
import { test } from '../../../playwright-fixtures/index';
import ClaimTrack from '../../../constants/cases/claim-track';
import ClaimType from '../../../constants/cases/claim-type';
import CaseState from '../../../constants/cases/case-state';
import DefendantResponseSpecType from '../../../constants/ccd-events/ccd-events/defendant-response-spec/defendant-response-spec-type';
import TestData from '../../../models/test-utils/test-data';

const scenarios = [
  {
    responseType: DefendantResponseSpecType.FULL_DEFENCE,
    finalState: CaseState.AWAITING_APPLICANT_INTENTION,
  },
  {
    responseType: DefendantResponseSpecType.PART_ADMISSION,
    finalState: CaseState.PROCEEDS_IN_HERITAGE_SYSTEM,
  },
];

const expectBothDefendantsRespondedWithTwoLegalReps = (
  testData: TestData,
  responseType: DefendantResponseSpecType,
) => {
  const caseData = testData.ccdCaseData as Record<string, any>;
  expect(caseData.respondent2SameLegalRepresentative).toBe('No');
  expect(caseData.respondent1ResponseDate).toBeTruthy();
  expect(caseData.respondent2ResponseDate).toBeTruthy();
  expect(caseData.respondent1ClaimResponseTypeForSpec).toBe(responseType);
  expect(caseData.respondent2ClaimResponseTypeForSpec).toBe(responseType);
};

test.describe(
  '1v2DS spec notice of change after one defendant has responded',
  { tag: ['@api-noc', '@occc632'] },
  async () => {
    for (const { responseType, finalState } of scenarios) {
      const responseOptions = {
        claimTrack: ClaimTrack.FAST_CLAIM,
        claimType: ClaimType.ONE_VS_TWO_DIFF_SOL,
        responseType,
      };

      test(`D2 responds, D2 solicitor takes on D1 and responds for D1 - ${responseType}`, async ({
        ClaimantSolicitorSpecApiSteps,
        CaseRoleAssignmentApiSteps,
        DefendantSolicitor2SpecApiSteps,
        _testData,
      }) => {
        await ClaimantSolicitorSpecApiSteps.CreateClaim({
          claimTrack: ClaimTrack.FAST_CLAIM,
          claimType: ClaimType.ONE_VS_TWO_DIFF_SOL,
        });
        await ClaimantSolicitorSpecApiSteps.MakePaymentForClaimIssue();
        await CaseRoleAssignmentApiSteps.AssignCaseRoleToDS1();
        await CaseRoleAssignmentApiSteps.AssignCaseRoleToDS2();
        await DefendantSolicitor2SpecApiSteps.DefendantResponse(
          responseOptions,
          CaseState.AWAITING_RESPONDENT_ACKNOWLEDGEMENT,
        );
        await DefendantSolicitor2SpecApiSteps.NoticeOfChangeD1();
        await DefendantSolicitor2SpecApiSteps.DefendantResponseForDefendant1(
          responseOptions,
          finalState,
        );
        expectBothDefendantsRespondedWithTwoLegalReps(_testData, responseType);
      });

      test(`D1 responds, D1 solicitor takes on D2 and responds for D2 - ${responseType}`, async ({
        ClaimantSolicitorSpecApiSteps,
        CaseRoleAssignmentApiSteps,
        DefendantSolicitor1SpecApiSteps,
        _testData,
      }) => {
        await ClaimantSolicitorSpecApiSteps.CreateClaim({
          claimTrack: ClaimTrack.FAST_CLAIM,
          claimType: ClaimType.ONE_VS_TWO_DIFF_SOL,
        });
        await ClaimantSolicitorSpecApiSteps.MakePaymentForClaimIssue();
        await CaseRoleAssignmentApiSteps.AssignCaseRoleToDS1();
        await CaseRoleAssignmentApiSteps.AssignCaseRoleToDS2();
        await DefendantSolicitor1SpecApiSteps.DefendantResponse(
          responseOptions,
          CaseState.AWAITING_RESPONDENT_ACKNOWLEDGEMENT,
        );
        await DefendantSolicitor1SpecApiSteps.NoticeOfChangeD2();
        await DefendantSolicitor1SpecApiSteps.DefendantResponseForDefendant2(
          responseOptions,
          finalState,
        );
        expectBothDefendantsRespondedWithTwoLegalReps(_testData, responseType);
      });
    }
  },
);
