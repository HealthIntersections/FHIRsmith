# Running FHIRsmith behind nginx

FHIRsmith has no built-in TLS, rate limiting or access control. In production it always runs
behind a reverse proxy, which handles those things. This page covers nginx, which is what the
public servers (tx.fhir.org, packages.fhir.org and so on) use, and is what all the documentation is based
on. We have no experience with any other reverse proxy.

* [General configuration](#general-configuration) - what nginx should hand across to the server
* [Rate limiting](#rate-limiting) - approaches that suit terminology traffic
* [HTML crawler mitigation](#html-crawler-mitigation) - protecting terminology HTML pages from rotating-IP scrapers
* [Routing to multiple servers](#routing-to-multiple-servers) - running more than one instance behind a single front door
* [Managing closure](#managing-closure) - where `$closure` requests go

## General configuration

### Headers to pass to the server

FHIRsmith runs Express with `trust proxy` enabled (`server.trustProxy` in config.json; by
default it trusts proxies on the same host or a private network). That means it takes the
client address, scheme and host from the `X-Forwarded-*` headers, so nginx has to set them:

| Header | nginx value | What FHIRsmith uses it for |
|---|---|---|
| `Host` | `$host` | The base URL in the CapabilityStatement, TerminologyCapabilities and other self-references. It is taken from the host the client asked for. Every form post (logins included) has its `Origin` checked against it, and posts from anywhere else are refused - so if nginx sends a different `Host` (e.g. `proxy_pass` with the default `$proxy_host`), every login and form fails with a 403 |
| `X-Forwarded-Proto` | `$scheme` | The scheme of those same base URLs, and the `Secure` login cookie ([library/security/auth](library/security/auth/README.md)). If this header is missing, an HTTPS server advertises `http://` URLs and logging in fails silently: you are sent back to the login page, still logged out |
| `X-Forwarded-For` | `$proxy_add_x_forwarded_for` | The client IP address in audit and security logs (`req.ip`). If this header is missing, every request is logged as coming from `127.0.0.1` |
| `X-Request-Id` | `$request_id` | Optional. FHIRsmith echoes it back on the response, so a client's report can be matched to a line in the nginx log (add `$request_id` to your `log_format`) |

`X-Real-IP` is harmless but FHIRsmith does not read it. Only `X-Forwarded-For` reaches `req.ip`.
FHIRsmith does not read client-certificate headers either.

`proxy_set_header` directives are **not** inherited into a location that sets any of its
own. So put the common set in a file and include it in every proxied location:

```nginx
# /etc/nginx/fhirsmith-proxy.conf
proxy_http_version 1.1;
proxy_set_header Connection        "";       # allow upstream keepalive
proxy_set_header Host              $host;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
proxy_set_header X-Request-Id      $request_id;
```

The other headers FHIRsmith relies on pass through without any configuration. Don't strip
them:

* `Accept` and `Content-Type` - format negotiation (JSON/XML, FHIR versions)
* `Accept-Language` - the display language and the language of error messages
* `X-Cache-Id` - the terminology cache protocol (see [Routing to multiple servers](#routing-to-multiple-servers))

Note: the terminology ecosystem test cases also use the custom header `X-TOO-COSTLY-THRESHOLD` for a few tests.

### Trusting the proxy

By default FHIRsmith believes the `X-Forwarded-*` headers only when the request comes from
a loopback, link-local or private address (`"loopback, linklocal, uniquelocal"`) - nginx on
the same machine, or on the same docker or private network. A request straight from the
internet can't set its own client address, so it can't get round the rate limits on logins,
report submission and the publisher's task actions.

If your proxy is somewhere else (a cloud load balancer with a public address, say), set
`server.trustProxy` to its address, or to the number of proxy hops; any value Express's
`trust proxy` setting accepts will work. If you run FHIRsmith without a proxy, set it to
`false`. Avoid `true`: it believes any `X-Forwarded-For`, so anyone who can reach the
FHIRsmith port directly can name their own IP address, and express-rate-limit logs
`ERR_ERL_PERMISSIVE_TRUST_PROXY` to say so. Either way, firewalling the port so that only
nginx can reach it is still a good idea.

### Upstream connections

Declare the server as an `upstream` with `keepalive`, and `proxy_pass` to the upstream name.
Pointing `proxy_pass` straight at `127.0.0.1:3000` skips the upstream block, so its keepalive
setting never takes effect. Keepalive also needs the `proxy_http_version 1.1` and empty
`Connection` header from the include above.

```nginx
upstream fhirsmith {
    server 127.0.0.1:3000;
    keepalive 32;
}
```

### Sizes and timeouts

* **Body size.** FHIRsmith accepts request bodies up to `server.maxBodyMB` (default 50 MB).
  nginx's `client_max_body_size` is applied first: if it is lower, nginx refuses a bigger
  body with its own 413 HTML page before FHIRsmith sees it, so set it at or above `maxBodyMB`
  to get FHIRsmith's OperationOutcome; if it is higher, `maxBodyMB` applies. Requests of
  over 100 MB have been seen, caused by client-side issues: choose both limits with that in mind.
* **Timeouts.** Some terminology operations are slow, particularly large SNOMED CT
  expansions and batch validations. The public servers use 600s for
  `proxy_read_timeout`/`proxy_send_timeout`. If you set a shorter timeout, nginx returns
  504 while the server is still working, and the client sees a failure for a request that
  would have succeeded.
* **Compression.** FHIRsmith does not compress responses, and FHIR JSON compresses very
  well. nginx only gzips `text/html` unless told otherwise:

  ```nginx
  gzip on;
  gzip_types application/fhir+json application/fhir+xml application/json application/xml text/css application/javascript;
  gzip_min_length 1024;
  ```

### Things to leave to FHIRsmith

* **CORS** is handled by the server (`server.cors`). Don't add `Access-Control-*` headers
  in nginx as well: browsers reject responses that carry duplicate CORS headers.
* **HTTP to HTTPS redirects.** FHIR clients are often configured with `http://` endpoints,
  and many HTTP clients turn a redirected POST into a GET. Serve the API on both ports, or
  redirect GETs only. Don't return a blanket `301`.

### A minimal server block

```nginx
server {
    listen 443 ssl;
    server_name tx.example.org;

    ssl_certificate     /etc/letsencrypt/live/tx.example.org/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tx.example.org/privkey.pem;

    client_max_body_size 50M;
    proxy_read_timeout 600;
    proxy_send_timeout 600;
    server_tokens off;

    location /.well-known { root /var/www/html; }   # certbot

    location / {
        include fhirsmith-proxy.conf;
        proxy_pass http://fhirsmith;
    }
}
```

### While FHIRsmith is starting

From when FHIRsmith stops until it is listening again (a minute or more on a large terminology
server: under the cluster launcher, until the master has loaded), nginx can't connect to it and
answers 502 itself. Don't send that to an error page that isn't there: the common
`error_page 500 502 503 504 /50x.html;` with no `50x.html` turns every request into a 404, and
clients take a 404 as an answer (tx.fhir.org, 2026-12: every request for 70 s after a restart).
Tell them to try again instead: a 503, with a `Retry-After`, and a page that says why.

FHIRsmith writes those pages itself, into the folder `server.unavailablePages` names
(CONFIGURATION.md): `unavailable.html` for people (it reloads itself every 30 s) and
`unavailable.json`, an OperationOutcome, for software. What they say depends on why the server
isn't answering.

The folder is any folder you choose: it has no other meaning, and nothing else should be in it.
The same absolute path goes in two places, `server.unavailablePages` in config.json and the
`root` of the nginx location below. Choosing it:

- FHIRsmith's user must be able to write to the folder itself, not only the files in it (each
  page is written beside the old one and renamed over it). FHIRsmith makes the folder if it
  isn't there and it can; under `/var/www` it usually can't, so make it yourself:
  `sudo mkdir /var/www/fhirsmith-unavailable` and
  `sudo chown {fhirsmith user} /var/www/fhirsmith-unavailable`.
- nginx's user (`www-data`) must be able to read it, and to pass through every folder above it:
  not under a home directory, and not in the data directory unless nginx can get there.
- Not in the code folder: an upgrade replaces it, just when the *is being upgraded* page is
  wanted.
- It needn't be under a web root. The location is `internal`, so nothing in the folder has a
  URL of its own; `/var/www` is only the usual place.

What the pages say depends on why the server isn't answering:

| | Written | Says |
|---|---|---|
| down | once the server is listening | *{hostName} isn't working at the moment*: seen only if it stops without meaning to |
| restarting | as it shuts down | *{hostName} is restarting*: back in a minute or two |
| upgrading | by `node server.js --unavailable=upgrading` | *{hostName} is being upgraded*: back soon |

An upgrade script runs `--unavailable=upgrading` once it has stopped the server, before it
installs the new version (it reads config.json, as the server does, so give it the same data
directory). The page stays until the new version is listening, however long that takes, or
says so if it doesn't start. Under the cluster launcher the master writes them.

```nginx
# in the http block
map $http_accept $fhirsmith_unavailable_page {
    default        /unavailable.json;
    ~*text/html    /unavailable.html;
}

# in each server block, in place of any error_page for 502
error_page 502 =503 /fhirsmith-unavailable;
location = /fhirsmith-unavailable {
    internal;
    root /var/www/fhirsmith-unavailable;      # server.unavailablePages
    types { application/fhir+json json; text/html html; }
    add_header Retry-After 30 always;
    add_header Cache-Control no-store always;
    try_files $fhirsmith_unavailable_page @fhirsmith_unavailable;
}
# when the folder has no pages (server.unavailablePages not set yet)
location @fhirsmith_unavailable {
    default_type application/fhir+json;
    add_header Retry-After 30 always;
    add_header Cache-Control no-store always;
    return 503 '{"resourceType":"OperationOutcome","issue":[{"severity":"error","code":"transient","diagnostics":"The server is starting or restarting; try again shortly"}]}';
}
```

- The error page is a URI, not a named location, on purpose: nginx makes an internal redirect to
  a URI a GET, and serves a file for a GET, so a POST (most terminology requests) gets the page
  too. To a named location it would stay a POST, and get 405.
- Only 502 is mapped: it is what nginx answers when nothing is listening. FHIRsmith's own errors
  (500, its 503s and 504s, with their OperationOutcomes) pass through unchanged, since nginx
  doesn't replace a response the upstream sent (`proxy_intercept_errors` is off by default).
  nginx's own 504 (no answer within `proxy_read_timeout`) gets nginx's default page: a request
  that took too long, not a server that is away, and retrying it in 30 s won't help.

### Static files

FHIRsmith serves its own CSS, scripts and images (its `static` folder), with a `Cache-Control`
max-age of `server.staticMaxAge` seconds (default an hour). Served by node, each one waits
behind anything that holds the event loop of the process it reaches: on tx.fhir.org (2026-12)
they were 15% of the requests and half the bytes sent, and a 3 ms file sometimes took 7 s.
nginx can serve them itself, from where FHIRsmith is installed, so they never reach FHIRsmith.
Put this in the `server` block, before `location /` (in each server block, for http and https):

```nginx
# /etc/nginx/fhirsmith-static.conf
# FHIRsmith's static files, served by nginx (FHIRsmith nginx.md, "Static files"). A file that
# isn't there goes to FHIRsmith, as before. root is the static folder of the FHIRsmith that
# runs (npm install -g puts it under /usr/lib/node_modules/fhirsmith).
location ~ ^/(assets|js|dist|images|a11y|modules)/ {
    root /usr/lib/node_modules/fhirsmith/static;
    try_files $uri @fhirsmith;
    expires 1h;                 # as server.staticMaxAge
}
location ~ ^/(fhir\.css|favicon\.png|icon-fhir-16\.png|FHIRsmith(16|32|64|128)\.png)$ {
    root /usr/lib/node_modules/fhirsmith/static;
    try_files $uri @fhirsmith;
    expires 1h;
}
location @fhirsmith {
    include fhirsmith-proxy.conf;
}
```

- `expires 1h` sends `Cache-Control: max-age=3600` (and `Expires`), as FHIRsmith does; keep the
  two the same, so a page looks the same whichever serves it. The URLs carry no version, so a
  file changed by an upgrade takes up to that long to reach a browser that has the old one.
- With `server.webBase`, a file in its folder is served in place of FHIRsmith's own. Have
  nginx look there first: `root /;` and
  `try_files /path/to/webBase$uri /usr/lib/node_modules/fhirsmith/static$uri @fhirsmith;`.
- An upgrade replaces the static folder; nginx needs no reload for that.
- Requests nginx answers itself aren't counted on FHIRsmith's dashboard (static requests),
  and don't pass the `location /` rules: add the `$blocked_agent` check, or `limit_req`, to
  these locations if they should apply.
- The access log, and the capture, still record them: they're in the `server` block.

## Rate limiting

nginx offers two kinds of limit, and they suit different traffic:

* **`limit_conn`** caps the number of requests *in flight* at once for a key.
* **`limit_req`** caps the *rate* at which requests arrive, using a leaky bucket.

Terminology traffic varies enormously in cost. A `$validate-code` against a small value set
takes milliseconds; a SNOMED CT `$expand` can hold a connection for minutes. `limit_conn`
matches that well: it limits how much of the server a client is using, not how often it
asks. It is the primary control on tx.fhir.org.

### Concurrent connections

```nginx
http {
    limit_conn_zone $binary_remote_addr zone=perip:10m;
    limit_conn_zone $server_name        zone=perserver:10m;
    limit_conn_status    429;    # not the default 503 - see below
    limit_conn_log_level warn;
    error_log /var/log/nginx/error.log warn;  # rejections are invisible at 'crit'

    server {
        limit_conn perip     50;
        limit_conn perserver 400;
        ...
    }
}
```

Sizing:

* **Per IP needs headroom.** One IG Publisher build legitimately sends many terminology
  requests in parallel, and several users can share an IP behind a NAT or a CI provider.
  On tx.fhir.org, limits in the 5-40 range tripped on ordinary builds.
* **Per server is shared by everyone**, so it has to be well above any single client's
  burst. It is a guard against overload, not a fairness mechanism.
* **Return 429, not 503.** Clients can back off and retry on 429, and it shows up in their
  logs as something other than an outage.

### Request rate

`limit_req` works best for cheap, easily abused traffic: crawlers walking the HTML pages,
or scripts polling one URL. Use `burst` to absorb normal spikes. `nodelay` serves the burst
immediately instead of spacing it out:

```nginx
limit_req_zone $binary_remote_addr zone=browse:10m rate=10r/s;
limit_req_status 429;

location / {
    limit_req zone=browse burst=50 nodelay;
    ...
}
```

A rate limit tight enough to stop a crawler will also catch a busy build. If you use one,
key it narrowly (by location or user agent), or give it a generous burst.

### Exempting known clients

nginx doesn't count a request whose limit key is empty. Use `geo` and `map` to give
trusted clients an empty key:

```nginx
geo $limit_exempt {
    default        0;
    10.0.0.0/8     1;     # internal build infrastructure
    203.0.113.7    1;
}
map $limit_exempt $limit_key {
    0  $binary_remote_addr;
    1  "";
}
limit_conn_zone $limit_key zone=perip:10m;
```

### Blocking abusive clients

* **IP addresses:** `deny` lines, kept in an included file so the list can be edited
  without touching the main config.
* **User agents:** classify with a `map`, then reject in the location with `return 444`.
  444 is nginx's code for closing the connection without sending a response. Keep the
  patterns narrow. A bare `bot` also matches legitimate tools that have "bot" in their
  name.

  ```nginx
  map $http_user_agent $blocked_agent {
      default 0;
      ~*(Bytespider|facebookexternalhit) 1;
  }
  # in the location:
  if ($blocked_agent) { return 444; }
  ```

* **Bandwidth:** for large downloads, such as packages, `limit_rate` caps bytes per second
  per connection. `limit_rate_after` lets the first part of a download through at full
  speed.

### Notes

* Limits apply per nginx instance. The zone is shared by that instance's worker processes,
  but two front doors keep separate counts.
* If nginx itself sits behind a CDN or another load balancer, `$binary_remote_addr` is that
  proxy's address. Use the `real_ip` module (`set_real_ip_from` and `real_ip_header`) to
  recover the client address before limiting.

## HTML crawler mitigation

Terminology HTML views (especially `GET /r*/CodeSystem/$lookup`) expose a deeply interconnected
graph of SNOMED CT, LOINC, and other concept links. Automated scrapers routinely walk those links
using rotating residential-proxy pools where most client IPs send only one or two requests each,
spread across tens of thousands of `/24` subnets. Per-IP `limit_req` and `limit_conn` rules miss
nearly all of that traffic because no individual IP exceeds a reasonable threshold.

FHIRsmith mitigates this in layers without interfering with FHIR JSON/XML API clients:

1. **Default crawler directives (always on).** FHIRsmith serves a default `/robots.txt` disallowing
   combinatorial terminology operations (`$lookup`, `$expand`, `$validate-code`, etc.) and
   parameterized resource searches while keeping landing pages and resource pages
   (`CodeSystem/:id`, `ValueSet/:id`, `ConceptMap/:id`) crawlable (override by placing your own
   `robots.txt` in `server.webBase`), sends `X-Robots-Tag: noindex, nofollow` and
   `<meta name="robots" content="noindex, nofollow"/>` on rendered operation results and search
   results (not resource reads), and marks generated `$lookup` and search graph links with
   `rel="nofollow"`.
2. **Opt-in invisible HTML JavaScript speed bump (`server.htmlBotChallenge`).** Enable
   `server.htmlBotChallenge` in `config.json` (see [CONFIGURATION.md](CONFIGURATION.md#html-crawler-protection))
   to gate unauthenticated HTML `GET`/`HEAD` requests to configured TX operations (`$lookup`,
   `$expand`, etc.) behind a brief WebCrypto SHA-256 check (~50–150 ms in a browser at default
   difficulty `16`, once per 24 hours). Non-JS HTTP scrapers never reach terminology providers or
   SQLite; FHIR JSON/XML API requests, wildcards, `POST`s, resource reads, landing pages,
   `/robots.txt`, `/auth`, `/dashboard`, and other modules bypass the check completely. Note that
   this is a **lightweight speed bump** (not a strong security control — a bot that adapts can solve
   it in ~20 ms in Node, the clearance cookie is not bound to an IP address and remains valid for
   24 hours, and a solved token is accepted repeatedly until expiry), and protected operation pages
   require JavaScript and cookies. The signing key is derived from `auth.sessionSecret`, which is
   **required** in multi-worker / cluster deployments (`--check` reports an error and the gate
   refuses to enable without it).
3. **Separate HTML lane and short-TTL cache in nginx.** Cap total server-wide HTML concurrency and
   rate independently of client IP so an HTML crawler burst cannot starve FHIR JSON/XML API traffic,
   and optionally cache anonymous HTML `GET` responses for a few minutes. Challenge pages return
   `Cache-Control: no-store`, so nginx will never cache them.

```nginx
# in the http block
map "$request_method:$http_accept" $html_lane_key {
    default             "";
    ~^GET:.*text/html   "html_global";   # shared global key (not per-IP)
}

# Skip cache when logged in or sending an API token
map "$http_authorization$cookie_fhirsmith.sid" $html_cache_bypass {
    default  1;
    ""       0;
}

limit_conn_zone $html_lane_key zone=html_conn:1m;
limit_req_zone  $html_lane_key zone=html_req:1m rate=20r/s;
proxy_cache_path /var/cache/nginx/fhirsmith-html levels=1:2 keys_zone=fhirsmith_html:20m
                 max_size=512m inactive=10m use_temp_path=off;

# in the server block, on the proxied location:
location / {
    # Global (non-IP) HTML guardrails; empty key means FHIR API requests are untouched
    limit_conn html_conn 20;
    limit_req  zone=html_req burst=40 nodelay;

    # Optional short-TTL cache for anonymous HTML GETs (respects Cache-Control: no-store
    # on challenge pages and dashboard/status endpoints)
    proxy_cache          fhirsmith_html;
    proxy_cache_key      "$scheme$host$request_uri|$http_accept_language";
    proxy_cache_valid    200 5m;
    proxy_cache_bypass   $html_cache_bypass;
    proxy_no_cache       $html_cache_bypass;
    proxy_cache_methods  GET HEAD;

    include fhirsmith-proxy.conf;
    proxy_pass http://fhirsmith;
}
```

* **Only cache anonymous HTML.** Always include `$http_accept_language` in `proxy_cache_key` if
  serving multi-language terminology displays, and bypass the cache whenever `Authorization` or the
  session cookie is present. If you only want to cache HTML responses (and never API responses),
  invert the bypass map so requests without `text/html` in `Accept` set `$html_cache_bypass` to `1`.
* **External proof-of-work proxy (optional).** Operators who prefer enforcing proof-of-work in front
  of Node (for example, to absorb high-volume crawler traffic before it reaches Express) can place
  a reverse-proxy challenge gateway such as [Anubis](https://github.com/TecharoHQ/anubis) in front
  of HTML routes while routing `Accept: application/fhir+json`, `application/fhir+xml`, and `POST`
  API traffic directly to FHIRsmith.

## Routing to multiple servers

The instructions here are for using multiple independent FHIRsmith instances. Alternatively, 
you can use a single instance with multiple servers in a [cluster](cluster.md). If you're doing that, 
you can skip this section, and just set up the cluster as a single server from the point of view of nginx.

Note: Only the terminology module should run in the pool. Modules that keep their own state
(`publisher`, `packages`, `shl`) belong on a single instance, with their own
location or server name routed to it.

Logins (`/auth`) are the server's: each instance has its users in `auth.database`. Instances on
one host name should share them - the same `auth.database` file (they are on one machine) and
the same `auth.sessionSecret` - so that a login on one is a login on all, and `/auth` can be
routed to any of them.

Most terminology operations keep no state between requests, so a pool of identical
FHIRsmith instances could share traffic in any order. The exception is the **terminology
cache** (`$cache-control`). A client starts a cache on one server, loads resources into it,
and then refers to it by id in the `X-Cache-Id` header on later requests. The cache exists
only in the memory of the instance that created it. If another instance receives the
request, it answers `cache-id-unknown` (HTTP 404).

That rules out DNS round-robin. Clients re-resolve the name and reconnect during a session,
so a long build drifts from one server to another. You need a single front door that routes
each cached request back to the instance that owns the cache.

### Instance codes

Give each instance a short code in its config.json:

```json
"modules": {
  "tx": {
    "instanceCode": "tx1",
    ...
  }
}
```

The server prefixes every cache-id it issues with its code and a dot, e.g.
`tx1.mhp4x2k9.4f0c2d1e-…` (`<code>.<start>.<uuid>`, below). Codes must be unique within the pool, and 1-16 letters and digits.
A client never has to understand the prefix: to the client, the cache-id stays an opaque
string.

nginx can then route without holding any state:

* A request **without** `X-Cache-Id` can go to any instance. That includes
  `$cache-control?mode=start`: whichever instance answers issues an id carrying its own
  code.
* A request **with** `X-Cache-Id` goes to the instance named by the prefix.

```nginx
# Keep this list explicit. Don't pass a captured prefix straight into proxy_pass:
# a client could send any prefix, and nginx would try to resolve it as a host name.
map $http_x_cache_id $tx_backend {
    default     tx_pool;
    ~^tx1\.     tx_tx1;
    ~^tx2\.     tx_tx2;
}

upstream tx_pool {
    least_conn;                  # request cost varies widely; balance by load, not turns
    server 10.0.0.11:3000;
    server 10.0.0.12:3000;
    keepalive 32;
}

# One upstream per instance. The backup is not there to serve the cache (it can't).
# It is there so that when the owner is down, the client gets FHIRsmith's coded
# cache-id-unknown error instead of an nginx 502, and can start a new cache.
upstream tx_tx1 {
    server 10.0.0.11:3000;
    server 10.0.0.12:3000 backup;
    keepalive 16;
}
upstream tx_tx2 {
    server 10.0.0.12:3000;
    server 10.0.0.11:3000 backup;
    keepalive 16;
}

server {
    ...
    location / {
        include fhirsmith-proxy.conf;
        proxy_pass http://$tx_backend;
    }
}
```

Notes:

* When `proxy_pass` contains a variable, nginx first looks the value up among the
  `upstream` names defined in the config. That is why the map returns upstream names and
  not addresses.
* An id with an unknown prefix falls through to the pool. The server that receives it
  answers `cache-id-unknown`, and its message names the instance that issued the id, so
  a routing mistake is recognisable as one. The same happens when a request falls through
  to a `backup` server because its owner is down.
* Routing only works on the **header**. The older `cache-id` request parameter sits in the
  request body, where nginx can't see it. Current clients (fhir-core) send the header.
* A restarted instance loses its caches. Clients recover by starting a new one, just as
  they do after a cache expires. A cache-id is `<code>.<start>.<uuid>`, where `<start>` is
  when the instance started, so the restarted instance reports an id it issued before the
  restart as "lost to a server restart", and one it never issued as never issued.

### What must be the same on every instance

Clients can land on any instance, so every instance needs the same `library.yml`, the same
terminology data (the same SNOMED CT, LOINC and other editions) and the same tx
configuration. Otherwise answers depend on which instance served the request. The following
are kept per instance, which is fine:

* expansion caches (each instance warms its own)
* usage statistics (each instance reports its own share)

## Managing closure

`$closure` stores state on the server between client sessions. (It is defined on ConceptMap,
but it is a system-level operation: the URL is `[base]/$closure`.) A client creates
a named closure table, adds concepts to it over days or months, and asks for the changes
since the version it last saw. The table lives in the database of the instance that holds
it.

### Closure on multiple servers 

**Route every `$closure` request to one designated instance.**

```nginx
upstream tx_closure {
    server 10.0.0.11:3000;
    keepalive 8;
}

server {
    ...
    # A regex location takes precedence over the plain "location /" prefix.
    # nginx matches locations against the decoded URI, so %24closure is caught as well.
    location ~ /\$closure$ {
        include fhirsmith-proxy.conf;
        proxy_set_header X-Cache-Id "";     # see below
        proxy_pass http://tx_closure;
    }

    location / {
        include fhirsmith-proxy.conf;
        proxy_pass http://$tx_backend;
    }
}
```

`$closure` traffic is light, so a single instance is not a bottleneck.

#### Why this doesn't conflict with cache routing

It might look as if a `$closure` request could carry an `X-Cache-Id` that belongs to a
different instance. That doesn't cause a problem, because closure can't depend on the
cache.

A closure table has to mean the same thing on every call, across sessions that may be
months apart. Its content can therefore come only from the terminology the server itself
holds. It can never depend on resources a client supplied in a cache: those disappear when
the cache ends, and the table would silently change meaning. So `$closure` ignores
`X-Cache-Id`. Clearing the header in nginx, as above, is a second safeguard: an empty
`proxy_set_header` value stops nginx sending the header at all.

### Operating the closure instance

* **Back up** its database. It is the only state in the pool that clients can't rebuild
  from their side.
* **Don't configure a `backup` server** for `tx_closure`. A backup instance would see none
  of the existing tables, and would start new, diverging ones for any name it was asked
  about. An outage is better than that: clients see a failure and retry later.
* **Moving the designated instance** means moving its closure database with it, then
  changing the upstream.

### A master and tx workers on one machine

When the server is running as a [cluster](cluster.md), the nginx configuration says nothing 
about closure, nor about the cluster generally.

