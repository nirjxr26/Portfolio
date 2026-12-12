Bastion is a self-hosted identity and access management platform. It handles authentication,
policy-driven authorization, MFA, session control and audit logging, and it runs an ML service
that scores every login attempt in real time. I built it because I wanted to understand how an
IAM system works from the inside: how a token is issued, how a policy decision is made, what a
session really is, and where an audit record comes from. Paying Auth0 or Okta would have solved
the account problem and taught me nothing.

## How it fits together

Bastion is a monorepo with three runtimes. `apps/api` is an Express service on
Node.js, `apps/dashboard` is a React 19 admin UI built with Vite and Tailwind, and
`apps/security-engine` is a FastAPI service in Python that does the risk scoring.
Shared code sits in `packages/`, and the Kubernetes and GitOps declarations in
`platform/`. It runs on Kubernetes with Kustomize overlays and Helm, provisioned
with Terraform on AWS, and PostgreSQL 17 with Prisma is the data layer.

## Sign-in and sessions

Credentials are email and password, plus Google and GitHub OAuth. A successful login gets a
JWT access token and a refresh token, both in secure cookies, and TOTP MFA is available with
backup codes. Every active session is listed and can be revoked individually or in bulk, and
revoking one does not log out the other devices. Sensitive operations (password change,
account deletion, privileged token actions) require step-up reauthentication first.

## Permissions

Permissions are modeled with RBAC across users, roles, groups and policies. The evaluator
collects every policy that applies to a request, whether attached directly, inherited through
a group or reached from another source, and an explicit DENY always wins over an ALLOW. That
precedence is the core rule, and it is why the policy simulator exists: a change can be tested
against real scenarios before it ships. An effective-permissions view shows the flattened
result for one user, so an access review does not mean reading four layers of configuration by
hand. Around this sit organization-level admin controls, scoped API keys and rate limiting.

## Audit logs

Audit logging is treated as a control, not a log file. Entries are filterable, exportable and
streamable, and security events raise alerts. If a permission changes or a session is revoked,
the record of it is part of the feature, not an afterthought.

## Login risk scoring

Every login is scored on the audit event's action, category, result and duration. FastAPI runs
the payload through a scikit-learn pipeline (impute, scale, encode) into an Isolation Forest,
and a score above 0.7 triggers step-up authentication. I kept preprocessing and the model in
one Pipeline object on purpose, so training and serving always use the same steps and that
kind of skew is not something I have to chase.

Retraining is a Kubernetes CronJob that runs at midnight. It reads up to 10k recent audit rows
from Postgres, retrains the forest, records the run and model version in MLflow, and hot-swaps
the joblib file in memory, with no pod restart. If scoring is unavailable, authentication
still proceeds with a neutral score.

## Shipping a change

**CI trigger:** a push or pull request that touches `apps/api`,
`apps/dashboard` or `apps/security-engine`.

**Checks:** ESLint and Jest for the backend, a Vite production build for the
dashboard, and all three Dockerfiles built on the runner, so an image that cannot build
fails before merge.

**On merge to main:** hardened images (non-root UID, read-only root filesystem)
are pushed to ECR, tagged with the commit SHA.

**Smoke tests:** check the rollout and curl the frontend from inside the
cluster, so Running is not mistaken for working.

**The boundary that matters:** CI never runs `kubectl apply`. Every
deployment is a git commit tied to an immutable image tag, ArgoCD is the only thing that
touches the cluster, and a rollback is a revert.

## Security and monitoring

Containers run as UID 10001 with all capabilities dropped and privilege escalation disallowed,
and application code is read-only. Falco watches syscalls and forwards alerts to Datadog,
CrowdSec blocks brute-force sources, and SealedSecrets keeps credentials encrypted in git.
Pull requests go through SonarCloud, CodeQL and Trivy. Datadog APM traces a request from React
through Express into FastAPI, and a local Prometheus, Loki and Grafana stack covers auth
rates, latency, error rates and model health.

## What it doesn't do

The risk model is small and has not been validated on held-out data, so its score is a signal
that triggers step-up authentication, not a verdict on a user. When scoring is down, logins
continue with a neutral score, which means the model is a layer on top of the auth rules and
not a gate in front of them.

## Where to find it

