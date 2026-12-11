import { expect, test } from '@playwright/test';
import CaseType from '../../../enums/caseType.ts';
import GaCaseStates from '../../../enums/gaCaseStates.ts';
import PaymentMethod from '../../../enums/paymentMethod.ts';
import yesNo from '../../../enums/yesNo.ts';
import { CaseUserKey, CaseUserRegistry } from '../../../helpers/CaseUserRegistry.ts';
import { sessionUsers, SessionUserKey } from '../../../helpers/SessionHelper.ts';
import { WaTaskHelper } from '../../../helpers/WaTaskHelper.ts';
import { PaymentPage } from '../../page-objects/pages/payment_page.ts';
import { ClaimShape } from '../../flows/createClaimShape.ts';
import * as ui from '../../flows/events/ui/index.ts';
import * as api from '../../flows/events/api/index.ts';
import { gaHearingNotice } from '../../flows/events/shared_api_ui/gaHearingNoticeSpecs.ts';
import { GaOrder, gaOrderAnswers } from '../../flows/events/shared_api_ui/gaOrderSpecs.ts';
import { JourneyContext, JourneyStep, insertAfterStep } from '../journeyRunner.ts';

// The application types the journeys can make, as "Make an application" lists them
export const generalApplicationTypes = [
  'ADJOURN_HEARING', 'AMEND_A_STMT_OF_CASE', 'EXTEND_TIME', 'RELIEF_FROM_SANCTIONS', 'SET_ASIDE_JUDGEMENT',
  'SETTLE_BY_CONSENT', 'STAY_THE_CLAIM', 'STRIKE_OUT', 'SUMMARY_JUDGEMENT', 'UNLESS_ORDER', 'VARY_ORDER', 'OTHER',
];

// Application types that are listed but cannot be made by the journeys yet, and why
const unsupportedTypes: Record<string, string> = {
  VARY_PAYMENT_TERMS_OF_JUDGMENT: 'it is only offered once there is a judgment, and asks for an N245 form',
};

// The parts of a journey's settings that a general application uses
export interface GaClaim {
  // The run's settings as given, so their values can be checked before they are read as yes or no
  scenarioEnv: Record<string, string | undefined>;
  claimShape: ClaimShape;
  paymentMethod: PaymentMethod;
  // GENERAL_APPLICATION: the application's types (a comma separated list, such as STAY_THE_CLAIM or
  // EXTEND_TIME,STAY_THE_CLAIM), or undefined when none is made
  generalApplicationSetting?: string;
  // GENERAL_APPLICATION_AFTER: the step the application is made after
  generalApplicationAfter: string;
  // GENERAL_APPLICATION_AGREED: whether the other side has agreed to it (default No)
  generalApplicationAgreed: yesNo;
  // GENERAL_APPLICATION_WITH_NOTICE: when they have not agreed, whether it is made with notice to them (default Yes)
  generalApplicationWithNotice: yesNo;
  // GENERAL_APPLICATION_URGENT: whether it is urgent (default No)
  generalApplicationUrgent: yesNo;
  // GENERAL_APPLICATION_BY: whose solicitor makes it (default claimant)
  generalApplicationBy: string;
  // GENERAL_APPLICATION_REFER_TO_JUDGE: whether a legal adviser given the decision refers it to a judge, who then decides
  // it (default No)
  generalApplicationReferToJudge: yesNo;
  // GENERAL_APPLICATION_SEND_TO_OTHER_PARTY: for an application made without notice, whether the judge or legal adviser
  // first sends it to the other side ("Request more information", "Send application to other party"), so the applicant
  // pays the extra fee and the other side responds before it is decided (default No)
  generalApplicationSendToOtherParty: yesNo;
  // GENERAL_APPLICATION_DECISION: what the judge or legal adviser decides (default APPROVE): approve the order sought,
  // ask the applicant for more information, which the applicant then gives (REQUEST_MORE_INFO), or list it for a hearing,
  // which court staff then schedule (LIST_FOR_HEARING)
  generalApplicationDecision: string;
  // GENERAL_APPLICATION_ORDER: with GENERAL_APPLICATION_DECISION=LIST_FOR_HEARING, the order a judge makes once the
  // hearing is scheduled (FREE_FORM_ORDER or ASSISTED_ORDER), or undefined when none is made
  generalApplicationOrder?: string;
}

// What a judge or legal adviser can decide on an application (GENERAL_APPLICATION_DECISION)
export enum GaDecision {
  APPROVE = 'APPROVE',
  REQUEST_MORE_INFO = 'REQUEST_MORE_INFO',
  LIST_FOR_HEARING = 'LIST_FOR_HEARING',
}

// The parties who can make an application, each with their solicitor's session user and a label
export type GaParty = 'claimant' | 'defendant1' | 'defendant2';
const gaParties: Record<GaParty, { user: SessionUserKey; label: string; step: string }> = {
  claimant: { user: 'claimantSolicitor', label: 'Claimant Solicitor', step: 'CLAIMANT' },
  defendant1: { user: 'respondent1Solicitor', label: 'Defendant 1 Solicitor', step: 'DEFENDANT1' },
  defendant2: { user: 'respondent2Solicitor', label: 'Defendant 2 Solicitor', step: 'DEFENDANT2' },
};

// The other parties' solicitors, who respond to an application made with notice: one response from each organisation
// (civil-service's RespondentsResponsesUtil), so a solicitor acting for both defendants (1v2SS) responds once, for
// Defendant 1. Two claimants share one solicitor.
function respondingParties(c: GaClaim): GaParty[] {
  const defendants = c.claimShape.defendants;
  const ownSolicitorDefendants: GaParty[] = defendants[1]?.solicitor === 'own' ? ['defendant1', 'defendant2'] : ['defendant1'];
  return (['claimant', ...ownSolicitorDefendants] as GaParty[]).filter((party) => party !== c.generalApplicationBy);
}

