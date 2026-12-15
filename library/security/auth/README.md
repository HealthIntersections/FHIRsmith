# Users and logins (`library/security/auth`)

FHIRsmith has one login system for the whole server. Every module asks it who a request is,
and what they may do. There are no module logins or users, and no passwords in the
configuration.

- **People** log in at `/auth/login`, with GitHub, with Google, with HL7, or with a password.
- **Software** sends an **API token** (`Authorization: Bearer fhs_...`). A token belongs to a
  user, and can do what that user's roles allow.
- **Roles**: *administrator* is server wide, and passes every check. Modules have their own
  roles (the manager of an IPS project, who may queue a publication for a website...), some of
  them for one thing (a project, a website). The administrator gives them on the users pages.

## Configuration

The top-level `auth` block of `config.json` (all optional; see `config-template.json`):

| Setting | Default | |
|---|---|---|
| `database` | `auth.db` | The users, roles, tokens, password links and sessions, in the databases folder (or an absolute path). Under the cluster launcher every process uses it |
| `sessionSecret` | random | Signs the login cookie. **Set it**: without it logins don't survive a restart, and under the launcher a login on one process isn't one on the others |
| `administrators` | none | The server's administrators: email addresses, `github:{name}` (or `github:#{id}`) for GitHub accounts, and `google:{email}` (or `google:#{id}`) for Google accounts, and `hl7:{email}` (or `hl7:#{id}`) for HL7 accounts. See below |
| `publicUrl` | `https://{hostName}` (`http://` when `cookieSecure` is false) | Where the links in emails point, and the GitHub, Google and HL7 callbacks. With neither this nor `hostName`, no password links are made: never from the address a request names, which anyone can forge |
| `github` | none | `{ "clientId", "clientSecret" }` of a GitHub OAuth app, for logging in with GitHub ([setting it up](#github)). Optional `callbackUrl` |
| `google` | none | `{ "clientId", "clientSecret" }` of a Google OAuth client, for logging in with Google ([setting it up](#google)). Optional `callbackUrl` |
| `hl7` | none | `{ "clientId", "clientSecret" }` of a connected app in HL7's member portal, for logging in with an HL7 account ([setting it up](#hl7)). Optional `callbackUrl`, and `issuer` (another portal, default `https://hl7.my.site.com/LightningMemberPortal`) |
| `cookieSecure` | `true` | The login cookie only travels over HTTPS. Behind a TLS proxy, the proxy must send `X-Forwarded-Proto` ([nginx.md](../../../nginx.md)). `false` only to run over plain http |
| `afterLogout` | `/` | Where *Logout* goes: a path on this server, e.g. `/ips` when something else is at the root of the site |
| `sessionHours` | 24 | How long a login lasts |
| `linkMinutes` | 60 | How long a password link works |
| `loginAttemptsPerWindow` | 20 | Failed logins (and password link requests, and password changes) per IP address per 15 minutes |
| `loginForExpensive` | false | The expensive things need someone logged in: see [Login for expensive operations](#login-for-expensive-operations) |
| `anonymousMaxRows` | 1000 | With `loginForExpensive`: the most rows of an expansion someone not logged in is shown |
| `loginForOldTools` | false | The terminology API needs a login (an API token) from old versions of the FHIR validator and IG Publisher: `true`, those that don't say which version they are; a version (`"7.0.8"`), those too and any older. See [Login for old tools, and other clients](#login-for-old-tools-and-other-clients) |
| `loginForOtherClients` | false | The terminology API needs a login from any software other than the FHIR validator and IG Publisher |
| `scim` | false | The users, groups and their roles as a SCIM 2.0 API at `/scim`, for the API token of an administrator or a user administrator: see [SCIM](#scim) |
| `requestsPerMinute` | 1000 | Requests a minute from one IP address that bring a login (the session cookie) or an API token, to the routes that look up who is asking (429 after that). Anonymous requests aren't counted, and the terminology API isn't behind it |

Email (the top-level `email` block, [CONFIGURATION.md](../../../CONFIGURATION.md#email-and-the-daily-report)) is how
password links are sent. Without it the administrator is shown each link, to pass on.

## Setting up logging in with GitHub, Google or HL7

The login page offers *Log in with GitHub*, *Log in with Google* and *Log in with HL7* first, for
whichever are set up, and below them the username and password form, for accounts the administrator has made.
Each needs an app (GitHub, HL7) or client (Google) registered for the server, which gives it an id and
a secret for `config.json`.

### GitHub

Logging in with GitHub needs a GitHub **OAuth app** (not a "GitHub App") for the server. Each
server needs its own, because an OAuth app has one callback URL.

1. **Make the app.** On GitHub go to *Settings → Developer settings → OAuth Apps → New OAuth
   App*. That's your own account's settings, or an organization's (*Organization settings →
   Developer settings*) if the app should belong to the organization. Fill in:
   - *Application name*: what users see on GitHub's "Authorize" page, e.g. `FHIRsmith (tx.example.org)`
   - *Homepage URL*: the server, e.g. `https://tx.example.org`
   - *Authorization callback URL*: the server's public URL followed by `/auth/github/callback`,
     e.g. `https://tx.example.org/auth/github/callback`. This is OAuth's *redirect URI*, and
     GitHub's documentation and error messages call it that too (`redirect_uri`). Register
     exactly what the server sends (step 3). GitHub accepts a redirect URI on the same scheme,
     host and port whose path is the callback's or a subdirectory of it, but an exact match
     leaves nothing to get wrong
   - leave *Enable Device Flow* off
2. **Get the credentials.** On the app's page, copy the *Client ID*, then *Generate a new
   client secret* and copy that too. GitHub shows the secret only once.
3. **Configure the server.** Add them to the `auth` block of `config.json`:

   ```json
   "auth": {
     "sessionSecret": "...",
     "publicUrl": "https://tx.example.org",
     "github": { "clientId": "Ov23li...", "clientSecret": "..." },
     "administrators": ["github:your-github-name"]
   }
   ```

   The server sends `{publicUrl}/auth/github/callback` as the callback. Without `publicUrl` it
   uses `https://{hostName}` (`http://` when `cookieSecure` is false), and without `hostName`
   it uses the address the request came in on. Set `publicUrl` whenever the server is behind a
   proxy, so that the callback is the public address. If the callback has to be something else,
   set `github.callbackUrl` to the full URL; it must still end up at `/auth/github/callback` on
   this server.
4. **Restart the server, and try it.** The login page now has *Log in with GitHub*. The first
   time, GitHub asks the user to authorize the app. It asks for `read:user` and `user:email`:
   who they are, and their verified primary email address, nothing else. Then they come back
   logged in.

### Google

Logging in with Google needs an **OAuth client** in a Google Cloud project. Each server needs its
own client (one project can hold several).

1. **Pick a project.** In the [Google Cloud console](https://console.cloud.google.com/), choose a
   project or make one (*Select a project → New project*), e.g. `FHIRsmith`.
2. **Describe the app.** Open *APIs & Services → OAuth consent screen* (the console may call it
   *Google Auth Platform*). The first time, it asks for:
   - *App name* and *User support email*: what users see on Google's "Sign in" page
   - *Audience*: **External**, so anyone with a Google account can log in. (*Internal* is only
     for an organization's own Google Workspace users)
   - a contact email

   Under *Data access* (or *Scopes*) nothing needs adding: the server asks only for `openid`,
   `email` and `profile`, which Google doesn't review. Under *Audience*, choose **Publish app**
   to put it *In production*. While it is *Testing*, only the *Test users* listed there can log
   in.
3. **Make the client.** Open *Clients* (or *Credentials → Create credentials → OAuth client ID*),
   and *Create client*:
   - *Application type*: **Web application**
   - *Name*: anything, e.g. `tx.example.org`
   - *Authorized redirect URIs*: add the server's public URL followed by `/auth/google/callback`,
     e.g. `https://tx.example.org/auth/google/callback`. Google needs it exactly as the server
     sends it (step 4) - scheme, host, path, no trailing slash
   - *Authorized JavaScript origins*: leave empty
4. **Get the credentials, and configure the server.** Copy the *Client ID*
   (`....apps.googleusercontent.com`) and the *Client secret*. Copy the secret when it is shown:
   Google may not show it again (make a new one if it's lost). Add them to the `auth` block:

   ```json
   "auth": {
     "publicUrl": "https://tx.example.org",
     "google": { "clientId": "1234-abc.apps.googleusercontent.com", "clientSecret": "GOCSPX-..." },
     "administrators": ["google:you@gmail.com"]
   }
   ```

   The callback the server sends is `{publicUrl}/auth/google/callback`, worked out as for
   GitHub; `google.callbackUrl` overrides it.
5. **Restart the server, and try it.** The login page now has *Log in with Google*. Google asks
   the user to choose an account, and the first time, to agree to share their name, email address
   and profile picture with the app (the server doesn't use the picture). Then they come back
   logged in.

Google must say the account's email address is verified, or the login is refused.

### HL7

Logging in with an HL7 account goes through HL7's member portal
(`https://hl7.my.site.com/LightningMemberPortal`), a Salesforce Experience Cloud site acting as an
OpenID Connect provider. HL7 makes the connected app, not us: ask HL7 for one for each server,
giving it the callback `{publicUrl}/auth/hl7/callback` (e.g. `https://tx.fhir.org/auth/hl7/callback`).
The app must allow the authorization code flow with PKCE (S256), and the scopes `openid`,
`email` and `profile`. HL7 sends back a client id (Salesforce calls it the *Consumer Key*,
`3MVG9...`) and a client secret. Add them to the `auth` block:

   ```json
   "auth": {
     "publicUrl": "https://tx.example.org",
     "hl7": { "clientId": "3MVG9...", "clientSecret": "..." },
     "administrators": ["hl7:you@example.org"]
   }
   ```

The callback the server sends is worked out as for GitHub; `hl7.callbackUrl` overrides it. Restart
the server, and the login page has *Log in with HL7*. The portal asks the user to log in there
(and the first time, to allow the app), then sends them back logged in.

- The account is tied to the user's Salesforce user id (`user_id`, `005...`).
- The handle shown (and matched by `hl7:{email}` in `administrators`) is the account's email
  address, if the portal says it is verified. Otherwise it is `username:{Salesforce username}`:
  a username looks like an email address but proves nothing about owning one, so it never
  matches an `hl7:{email}` entry (name such an account `hl7:#{id}`). An unverified address isn't
  used at all, so the new account is made without an email.
- The portal also gives a `badges` attribute (the user's active HL7 membership categories). It
  isn't used yet.
- The server calls the portal's `/services/oauth2/token` and `/services/oauth2/userinfo`, on
  `hl7.my.site.com`, during a login, so a firewall must allow it.

### What happens next

- **Someone with no account here** gets one, with no roles, so they can't do anything until an
  administrator gives them a role. The new account's login is their GitHub name, or the part of
  their Google address before the `@`, with `-2` (and so on) added if it's taken. Its email is
  their verified GitHub or Google address, unless another account here already has that
  address: accounts are never matched or merged by email. (So an administrator named by email
  in `administrators` who logs in with Google gets a second account: link Google to the first
  instead, below, or name them `google:{email}`.)
- **An existing account** can add GitHub or Google on its account page (*Link GitHub account*,
  *Link Google account*), and then log in any of those ways. An account can't unlink the only
  way it has to log in.
- **The account is tied to GitHub's user id or Google's account id** (`sub`), not a name or an
  address, so it survives a rename on GitHub or a new address at Google.
- **Administrators:** `github:{name}` or `google:{email}` in `administrators` makes that GitHub
  or Google user an administrator from their first login with it.

### More than one server, and your own machine

Each server needs its own GitHub app and its own Google client (or the client's redirect URIs can
list each server). For development, both accept an `http://localhost:{port}/auth/{github|google}/callback`
callback; set `"cookieSecure": false` and `"publicUrl": "http://localhost:{port}"` to go with it.

The server makes outgoing HTTPS requests during a login - to `github.com` and `api.github.com`,
or to `oauth2.googleapis.com` and `openidconnect.googleapis.com` - so a firewall must allow them.

### If it goes wrong

| What you see | Why |
|---|---|
| No *Log in with GitHub* button | `github.clientId` or `github.clientSecret` is missing, or the server hasn't been restarted |
| GitHub says *The redirect_uri is not associated with this application* | The callback the server sent isn't the app's *Authorization callback URL*: check `publicUrl` (and `http` vs `https`) |
| *GitHub did not give an access token: incorrect_client_credentials* | The client secret is wrong, or has been regenerated |
| *GitHub did not give an access token: bad_verification_code* | The code was used already or expired: the user went back, or took too long. Try again |
| *The GitHub login did not start here, or took too long* | The login cookie (`fhirsmith.oauth`) didn't come back: over plain http with `cookieSecure` true, or a proxy not sending `X-Forwarded-Proto` ([nginx.md](../../../nginx.md)) |
| *GitHub login was cancelled* | The user chose *Cancel* on GitHub's Authorize page |
| No *Log in with Google* button | `google.clientId` or `google.clientSecret` is missing, or the server hasn't been restarted |
| Google says *Error 400: redirect_uri_mismatch* | The callback the server sent isn't one of the client's *Authorized redirect URIs*: Google shows the one it was sent; check `publicUrl` |
| Google says *Access blocked: ... has not completed the Google verification process* or *403 access_denied* | The app is still *Testing*, and the user isn't a test user: publish it (step 2) |
| *Google did not give an access token: ...* (`invalid_client`) | The client id or secret is wrong, or the secret has been replaced |
| *Google did not give an access token: ...* (`invalid_grant`) | The code was used already or expired: try again |
| *Google did not give a verified email address for the account* | Google says the account's address isn't verified |
| *The Google login did not start here, or took too long* | As for GitHub: the login cookie didn't come back |
| No *Log in with HL7* button | `hl7.clientId` or `hl7.clientSecret` is missing, or the server hasn't been restarted |
| The portal says *error=redirect_uri_mismatch* | The callback the server sent isn't the one HL7 registered for the app: check `publicUrl` |
| *HL7 did not give an access token: ... invalid_client* | The client id or secret is wrong (each server has its own pair) |
| *HL7 did not give an access token: ... invalid_grant* | The code was used already or expired, or the PKCE verifier didn't match: try again |
| Logged in, but can't do anything | The account has no roles yet: an administrator gives them on `/auth/admin/users` |

Failed logins are logged (`Auth: GitHub login failed from ...`, `Auth: Google login failed from ...`, `Auth: HL7 login failed from ...`) with the reason.

## The administrators

`auth.administrators` lists who administers the server:

- an **email address**: an account is made for it when the server starts, if there isn't one, with
  no password. Set the password with *Forgotten your password?* on the login page (the link is
  emailed), or on the server, with `node server.js --password-link {email}` (below). Its login
  is the part of the address before the `@` (with `-2` added if that's taken); it logs in with
  that, or with the address
- **`github:{name}`**: the GitHub account of that name is an administrator once it has logged
  in with GitHub
- **`google:{email}`**: the Google account with that address is an administrator once it has
  logged in with Google
- **`hl7:{email}`**: the HL7 account with that verified address is an administrator once it has logged in with HL7
- **`github:#{id}`**, **`google:#{id}`**, **`hl7:#{id}`**: the account with that GitHub user id,
  Google account id (`sub`), or HL7 (Salesforce) user id

A `github:{name}` or `google:{email}` entry is tied to the first account it matches: the
provider's id for it is recorded (in the auth database, `admin_pins`), and from then on the entry
matches that id, not the name. So an administrator who renames their GitHub account (or gets a new
address at Google) stays one, and whoever takes the old name or address later does not become
one. To hand an entry to a different account, take it out of the configuration and restart (that
forgets the tie), then put it back.

A bare login is not accepted: anyone could make an account by that name with GitHub or Google first.

Administrators named here can't be demoted, disabled or deleted on the users pages: take them
out of the configuration. Others are made administrators on the users page (*Administrator*).

### `node server.js --password-link {login or email}`

Prints a link that sets the account's password (for `linkMinutes`), and exits. Whoever can run
it on the server is the operator: it is how the first password is set without email, or how an
administrator who can't log in gets back in. It reads `config.json` as the server does
(`auth.database`, `auth.publicUrl` or `hostName`).

## Accounts

Logging in comes back to the page it started from: the *Login* link at the right of every page's
top menu, and the login page a protected page sends you to, carry the page with them, through a
wrong password, *Log in with GitHub* or *Google*, and a forgotten password's emailed link.

- **Made by the administrator** (`/auth/admin/users`): a login (letters, digits and `. _ + -`;
  not an `@`, so that a login is never taken for another account's email address), a name and an email. With an
  email, the user is sent a link to set their password (or the administrator is shown it). An
  account with no email is for software: it is given roles and API tokens, and never logs in
- **Made by logging in with GitHub or Google**: anyone with a GitHub or Google account can. The
  account has no roles: it can't do anything until the administrator gives it some. Its email
  is the verified one GitHub or Google gives, unless another account here already has it -
  accounts are never matched or merged by email address
- **Linking GitHub or Google**: a logged in user can link their GitHub or Google account (on
  their account page, `/auth/account`), and then log in any of those ways

The right-most item of the top menu on every page, in every module, is the account: *Login*,
or the name of the user logged in, linked to their own page (`/auth/account`). That page says
who they are and what they can do - each of their roles, linked to its module, with what it lets
them do; for an administrator, the users pages and the modules' administration pages - and has
*Logout*. There they change their name and password, link GitHub or Google, issue and revoke API tokens,
and *Log out everywhere*. Only the administrator changes an account's email: an email address
in `administrators` makes the account an administrator. Changing it ends the account's sessions,
and any password link sent to the old address stops working.

API tokens go on working when the password changes and after *Log out everywhere*: they are
revoked one by one, on the account page. Disabling the account stops them all.

### Passwords

- at least 15 characters (and at most 72 bytes - bcrypt reads no further). There are no other
  rules: a password manager is the best way
- set only from a link: the administrator never chooses or sees a password
- stored as bcrypt hashes (cost 12)
- a forgotten password: *Forgotten your password?* asks for a login or email, and says the same
  whether or not there is such an account. The emailed link remembers the page logging in started
  from, and setting the password comes back to it, logged in
- a link works once, for `linkMinutes`; asking for another stops the last one working
- changing a password, or the administrator disabling the account, ends the account's sessions everywhere

## API tokens

`fhs_` and 43 characters (256 random bits). A user makes their own on their account page; the
administrator makes them for software accounts on the user's page. A token is shown once, when
it is made: it is stored as a SHA-256 hash. Tokens can be given an expiry, and are revoked on the
same pages. The pages show how many times each has been used, and when last.

A token is sent as:

- `Authorization: Bearer {token}` (preferred)
- `Api-Key: {token}` or `X-API-Key: {token}`
- `Authorization: Basic` with the token as the password (`curl -u {login}:{token}`), for
  clients that can only do Basic

## Roles

| Module | Role | For | What it allows |
|---|---|---|---|
| (server) | administrator | | everything, on every module |
| (server) | user-administrator (User administrator) | | the users and groups pages: making accounts, their details, enabling and disabling them, their roles and groups; making, renaming, enabling and disabling groups, and their roles and members. Not an administrator's account, and not who is an administrator or a user administrator. Otherwise a user like any other: in groups, with roles, managed by the other user administrators |
| ips | manager | a project | the project's settings and submission token; deleting and reprocessing its documents |
| ips | submitter (Submit documents) | a project | submitting documents to a project that takes them from approved users |
| ips | project-admin (IPS Project Admin) | | can be made a manager of projects: the IPS projects page offers only these users |
| publisher | queue | a website | queuing publications |
| publisher | approve | a website | approving publications |
| testing | submit | | posting TestReports, when `modules.testing.requireToken` is set |
| testing | edit-links | | the named links |
| testing | delete-reports | | deleting reports |
| registry | member | | the API, when it is secured (`security.required`); the documents that aren't public |
| shl | create | | `POST /shl/create` |
| folder | upload | a folder | uploading into it (`PUT`) |
| mappings | manager | a code system (URL) | uploading its versions; its title, visibility and current version; deleting versions. Unscoped: every code system, and uploading new ones |

A role for one thing (a project, a website, a folder) can also be given for every one of them.
The users page shows the roles of the modules that are running; a role of a module that isn't is
kept as it is. The IPS projects page also says who manages each project.

Only administrators can do anything that used to need a password in the configuration: empty the
tx caches (`/{path}/caches`), resync a VSAC value set (the VSAC info page), start a package crawl
(`/packages/log`), manage IPS projects,
clinical and national profiles and reports, publisher websites, and the users themselves.

A user administrator has the users and groups pages, and through them can give any account
(their own too) any role of any module, so give the role to people who could be trusted with
those roles. What stays the administrator's: who is an administrator or a user administrator,
an administrator's account, API tokens for other accounts, removing a password, unlinking a login
provider, deleting an account, and an email address that `auth.administrators` names. So is
changing the email of an account that is in use (one with a password, a login provider or an API
token, or that has logged in), or making a link that sets its password: whoever does either can
log in as that account. A user administrator does both for an account that is new.

## Groups

A group has an **id** that never changes, a **name**, **roles** and **members**. A member has
the group's roles as well as their own. Administrators and user administrators make groups on
*Groups* (`/auth/admin/groups`), and there rename them, enable and disable them, and set their
roles and members; a user's groups can also be set on the user's page.

- The roles a group can have are the modules' roles, scoped or not, as for a user. A group
  can't have administrator or user administrator: those are given to accounts.
- A group's name can't have control characters, or invisible ones (zero width characters,
  direction overrides), so that one group can't be named to look like another.
- A disabled group keeps its members and roles, and gives its members nothing until it is
  enabled again. Groups aren't deleted, so an id is never used again.
- A change to a group's roles or members takes effect on the next request: nobody has to log
  in again.
- The user's page shows the roles the account has itself as ticked boxes, and says beside a
  role which groups give it as well. Unticking a role doesn't take away what a group gives.
- Every change to who has what role is recorded in the auth database (`role_changes`): a role
  given to or taken from a user or a group, a user put in or taken out of a group, and a group
  made, renamed, enabled or disabled - with when, and who did it. That includes the changes a
  module makes (`auth.grant()`, `auth.setHolders()`...), when it says who (`by`). The user's
  page and the group's page show the latest; the records are never removed, and stay when an
  account is deleted
- There can be many users: the users list is a page at a time, found by login, name or email,
  or by group. Groups are expected to be few enough to list.

## SCIM

With `"scim": true` in the `auth` block, the users, the groups and their roles are a
[SCIM 2.0](https://www.rfc-editor.org/rfc/rfc7644) API at `/scim`, for a front end or an
application that manages them in place of the pages. It does what the users and groups pages
do, by the same rules, and no more.

- **Who calls it:** the API token of an administrator or a user administrator
  (`Authorization: Bearer fhs_...`). Not a login session. What a user administrator can't do on
  the pages, their token can't do here (403).
- **It has no say in how anyone logs in.** `userName` is the login, and is read only. There are
  no passwords. Accounts aren't made here (`POST /Users` is 405) nor deleted (`DELETE` is 405):
  it manages the accounts that exist.
- **Users** (`/Users`, `/Users/{id}`): `displayName`, `active` (enabled), `emails` (the one
  address of the account: a user administrator sets it only for an account that isn't in use
  yet), and the roles. `groups` is read only: change a group's members.
- **Groups** (`/Groups`, `/Groups/{id}`): made (`POST`), renamed (`displayName`), their
  `members`, and their roles. Not deleted (405): a group is disabled, and its id never used
  again.
- **Roles** are in an extension, `urn:fhirsmith:params:scim:schemas:extension:2.0:Roles`, the
  same for a user and a group:

  ```json
  "urn:fhirsmith:params:scim:schemas:extension:2.0:Roles": {
    "roles": [{ "module": "ips", "role": "manager", "scope": "3" }, { "module": "shl", "role": "create", "scope": "" }],
    "groupRoles": [{ "module": "mappings", "role": "mapper", "scope": "", "group": { "value": "2", "display": "Mappers" } }],
    "administrator": false,
    "userAdministrator": false
  }
  ```

  `roles` are those given to the user or the group itself; an empty `scope` is every scope. A
  role that is given must be one a running module has, in a scope the module lists now. A user
  also has `groupRoles` (what their enabled groups give them: read only), and `administrator`
  and `userAdministrator`, which only an administrator's token changes (and not for its own
  account, nor for an administrator the configuration names). A group has `enabled` there
  instead.
- **PATCH** takes `add`, `remove` and `replace`, on `displayName`, `active`, `emails`,
  `members` and the extension's attributes (with the URN in front:
  `urn:...:Roles:roles`), or with no path and a value that is an object of attributes. To take
  things out of a list, either pick them in the path - `members[value eq "12"]`,
  `urn:...:Roles:roles[module eq "ips" and role eq "manager" and scope eq "3"]` - or list them
  in the value of a `remove`. A request that fails changes nothing.
- **PUT** sets what is in the body, and leaves what is left out as it is. So a client that
  doesn't know the roles extension doesn't clear anyone's roles, and a group's members are
  changed only when `members` is there.
- **Lists** are a page at a time (`startIndex`, `count`: 50, at most 200), with a `filter` of
  one comparison: users by `userName`, `displayName` or `emails` (`eq`, `sw`, `co`) or by
  `groups eq "{id}"`; groups by `displayName`. A list of groups leaves out their members; one
  group has them all.
- **Not there:** bulk, sorting, ETags, `/Me`, `.search`, and filters with `and`/`or`.
  `/ServiceProviderConfig`, `/ResourceTypes` and `/Schemas` say what is.
- Every change made here is recorded (`role_changes`) with the user whose token it was.

```
curl -H "Authorization: Bearer fhs_..." https://tx.example.org/scim/Users?filter=userName%20eq%20%22jane%22
curl -X PATCH -H "Authorization: Bearer fhs_..." -H "Content-Type: application/scim+json" https://tx.example.org/scim/Groups/2 \
  -d '{"schemas": ["urn:ietf:params:scim:api:messages:2.0:PatchOp"], "Operations": [{"op": "add", "path": "members", "value": [{"value": "17"}]}]}'
```

## The daily report

When there are any accounts, the daily report ([CONFIGURATION.md](../../../CONFIGURATION.md#email-and-the-daily-report))
starts with a paragraph on them: the logins in the period (with a password, with GitHub, with Google), the
failed logins altogether, how many were for names that aren't accounts, and how many for each
account that exists (a wrong password, or a disabled account). A GitHub or Google login that was
cancelled or abandoned isn't a failed login. Then the user accounts (how many are disabled, how many are new)
and the sessions logged in now. Logins and failed logins are kept in the auth database
(`login_events`) for 90 days.

## Login for expensive operations

With `loginForExpensive` on, a few things that cost the server a lot need someone logged in: a
session, or an API token. Any account will do, with no role: anyone can have one with GitHub or
Google. It is for web crawlers: on npm.fhir.org (2026-11) one on 78,000 rotating addresses paged
through every combination of the XIG's list filters, which no limit per address can stop, and
none of them log in. Everything else stays open.

| Where | Needs a login | Stays open |
|---|---|---|
| Terminology API | An answer in XML, or sending XML. A client that prefers XML but also accepts JSON (its `Accept` header lists both, as HAPI and the Firely SDK send) is answered in JSON instead; only XML it asks for alone (`_format=xml`, or an `Accept` with no JSON) needs a login | Everything in JSON |
| Terminology web pages | Search results past the first page (or a page of more than 20); *Show all* (`?_showAll=true`); an `$expand` past `anonymousMaxRows` rows (`count`, or `offset` + `count`, more than it; an `$expand` page that names no count shows that many) | Every resource page, the first page of every search, expansions up to `anonymousMaxRows` rows |
| XIG | A filtered list (any of `ver`, `auth`, `realm`, `type`, `rt`, `text`, `pkg`, `onlyUsed`) past its first page, as a page, JSON or CSV | Resource pages, the sitemap, the first page of every list, the unfiltered list's pages |
| Packages | Nothing | Everything |

A client logged in also gets a bigger client side cache on the terminology server
(`cacheMaxConceptsLoggedIn`, [tx/README.md](../../../tx/README.md)), whether `loginForExpensive` is on or not.

What someone not logged in sees:

- **The links say so.** *Next* past the first page of a search or a filtered XIG list, and
  *Show all*, read *(log in)* and go to the login page, which comes back to them.
- **Asking anyway** (a bookmark, a crawler) gets **401** (`WWW-Authenticate: Bearer`,
  `X-Robots-Tag: noindex`): a page that says what was asked for and why it needs a login, with
  the ways to log in and a link back to the first page. Software gets the same in what it reads:
  an `OperationOutcome` (issue code `login`) in XML for XML from the terminology API (saying the
  same request in JSON needs none), `{error: "login-required", message}` for the XIG's JSON and CSV.
- **`/auth/why-login`** explains it all: what needs a login, why, how to log in, and how
  software gets and sends an API token (with the `fhir-settings.json` entry for the IG Publisher
  and validator).

### Login for old tools, and other clients

Two more settings ask for a login by who the client is, not what it asks for. They are for the
terminology API only (not its web pages, nor the package API), and are independent of
`loginForExpensive` and of each other.

- **`loginForOldTools`**: the FHIR validator and IG Publisher say which version they are, in
  their User-Agent, from version 7.0.7 of the FHIR core library: `fhir/validator/7.0.7 fhir-core/7.0.7`,
  `fhir/publisher fhir-core/7.0.7`. With `true`, a FHIR tool that doesn't (`fhir/publisher`,
  `fhir/main-build`, core's old default `hapi-fhir-tooling-client`, or a build from source,
  `fhir-core/(unknown)`) needs a token. With a version, so does one that says it is older (by its
  `fhir-core/` version, or the validator's own). The answer, a 401 `OperationOutcome` (issue code
  `login`), says to upgrade or log in, and what the client said it is. On tx.fhir.org in 2026-11,
  most of the traffic was from tools that don't say their version: `fhir/publisher` (203,000
  requests a day) and `hapi-fhir-tooling-client` (130,000).
- **`loginForOtherClients`**: anything that isn't one of the FHIR tools (by its User-Agent:
  `library/security/client-identity.js`) needs a token: scripts, other FHIR clients, other terminology
  servers (FHIRsmith servers resolving through the ecosystem send `FHIRsmith (ecosystem
  resolution)`, and need an API token configured). The registry crawler's requests are the
  exception (below).

Neither setting (nor `loginForExpensive`) blocks what the **tx registry's crawler** asks for
(`registry/crawler.js`): `GET /metadata` (and `?mode=terminology`), and the value set list,
`GET /ValueSet?_elements=url,version` with `_count` and the `_offset` of its next links. The
crawler can't be told by its User-Agent, which each registry sets (ecosystem.hl7.org's is
`ecosystem.hl7.org/1.0`), so these requests are recognised by what they ask
(`TXModule.isRegistryCrawl`). Anything else from it is treated like any other client.

The User-Agent is only what the client says: these are for telling old tools to upgrade and
other software to identify itself, not for security.

For a module: `auth.mustLogIn(req)` (a promise: true when `loginForExpensive` is on and no one is
logged in for the request; looked up only when the request brings a login or a token) and
`auth.refuseAnonymous(req, res, kind, { as, back, hint })` (the 401), with `kind` one of
`LOGIN_FOR` in auth.js, which is also the list `/auth/why-login` shows. `auth.loggedIn(req)` is
the question alone.

## For modules

```js
const auth = require('../library/auth');

// the module's roles, for the users pages and the account page (which links a role to the module)
auth.defineRoles('mymodule', [
  { role: 'edit', label: 'Edit things', description: 'change the things',
    scope: { label: 'Project', values: () => [{ value: '1', label: 'abc' }] } }
], { title: 'My module', path: '/mymodule' });
// a page only administrators have: listed on their account page
auth.addAdminPage('mymodule', { label: 'Settings', path: '/mymodule/admin', description: 'what the module does' });
// a page every logged in user has (the key store's "Your keys"): listed on their account page
auth.addAccountPage('mymodule', { label: 'Your things', path: '/mymodule/mine', description: 'what it is for' });

// pages: the session, and the CSRF token for someone logged in
router.get('/page', ...auth.web, handler);
// a form post
router.post('/thing', auth.sameOrigin, auth.session, auth.form, auth.csrf,
  auth.requirePage((user, req) => user.has('mymodule', 'edit', req.params.project)), handler);
// an API: a token (or session) with the role; 401/403 JSON otherwise
router.post('/api', auth.requireApi(p => p.has('mymodule', 'edit')), handler);
```

- `GET /auth/me`, for a page's script: `{login, name, administrator}` for the session's user (or
  the API token's), or 401 `{error, login}`, where `login` is the login page, coming back to
  `?return=` (a path on this server). A demo page on this site that calls an API with the login's
  session uses it to show a *Log in* button when nobody is
- `auth.currentUser(req)`: the logged-in user (session only), or null. `auth.principal(req)`
  (a promise): the session's user, else the token's, else this server itself, else null
- a principal has `id`, `login`, `name`, `isAdmin`, `has(module, role, scope?)` (an administrator
  has every role; no scope: any scope will do) and `scopes(module, role)`. Both count the roles
  of the user's groups: a module that asks `has()` needs nothing more. `roles` is every role
  (one from a group has `group`, its name), `ownRoles` those given to the account itself,
  `groups` the enabled groups it is in (`[{id, name}]`), and `isUserAdmin` whether it manages
  users and groups
- `auth.loginUrl(req)`: the login page, coming back to this one
- rate limiting: a router whose routes look up who is asking starts with
  `router.use(rateLimit(auth.credentialLimits()))` (express-rate-limit), or each such route
  has the limiter first, where the router has heavy anonymous traffic. It counts only the
  requests that bring a login or a token. It is in each module's own router, not just once
  for the server, so that code scanning (CodeQL `js/missing-rate-limiting`) sees it
- the top menu: a module's page template ends its top menu with
  `<span style="float: right">[%account%]</span>` (first in the menu's `div`, so it floats to the
  right on the same line), and html-server fills it with *Login* or the user's name. The module
  does nothing else: `auth.pages`, which server.js puts before every module, loads the session
  when the browser sent the cookie, and remembers the request the page is being made for
- `auth.users()`, `auth.holders()`, `auth.setHolders()`, `auth.grant()`, `auth.revoke()`: for a
  module's own pages (the IPS projects page sets a project's managers). These are about the
  roles given to accounts themselves. `auth.allGroupHolders(module, role)` is who has a role
  from a group, and which group, in every scope. `auth.effectiveHolders(module, role, scope)` is everyone
  with the role, their own or from a group; `auth.groups()` is the groups (`[{id, name,
  enabled, members}]`). When the thing a scope names is deleted, call
  `auth.revokeScope(module, role, scope)`: it takes the role in that scope from every user and
  group, so nothing made later under the same name inherits its holders
- `auth.internalHeaders()`: headers that make an in-process request (dispatched to another module of this server) this server itself, an administrator

The session cookie (`fhirsmith.sid`) is for the whole site (path `/`), `HttpOnly`, `SameSite=Lax`,
and `Secure` unless `cookieSecure` is false. Every form carries a CSRF token, and every form post
must come from this site (its `Origin`) - the same three layers as before.

A session is saved only once someone logs in. Before that - the login, forgotten password and
password link forms, and starting a GitHub or Google login - what is needed is kept in two signed
cookies, with the same settings: `fhirsmith.pre`, which the forms' CSRF token is tied to (a day),
and `fhirsmith.oauth`, the state of a GitHub or Google login (10 minutes). Web crawlers follow the
*Login* links (which say `rel="nofollow"`, but not all crawlers care): with the token in the
session, every page they fetched saved a session (npm.fhir.org, 2026-12: 30,000 a day). Both are
signed with `sessionSecret`.

A request whose `Origin` names another site is nobody, whatever cookie it brings: the browser
attaches the login cookie to requests that scripts on the same *site* make (`build.fhir.org` and
`tx.fhir.org` are both `fhir.org`), and `SameSite=Lax` doesn't stop those. So an API that takes a
login as well as a token can't be driven by another site's script, and `server.cors` must not set
`credentials` (`--check` warns). Pages that need someone logged in, and every `/auth` page, can't
be put in another site's frame (`X-Frame-Options`, `frame-ancestors`).

## Upgrading

The modules' own logins, users and passwords are gone, and users start again: no users are
carried over. The old settings are warnings in the log and in `node server.js --check`, and can be
taken out:

| Was | Now |
|---|---|
| `modules.token` | removed: logging in with GitHub or Google, and API tokens, are the server's (Facebook logins are not) |
| `modules.ips.adminUsername`, `adminPassword`, `cookieSecure`, `loginAttemptsPerWindow` | `auth`. Give project managers the ips manager role (the projects page) |
| `modules.ips.sessionSecret` | still used, only to read the AI keys projects stored: copy it to `modules.ips.aiKeySecret` |
| `modules.ips.shl.password` | nothing, for this server's own shl module; for another server's, `modules.ips.shl.token` (an API token there) |
| `modules.publisher.adminPassword`, `sessionSecret`, `cookieSecure`, `loginAttemptsPerWindow` | `auth`. Who may queue and approve for each website: the publisher roles |
| `modules.testing.adminPassword`, `sessionSecret`, `cookieSecure` | `auth`, and the testing roles |
| `modules.testing.token` | `requireToken: true`, and an API token of a user with the testing submit role. While `token` is set, posting stays closed |
| `modules.testing.adminToken` | an API token of a user with the testing delete-reports role |
| `modules.registry.security.users` | `auth`; `security.required: true`. The registry's documents stay where they were |
| `modules.registry.security.apiToken` | `security.required: true`, and an API token of a user with the registry member role. While `apiToken` or `users` is set, the API stays closed |
| `modules.packages.crawlToken` | the server's administrators, logged in, start a crawl on `/packages/log` |
| `modules.shl.password` | an API token of a user with the shl create role. A `password` sent in the body is ignored |
| `modules.tx.adminPassword` | the server's administrators, logged in, empty the caches |
| `modules.tx.vsacCfg.resyncPassword` | the server's administrators, logged in, resync a value set (`resync: false` turns it off) |
| a folder's `.users.json` of logins and passwords | the folder upload role, or a `.users.json` that is a list of logins. Uploads send an API token as the password (`curl -u {login}:{token}`) |

Not changed: `modules.ext-tracker.token` (the IG Publisher's, and no secret), each IPS project's
submission token, OIDC on the registry, and the credentials the server itself uses elsewhere
(`email.password`, VSAC's `apiKey`, the AI keys, the registry crawler's `apiKeys` and `oauth`).
