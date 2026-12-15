import { test } from '../../../playwright-fixtures/index';
import ClaimTrack from '../../../constants/cases/claim-track';

test.describe(
  '1v1 create fast claim - request and processing of refunds',
  { tag: ['@civil-ccd-nightly', '@ui-refunds'] },
  () => {
    test('request and approve a returned refund', async ({
      ClaimantSolicitorApiSteps,
      CaseRoleAssignmentApiSteps,
      CtscAdminSteps,
      CtscTeamLeaderSteps,
    }) => {
      await ClaimantSolicitorApiSteps.CreateClaim({ claimTrack: ClaimTrack.FAST_CLAIM });
      await ClaimantSolicitorApiSteps.MakePaymentForClaimIssue();
      await ClaimantSolicitorApiSteps.NotifyClaim();
      await CaseRoleAssignmentApiSteps.AssignCaseRoleToDS1();
      await ClaimantSolicitorApiSteps.NotifyClaimDetails();
      await ClaimantSolicitorApiSteps.CreateAPBAPayment();
      await ClaimantSolicitorApiSteps.RollbackPaymentDate();
      await CtscAdminSteps.Login();
      await CtscAdminSteps.RequestRefund();
      await CtscTeamLeaderSteps.Login();
      await CtscTeamLeaderSteps.ReturnRefund();
      await CtscAdminSteps.Login();
      await CtscAdminSteps.AmendReturnedRefund();
      await CtscTeamLeaderSteps.Login();
      await CtscTeamLeaderSteps.ApproveRefund();
    });

    test('request and reject a returned refund', async ({
      ClaimantSolicitorApiSteps,
      CaseRoleAssignmentApiSteps,
      CtscAdminSteps,
      CtscTeamLeaderSteps,
    }) => {
      await ClaimantSolicitorApiSteps.CreateClaim({ claimTrack: ClaimTrack.FAST_CLAIM });
      await ClaimantSolicitorApiSteps.MakePaymentForClaimIssue();
      await ClaimantSolicitorApiSteps.NotifyClaim();
      await CaseRoleAssignmentApiSteps.AssignCaseRoleToDS1();
      await ClaimantSolicitorApiSteps.NotifyClaimDetails();
      await ClaimantSolicitorApiSteps.CreateAPBAPayment();
      await ClaimantSolicitorApiSteps.RollbackPaymentDate();
      await CtscAdminSteps.Login();
      await CtscAdminSteps.RequestRefund();
      await CtscTeamLeaderSteps.Login();
      await CtscTeamLeaderSteps.ReturnRefund();
      await CtscAdminSteps.Login();
      await CtscAdminSteps.AmendReturnedRefund();
      await CtscTeamLeaderSteps.Login();
      await CtscTeamLeaderSteps.RejectRefund();
    });
  },
);
