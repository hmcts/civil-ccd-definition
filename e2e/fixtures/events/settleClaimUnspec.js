module.exports = {
  settleClaimUnspec: () => {
    return {
      valid: {
        ConfirmSettlement: {
          markPaidConsent: 'YES'
        }
      }
    };
  },
  settleClaimMarkPaidFull: () => {
    return {
      valid: {
        SingleClaimant: {
          markPaidConsent: 'YES'
        }
      }
    };
  }
};
