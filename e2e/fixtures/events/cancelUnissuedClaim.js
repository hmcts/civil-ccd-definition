const cancelUnissuedClaimReason = {
  CancelUnissuedClaimReason: {
    cancelUnissuedClaimReason: 'Claim no longer needed'
  }
};

module.exports = {
  // unspec steps (steps.js) read `valid`; spec CUI steps (steps_LRspecCui.js) read `userInput`
  cancelUnissuedClaim: () => {
    return {
      valid: cancelUnissuedClaimReason,
      userInput: cancelUnissuedClaimReason
    };
  }
};