// Whether the other side's solicitor responds once the fee is paid: to an application made with notice, which
// civil-service takes every agreed application to be (they confirm they agreed). One made without notice goes to a
// judge or legal adviser as soon as its fee is paid (civil-service's EndGeneralAppBusinessProcessCallbackHandler).
// A solicitor's application to settle by consent (on its own, as it must be) goes straight to the court once its fee is
// paid, as the other side has already agreed to it (isLRConsentApplication).
// An urgent application also goes straight to the court, even one made with notice (isNotificationCriteriaSatisfied).
function respondentRespondsOnceFeePaid(c: GaClaim): boolean {
  const types = generalApplicationTypesOf(c);
  if (types.length === 1 && types[0] === 'SETTLE_BY_CONSENT') {
    return false;
  }
  if (c.generalApplicationUrgent === yesNo.YES) {
    return false;
  }
  return c.generalApplicationAgreed === yesNo.YES || c.generalApplicationWithNotice === yesNo.YES;
}

// Whether the court sends an application made without notice to the other side before deciding it
// (GENERAL_APPLICATION_SEND_TO_OTHER_PARTY)
function sentToOtherParty(c: GaClaim): boolean {
  return c.generalApplicationSendToOtherParty === yesNo.YES;
}

// Whether the other side's solicitor responds at all: once the fee is paid, or once the court has sent an application
// made without notice to them and the applicant has paid the extra fee (civil-service's StateGeneratorService gives
// AWAITING_RESPONDENT_RESPONSE for one that is not urgent)
function respondentResponds(c: GaClaim): boolean {
  return respondentRespondsOnceFeePaid(c) || sentToOtherParty(c);
}

// The GENERAL_APPLICATION types, in the order given
export function generalApplicationTypesOf(c: GaClaim): string[] {
  return (c.generalApplicationSetting ?? '').split(',').map((type) => type.trim()).filter(Boolean);
}

// The work allocation tasks for deciding an application, and who does them: civil-service's rules give an application
// at the Civil National Business Centre of some types (such as a stay) to a legal adviser, and others to a judge.
// Judges only see cases in their own region, so the judge is the one where the application is (atNationalBusinessCentre):
// the region 2 judge while it is at the Civil National Business Centre, where civil-service puts an application made
// before the claim's Standard Direction Order, and the region 1 judge once it has moved to the claim's hearing centre.
// The legal adviser's roles have no region, so they decide it wherever it is (atNationalBusinessCentre undefined).
const decisionTasks: Array<{ taskType: string; user: SessionUserKey; label: string; step: string; atNationalBusinessCentre?: boolean }> = [
  { taskType: 'LegalAdvisorDecideOnApplication', user: 'legalAdviser', label: 'Legal Adviser', step: 'LEGAL_ADVISER' },
  { taskType: 'JudgeDecideOnApplication', user: 'nbcJudge', label: 'National Business Centre Judge', step: 'JUDGE_NBC', atNationalBusinessCentre: true },
  { taskType: 'JudgeDecideOnApplication', user: 'judge', label: 'Judge', step: 'JUDGE', atNationalBusinessCentre: false },
];

// An application the other side agreed to is a consent order, and those of the types court staff can deal with (such
// as Settle by consent or a stay, but not a strike out) get a ReviewApplication task for court staff instead, who
// approve the consent order (APPROVE_CONSENT_ORDER). It is the National Business Centre's admin while the application
// is at the Civil National Business Centre, and the hearing centre's admin once it has moved to a hearing centre
// (civil-wa-task-configuration's GA permissions DMN).
const consentOrderTask = 'ReviewApplication';
const consentOrderReviewers: Array<{ user: SessionUserKey; label: string; atNationalBusinessCentre: boolean; step: string }> = [
  { user: 'nbcAdmin', label: 'National Business Centre Admin', atNationalBusinessCentre: true, step: 'NBC_ADMIN' },
  { user: 'hearingCentreAdmin', label: 'Hearing Centre Admin', atNationalBusinessCentre: false, step: 'HEARING_CENTRE_ADMIN' },
];

// Who does a decision task, for the reasons a step is skipped
function deciderOf(taskType: string | undefined): string {
  if (taskType === consentOrderTask) {
    return 'court staff';
  }
  if (taskType === 'JudgeDecideOnApplication') {
    return 'a judge';
  }
  return decisionTasks.find((task) => task.taskType === taskType)?.label ?? 'no one';
}

// The general application settings that take Yes or No
const yesNoSettings = [
  'GENERAL_APPLICATION_AGREED',
  'GENERAL_APPLICATION_WITH_NOTICE',
  'GENERAL_APPLICATION_URGENT',
  'GENERAL_APPLICATION_REFER_TO_JUDGE',
  'GENERAL_APPLICATION_SEND_TO_OTHER_PARTY',
];

