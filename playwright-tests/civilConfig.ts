import Environment from './enums/environment.ts';
// Password12!
const defaultPassword = process.env.DEFAULT_PASSWORD;
const eventCode = process.env.CLAIM == 'SPEC' ? '_SPEC' : '';

export const envUrl: string = process.env.URL;
export const idamApiBaseUrl: string = process.env.IDAM_API_URL;
export const authProviderApiBaseUrl: string = process.env.SERVICE_AUTH_PROVIDER_API_BASE_URL;
export const ccdDataStoreApiBaseUrl: string = process.env.CCD_DATA_STORE_URL;
export const documentManagementStoreApiBaseUrl: string = process.env.DM_STORE_URL;
export const microService: string = 'civil_service';
export const civilServiceUrl: string = process.env.CIVIL_SERVICE_URL;
export const secret: string = process.env.S2S_SECRET;
// The fees register civil-service looks fees up in, and the payment service fees are paid through. Each environment has
// its own, except a preview, which uses AAT's (PREVIEW_FEES_API_URL in Jenkinsfile_CNP). Override with FEES_REGISTER_URL
// and PAYMENT_API_URL.
const feesEnvironment = ['demo', 'ithc', 'perftest'].includes(process.env.ENVIRONMENT) ? process.env.ENVIRONMENT : 'aat';
export const feesRegisterApiBaseUrl: string = process.env.FEES_REGISTER_URL
  ?? `http://fees-register-api-${feesEnvironment}.service.core-compute-${feesEnvironment}.internal`;
export const paymentApiBaseUrl: string = process.env.PAYMENT_API_URL
  ?? `http://payment-api-${feesEnvironment}.service.core-compute-${feesEnvironment}.internal`;

export const createCase = {
  jurisdictionCode: 'CIVIL',
  caseTypeCode: 'Civil',
  eventCode: 'CREATE_CLAIM' + eventCode,
  specifiedEventCode: 'CREATE_CLAIM_SPEC',
}

export const createCaseTest = (caseType) => {
  return {
    jurisdictionCode: 'CIVIL',
    caseTypeCode: 'Civil',
    eventCode: 'CREATE_CLAIM' + caseType == 'SPEC' ? '_SPEC' : ''
  }
}


// Civil - Organisation 1's ID in each environment. PRD makes up an organisation's ID when it is created, so each
// environment has its own: AAT and previews (which use AAT's PRD) Q1KOKP2, demo B04IXE4, ITHC LJ29X4D.
function claimantOrganisationId(): string {
  if (process.env.ENVIRONMENT === Environment.DEMO) {
    return 'B04IXE4';
  }
  if (process.env.ENVIRONMENT === Environment.ITHC) {
    return 'LJ29X4D';
  }
  return 'Q1KOKP2';
}

// Civil - Organisation 2's ID in each environment, Defendant 1's solicitor's organisation: AAT and previews 79ZRSOU,
// demo DAWY9LJ, ITHC N40ZBO3 (named "Civil - Organisation 2" to match AAT, but with ITHC's own ID).
function defendant1OrganisationId(): string {
  if (process.env.ENVIRONMENT === Environment.DEMO) {
    return 'DAWY9LJ';
  }
  if (process.env.ENVIRONMENT === Environment.ITHC) {
    return 'N40ZBO3';
  }
  return '79ZRSOU';
}

// Civil - Organisation 3's ID in each environment, Defendant 2's solicitor's organisation: AAT and previews H2156A0,
// demo LCVTI1I, ITHC KYHE0MJ (named "Civil - Organisation 3" to match AAT, but with ITHC's own ID).
function defendant2OrganisationId(): string {
  if (process.env.ENVIRONMENT === Environment.DEMO) {
    return 'LCVTI1I';
  }
  if (process.env.ENVIRONMENT === Environment.ITHC) {
    return 'KYHE0MJ';
  }
  return 'H2156A0';
}

export const claimantSolicitorCredentials = {
  name: 'Claimant Solicitor',
  username: 'hmcts.civil+organisation.1.solicitor.1@gmail.com',
  password: defaultPassword,
 // key: UserKey.CLAIMANT_SOLICITOR,
 // role: UserRole.CASEWORKER,
  orgId: claimantOrganisationId(),
}

