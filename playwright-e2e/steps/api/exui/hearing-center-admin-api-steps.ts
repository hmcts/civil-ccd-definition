import BaseApi from '../../../base/base-api';
import { hearingCenterAdminRegion1User } from '../../../config/users/exui-users';
import ccdEvents from '../../../constants/ccd-events/ccd-events/ccd-events';
import CaseState from '../../../constants/cases/case-state';
import scheduleAHearingFastTrack from '../../../constants/wa-tasks/exui/scheduleAHearingFastTrack';
import scheduleAHearing from '../../../constants/wa-tasks/exui/scheduleAHearing';
import { AllMethodsStep } from '../../../decorators/test-steps';
import DateHelper from '../../../helpers/date-helper';
import ZodHelper from '../../../helpers/zod-helper';
import TestData from '../../../models/test-utils/test-data';
import RequestsFactory from '../../../requests/requests-factory';
import HearingCenterAdminDataBuilderFactory from '../../../data-builders/exui/hearing-center-admin/hearing-center-admin-data-builder-factory';
import HearingCenterAdminSchemaBuilderFactory from '../../../schema-builders/exui/hearing-center-admin/hearing-center-admin-schema-builder-factory';
import Part36Helper from '../../../helpers/part36-helper';

@AllMethodsStep()
export default class HearingCenterAdminApiSteps extends BaseApi {
  private hearingCenterAdminDataBuilderFactory: HearingCenterAdminDataBuilderFactory;
  private hearingCenterAdminSchemaBuilderFactory: HearingCenterAdminSchemaBuilderFactory;

  constructor(
    hearingCenterAdminDataBuilderFactory: HearingCenterAdminDataBuilderFactory,
    hearingCenterAdminSchemaBuilderFactory: HearingCenterAdminSchemaBuilderFactory,
    requestsFactory: RequestsFactory,
    testData: TestData,
  ) {
    super(requestsFactory, testData);
    this.hearingCenterAdminDataBuilderFactory = hearingCenterAdminDataBuilderFactory;
    this.hearingCenterAdminSchemaBuilderFactory = hearingCenterAdminSchemaBuilderFactory;
  }

