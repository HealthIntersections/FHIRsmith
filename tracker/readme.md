# Server tracker

The `tracker` module lists the FHIRsmith servers that are running: every FHIRsmith server
posts that it exists, an hour after it starts and then once a day, and the tracker shows those
it has heard from in the last two days. The one everyone posts to runs at
https://www.healthintersections.com.au/tracker.

Only one server needs to run this module. Every other server only posts - that part is not a
module, and is on unless the server's administrator turns it off: see
[Server tracker](../CONFIGURATION.md#server-tracker) in CONFIGURATION.md.

## What a server posts

```json
{
  "magic": "...",
  "id": "0b3f6a52-6f7e-4e4c-9d8a-2a1b3c4d5e6f",
  "version": "1.1.2",
  "hostName": "tx.example.org",
  "modules": ["packages", "tx"],
  "requestsPerDay": 1234,
  "forecast": false,
  "requests": 1180,
  "cluster": false,
  "vulnerabilities": false,
  "administratorEmail": "admin@example.org"
}
```

- `magic` - a fixed value in the FHIRsmith source (`library/server/tracker-post.js`, scrambled a
  little). It is not a secret, and this is not security: it keeps out the noise of things that
  post to any URL they find.
- `id` - a random UUID the server makes the first time it posts and keeps in its data folder
  (`tracker-id`), so that two servers with the same host name, or none, are two servers. It is
  not shown.
- `version` - the server's FHIRsmith version.
- `hostName` - `hostName` from the server's config.json, or `null`. A server whose hostName names
  the local machine (`localhost`, `127.x.x.x`, `::1`, `0.0.0.0`, `local.fhir.org` and their
  variants - `isLocalHost` in `library/server/tracker-post.js`) is a development copy, and
  doesn't post; the tracker refuses such a submission anyway.
- `modules` - the names of the modules it runs (`"enabled": true`), and nothing of their settings.
- `requestsPerDay` - the requests it served (API requests and pages, not static files) since its
  last post that got through, as a daily rate. Under the launcher (cluster.md) only the master
  posts, with the whole cluster's count.
- `forecast` - true when that was measured over less than a day (the post an hour after startup):
  the rate is extrapolated.
- `requests` - the requests it served since its last post that got through (the count the rate
  is worked out from). The tracker adds these up, post by post, into the server's total requests:
  what it knows of, so not the requests between a server's last post and a restart, nor anything
  from before the tracker first heard from it, or before it was last dropped from the list.
- `cluster` - true when the server runs as a cluster, under the launcher (cluster.md).
- `vulnerabilities` - true when the server's npm audit check (`npmAudit`) has found known
  vulnerabilities in the packages it uses, false when it has found none; absent when the check is
  off or hasn't run yet. Like the email address, the tracker shows this only to administrators
  logged in to its own server: a public list of servers with known vulnerabilities would be a
  list of targets.
- `administratorEmail` - `server.administratorEmail` from the server's config.json, if it is set
  (otherwise absent). It is sent **solely so that the FHIRsmith development team can contact the
  server's administrator about operational or security problems**. The tracker keeps it with the
  server's other details, and shows it only to administrators logged in to the tracker's own server
  (an Administrator column on the page, and the `administratorEmail` property in the JSON) - never
  to anyone else. Those administrators must use it for nothing else, and not pass it on.

Nothing else is sent: no other configuration, no addresses, no content.

`requests`, `cluster` and `vulnerabilities` are sent from FHIRsmith 1.2.5: an older server's post
doesn't have them, and the tracker shows nothing for them.

## Configuration

In `config.json`, under `modules`:

```json
"tracker": {
  "enabled": true
}
```

| Setting | Default | |
|---|---|---|
| `keepHours` | `48` | how long a server is listed after its last post |
| `file` | `tracker/servers.json` | where the servers are kept across restarts, relative to the data folder |
| `maxServers` | `5000` | the most servers held; a new one beyond that is refused (503) |
| `postsPerHour` | `20` | posts accepted from one address an hour (0: no limit) |

## End points

- `POST /tracker` - a submission, as above (JSON, at most 8 KB). Anything that isn't exactly
  that is a 400; a server that has posted before replaces its earlier post.
- `GET /tracker` - the page: the servers (each a link to `https://{hostName}/`, which not every
  server answers), their versions, modules, whether each is a cluster, requests a day and total
  requests (both as 2k, 4M...: the exact number is the cell's tooltip), when they were last and
  first heard from; and how many run each version.
- `GET /tracker/servers.json` - the same, as JSON (without the servers' ids; the numbers in full).
- `POST /tracker/delete` - an administrator logged in to this server takes a server off the list
  because it is defunct: the Delete button in each row of an administrator's page (a form post
  with the session's CSRF token; the deletion is logged with who did it). A server that isn't
  defunct is back when it next posts, with its total starting again.

Neither has the administrators' email addresses, or what npm audit found, unless the request is from an administrator
logged in to this server (a session; the pages are sent `Cache-Control: private, no-store`).
The addresses are in the servers file (`file`) too, so keep the data folder private.