// Why the GENERAL_APPLICATION settings cannot be used with this claim, or undefined when they can
export function generalApplicationProblem(c: GaClaim): string | undefined {
  const types = generalApplicationTypesOf(c);
  if (types.length === 0) {
    return undefined;
  }
  const problems: string[] = [];
  const unknown = types.filter((type) => !generalApplicationTypes.includes(type) && !(type in unsupportedTypes));
  if (unknown.length > 0) {
    problems.push(`${unknown.join(', ')} ${unknown.length === 1 ? 'is' : 'are'} not one of ${generalApplicationTypes.join(', ')}`);
  }
  for (const type of types.filter((type) => type in unsupportedTypes)) {
    problems.push(`${type} cannot be made yet: ${unsupportedTypes[type]}`);
  }
  if (new Set(types).size !== types.length) {
    problems.push('each type can only be given once');
  }
  // civil-service's rules for the types (InitiateGeneralApplicationHandler)
  if (types.includes('SETTLE_BY_CONSENT') && types.length > 1) {
    problems.push('SETTLE_BY_CONSENT cannot be combined with another type');
  }
  if (types.includes('SETTLE_BY_CONSENT') && c.generalApplicationAgreed !== yesNo.YES) {
    problems.push('SETTLE_BY_CONSENT must be agreed with the other side (set GENERAL_APPLICATION_AGREED=Yes)');
  }
  // The yes or no settings are read as their default unless they are exactly the other answer, so a typo such as
  // GENERAL_APPLICATION_URGENT=yes would quietly run a non-urgent application
  for (const setting of yesNoSettings) {
    const value = c.scenarioEnv[setting];
    if (value !== undefined && value !== 'Yes' && value !== 'No') {
      problems.push(`${setting}=${value} must be Yes or No`);
    }
  }
  // Only an application made without notice can be sent to the other side (civil-service only offers the option when
  // isWithNotice is No), and an urgent one goes straight back to the court once the extra fee is paid, without a
  // response, which the journeys do not cover
  if (sentToOtherParty(c)) {
    if (c.generalApplicationAgreed === yesNo.YES || c.generalApplicationWithNotice !== yesNo.NO) {
      problems.push('GENERAL_APPLICATION_SEND_TO_OTHER_PARTY=Yes needs an application made without notice (set GENERAL_APPLICATION_WITH_NOTICE=No, and GENERAL_APPLICATION_AGREED is not Yes)');
    }
    if (c.generalApplicationUrgent === yesNo.YES) {
      problems.push('GENERAL_APPLICATION_SEND_TO_OTHER_PARTY=Yes is not covered for an urgent application (GENERAL_APPLICATION_URGENT=Yes)');
    }
  }
  if (!(Object.values(GaDecision) as string[]).includes(c.generalApplicationDecision)) {
    problems.push(`GENERAL_APPLICATION_DECISION=${c.generalApplicationDecision} is not one of ${Object.values(GaDecision).join(', ')}`);
  }
  if (c.generalApplicationOrder !== undefined) {
    if (!(Object.values(GaOrder) as string[]).includes(c.generalApplicationOrder)) {
      problems.push(`GENERAL_APPLICATION_ORDER=${c.generalApplicationOrder} is not one of ${Object.values(GaOrder).join(', ')}`);
    }
    // "Make an order" is only offered once the application's hearing is scheduled (HEARING_SCHEDULED)
    if (c.generalApplicationDecision !== GaDecision.LIST_FOR_HEARING) {
      problems.push('GENERAL_APPLICATION_ORDER needs GENERAL_APPLICATION_DECISION=LIST_FOR_HEARING: the order is made once the application\'s hearing is scheduled');
    }
  }
  if (!(c.generalApplicationBy in gaParties)) {
    problems.push(`GENERAL_APPLICATION_BY=${c.generalApplicationBy} is not one of ${Object.keys(gaParties).join(', ')}`);
  }
  if (c.generalApplicationBy === 'defendant2' && c.claimShape.defendants[1]?.solicitor !== 'own') {
    problems.push('GENERAL_APPLICATION_BY=defendant2 needs Defendant 2 to have their own solicitor (1v2DS)');
  }
  if (c.claimShape.defendants.some((defendant) => defendant.solicitor === 'none')) {
    problems.push('every defendant needs a solicitor: applications involving a litigant in person are not covered yet');
  }
  return problems.length
    ? `Invalid general application settings (GENERAL_APPLICATION=${c.generalApplicationSetting}): ${problems.join('; ')}`
    : undefined;
}

// Adds a general application to a journey's steps, after the GENERAL_APPLICATION_AFTER step, in group
// GENERAL_APPLICATION: the claimant's solicitor makes it (agreed by the other side or not, and with notice or not) and
// pays its fee (or a defendant's solicitor does, GENERAL_APPLICATION_BY), the other parties' solicitors respond to one
// made with notice (confirming they agreed, or not agreeing), and a legal
// adviser or judge (whoever work allocation gives the task to) approves the order, or court staff approve an agreed one
// as a consent order where work allocation gives it to them (ReviewApplication, such as Settle by consent). With
// GENERAL_APPLICATION_REFER_TO_JUDGE=Yes, a legal adviser given the task refers it to a judge (GA_REFER_TO_JUDGE), who
// approves it instead. With GENERAL_APPLICATION_SEND_TO_OTHER_PARTY=Yes, an application made without notice is first
// sent to the other side by whoever work allocation gives the decision to (GA_SEND_TO_OTHER_PARTY_*), the applicant
// pays the extra fee (GA_PAY_ADDITIONAL_FEE), the other side responds, and it is then decided as above. The
// application is a case of its own, so the claim's state is not changed by it. Without GENERAL_APPLICATION the journey
// still lists one GENERAL_APPLICATION step, skipped with the reason, as it does for other switched-off steps.
//
// Each step uses its API version while the claim has not reached API_UNTIL, and the UI otherwise. A card payment is
// always made in the UI.
export function withGeneralApplication(c: GaClaim, ctx: JourneyContext, steps: JourneyStep[]): JourneyStep[] {
  const types = generalApplicationTypesOf(c);
  return insertAfterStep(steps, {
    setting: 'GENERAL_APPLICATION_AFTER',
    after: c.generalApplicationAfter,
    // An application is made on an issued claim, so after any step but CREATE_CLAIM
    earliest: steps[1]?.name,
    placeholder: { name: 'GENERAL_APPLICATION', title: 'The claimant\'s solicitor makes a general application.', user: 'claimantSolicitor' },
    on: types.length > 0,
    off: 'General applications are switched off (set GENERAL_APPLICATION to a type such as STAY_THE_CLAIM to run one)',
    build: (anchor) => generalApplicationSteps(c, ctx, types, anchor),
  });
}