The code is on
[GitHub](https://github.com/nirjxr26/Bastion)
.

---

Trace is a local-first forensic tool for data imaging and retrieval, and it is also my master's
project. It opens a case, logs every action and chains each record to the one before it, so the
record of who handled the evidence does not depend on someone writing it by hand. It runs on
Windows and Linux, works offline, and is under active development: the storage layout, CLI and
database schema may still change between releases.

## Why it exists

Evidence is only as useful as the record of who handled it, when, where and why. In our
research we did not find a tool that keeps that record in one place with a tamper-evident
audit trail, and that is the gap we want to fill. Trace is air-gap-ready: all state and
evidence stay on your machine or in a database you choose, with no telemetry.

## What it does

**Cases.** Each case gets a number like `2026-CR-0001` that never
changes, and moves through three states: open, under review and closed. A closed case stays
closed. An active case cannot be deleted: you archive it first, type the case number to
confirm, and a record of the deletion remains.

**Devices.** Trace finds disks through adapters for Linux, Windows and plain
evidence files, and captures each device's identity: serial, model, capacity and firmware. A
drive without a serial gets an identity derived from its observed characteristics, so a
swapped disk cannot inherit the old one's history. Before anything touches a device, Trace
checks whether it is write-protected. The answer is read-only, writable or unknown, and
unknown is never treated as safe. Real hardware needs an explicit opt-in, and Trace refuses to
image the boot disk or a writable source.

**Imaging.** Trace copies a device into a raw image and hashes it with SHA-256,
as a whole and in 4 MiB pieces, then reads the image back byte for byte to verify it. Bad
regions are zero-filled and listed in a manifest, so you can see what could not be read. An
interrupted copy resumes from its last checkpoint, and a finished image can be sealed with a
passphrase (AES-256-GCM).

**Audit trail.** Every change writes an entry in the same database transaction,
so nothing happens without a record. Entries are signed with Ed25519 and chained, so editing
an old one breaks the chain, and the database blocks updates and deletes on the ledger.
`audit verify` checks the chain and reports broken links, tampered rows, gaps and
key problems, and `audit export` refuses to run if the check fails. Keys can be
rotated, and retired keys still verify old entries. This is tamper-evident, not tamper-proof:
it shows that something changed, not that nothing could.

## How you use it

There is an interactive shell (`trace`), a scriptable CLI built with Typer, a
full-screen console (`trace tui`) with tabs for cases, devices, imaging and audit,
and a local MCP server (`trace mcp serve`). The MCP server lets AI assistants such
as Claude Code or Cursor work with the same cases and audit trail through 28 tools. Hardware
inspection, write-protection checks and imaging stay in the CLI and console only, and the
destructive MCP tools need an admin operator and an echo confirmation, which is a check, not a
human approval.

## Updates and releases

Updates are signed and verified before they install, staged with a health check, and rolled
back if something fails. The database is backed up before any migration. Releases are
reproducible and published with checksums and an SBOM.

## How it is built

Python 3.12+ with Typer, Textual, SQLAlchemy and SQLite or PostgreSQL. The interface only
talks to services, which apply the rules, which talk to the database, so the rules live in
code and not in the interface. Tests run in CI on Ubuntu and Windows, with PostgreSQL 16
integration tests.

## Where to find it

The code is on
[GitHub](https://github.com/nirjxr26/Trace)
, and releases are published there.

---

HookDrop is a mock webhook receiver in Go, built to understand CI/CD pipelines, GitOps and AWS
ECR, and to get a small slice of DevSecOps. Post an event to a named bucket and it catches the
request, stores it and streams it live, with an SSE latency under 35 ms. The app is small on
purpose. The real work is the pipeline around it: Cosign signing, Kyverno admission, ArgoCD
GitOps and OpenTelemetry traces into Tempo.

## What it does

`POST /h/` stores an event with its full headers, body and source IP.
`GET /h/` lists the latest 50 for that bucket, and `GET /h/ /stream` is
a live SSE feed, with periodic keepalives so proxies do not close an idle connection. Every
request carries a trace ID: HookDrop reuses `X-Trace-Id` when it is sent and
generates one otherwise, and when `OTEL_EXPORTER_OTLP_ENDPOINT` is set it emits
OpenTelemetry spans per request. `/healthz` and `/readyz` cover liveness
and readiness.

## The pipeline

A push or pull request to main runs CI: build, `go test -race`,
`golangci-lint`, then Trivy scans the image and the Helm chart. On merge, CI pushes
the image to ECR tagged with the commit SHA and Cosign signs it keylessly through Sigstore.
ArgoCD watches the deploy branch and syncs the `hookdrop` namespace, and Kyverno
verifies the signature at the cluster boundary, so an unsigned image is rejected before it
runs.

## How it is built

Go with `net/http` and Zerolog, OpenTelemetry with the OTLP gRPC exporter, and a
distroless runtime image built from an Alpine builder. The Helm chart has resource limits, an
HPA, a ServiceMonitor and a PrometheusRule. The service account token is not auto-mounted, and
the NetworkPolicy allows only the app and ArgoCD namespaces, with OTLP egress.

## What it doesn't do

Events live in memory, so a pod restart clears them. Committing the new image tag back into
the Helm values is not automated yet, so tag promotion is still manual.

## Where to find it

The code is on
[GitHub](https://github.com/nirjxr26/HookDrop)
.

---

Kost finds over-provisioned Kubernetes workloads and gives you the command to fix them. I made
it to get hands-on with Go and revise DevSecOps. It runs inside the cluster as a single pod,
polls the Metrics API every 15 minutes and reports what is wasting money, with no database and
without sending usage data to a third party.

## What it finds

It compares actual CPU and memory usage with each container's `resources.requests`,
and flags a workload when the request is 1.5 times actual usage and the estimated waste is
above $5 a month. It resolves the owner chain from Pod to ReplicaSet to Deployment, so the fix
targets the real resource, and it suggests actual usage times 1.3, with a floor of 0.1 core
and 0.1 GB. Every finding comes with the exact `kubectl set resources` command,
because a finding without a fix is not much use. Pricing is approximate: it is a signal, not a
source of truth.

## How it reports

JSON reports go to stdout every cycle. Prometheus metrics are on `/metrics`, a
small built-in dashboard is on `/dashboard`, and the last 200 reports are kept in
memory for `/api/reports`. Slack alerts are optional through an incoming webhook.
The idea is push over pull: the alert comes to you, and you do not have to go looking for it.

## How it is built

Go 1.22+ with client-go and the Metrics API through a dynamic client. The dashboard is
embedded HTML, CSS and vanilla JavaScript through `go:embed`, the Prometheus
metrics are written by hand in the text format, and the image is a multi-stage Docker build of
about 25 MB. It runs as a single replica as non-root (UID 65534), with probes and graceful
shutdown. The RBAC is read-only on purpose: no write access, no delete, no pod exec and no
secret reads.

## What it doesn't do

It only reads. It never changes your cluster, so applying a fix is up to you. Reports are kept
in memory, so a restart clears them, and the pricing is an estimate.

## Where to find it

The code is on
[GitHub](https://github.com/nirjxr26/Kost)
.

---

Parapet is a Rust static site auditor. It reads the built output directory, resolves every
reference in memory and fails the build if anything does not line up: broken links, dead
anchors, stale sitemap URLs and CSP hash drift. I wrote it because these breakages are silent
and I kept hitting them, and I run it on every build of this site. It needs no browser, server
or network, so the same files give the same verdict every time, and a failure names the exact
file and reference.

## What it checks

**Links and anchors,** in two passes: every `id` and ``is
indexed first, then every `#fragment` is resolved against its target page. It
covers``, `, ` and ``, handles direct
files, directory indexes and `.html` fallbacks, and applies the rewrite and
redirect rules from `vercel.json` and `_redirects` before it checks a
target.

**CSP hashes.** It extracts executable inline scripts, ignores non-executable
types such as `application/ld+json` and `importmap`, computes the
SHA-256 digest in CSP format, and confirms each hash is declared in
`public/_headers`, `vercel.json` or `netlify.toml`.

**Sitemap and llms.txt.** Every `` in `sitemap.xml` and
every URL in `llms.txt` has to resolve to a real generated route, and the canonical
domain is detected from the sitemap itself.

## Performance

On a static site with 17 prerendered pages and 272 links and assets, it takes about 110 ms and
under 12 MB of memory. Playwright or Cypress take 30 to 60 seconds and 400 to 800 MB for the
same job, and a Node regex script about 1.8 seconds. Most of the browser's time is Chromium
starting up, which is the point: the browser was doing work this problem never needed. Results
vary with site size and hardware.

## What it doesn't do

It only sees static output, so ids or links created by JavaScript at runtime are invisible to
it. External URLs are not requested. HTML is scanned with pattern matching and not a full
parser, so unusual markup can slip past. It is not a replacement for a browser test: it cannot
tell whether a button works or a layout breaks on a small screen. It was built for my own
workflow, so expect to adapt it to your site's setup.

## Where to find it

The code is on
[GitHub](https://github.com/nirjxr26/parapet)
, and it is published on
[crates.io](https://crates.io/crates/parapet)
.
