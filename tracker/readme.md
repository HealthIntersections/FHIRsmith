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
  "forecast": false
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

Nothing else is sent: no other configuration, no addresses, no content.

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
- `GET /tracker` - the page: the servers, their versions, modules and requests a day, when they
  were last and first heard from; and how many run each version.
- `GET /tracker/servers.json` - the same, as JSON (without the servers' ids).