  async ScheduleHearingFastTrial() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { scheduleHearingDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    const scheduleHearingData = await scheduleHearingDataBuilder.buildFast();
    await super.submitCCDEvent(
      hearingCenterAdminRegion1User,
      ccdEvents.HEARING_SCHEDULED,
      scheduleHearingData,
      { expectedState: CaseState.HEARING_READINESS },
    );

    await this.runZodValidation(async () => {
      const { scheduleHearingSchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const scheduleHearingSchema =
        await scheduleHearingSchemaBuilder.buildSchema(caseDataBeforeSubmission);
      ZodHelper.safeParse(scheduleHearingSchema, this.ccdCaseData);
    });
  }

  async ScheduleHearingFastTrialWA() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { scheduleHearingDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    const scheduleHearingData = await scheduleHearingDataBuilder.buildFast();
    await super.submitWaEvent(
      hearingCenterAdminRegion1User,
      scheduleAHearingFastTrack,
      ccdEvents.HEARING_SCHEDULED,
      scheduleHearingData,
      { expectedState: CaseState.HEARING_READINESS },
    );

    await this.runZodValidation(async () => {
      const { scheduleHearingSchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const scheduleHearingSchema =
        await scheduleHearingSchemaBuilder.buildSchema(caseDataBeforeSubmission);
      ZodHelper.safeParse(scheduleHearingSchema, this.ccdCaseData);
    });
  }

  async ScheduleHearingSmallTrail() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { scheduleHearingDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    const scheduleHearingData = await scheduleHearingDataBuilder.buildSmallClaim();
    await super.submitCCDEvent(
      hearingCenterAdminRegion1User,
      ccdEvents.HEARING_SCHEDULED,
      scheduleHearingData,
      { expectedState: CaseState.HEARING_READINESS },
    );

    await this.runZodValidation(async () => {
      const { scheduleHearingSchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const scheduleHearingSchema =
        await scheduleHearingSchemaBuilder.buildSchema(caseDataBeforeSubmission);
      ZodHelper.safeParse(scheduleHearingSchema, this.ccdCaseData);
    });
  }

  async ScheduleHearingSmallTrailWA() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { scheduleHearingDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    const scheduleHearingData = await scheduleHearingDataBuilder.buildSmallClaim();
    await super.submitWaEvent(
      hearingCenterAdminRegion1User,
      scheduleAHearing,
      ccdEvents.HEARING_SCHEDULED,
      scheduleHearingData,
      { expectedState: CaseState.HEARING_READINESS },
    );

    await this.runZodValidation(async () => {
      const { scheduleHearingSchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const scheduleHearingSchema =
        await scheduleHearingSchemaBuilder.buildSchema(caseDataBeforeSubmission);
      ZodHelper.safeParse(scheduleHearingSchema, this.ccdCaseData);
    });
  }

  async AmendHearingDueDate() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const hearingDueDate = {
      hearingDueDate: DateHelper.formatDateToString(DateHelper.subtractFromToday({ days: 1 }), {
        outputFormat: 'YYYY-MM-DD',
      }),
    };
    const { civilServiceRequests } = this.requestsFactory;
    await civilServiceRequests.updateCaseData(
      hearingCenterAdminRegion1User,
      hearingDueDate,
      this.ccdCaseData?.id,
    );
    await super.fetchAndSetCCDCaseData();
  }

  async GenerateHearingsPayload() {
    await this.setupApiStep(hearingCenterAdminRegion1User);

    const { civilServiceRequests } = this.requestsFactory;
    const hearingsPayload = await civilServiceRequests.getHearingsPayload(
      hearingCenterAdminRegion1User,
      this.ccdCaseData?.id,
    );

    await this.runZodValidation(async () => {
      const { serviceHearingValuesSchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const serviceHearingValuesSchema = await serviceHearingValuesSchemaBuilder.build();
      ZodHelper.safeParse(serviceHearingValuesSchema, hearingsPayload);
    });
  }

  async GenerateHearingsPayloadSpec() {
    await this.setupApiStep(hearingCenterAdminRegion1User);

    const { civilServiceRequests } = this.requestsFactory;
    const hearingsPayload = await civilServiceRequests.getHearingsPayload(
      hearingCenterAdminRegion1User,
      this.ccdCaseData?.id,
    );

    await this.runZodValidation(async () => {
      const { serviceHearingValuesSpecSchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const serviceHearingValuesSpecSchema = await serviceHearingValuesSpecSchemaBuilder.build();
      ZodHelper.safeParse(serviceHearingValuesSpecSchema, hearingsPayload);
    });
  }

  async StayCase() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { stayCaseDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    const stayCaseData = await stayCaseDataBuilder.build();
    await super.submitCCDEvent(
      hearingCenterAdminRegion1User,
      ccdEvents.STAY_CASE,
      stayCaseData,
      { expectedState: CaseState.CASE_STAYED },
    );

    await this.runZodValidation(async () => {
      const { stayCaseSchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const stayCaseSchema = await stayCaseSchemaBuilder.build(caseDataBeforeSubmission);
      ZodHelper.safeParse(stayCaseSchema, this.ccdCaseData);
    });
  }

  async ManageStayRequestUpdate() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { manageStayDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    const manageStayData = await manageStayDataBuilder.buildRequestUpdate();
    await super.submitCCDEvent(
      hearingCenterAdminRegion1User,
      ccdEvents.MANAGE_STAY,
      manageStayData,
      { expectedState: CaseState.CASE_STAYED },
    );

    await this.runZodValidation(async () => {
      const { manageStaySchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const manageStaySchema = await manageStaySchemaBuilder.buildRequestUpdate(caseDataBeforeSubmission);
      ZodHelper.safeParse(manageStaySchema, this.ccdCaseData);
    });
  }

  async ManageStayLiftStay() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { manageStayDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    const manageStayData = await manageStayDataBuilder.buildLiftStay();
    await super.submitCCDEvent(
      hearingCenterAdminRegion1User,
      ccdEvents.MANAGE_STAY,
      manageStayData,
    );

    await this.runZodValidation(async () => {
      const { manageStaySchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const manageStaySchema = await manageStaySchemaBuilder.buildLiftStay(caseDataBeforeSubmission);
      ZodHelper.safeParse(manageStaySchema, this.ccdCaseData);
    });
  }

  async DismissCase() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { dismissCaseDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    const dismissCaseData = await dismissCaseDataBuilder.build();
    await super.submitCCDEvent(
      hearingCenterAdminRegion1User,
      ccdEvents.DISMISS_CASE,
      dismissCaseData,
      { expectedState: CaseState.CASE_DISMISSED },
    );

    await this.runZodValidation(async () => {
      const { dismissCaseSchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const dismissCaseSchema = await dismissCaseSchemaBuilder.build(caseDataBeforeSubmission);
      ZodHelper.safeParse(dismissCaseSchema, this.ccdCaseData);
    });
  }

  async RespondToQuery() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { queryManagementRespondDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    const queryManagementRespondData =
      await queryManagementRespondDataBuilder.buildQueryHearingCentreAdmin();
    await super.submitQmEvent(
      hearingCenterAdminRegion1User,
      ccdEvents.QUERY_MANAGEMENT_RESPOND,
      queryManagementRespondData,
    );

    await this.runZodValidation(async () => {
      const { queryManagementRespondSchemaBuilder } =
        this.hearingCenterAdminSchemaBuilderFactory;
      const queryManagementRespondSchema =
        await queryManagementRespondSchemaBuilder.buildQueryHearingCentreAdmin(
          caseDataBeforeSubmission,
        );
      ZodHelper.safeParse(queryManagementRespondSchema, this.ccdCaseData);
    });
  }

  async CreateCaseFlagCaseLevel() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { createCaseFlagsDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    await super.submitCaseFlagsEvent(
      hearingCenterAdminRegion1User,
      ccdEvents.CREATE_CASE_FLAGS,
      await createCaseFlagsDataBuilder.buildCaseFlags(),
    );

    await this.runZodValidation(async () => {
      const { createCaseFlagsSchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const createCaseFlagsSchema =
        await createCaseFlagsSchemaBuilder.buildCaseFlags(caseDataBeforeSubmission);
      ZodHelper.safeParse(createCaseFlagsSchema, this.ccdCaseData);
    });
  }

  async CreateCaseFlagClaimant1() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { createCaseFlagsDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    await super.submitCaseFlagsEvent(
      hearingCenterAdminRegion1User,
      ccdEvents.CREATE_CASE_FLAGS,
      await createCaseFlagsDataBuilder.buildApplicant1(),
    );

    await this.runZodValidation(async () => {
      const { createCaseFlagsSchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const createCaseFlagsSchema =
        await createCaseFlagsSchemaBuilder.buildApplicant1(caseDataBeforeSubmission);
      ZodHelper.safeParse(createCaseFlagsSchema, this.ccdCaseData);
    });
  }

  async CreateCaseFlagDefendant1() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { createCaseFlagsDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    await super.submitCaseFlagsEvent(
      hearingCenterAdminRegion1User,
      ccdEvents.CREATE_CASE_FLAGS,
      await createCaseFlagsDataBuilder.buildRespondent1(),
    );

    await this.runZodValidation(async () => {
      const { createCaseFlagsSchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const createCaseFlagsSchema =
        await createCaseFlagsSchemaBuilder.buildRespondent1(caseDataBeforeSubmission);
      ZodHelper.safeParse(createCaseFlagsSchema, this.ccdCaseData);
    });
  }

  async ManageCaseFlagCaseLevel() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { manageCaseFlagsDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    await super.submitCaseFlagsEvent(
      hearingCenterAdminRegion1User,
      ccdEvents.MANAGE_CASE_FLAGS,
      await manageCaseFlagsDataBuilder.buildCaseFlags(),
    );

    await this.runZodValidation(async () => {
      const { manageCaseFlagsSchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const manageCaseFlagsSchema =
        await manageCaseFlagsSchemaBuilder.buildCaseFlags(caseDataBeforeSubmission);
      ZodHelper.safeParse(manageCaseFlagsSchema, this.ccdCaseData);
    });
  }

  async ManageCaseFlagClaimant1() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { manageCaseFlagsDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    await super.submitCaseFlagsEvent(
      hearingCenterAdminRegion1User,
      ccdEvents.MANAGE_CASE_FLAGS,
      await manageCaseFlagsDataBuilder.buildApplicant1(),
    );

    await this.runZodValidation(async () => {
      const { manageCaseFlagsSchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const manageCaseFlagsSchema =
        await manageCaseFlagsSchemaBuilder.buildApplicant1(caseDataBeforeSubmission);
      ZodHelper.safeParse(manageCaseFlagsSchema, this.ccdCaseData);
    });
  }

  async ManageCaseFlagDefendant1() {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    const caseDataBeforeSubmission = structuredClone(this.ccdCaseData);

    const { manageCaseFlagsDataBuilder } = this.hearingCenterAdminDataBuilderFactory;
    await super.submitCaseFlagsEvent(
      hearingCenterAdminRegion1User,
      ccdEvents.MANAGE_CASE_FLAGS,
      await manageCaseFlagsDataBuilder.buildRespondent1(),
    );

    await this.runZodValidation(async () => {
      const { manageCaseFlagsSchemaBuilder } = this.hearingCenterAdminSchemaBuilderFactory;
      const manageCaseFlagsSchema =
        await manageCaseFlagsSchemaBuilder.buildRespondent1(caseDataBeforeSubmission);
      ZodHelper.safeParse(manageCaseFlagsSchema, this.ccdCaseData);
    });
  }

  async VerifyPart36DocumentViewable(uploadedBy: 'LR' | 'CASEWORKER' = 'LR') {
    await this.setupApiStep(hearingCenterAdminRegion1User);
    await Part36Helper.verifyViewableBy(
      this.requestsFactory,
      hearingCenterAdminRegion1User,
      this.ccdCaseData.id,
      uploadedBy,
    );
  }
}
