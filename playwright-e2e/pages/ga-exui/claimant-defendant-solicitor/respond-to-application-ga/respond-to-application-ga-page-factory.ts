import BasePageFactory from '../../../../base/base-page-factory';
import RespScreenPage from './resp-screen/resp-screen-page';
import RespConsentScreenPage from './resp-consent-screen/resp-consent-screen-page';
import RespDebtorOfferScreenPage from './resp-debtor-offer-screen/resp-debtor-offer-screen-page';
import RespHearingScreenPage from './resp-hearing-screen/resp-hearing-screen-page';
import RespondToApplicationSubmitPage from './respond-to-application-submit/respond-to-application-submit-page';
import RespondToApplicationConfirmPage from './respond-to-application-confirm/respond-to-application-confirm-page';

export default class RespondToApplicationGaPageFactory extends BasePageFactory {
  get respScreenPage() {
    return new RespScreenPage(this.page);
  }

  get respConsentScreenPage() {
    return new RespConsentScreenPage(this.page);
  }

  get respDebtorOfferScreenPage() {
    return new RespDebtorOfferScreenPage(this.page);
  }

  get respHearingScreenPage() {
    return new RespHearingScreenPage(this.page);
  }

  get submitPage() {
    return new RespondToApplicationSubmitPage(this.page);
  }

  get confirmPage() {
    return new RespondToApplicationConfirmPage(this.page);
  }
}
