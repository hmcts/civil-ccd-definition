// Creates an IDAM user that can sign in to the IDAM user dashboard on ITHC, the one environment whose dashboard the
// project has no login for. The dashboard is where a user's IDAM roles are changed by hand, such as adding the payment
// roles (payments, payments-refund-approver*) that PRD and the ccd_gateway client cannot grant.
//
//   ENV=ithc yarn create:idam-dashboard-user-ithc
//   ENV=ithc yarn create:idam-dashboard-user-ithc someone.else@gmail.com        (a different email)
//
// It signs in as the civil system update user, checks whether the user already exists (reporting it if so), and
// otherwise creates it with one POST to ITHC's testing-support API: the dashboard roles and the password (ITHC's
// DEFAULT_PASSWORD) are set in that one call. It makes no PUT/update call.
//
// IMPORTANT: on ITHC a user made through testing-support is TEMPORARY — IDAM deletes it after a few hours (a durable
// testing-support user has an ssoProvider, which this call does not set). So run this again whenever the user has gone.
// A short-lived dashboard user is still enough to make a one-off durable change, such as adding roles to another user.
// A permanent dashboard account must come from the IDAM team.
//
// This script is for ITHC only (it refuses to run against any other environment); other environments either have the
// dashboard login elsewhere or do not need this.
import '../env.ts';
import { request } from '@playwright/test';
import { TokensHelper } from '../helpers/TokensHelper.ts';
import Environment from '../enums/environment.ts';
import { civilSystemUpdate, idamApiBaseUrl } from '../civilConfig.ts';

// The roles the AAT civiladmindashboardaccess@gmail.com user has: dashboard sign-in, plus CCD admin
const dashboardRoles = ['idam-user-dashboard--access', 'ccd-admin'];
const defaultEmail = 'civiladmindashboardaccess@gmail.com';

// ITHC's testing-support API: IDAM_TEST_SUPPORT_API_URL where set, otherwise the IDAM API host with
// idam-api replaced by idam-testing-support-api (https://idam-testing-support-api.ithc.platform.hmcts.net)
function testSupportBaseUrl(): string {
  return process.env.IDAM_TEST_SUPPORT_API_URL ?? idamApiBaseUrl.replace('idam-api', 'idam-testing-support-api');
}

(async () => {
  if (process.env.ENVIRONMENT !== Environment.ITHC) {
    throw new Error(`This script is for ITHC only. Run it with ENV=ithc (ENVIRONMENT is "${process.env.ENVIRONMENT}").`);
  }
  const email = process.argv.slice(2).find((arg) => !arg.startsWith('--')) ?? defaultEmail;
  const password = process.env.DEFAULT_PASSWORD;
  if (!password) {
    throw new Error('DEFAULT_PASSWORD is not set, so the user cannot be given a password (add it to playwright-tests/env/.env.ithc)');
  }
  const base = testSupportBaseUrl();
  const { accessToken } = await new TokensHelper().getNonEventTokens(civilSystemUpdate);
  const ctx = await request.newContext({ timeout: 90_000 });
  const authHeader = { Authorization: `Bearer ${accessToken}` };

  const existing = await ctx.get(`${base}/test/idam/users`, { params: { email }, headers: authHeader });
  if (existing.status() === 200) {
    const user = await existing.json();
    console.log(`${email} already exists on ITHC: id ${user.id}, status ${user.accountStatus}, roles ${(user.roleNames ?? []).join(', ')}`);
    console.log('Sign in at https://idam-user-dashboard.ithc.platform.hmcts.net/ with the password in DEFAULT_PASSWORD. If it has been deleted since, run this again.');
    return;
  }

  const created = await ctx.post(`${base}/test/idam/users`, {
    headers: { ...authHeader, 'Content-Type': 'application/json' },
    data: {
      password,
      user: { email, forename: 'Civil', surname: 'DashboardAccess', displayName: 'Civil DashboardAccess', roleNames: dashboardRoles },
    },
  });
  if (!created.ok()) {
    throw new Error(`Could not create ${email}: ${created.status()} ${(await created.text()).slice(0, 300)}`);
  }
  const user = await created.json();
  console.log(`Created ${email} on ITHC: id ${user.id}, status ${user.accountStatus}, roles ${(user.roleNames ?? []).join(', ')}`);
  console.log('Password: the value of DEFAULT_PASSWORD. Sign in at https://idam-user-dashboard.ithc.platform.hmcts.net/');
  console.log('This user is temporary and IDAM will delete it after a few hours; run this again when it has gone.');
})();