export const respondent1SolicitorCredentials = {
  name: 'Respondent1 Solicitor',
  username: 'hmcts.civil+organisation.2.solicitor.1@gmail.com',
  password: defaultPassword,
  // key: UserKey.CLAIMANT_SOLICITOR,
  // role: UserRole.CASEWORKER,
  orgId: defendant1OrganisationId()
}

export const respondent2SolicitorCredentials = {
  name: 'Respondent2 Solicitor',
  username: 'hmcts.civil+organisation.3.solicitor.1@gmail.com',
  password: defaultPassword,
  // key: UserKey.CLAIMANT_SOLICITOR,
  // role: UserRole.CASEWORKER,
  orgId: defendant2OrganisationId()
}

// Region 1 (London) judge at Central London, which covers the Clerkenwell court the claims are issued at. Judges see cases through their
// region's role assignment, so they are not assigned to the case. An environment whose judges differ (such as demo) sets
// JUDGE_USERNAME and JUDGE_PASSWORD.
export const judgeCredentials = {
  name: 'Judge',
  username: process.env.JUDGE_USERNAME || 'judge_reg1@hmcts.net',
  password: process.env.JUDGE_PASSWORD || process.env.JUDGE_DEFAULT_PASSWORD,
}

// Region 2 judge, who decides a general application while it is at the Civil National Business Centre (Northampton,
// region 2), where civil-service puts an application made before the claim's Standard Direction Order. The region 1
// judge's roles only reach region 1 cases, so CCD refuses them such an application ("No case type found"). An
// environment that sets JUDGE_USERNAME and JUDGE_PASSWORD (such as demo, whose judge has no region) uses that judge
// for both.
export const nbcJudgeCredentials = {
  name: 'National Business Centre Judge',
  username: process.env.JUDGE_USERNAME || 'judge_reg2@hmcts.net',
  password: process.env.JUDGE_PASSWORD || process.env.JUDGE_DEFAULT_PASSWORD,
};

// Region 1 (London) hearing centre admin, who lists hearings at the Clerkenwell court the claims are issued at. Like the
// judge, they see cases through their region's role assignment rather than being assigned to the case.
export const hearingCentreAdminCredentials = {
  name: 'Hearing Centre Admin',
  username: 'hearing_center_admin_reg1@justice.gov.uk',
  password: defaultPassword,
}

// A legal adviser (a tribunal legal caseworker) based at Central London County Court (20262), the court the test claims
// use. Its roles have no region, so it sees cases in every region. It makes the small claims Standard Direction Order:
// work allocation gives a small claim's directions task to a legal adviser (LegalAdvisorSmallClaimsTrackDirections).
// An environment whose legal advisers differ sets LEGAL_ADVISER_USERNAME and LEGAL_ADVISER_PASSWORD.
export const legalAdviserCredentials = {
  name: 'Legal Adviser',
  username: process.env.LEGAL_ADVISER_USERNAME || 'tribunal_legal_caseworker_reg1@justice.gov.uk',
  password: process.env.LEGAL_ADVISER_PASSWORD || defaultPassword,
}

// A region 2 National Business Centre admin, who deals with the general applications work allocation gives court staff
// while they are at the Civil National Business Centre (Northampton, region 2), such as approving a consent order the
// other side agreed to (ReviewApplication). An environment whose NBC admins differ sets NBC_ADMIN_USERNAME and
// NBC_ADMIN_PASSWORD.
export const nbcAdminCredentials = {
  name: 'National Business Centre Admin',
  username: process.env.NBC_ADMIN_USERNAME || 'nbc_admin_reg2@justice.gov.uk',
  password: process.env.NBC_ADMIN_PASSWORD || defaultPassword,
}

// A CTSC (Courts and Tribunals Service Centre) admin, who answers the queries solicitors raise: work allocation gives
// every query on a claim, hearing related or not, to CTSC (respondToQueryCTSC, at CTSC Salford for an unspecified claim
// and CTSC Stoke for a specified one), unless the query is in Welsh. An environment whose CTSC admins differ sets
// CTSC_ADMIN_USERNAME and CTSC_ADMIN_PASSWORD.
export const ctscAdminCredentials = {
  name: 'CTSC Admin',
  username: process.env.CTSC_ADMIN_USERNAME || 'ctsc_admin@justice.gov.uk',
  password: process.env.CTSC_ADMIN_PASSWORD || defaultPassword,
}

