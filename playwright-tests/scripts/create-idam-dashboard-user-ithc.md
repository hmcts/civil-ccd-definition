# Creating an IDAM user dashboard user (ITHC)

`create-idam-dashboard-user-ithc.ts` creates an IDAM user that can sign in to the IDAM user dashboard on **ITHC**, the one environment whose dashboard the project has no login for. The dashboard is where a user's IDAM roles are changed by hand — for example adding the payment roles (`payments`, `payments-refund-approver*`) that PRD and the `ccd_gateway` client cannot grant.

The user is created with one call to ITHC's testing-support API: the dashboard roles (`idam-user-dashboard--access`, `ccd-admin`) and the password (ITHC's `DEFAULT_PASSWORD`) are set in that one call. The script makes no update (`PUT`) call. It refuses to run against any environment other than ITHC.

## Temporary

On ITHC a user made through testing-support is **temporary** — IDAM deletes it after a few hours (a durable testing-support user has an `ssoProvider`, which this call does not set). So run the script again whenever the user has gone. A short-lived dashboard user is still enough to make a one-off durable change, such as adding roles to another user. A permanent dashboard account must come from the IDAM team.

## Commands

Run from the repository root.

```
ENV=ithc yarn create:idam-dashboard-user-ithc
```

Create it for a different email:

```
ENV=ithc yarn create:idam-dashboard-user-ithc someone.else@gmail.com
```

The default email is `civiladmindashboardaccess@gmail.com`, matching the AAT user of the same name. If the user already exists (not yet deleted), the script reports it instead of creating another.

## After it runs

Sign in to `https://idam-user-dashboard.ithc.platform.hmcts.net/` with the email and the `DEFAULT_PASSWORD` value, then change the roles you need.
