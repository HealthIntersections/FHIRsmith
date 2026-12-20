# SMART on FHIR client

`library/security/smart` lets FHIRsmith use other FHIR servers as a
[SMART App Launch](https://hl7.org/fhir/smart-app-launch/) client: a standalone launch, done on
this server (a confidential, server-side client). The browser goes to the other server to log in
and choose a patient, and comes back to `/smart/callback`. This server then exchanges the code
for tokens, and the module that began the launch uses them. Tokens never reach the browser. The
tester's IPA runs use it first ([tester/README.md](../../../tester/README.md#ipa-servers)).

The protocol itself is in [library/fhir/smart-client.js](../../fhir/smart-client.js): discovery
(`.well-known/smart-configuration`), the authorization request (PKCE S256, `aud`, `state`, a
`nonce` with `openid`), the token request for each kind of client, refresh, and checking an
`id_token` against the keys its issuer publishes (its `openid-configuration`'s `jwks_uri`).

## Turning it on

```json
"smart": { "enabled": true }
```

| Setting | Default | |
|---|---|---|
| `database` | `smart.db` | The known servers, and each user's JWKS handle, in the databases folder |
| `allowPrivateAddresses` | false | Servers on private addresses too, over http as well as https: only on a server that isn't public |
| `timeout` | 20 | Seconds for each request to another server |
| `scope` | `launch/patient openid fhirUser offline_access patient/*.rs` | What a launch asks for, unless a known server's registration says otherwise |

Confidential asymmetric clients sign their client assertions with key pairs from the key store
(`keystore` in config.json, [../keystore/README.md](../keystore/README.md)). Turn that on too.

## Two ways to be registered

**Known servers.** An administrator registers FHIRsmith with a server and records the
registration at `/smart/admin`: a label, the FHIR base, the `client_id`, and the kind of client:

- *public*: only the client_id
- *asymmetric* (`private_key_jwt`): the assertions are signed with a **system** key pair (EC P-384
  for ES384, or RSA for RS384, made on the key store's admin page). Register the system's JWKS URL,
  `[server]/smart/jwks/system.json`, with the other server
- *symmetric* (`client_secret_basic`): the secret is never in config.json or the database. It is
  read from an environment variable whose name starts `FHIRSMITH_SMART_`, or from a file in the data
  folder's `smart-secrets/`. Only those two places are allowed, so an administrator can't send any
  other variable or file to a server of their choosing

**Check** on that page reads the server's SMART configuration, and says whether the secret or the
system key is there. Every user who is logged in can use a known server.

**A user's own registration.** A user who registered with a server themselves gives the
client_id, and the client secret if there is one, when they start. The secret is kept only until
the run ends, and sealed wherever it waits (in the session until the callback, then with the run):
AES-256-GCM, with a key derived from `auth.sessionSecret`, so a copy of the databases alone doesn't
give it away. For an asymmetric client the assertions are signed with the **user's own** key pair
(made on `/keys/mine`). The JWKS registered with the server is the user's own:
`[server]/smart/jwks/{handle}.json`, where the handle is random, made the first time it's asked
for. Their JWKS has only their keys, and the system's has only the system's. So a user who gives
a known server's client_id as their own gets nothing: the server doesn't have their key for it.

`/smart` shows what to register (the redirect URI, the system's JWKS URL, the user's own JWKS URL
and keys) and lists the known servers.

The redirect URI is `[server]/smart/callback`, where `[server]` is `auth.publicUrl` (or `hostName`).
Set one of them: otherwise it comes from the request's Host header.

## The flow, for a module

```js
const smart = require('../library/security/smart');
smart.register('mymodule', async ({ req, res, user, kept, token, idToken, exchanges, registration }) => { ... });
// in a POST handler, for a logged in user:
res.redirect(303, await smart.begin(req, { module: 'mymodule', base, registration: { server: id } /* or { clientId, type, secret, scope } */, data }));
```

`begin()` reads the server's SMART configuration, keeps what the callback needs in the session
(`state`, the PKCE verifier, the nonce, the registration, the module's `data`) and returns the
authorization URL. The session is shared by the server's processes. The callback checks that
the state is the one kept (timing-safe), that the same user is logged in, and that it came back
within 10 minutes. The pending authorization is used up whether or not the check passes. The
callback then exchanges the code, checks any `id_token`, and calls the module's handler.
`exchanges` are the token request and the id_token key fetches, with the code, the verifier,
the assertion, the secret and the tokens left out. `smart.refresh()` gets new tokens from a
refresh token.

Every request to the other server goes through the SSRF guard (`library/security/ssrf-guard.js`):
public addresses only (unless `allowPrivateAddresses`), no redirects followed, and limits on size
and time. The authorization endpoint must be https.