// A CTSC team leader (CTSC Salford, region 4), who approves, rejects or returns the refunds the CTSC admin asks for: they
// have the refund approver roles (payments-refund-approver), which the CTSC admin, a requester, does not. An environment
// whose CTSC team leaders differ sets CTSC_TEAM_LEADER_USERNAME and CTSC_TEAM_LEADER_PASSWORD.
export const ctscTeamLeaderCredentials = {
  name: 'CTSC Team Leader',
  username: process.env.CTSC_TEAM_LEADER_USERNAME || 'ctsc_team_leader@justice.gov.uk',
  password: process.env.CTSC_TEAM_LEADER_PASSWORD || defaultPassword,
}

// The civil system update user, which runs the events civil-service's schedulers run (such as the trial ready check)
export const civilSystemUpdate = {
  username: 'civil-system-update@mailnesia.com',
  password: process.env.SYSTEM_USER_PASSWORD,
};

export const systemupdate = {
  username: 'hmcts.civil+organisation.1.superuser@gmail.com',
  password: defaultPassword,
  type: 'systemupdate'
}

// How long to wait for civil-service's background work: a business process to finish, the case to reach the state it
// leads to, a fee's service request to be made, or the trial bundle to be stitched. Each wait ends as soon as the work
// is done, so a long limit only costs time when something has really gone wrong. On a bad day AAT's business processes
// can take several minutes (a 3m48s End Business Process was seen on 2026-10-20), hence 5 minutes. Override with
// BUSINESS_PROCESS_WAIT_SECONDS.
export const apiRetries = {
  intervals: [1000, 2500, 5000],
  timeout: Number(process.env.BUSINESS_PROCESS_WAIT_SECONDS ?? 300) * 1000,
}

// How hard to try when XUI is slow to load: how many attempts (the first load plus reloads or retries),
// and how many seconds to wait on each attempt. Override with XUI_LOAD_ATTEMPTS and XUI_LOAD_WAIT_SECONDS.
export const xuiLoadRetries = {
  attempts: Number(process.env.XUI_LOAD_ATTEMPTS ?? 3),
  waitSeconds: Number(process.env.XUI_LOAD_WAIT_SECONDS ?? 20),
}

// How many seconds to wait for the organisation search on each try, before going back a page and trying again.
// XUI loads every organisation for it (/api/caseshare/orgs, about 10 MB on AAT), which took 16-36s on 2026-11-24, and
// going back starts that download again, so it waits longer than other XUI loads. Override with
// ORGANISATION_SEARCH_WAIT_SECONDS.
export const organisationSearchWaitSeconds = Number(process.env.ORGANISATION_SEARCH_WAIT_SECONDS ?? 60);

// How hard to try when CCD is slow, or briefly fails, to check an event page after Continue: how many attempts in
// total, how many seconds to wait before retrying, how many seconds to wait for CCD to respond, and how many seconds
// without anything being sent to CCD before a click on Continue counts as dropped. Override with
// CONTINUE_RETRY_ATTEMPTS, CONTINUE_RETRY_WAIT_SECONDS, CONTINUE_RESPONSE_TIMEOUT_SECONDS and
// CONTINUE_DROPPED_CLICK_SECONDS.
export const continueRetries = {
  attempts: Number(process.env.CONTINUE_RETRY_ATTEMPTS ?? 3),
  waitSeconds: Number(process.env.CONTINUE_RETRY_WAIT_SECONDS ?? 10),
  responseTimeoutSeconds: Number(process.env.CONTINUE_RESPONSE_TIMEOUT_SECONDS ?? 60),
  droppedClickSeconds: Number(process.env.CONTINUE_DROPPED_CLICK_SECONDS ?? 10),
}

// How many seconds to wait for the payment result page, which can be slow when the payment service is busy.
// Override with PAYMENT_RESULT_WAIT_SECONDS.
export const paymentResultWaitSeconds = Number(process.env.PAYMENT_RESULT_WAIT_SECONDS ?? 60);

