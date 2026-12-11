import urls from '../../../config/urls';
import User from '../../../models/users/user';
import BasePage from '../../../base/base-page';
import config from '../../../config/config';
import { AllMethodsStep } from '../../../decorators/test-steps';
import { inputs, buttons } from './simulator-login-content';

// The login page of the IDAM simulator that a local cftlib stack runs in place of IDAM: one page takes both the
// email and the password.
@AllMethodsStep()
export default class SimulatorLoginPage extends BasePage {
  async openManageCase() {
    await super.retryGoTo(
      urls.manageCase,
      () => super.expectSelector(inputs.email.selector, { timeout: config.idam.pageSubmitTimeout }),
      undefined,
      { retries: 1 },
    );
  }

  async login(user: User) {
    console.log(`Authenticating user: ${user.name} by the Idam simulator`);
    await super.inputText(user.email, inputs.email.selector);
    await super.inputSensitiveText(user.password, inputs.password.selector);
    await super.clickBySelector(buttons.submit.selector);
  }
}
