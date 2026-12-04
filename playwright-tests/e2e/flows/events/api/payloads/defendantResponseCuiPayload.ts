// The case data the citizen service (civil-citizen-ui) sends with DEFENDANT_RESPONSE_CUI when a litigant in person
// defends all of a small claim because they dispute it, with CARM's mediation questions, made from the fields its
// translateDraftResponseToCCD fills in for that response. The defendant's party details are sent back as the claim has
// them, so nothing about the defendant changes.
//
// The defendant confirms the mediation contact details on the claim, can't go to mediation on one day in the next three
// months, wants a hearing at Central London (region 1, where the hearing centre admin works), and has no witnesses,
// experts or support needs.
export function buildDefendantResponseCuiPayload(caseData: Record<string, any>): Record<string, any> {
  const inDays = (days: number) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
  };
  const centralLondon = 'Central London County Court - Thomas More Building, Royal Courts of Justice, Strand, London - WC2A 2LL';
  const unavailableDay = [{ value: { who: 'defendant', date: inDays(60), fromDate: inDays(60), unavailableDateType: 'SINGLE_DATE' } }];
  return {
    respondent1ClaimResponseTypeForSpec: 'FULL_DEFENCE',
    defenceRouteRequired: 'DISPUTES_THE_CLAIM',
    responseClaimMediationSpecRequired: 'No',
    specAoSApplicantCorrespondenceAddressRequired: 'Yes',
    totalClaimAmount: caseData.totalClaimAmount,
    respondent1: caseData.respondent1,
    respondent1LiPResponse: {
      timelineComment: 'The claimant\'s timeline leaves out that the work was not finished.',
      evidenceComment: 'The photographs show the work was not finished.',
      respondent1DQExtraDetails: {
        wantPhoneOrVideoHearing: 'No',
        whyPhoneOrVideoHearing: '',
        giveEvidenceYourSelf: 'Yes',
        determinationWithoutHearingRequired: 'Yes',
        determinationWithoutHearingReason: '',
        considerClaimantDocumentsDetails: '',
        respondent1DQLiPExpert: { caseNeedsAnExpert: 'No' },
      },
      respondent1DQHearingSupportLip: { supportRequirementLip: 'No' },
      respondent1ResponseLanguage: 'ENGLISH',
    },
    respondent1LiPResponseCarm: {
      isMediationEmailCorrect: 'Yes',
      isMediationPhoneCorrect: 'Yes',
      hasUnavailabilityNextThreeMonths: 'Yes',
      unavailableDatesForMediation: unavailableDay,
    },
    detailsOfWhyDoesYouDisputeTheClaim: 'The work was never finished, so nothing is owed.',
    specClaimResponseTimelineList: 'MANUAL',
    specResponseTimelineOfEvents: [{ value: { timelineDate: inDays(-30), timelineDescription: 'The builder left the job unfinished.' } }],
    specResponselistYourEvidenceList: [{ id: '0', value: { evidenceType: 'PHOTO_EVIDENCE', photoEvidence: 'Photographs of the unfinished work.' } }],
    respondent1DQLanguage: { court: 'ENGLISH', documents: 'ENGLISH' },
    respondent1DQVulnerabilityQuestions: { vulnerabilityAdjustmentsRequired: 'No' },
    respondent1DQRequestedCourt: {
      otherPartyPreferredSite: '',
      responseCourtCode: '',
      reasonForHearingAtSpecificCourt: 'Nearest court to the defendant.',
      responseCourtLocations: [],
      caseLocation: { region: centralLondon, baseLocation: centralLondon },
    },
    respondent1DQWitnesses: { witnessesToAppear: 'No' },
    respondent1DQHearingSmallClaim: { unavailableDatesRequired: 'Yes', smallClaimUnavailableDate: unavailableDay },
    respondent1DQExperts: { expertRequired: 'No' },
    responseClaimExpertSpecRequired: 'No',
    respondent1DQHearingSupport: { supportRequirements: 'No' },
  };
}