// The case assignment service (aac-manage-case-assignment), which a notice of change goes through. A preview has its
// own, whose address follows the XUI one (xui-civil-citizen-ui-pr-8265... becomes
// manage-case-assignment-civil-citizen-ui-pr-8265...); every other environment has one at its internal address.
// Override with AAC_API_URL.
export const caseAssignmentApiBaseUrl: string = process.env.AAC_API_URL
  ?? (process.env.ENVIRONMENT === Environment.PREVIEW
    ? (envUrl ?? '').replace('://xui-', '://manage-case-assignment-')
    : `http://aac-manage-case-assignment-${feesEnvironment}.service.core-compute-${feesEnvironment}.internal`);

// How many cases to unassign from a user in one call at teardown. The case IDs go in a request URL, so large
// numbers of cases are sent in batches to stay within URL length limits. Override with UNASSIGN_BATCH_SIZE.
// keepAssignments leaves the solicitors assigned to the cases created during the run, for example to carry on with a
// case by hand afterwards. Set KEEP_CASE_ASSIGNMENTS=Yes.
export const caseUnassignment = {
  batchSize: Number(process.env.UNASSIGN_BATCH_SIZE ?? 50),
  keepAssignments: process.env.KEEP_CASE_ASSIGNMENTS === 'Yes',
}

// Work allocation (WA): the Camunda engine and WA task monitor, from CAMUNDA_URL and WA_TASK_MONITOR_URL. A preview
// built with the pr-values:fullDeployment label has its own, and when they are not set their addresses follow the XUI
// one (xui-civil-citizen-ui-pr-8265... becomes camunda-civil-citizen-ui-pr-8265...). Other environments must set
// them, and asking for an address that is not set is an error. hasCamunda says whether Camunda's address is known.
// waitSeconds is how long to wait for Camunda to create a task (override with WA_TASK_WAIT_SECONDS).
const isPreviewUrl = (envUrl ?? '').includes('://xui-');
const previewHost = (prefix: string) => (envUrl ?? '').replace('://xui-', `://${prefix}-`);
const workAllocationUrl = (setting: string, previewUrl: string): string => {
  const url = process.env[setting] || (isPreviewUrl ? previewUrl : undefined);
  if (!url) {
    throw new Error(`${setting} is not set in env/.env.${process.env.ENV}. Only a preview's address can be worked out from URL`);
  }
  return url;
};
export const workAllocation = {
  get camundaUrl(): string {
    return workAllocationUrl('CAMUNDA_URL', `${previewHost('camunda')}/engine-rest`);
  },
  get taskMonitorUrl(): string {
    return workAllocationUrl('WA_TASK_MONITOR_URL', previewHost('wa-task-monitor'));
  },
  hasCamunda: Boolean(process.env.CAMUNDA_URL) || isPreviewUrl,
  waitSeconds: Number(process.env.WA_TASK_WAIT_SECONDS ?? 60),
}

// The WireMock a civil-service PR preview points HMC (and some other services) at, from WIREMOCK_URL. Only
// civil-service previews have one, at an address that follows the XUI one (xui-civil-service-pr-8515... becomes
// wiremock-civil-service-pr-8515...). Everywhere else it is undefined, so nothing that needs WireMock runs there: on AAT
// and the other previews HMC is the real AAT one, shared with other teams.
export const wiremockUrl: string | undefined = process.env.WIREMOCK_URL
  || ((envUrl ?? '').includes('://xui-civil-service-pr-') ? previewHost('wiremock') : undefined);

// How hard to try when the document store rate limits an upload: how many attempts in total, and the wait before
// the first retry in seconds. Each later retry waits longer (wait x attempt number), so the defaults of 5 attempts
// and 5 seconds wait up to 50 seconds in all. Override with UPLOAD_RETRY_ATTEMPTS and UPLOAD_RETRY_WAIT_SECONDS.
export const uploadRetries = {
  attempts: Number(process.env.UPLOAD_RETRY_ATTEMPTS ?? 5),
  waitSeconds: Number(process.env.UPLOAD_RETRY_WAIT_SECONDS ?? 5),
}

