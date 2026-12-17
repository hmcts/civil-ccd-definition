import crypto from 'node:crypto';
import { request } from '@playwright/test';
import { civilSystemUpdate, idamApiBaseUrl } from '../civilConfig.ts';
import { TokensHelper } from './TokensHelper.ts';

// A citizen (litigant in person) made for one test through IDAM's testing support, and deleted again once the test has
// used it. The password is only kept in memory and never logged.
export interface TempCitizen {
  id: string;
  name: string;
  username: string;
  password: string;
}

// IDAM's testing support sits next to its API: idam-api.aat... becomes idam-testing-support-api.aat...
const testingSupportUrl = () => idamApiBaseUrl.replace('//idam-api.', '//idam-testing-support-api.');

async function systemUserHeaders() {
  const { accessToken } = await new TokensHelper().getNonEventTokens(civilSystemUpdate);
  return { Authorization: `Bearer ${accessToken}` };
}

// Makes a citizen who can sign in straight away. The email address is a plus address of the shared HMCTS test inbox,
// so no email goes to anyone else. IDAM refuses a password that contains the user's name.
export async function createTempCitizen(name: string): Promise<TempCitizen> {
  const stamp = `${Date.now()}${crypto.randomBytes(3).toString('hex')}`;
  const username = `hmcts.civil+temp.citizen.${stamp}@gmail.com`;
  const password = `Pw${crypto.randomBytes(12).toString('hex')}!A1`;
  const [forename, ...surname] = name.split(' ');
  const context = await request.newContext();
  try {
    const response = await context.post(`${testingSupportUrl()}/test/idam/users`, {
      headers: await systemUserHeaders(),
      data: { password, user: { email: username, forename, surname: surname.join(' ') || 'Citizen', displayName: name, roleNames: ['citizen'] } },
    });
    if (response.status() !== 201) {
      throw new Error(`Could not make a temporary citizen (HTTP ${response.status()}): ${(await response.text()).slice(0, 300)}`);
    }
    const id = (await response.json()).id;
    console.log(`Made temporary citizen ${username} (${id})`);
    return { id, name, username, password };
  } finally {
    await context.dispose();
  }
}

// Deletes a citizen made by createTempCitizen. Testing support would delete it a few hours later anyway, so a failure is
// only logged.
export async function deleteTempCitizen(citizen: TempCitizen) {
  const context = await request.newContext();
  try {
    const response = await context.delete(`${testingSupportUrl()}/test/idam/users/${citizen.id}`, { headers: await systemUserHeaders() });
    if (response.ok()) {
      console.log(`Deleted temporary citizen ${citizen.username}`);
    } else {
      console.warn(`Could not delete temporary citizen ${citizen.username} (HTTP ${response.status()}); IDAM testing support deletes it within a few hours`);
    }
  } finally {
    await context.dispose();
  }
}