function generalApplicationSteps(c: GaClaim, ctx: JourneyContext, types: string[], anchor: JourneyStep): JourneyStep[] {
  const label = types.map((type) => type.toLowerCase().replace(/_/g, ' ')).join(', ')
    + (c.generalApplicationUrgent === yesNo.YES ? ', urgent' : '');
  // Why the other side does not respond, when they do not
  const notRespondingReason = () => {
    if (types.includes('SETTLE_BY_CONSENT')) {
      return 'Skipping as an application to settle by consent goes straight to the court, so the other side does not respond';
    }
    if (c.generalApplicationUrgent === yesNo.YES) {
      return 'Skipping as the application is urgent, so it goes straight to the court and the other side does not respond';
    }
    return 'Skipping as the application was made without notice, so the other side does not respond (set GENERAL_APPLICATION_SEND_TO_OTHER_PARTY=Yes for the court to send it to them first)';
  };
  const applicant = gaParties[c.generalApplicationBy as GaParty];
  const respondents = respondingParties(c);
  // Once its order is approved, the claimant's application to strike out is dealt with offline (civil-service's
  // StateGeneratorService); any other is left with the order made
  const stateAfterDecision = types.includes('STRIKE_OUT') && c.generalApplicationBy === 'claimant'
    ? GaCaseStates.PROCEEDS_IN_HERITAGE
    : GaCaseStates.ORDER_MADE;
  // The claim stays where the step the application follows left it
  const claimStateUnchanged = async () => {
    if (ctx.lastStateReached !== undefined) {
      await ctx.assertCaseState(ctx.lastStateReached);
    }
  };

  const steps: JourneyStep[] = [
    {
      name: 'GA_MAKE_APPLICATION',
      group: 'GENERAL_APPLICATION',
      title: `${applicant.label} makes a general application (${label}).`,
      user: applicant.user,
      skipIf: anchor.skipIf,
      run: async ({ page, storageState, user }) => {
        const answers = {
          types,
          respondentAgreed: c.generalApplicationAgreed,
          withNotice: c.generalApplicationWithNotice,
          urgent: c.generalApplicationUrgent,
        };
        if (ctx.useApi()) {
          ctx.gaCaseId = await new api.GeneralApplication().submit(ctx.caseId, user, answers);
        } else {
          const knownApplications = await ctx.testingEndpointHelper.generalApplicationCaseIds(ctx.caseId);
          const { name, username } = sessionUsers[user].credentials;
          await ctx.runEvent(page, storageState, async () => {
            await new ui.GeneralApplication(page).submit(answers, name, username);
          });
          ctx.gaCaseId = await ctx.testingEndpointHelper.waitForNewGeneralApplication(ctx.caseId, knownApplications);
        }
        // civil-service gives the parties' solicitors the application as it makes it, and they are unassigned at teardown
        for (const party of [c.generalApplicationBy as GaParty, ...respondents]) {
          CaseUserRegistry.record(ctx.gaCaseId, gaParties[party].user as CaseUserKey);
        }
        await ctx.assertGaCaseState(GaCaseStates.AWAITING_APPLICATION_PAYMENT);
        await claimStateUnchanged();
      },
    },
    {
      name: 'GA_PAY_FEE',
      group: 'GENERAL_APPLICATION',
      title: `${applicant.label} pays the general application fee.`,
      user: applicant.user,
      skipIf: anchor.skipIf,
      run: async ({ page, storageState, user }) => {
        if (ctx.useApi() && c.paymentMethod === PaymentMethod.PBA) {
          await new api.GeneralApplicationFee().pay(ctx.gaCaseId, user);
        } else {
          // Paid from the application's own Service Request tab
          const serviceRequestReference = await ctx.testingEndpointHelper.waitForServiceRequestReference(ctx.gaCaseId, 'generalAppPBADetails');
          await ctx.runEvent(page, storageState, async () => {
            await ctx.pageHelper.gotoAndWaitForXui(ctx.gaCaseUrl());
            await new PaymentPage(page).makePayment(c.paymentMethod, serviceRequestReference);
          }, ctx.gaCaseUrl());
          // The payment service tells civil-service; the test only does so if it has not within a minute, as telling
          // it both ways would run the business process twice
          if (!await ctx.testingEndpointHelper.waitForFeePaid(ctx.gaCaseId, 'generalAppPBADetails.paymentDetails', 60)) {
            console.log('The payment service did not record the general application fee payment, so the test does');
            await ctx.testingEndpointHelper.serviceRequestUpdateGeneralApplication(ctx.gaCaseId);
          }
          await ctx.testingEndpointHelper.waitForCamundaProcessToFinish(ctx.gaCaseId, 'INITIATE_GENERAL_APPLICATION_AFTER_PAYMENT');
        }
        // Made with notice or agreed, it waits for the other side's response; otherwise (or to settle by consent) it goes
        // to a judge, legal adviser or court staff
        await ctx.assertGaCaseState(respondentRespondsOnceFeePaid(c)
          ? GaCaseStates.AWAITING_RESPONDENT_RESPONSE
          : GaCaseStates.APPLICATION_SUBMITTED_AWAITING_JUDICIAL_DECISION);
        await claimStateUnchanged();
      },
    },
    // Each respondent's solicitor responds, and the application waits until the last of them has
    ...respondents.map((party, index): JourneyStep => ({
      name: `GA_RESPOND_${gaParties[party].step}`,
      group: 'GENERAL_APPLICATION',
      title: `${gaParties[party].label} responds to the general application.`,
      user: gaParties[party].user,
      skipIf: [
        ...(anchor.skipIf ?? []),
        [!respondentResponds(c), notRespondingReason()],
      ],
      run: async ({ page, storageState, user }) => {
        await ctx.submitEvent(page, storageState, {
          api: () => new api.RespondToApplication().submit(ctx.gaCaseId, user),
          ui: async () => {
            await ctx.pageHelper.gotoAndWaitForXui(ctx.gaCaseUrl());
            await new ui.RespondToApplication(page).submit(sessionUsers[user].credentials.username);
          },
          reopenUrl: ctx.gaCaseUrl(),
        });
        await ctx.testingEndpointHelper.waitForNoOngoingBusinessProcess(ctx.gaCaseId);
        await ctx.assertGaCaseState(index === respondents.length - 1
          ? GaCaseStates.APPLICATION_SUBMITTED_AWAITING_JUDICIAL_DECISION
          : GaCaseStates.AWAITING_RESPONDENT_RESPONSE);
        await claimStateUnchanged();
      },
    })),
  ];

  // Who decides depends on where the application is and its types, so there is a step for each, and the one whose task
  // work allocation did not create is skipped when it runs.
  // Where the environment has no work allocation (a civil-ccd preview built without the enableWA label) Camunda creates
  // no task, so the judge decides, as playwright-e2e's tests do there. Where it has work allocation, a missing task
  // fails the step: XUI does not need a task for MAKE_DECISION, so deciding without one would hide the failure.
  let decisionTask: Promise<string> | undefined;
  const findDecisionTask = () => {
    decisionTask ??= (async () => {
      const created = await WaTaskHelper.createdTaskType(ctx.gaCaseId, [...decisionTasks.map((task) => task.taskType), consentOrderTask]);
      if (created !== undefined) {
        return created;
      }
      expect(await WaTaskHelper.isWorkAllocationDeployed(), `Work allocation created no task to decide application ${ctx.gaCaseId}`).toBeFalsy();
      console.log(`WA: this environment has no work allocation, so the judge decides application ${ctx.gaCaseId}`);
      return 'JudgeDecideOnApplication';
    })();
    return decisionTask;
  };
  const referToJudge = c.generalApplicationReferToJudge === yesNo.YES;
  let referred = false;

  // With GENERAL_APPLICATION_REFER_TO_JUDGE=Yes, a legal adviser given the decision refers it to a judge (REFER_TO_JUDGE,
  // from the application's Next step list) instead of deciding it: work allocation completes their task and gives a
  // judge a JudgeDecideOnApplication task, and the application waits for the judge's decision
  const referStep: JourneyStep = {
    name: 'GA_REFER_TO_JUDGE',
    group: 'GENERAL_APPLICATION',
    title: 'Legal Adviser refers the general application to a judge.',
    user: 'legalAdviser',
    skipIf: [
      ...(anchor.skipIf ?? []),
      [!referToJudge, 'Skipping as the legal adviser does not refer the application to a judge (set GENERAL_APPLICATION_REFER_TO_JUDGE=Yes to)'],
    ],
    run: async ({ page, storageState, user }) => {
      const created = await findDecisionTask();
      test.skip(created !== 'LegalAdvisorDecideOnApplication', `Skipping as work allocation gave the decision to a judge (${created}), so there is nothing to refer`);
      await ctx.runEvent(page, storageState, async () => {
        await ctx.pageHelper.gotoAndWaitForXui(ctx.gaCaseUrl());
        await new WaTaskHelper(page, CaseType.GENERAL_APPLICATION).assignTaskForEvent(ctx.gaCaseId, 'REFER_TO_JUDGE', 'LegalAdvisorDecideOnApplication');
        if (!ctx.useApi()) {
          await new ui.ReferToJudge(page).submit();
        }
      }, ctx.gaCaseUrl());
      if (ctx.useApi()) {
        await new api.ReferToJudge().submit(ctx.gaCaseId, user);
      }
      await ctx.testingEndpointHelper.waitForNoOngoingBusinessProcess(ctx.gaCaseId);
      await ctx.assertGaCaseState(GaCaseStates.APPLICATION_SUBMITTED_AWAITING_JUDICIAL_DECISION);
      // The judge decides it now
      referred = true;
      // A legal adviser only refers an application where work allocation is switched on, so the judge's task must follow
      const judgeTask = await WaTaskHelper.createdTaskType(ctx.gaCaseId, ['JudgeDecideOnApplication']);
      expect(judgeTask, `Work allocation created no JudgeDecideOnApplication task for application ${ctx.gaCaseId} after it was referred`).toBeDefined();
      decisionTask = Promise.resolve('JudgeDecideOnApplication');
      await claimStateUnchanged();
    },
  };

  // The decision's answers, checked on the application afterwards, and the state each decision leaves it in
  const moreInformationWanted = `Playwright: please send the documents the application relies on (${Date.now()})`;
  const hearingDirections = `Playwright: the parties attend the hearing by video (${Date.now()})`;
  const stateAfter: Partial<Record<GaDecision, GaCaseStates>> = {
    [GaDecision.REQUEST_MORE_INFO]: GaCaseStates.AWAITING_ADDITIONAL_INFORMATION,
    [GaDecision.LIST_FOR_HEARING]: GaCaseStates.LISTING_FOR_A_HEARING,
  };

  // What the decider does (GENERAL_APPLICATION_DECISION), and whether they did it: court staff approve a consent order
  // instead where work allocation gives it to them, and then there is no request for information or hearing to follow
  const decision = c.generalApplicationDecision as GaDecision;
  const decisionTitles: Record<GaDecision, string> = {
    [GaDecision.APPROVE]: 'approves the general application',
    [GaDecision.REQUEST_MORE_INFO]: 'asks the applicant for more information about the general application',
    [GaDecision.LIST_FOR_HEARING]: 'lists the general application for a hearing',
  };
  let decided = false;
  // A judge's step is for the judge of the region the application is in (see decisionTasks), so it is skipped where the
  // application is somewhere else and the other judge's step does it. A legal adviser's step has no region.
  const skipUnlessJudgeWhereApplicationIs = async (atNationalBusinessCentre: boolean | undefined) => {
    if (atNationalBusinessCentre === undefined) {
      return;
    }
    const atCnbc = (await ctx.testingEndpointHelper.getCaseData(ctx.gaCaseId)).isCcmccLocation === 'Yes';
    test.skip(atCnbc !== atNationalBusinessCentre, `Skipping as the application is ${atCnbc ? 'at the Civil National Business Centre' : 'at a hearing centre'}, so another judge deals with it`);
  };
  const decisionSteps: JourneyStep[] = decisionTasks.map(({ taskType, user, label: decider, step, atNationalBusinessCentre }) => ({
    name: `GA_DECISION_${step}`,
    group: 'GENERAL_APPLICATION',
    title: `${decider} ${decisionTitles[decision] ?? decisionTitles[GaDecision.APPROVE]}.`,
    user,
    skipIf: anchor.skipIf,
    run: async ({ page, storageState }) => {
      test.skip(referred && taskType === 'LegalAdvisorDecideOnApplication', 'Skipping as the legal adviser referred the application to a judge');
      const created = await findDecisionTask();
      test.skip(created !== taskType, `Skipping as work allocation gave the decision to ${deciderOf(created)} (${created})`);
      await skipUnlessJudgeWhereApplicationIs(atNationalBusinessCentre);
      await ctx.runEvent(page, storageState, async () => {
        await ctx.pageHelper.gotoAndWaitForXui(ctx.gaCaseUrl());
        await new WaTaskHelper(page, CaseType.GENERAL_APPLICATION).assignTaskForEvent(ctx.gaCaseId, 'MAKE_DECISION', taskType);
        if (!ctx.useApi()) {
          const makeDecision = new ui.MakeDecisionOnApplication(page);
          if (decision === GaDecision.REQUEST_MORE_INFO) {
            await makeDecision.requestMoreInfo(moreInformationWanted);
          } else if (decision === GaDecision.LIST_FOR_HEARING) {
            await makeDecision.listForHearing(hearingDirections);
          } else {
            await makeDecision.approve();
          }
        }
      }, ctx.gaCaseUrl());
      if (ctx.useApi()) {
        const makeDecision = new api.MakeDecisionOnApplication();
        if (decision === GaDecision.REQUEST_MORE_INFO) {
          await makeDecision.requestMoreInfo(ctx.gaCaseId, user, moreInformationWanted);
        } else if (decision === GaDecision.LIST_FOR_HEARING) {
          await makeDecision.listForHearing(ctx.gaCaseId, user, hearingDirections);
        } else {
          await makeDecision.approve(ctx.gaCaseId, user);
        }
      }
      await ctx.testingEndpointHelper.waitForCamundaProcessToFinish(ctx.gaCaseId, 'MAKE_DECISION');
      await ctx.assertGaCaseState(stateAfter[decision] ?? stateAfterDecision);
      if (decision === GaDecision.REQUEST_MORE_INFO) {
        const saved = (await ctx.testingEndpointHelper.getCaseData(ctx.gaCaseId)).judicialDecisionRequestMoreInfo;
        expect(saved?.judgeRequestMoreInfoText, 'The request for more information was not saved').toBe(moreInformationWanted);
      }
      if (decision === GaDecision.LIST_FOR_HEARING) {
        const saved = await ctx.testingEndpointHelper.getCaseData(ctx.gaCaseId);
        expect(saved.judicialGOHearingDirections, 'The hearing directions were not saved').toBe(hearingDirections);
        expect(saved.judicialListForHearing?.hearingPreferencesPreferredType, 'The hearing type was not saved').toBe('VIDEO');
      }
      decided = true;
      await claimStateUnchanged();
    },
  }));
  // An agreed application that work allocation gives to court staff (ReviewApplication): whoever deals with it where
  // the application is approves the consent order. Only agreed applications can get the task, so the steps are skipped
  // for any other.
  const orderSought = `The order sought: ${types.join(', ')}`;
  const consentOrderSteps: JourneyStep[] = consentOrderReviewers.map(({ user, label: reviewer, atNationalBusinessCentre, step }) => ({
    name: `GA_APPROVE_CONSENT_ORDER_${step}`,
    group: 'GENERAL_APPLICATION',
    title: `${reviewer} approves the general application as a consent order.`,
    user,
    skipIf: [
      ...(anchor.skipIf ?? []),
      [c.generalApplicationAgreed !== yesNo.YES, 'Skipping as the other side did not agree to the application, so it is not a consent order'],
    ],
    run: async ({ page, storageState }) => {
      const created = await findDecisionTask();
      test.skip(created !== consentOrderTask, `Skipping as work allocation gave the decision to ${deciderOf(created)} (${created})`);
      const atCnbc = (await ctx.testingEndpointHelper.getCaseData(ctx.gaCaseId)).isCcmccLocation === 'Yes';
      test.skip(atCnbc !== atNationalBusinessCentre, `Skipping as the application is ${atCnbc ? 'at the Civil National Business Centre' : 'at a hearing centre'}, so another admin approves it`);
      await ctx.runEvent(page, storageState, async () => {
        await ctx.pageHelper.gotoAndWaitForXui(ctx.gaCaseUrl());
        await new WaTaskHelper(page, CaseType.GENERAL_APPLICATION).assignTaskForEvent(ctx.gaCaseId, 'APPROVE_CONSENT_ORDER', consentOrderTask);
        if (!ctx.useApi()) {
          await new ui.ApproveConsentOrder(page).approve(orderSought);
        }
      }, ctx.gaCaseUrl());
      if (ctx.useApi()) {
        await new api.ApproveConsentOrder().approve(ctx.gaCaseId, user, orderSought);
      }
      await ctx.testingEndpointHelper.waitForCamundaProcessToFinish(ctx.gaCaseId, 'APPROVE_CONSENT_ORDER');
      // civil-service's StateGeneratorService: an approved consent order is an order made
      await ctx.assertGaCaseState(GaCaseStates.ORDER_MADE);
      await claimStateUnchanged();
    },
  }));

  // With GENERAL_APPLICATION_SEND_TO_OTHER_PARTY=Yes, whoever work allocation gives the decision on an application made
  // without notice sends it to the other side instead of deciding it (MAKE_DECISION, "Send application to other party
  // and request hearing details"). civil-service then asks the applicant for the extra fee (APPLICATION_ADD_PAYMENT). The
  // task is completed by the event in XUI; through the API it is completed as XUI would, or it would stay open beside
  // the task to decide the application once the other side has responded.
  const notSentReason = 'Skipping as the application is not sent to the other side (set GENERAL_APPLICATION_SEND_TO_OTHER_PARTY=Yes to)';
  const sendSteps: JourneyStep[] = decisionTasks.map(({ taskType, user, label: decider, step, atNationalBusinessCentre }) => ({
    name: `GA_SEND_TO_OTHER_PARTY_${step}`,
    group: 'GENERAL_APPLICATION',
    title: `${decider} sends the general application made without notice to the other side.`,
    user,
    skipIf: [
      ...(anchor.skipIf ?? []),
      [!sentToOtherParty(c), notSentReason],
    ],
    run: async ({ page, storageState, user: stepUser }) => {
      const created = await findDecisionTask();
      test.skip(created !== taskType, `Skipping as work allocation gave the decision to ${deciderOf(created)} (${created})`);
      await skipUnlessJudgeWhereApplicationIs(atNationalBusinessCentre);
      let taskId: string | undefined;
      await ctx.runEvent(page, storageState, async () => {
        await ctx.pageHelper.gotoAndWaitForXui(ctx.gaCaseUrl());
        taskId = await new WaTaskHelper(page, CaseType.GENERAL_APPLICATION).assignTaskForEvent(ctx.gaCaseId, 'MAKE_DECISION', taskType);
        if (!ctx.useApi()) {
          await new ui.MakeDecisionOnApplication(page).sendToOtherParty();
        }
      }, ctx.gaCaseUrl());
      if (ctx.useApi()) {
        await new api.MakeDecisionOnApplication().sendToOtherParty(ctx.gaCaseId, stepUser);
        if (taskId) {
          await new WaTaskHelper(page, CaseType.GENERAL_APPLICATION).completeTask(taskId);
        }
      }
      await ctx.testingEndpointHelper.waitForCamundaProcessToFinish(ctx.gaCaseId, 'MAKE_DECISION');
      await ctx.assertGaCaseState(GaCaseStates.APPLICATION_ADD_PAYMENT);
      // The application is decided once the other side has responded, from the task work allocation creates then
      decisionTask = undefined;
      await claimStateUnchanged();
    },
  }));

  // The applicant pays the extra fee, from the application's Service Request tab or by PBA through the payment service,
  // and civil-service sends the application to the other side (MODIFY_STATE_AFTER_ADDITIONAL_FEE_PAID)
  const payAdditionalFeeStep: JourneyStep = {
    name: 'GA_PAY_ADDITIONAL_FEE',
    group: 'GENERAL_APPLICATION',
    title: `${applicant.label} pays the extra general application fee for sending it to the other side.`,
    user: applicant.user,
    skipIf: [
      ...(anchor.skipIf ?? []),
      [!sentToOtherParty(c), notSentReason],
    ],
    run: async ({ page, storageState, user }) => {
      if (ctx.useApi() && c.paymentMethod === PaymentMethod.PBA) {
        await new api.GeneralApplicationFee().payAdditional(ctx.gaCaseId, user);
      } else {
        const serviceRequestReference = await ctx.testingEndpointHelper.waitForServiceRequestReference(ctx.gaCaseId, 'generalAppPBADetails', undefined, 'additionalPaymentServiceRef');
        await ctx.runEvent(page, storageState, async () => {
          await ctx.pageHelper.gotoAndWaitForXui(ctx.gaCaseUrl());
          await new PaymentPage(page).makePayment(c.paymentMethod, serviceRequestReference);
        }, ctx.gaCaseUrl());
        if (!await ctx.testingEndpointHelper.waitForFeePaid(ctx.gaCaseId, 'generalAppPBADetails.additionalPaymentDetails', 60)) {
          console.log('The payment service did not record the general application additional fee payment, so the test does');
          await ctx.testingEndpointHelper.serviceRequestUpdateGeneralApplication(ctx.gaCaseId, true);
        }
      }
      await ctx.testingEndpointHelper.waitForNoOngoingBusinessProcess(ctx.gaCaseId);
      await ctx.assertGaCaseState(GaCaseStates.AWAITING_RESPONDENT_RESPONSE);
      await claimStateUnchanged();
    },
  };

  // With GENERAL_APPLICATION_DECISION=REQUEST_MORE_INFO, the applicant's solicitor gives the information asked for by
  // uploading a document ("Respond to judges addn info"). The application stays in AWAITING_ADDITIONAL_INFORMATION until
  // the date it was asked for by, when civil-service's scheduler sends it back to the court, which the journey does not
  // wait for.
  const notDecision = (wanted: GaDecision): [boolean, string] => [
    decision !== wanted,
    `Skipping as the judge or legal adviser ${decision === GaDecision.APPROVE ? 'approves the application' : decisionTitles[decision] ?? 'decides otherwise'} (set GENERAL_APPLICATION_DECISION=${wanted} to run it)`,
  ];
  const notDecidedReason = 'Skipping as court staff approved the application as a consent order, so no judge or legal adviser made the decision';
  const respondToMoreInfoStep: JourneyStep = {
    name: 'GA_RESPOND_TO_JUDGE_ADDITIONAL_INFO',
    group: 'GENERAL_APPLICATION',
    title: `${applicant.label} gives the more information asked for on the general application.`,
    user: applicant.user,
    skipIf: [
      ...(anchor.skipIf ?? []),
      notDecision(GaDecision.REQUEST_MORE_INFO),
    ],
    run: async ({ page, storageState, user }) => {
      test.skip(!decided, notDecidedReason);
      const documentsBefore = (await ctx.testingEndpointHelper.getCaseData(ctx.gaCaseId)).gaAddlDoc?.length ?? 0;
      await ctx.submitEvent(page, storageState, {
        api: () => new api.RespondToJudgeAdditionalInfo().submit(ctx.gaCaseId, user),
        ui: async () => {
          await ctx.pageHelper.gotoAndWaitForXui(ctx.gaCaseUrl());
          await new ui.RespondToJudgeAdditionalInfo(page).submit();
        },
        reopenUrl: ctx.gaCaseUrl(),
      });
      await ctx.testingEndpointHelper.waitForCamundaProcessToFinish(ctx.gaCaseId, 'RESPOND_TO_JUDGE_ADDITIONAL_INFO');
      await ctx.assertGaCaseState(GaCaseStates.AWAITING_ADDITIONAL_INFORMATION);
      const saved = await ctx.testingEndpointHelper.getCaseData(ctx.gaCaseId);
      expect(saved.gaAddlDoc?.length ?? 0, 'The document given was not added to the application\'s documents').toBe(documentsBefore + 1);
      expect(saved.isApplicantResponded, 'The application does not show the applicant responded').toBe('Yes');
      await claimStateUnchanged();
    },
  };

  // With GENERAL_APPLICATION_DECISION=LIST_FOR_HEARING, work allocation gives court staff a ScheduleApplicationHearing
  // task: the National Business Centre's admin while the application is at the Civil National Business Centre, the
  // hearing centre's admin otherwise (as for a consent order). They schedule the hearing ("Schedule hearing"), which
  // completes the task, and civil-service sends the hearing notice and moves the application to HEARING_SCHEDULED.
  const scheduleHearingTask = 'ScheduleApplicationHearing';
  const scheduleHearingSteps: JourneyStep[] = consentOrderReviewers.map(({ user, label: scheduler, atNationalBusinessCentre, step }) => ({
    name: `GA_SCHEDULE_HEARING_${step}`,
    group: 'GENERAL_APPLICATION',
    title: `${scheduler} schedules the general application's hearing.`,
    user,
    skipIf: [
      ...(anchor.skipIf ?? []),
      notDecision(GaDecision.LIST_FOR_HEARING),
    ],
    run: async ({ page, storageState, user: stepUser }) => {
      test.skip(!decided, notDecidedReason);
      const atCnbc = (await ctx.testingEndpointHelper.getCaseData(ctx.gaCaseId)).isCcmccLocation === 'Yes';
      test.skip(atCnbc !== atNationalBusinessCentre, `Skipping as the application is ${atCnbc ? 'at the Civil National Business Centre' : 'at a hearing centre'}, so another admin schedules it`);
      const notice = gaHearingNotice(types.join(', '));
      await ctx.runEvent(page, storageState, async () => {
        await ctx.pageHelper.gotoAndWaitForXui(ctx.gaCaseUrl());
        await new WaTaskHelper(page, CaseType.GENERAL_APPLICATION).assignTaskForEvent(ctx.gaCaseId, 'HEARING_SCHEDULED_GA', scheduleHearingTask);
        if (!ctx.useApi()) {
          await new ui.HearingScheduledGa(page).submit(notice);
        }
      }, ctx.gaCaseUrl());
      if (ctx.useApi()) {
        await new api.HearingScheduledGa().submit(ctx.gaCaseId, stepUser, notice);
      }
      await ctx.testingEndpointHelper.waitForCamundaProcessToFinish(ctx.gaCaseId, 'HEARING_SCHEDULED_GA');
      await ctx.assertGaCaseState(GaCaseStates.HEARING_SCHEDULED);
      const saved = await ctx.testingEndpointHelper.getCaseData(ctx.gaCaseId);
      expect(saved.gaHearingNoticeDetail, 'The hearing was not saved').toMatchObject({
        channel: 'VIDEO',
        hearingDate: notice.hearingDate,
        hearingTimeHourMinute: notice.hearingTime,
        hearingDuration: 'MINUTES_15',
      });
      expect(saved.gaHearingNoticeInformation, 'The note for the parties was not saved').toBe(notice.information);
      await claimStateUnchanged();
    },
  }));

  // With GENERAL_APPLICATION_ORDER, once the hearing is scheduled a judge makes the order ("Make an order",
  // GENERATE_DIRECTIONS_ORDER): a free form or an assisted order (see gaOrderSpecs.ts). Work allocation has no task for
  // it, so the judge starts it from the application's next step list. As for the decision, it is the judge of the region
  // the application is in (see decisionTasks). civil-service issues the order and moves the application to ORDER_MADE.
  const order = c.generalApplicationOrder as GaOrder | undefined;
  const judges = decisionTasks.filter((task) => task.atNationalBusinessCentre !== undefined);
  const makeOrderSteps: JourneyStep[] = judges.map(({ user: judge, label: decider, atNationalBusinessCentre }) => ({
    name: atNationalBusinessCentre ? 'GA_MAKE_ORDER_NBC' : 'GA_MAKE_ORDER',
    group: 'GENERAL_APPLICATION',
    title: `${decider} makes ${order === GaOrder.ASSISTED_ORDER ? 'an assisted order' : 'a free form order'} on the general application after its hearing.`,
    user: judge,
    skipIf: [
      ...(anchor.skipIf ?? []),
      [order === undefined, 'Skipping as no order is made after the hearing (set GENERAL_APPLICATION_ORDER=FREE_FORM_ORDER or ASSISTED_ORDER to run it)'],
    ],
    run: async ({ page, storageState, user }) => {
      test.skip(!decided, notDecidedReason);
      await skipUnlessJudgeWhereApplicationIs(atNationalBusinessCentre);
      const answers = gaOrderAnswers();
      const ordersBefore = (await ctx.testingEndpointHelper.getCaseData(ctx.gaCaseId)).generalOrderDocument?.length ?? 0;
      await ctx.submitEvent(page, storageState, {
        api: () => new api.MakeOrderOnApplication().submit(ctx.gaCaseId, user, order!, answers),
        ui: async () => {
          await ctx.pageHelper.gotoAndWaitForXui(ctx.gaCaseUrl());
          await new ui.MakeOrderOnApplication(page).submit(order!, answers);
        },
        reopenUrl: ctx.gaCaseUrl(),
      });
      await ctx.testingEndpointHelper.waitForCamundaProcessToFinish(ctx.gaCaseId, 'GENERATE_DIRECTIONS_ORDER');
      await ctx.assertGaCaseState(GaCaseStates.ORDER_MADE);
      // civil-service keeps the order type and issues the order as a document; it does not keep the order's text fields
      const saved = await ctx.testingEndpointHelper.getCaseData(ctx.gaCaseId);
      expect(saved.finalOrderSelection, 'The order type was not saved').toBe(order);
      expect(saved.generalOrderDocument?.length ?? 0, 'The order was not added to the application\'s order documents').toBe(ordersBefore + 1);
      await claimStateUnchanged();
    },
  }));

  // The application is made and paid for, sent to the other side and the extra fee paid where it is, the other side
  // responds, and then it is decided. The legal adviser's decision step comes first, so the referral goes before it.
  // A request for more information is then answered, or a hearing it was listed for scheduled, and an order made after it.
  const [makeStep, payStep, ...respondSteps] = steps;
  return [
    makeStep, payStep, ...sendSteps, payAdditionalFeeStep, ...respondSteps, referStep, ...decisionSteps, ...consentOrderSteps,
    respondToMoreInfoStep, ...scheduleHearingSteps, ...makeOrderSteps,
  ];
}
