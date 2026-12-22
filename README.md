<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/beesharp-logo-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/beesharp-logo-light.png" />
    <img alt="Beesharp" src="docs/assets/beesharp-logo-dark.png" width="340" />
  </picture>
</p>

<p align="center">
  <strong>C#-native load testing with a live drill-down web UI, DuckDB storage, OpenTelemetry tracing, and a CI/agent CLI.</strong>
</p>

<p align="center">
  <a href="https://github.com/detachmode/Beesharp/actions/workflows/ci.yml"><img src="https://github.com/detachmode/Beesharp/actions/workflows/ci.yml/badge.svg" alt="CI/CD" /></a>
  <a href="https://github.com/detachmode/Beesharp/releases/latest"><img src="https://img.shields.io/github/v/release/detachmode/Beesharp?display_name=tag&sort=semver" alt="Latest Release" /></a>
  <a href="https://www.nuget.org/packages/Beesharp.Cli"><img src="https://img.shields.io/nuget/v/Beesharp.Cli?label=NuGet%20CLI" alt="NuGet Beesharp.Cli" /></a>
  <a href="https://www.nuget.org/packages/Beesharp.Host"><img src="https://img.shields.io/nuget/v/Beesharp.Host?label=NuGet%20Host" alt="NuGet Beesharp.Host" /></a>
  <a href="https://www.nuget.org/packages/Beesharp.Core"><img src="https://img.shields.io/nuget/v/Beesharp.Core?label=NuGet%20Core" alt="NuGet Beesharp.Core" /></a>
  <a href="https://github.com/users/detachmode/packages/container/package/beesharp"><img src="https://img.shields.io/badge/ghcr.io-beesharp-2496ED?logo=docker&logoColor=white" alt="GHCR Image" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/detachmode/Beesharp" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/.NET-11.0-512BD4?logo=dotnet&logoColor=white" alt=".NET 11" />
</p>

<p align="center">
  <img src="docs/assets/screenshots/overview.png" alt="Beesharp Run Overview — live scenario cards, step failure counts, and preflight/shutdown status" width="100%" />
</p>

---

## Why Beesharp?

- **Real C# scenarios, zero boilerplate UI:** Write scenarios as Roslyn `.cs` scripts in the browser or compiled C# classes in your own `Beesharp.Host` project. Parameter forms are generated directly from your C# record/class.
- **Step machines with C# 15 unions:** Model realistic multi-step user journeys (`Log in → Search → Add to cart → Pay`) and see immediately which step failed or slowed down.
- **Every metric drills down:** Click any scenario card, burst bar, step counter, or slow endpoint to inspect the exact bee (actor), its HTTP calls, structured `ILogger` output, and stack trace.
- **DuckDB storage & portable bundles:** Store runs locally in DuckDB with optional 4-tier retention (`Storage__MaxSizeMb`) and export self-contained `.zip` / Parquet bundles for offline analysis or CI artifacts.
- **Distributed tracing built in:** One bee equals one trace (`actor → step → HTTP call`). Beesharp propagates `traceparent`, exports via OTLP, and fetches downstream spans from Jaeger for hotspot analysis.
- **CLI for CI & coding agents:** Run presets headlessly with `beesharp run`, inspect run bundles offline with `beesharp runs`, or attach any AI coding harness to a live browser session via `beesharp agent`.

## Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="docs/assets/screenshots/scenario-detail.png" alt="Scenario detail view with burst bar chart and bee inspector" />
      <br />
      <strong>Scenario Detail &amp; Bee Inspector</strong> — Zoom into burst timelines, filter failed/slow bees, and inspect step-by-step timings, calls, and logs side by side.
    </td>
    <td width="50%">
      <img src="docs/assets/screenshots/calls-analysis.png" alt="Calls analysis view with p50 and p95 latency bars by endpoint" />
      <br />
      <strong>Endpoint Calls Analysis</strong> — Automatic HTTP call tracking with p50 vs. p95 latency bars, configurable slowness targets, and per-endpoint failure drill-down.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/assets/screenshots/editor.png" alt="In-browser C# script editor with generated parameter form and Try runner" />
      <br />
      <strong>C# Script Editor &amp; Live Try</strong> — Edit Roslyn C# scripts in the browser with auto-generated parameter sliders and single-bee test execution.
    </td>
    <td width="50%">
      <img src="docs/assets/screenshots/views-3d.png" alt="3D Performance Terrain view across scenarios and run time" />
      <br />
      <strong>3D Performance Views</strong> — Explore scenario latency terrain, bottlenecks, regressions, and run history across time in an interactive 3D canvas.
    </td>
  </tr>
</table>

## Documentation

- **[API & Scripting Guide](docs/api-guide.md)** — define scenarios & C# 15 union step machines, name/tag HTTP calls, configure load plans & presets, embed `Beesharp.Host`, and use the REST API.
- **[OpenTelemetry Tracing & Jaeger Setup](docs/tracing.md)** — distributed tracing (one bee = one trace), `traceparent` propagation, and OTLP export to Jaeger or an OpenTelemetry Collector.
- **[CLI Reference](docs/cli.md)** — headless CI runs (`beesharp run`), offline/remote run inspection (`beesharp runs`), and connecting coding harnesses (`beesharp agent`).
- **[Domain Language](docs/context.md)** — shared vocabulary (bees/actors, scenarios, steps, calls, bursts).
- **[Release Notes](CHANGELOG.md)** — what changed in each release.

## Quick Start — Docker Compose

Multi-arch images (`linux/amd64` and `linux/arm64`) are published to the GitHub Container Registry on every verified build and release tag.

Create a `compose.yaml`:

```yaml
services:
  beesharp:
    image: ghcr.io/detachmode/beesharp:latest
    restart: unless-stopped
    ports:
      - "5281:8080"            # UI and API: http://localhost:5281
    volumes:
      - beesharp-data:/app/data                   # stored runs (DuckDB)
      - beesharp-presets:/app/presets             # saved presets
      - beesharp-environments:/app/environments   # environments
      - beesharp-scripts:/app/scripts             # scenario, preflight and shutdown scripts
      # Optional: mount a script from examples/ (read-only).
      - ./examples/http-health-check.cs:/app/scripts/http-health-check.cs:ro
    environment:
      # Optional: cap DuckDB disk usage with tiered retention & startup compaction (unlimited when unset).
      # Storage__MaxSizeMb: 512
      # Optional: send actor, step, and call spans to an OpenTelemetry collector.
      # Tracing__NetworkEvents: "false"
      # Tracing__OtlpEndpoint: http://otel-collector:4318   # http/protobuf; for gRPC use :4317 and Tracing__Protocol: grpc
      # OTEL_TRACES_SAMPLER_ARG: "0.1"                      # 10% trace sampling (also works without OTLP export)
      # Optional: keep runs in memory only (nothing written to /app/data).
      # Storage__Provider: Memory

volumes:
  beesharp-data:
  beesharp-presets:
  beesharp-environments:
  beesharp-scripts:
```

Start the stack and open `http://localhost:5281`:

```sh
docker compose up -d
docker compose logs -f beesharp
```

### Container notes

- **Port & TLS:** the container listens on plain HTTP on port `8080`. Terminate TLS in a reverse proxy (Caddy, Traefik, nginx, cloudflared); Beesharp honours `X-Forwarded-For` and `X-Forwarded-Proto`.
- **Volumes:** named volumes start with the shipped example scripts, presets, and environment, and preserve your changes across updates. Mounting a host folder over `/app/scripts` replaces the shipped scripts (including `preflight/` and `shutdown/`).
- **Custom scripts:** mount single `.cs` files into `/app/scripts/` as shown above, or edit/upload them directly in the UI.
- **Configuration:** every key in `src/Beesharp/appsettings.json` can be overridden via environment variables using `__` between sections (e.g. `Storage__DuckDbPath=data/runs.duckdb`).
- **Updates:** `docker compose pull && docker compose up -d`, or pin a release tag such as `:0.3.14`.

## Command-Line Tool (`beesharp`)

Install `Beesharp.Cli` as a global .NET tool (requires .NET 11):

```bash
dotnet tool install --global Beesharp.Cli
```

Update an existing installation:

```bash
dotnet tool update --global Beesharp.Cli
```

Common workflows:

```bash
# Run a preset headlessly (e.g. in CI) and export a portable bundle
beesharp run --preset "Black Friday" --env Staging --root ./load-tests --export run.zip

# Inspect an exported run bundle offline or query a live server
beesharp runs summary run.zip
beesharp runs list --url http://localhost:5281

# Connect any AI coding harness (Antigravity, VS Code, Codex, Cursor, ...) to your live browser session
beesharp agent connect http://localhost:5281 --label Antigravity
beesharp agent wait
```

See [docs/cli.md](docs/cli.md) for all commands, options, and exit codes.

## Storage & DB Size Limit

By default DuckDB storage (`data/beesharp.duckdb`) is **unlimited**. On long-running servers, Docker, or Kubernetes deployments, set a size cap in megabytes via `appsettings.json` or an environment variable:

```json
{
  "Storage": {
    "Provider": "DuckDb",
    "DuckDbPath": "data/beesharp.duckdb",
    "MaxSizeMb": 512
  }
}
```

```bash
Storage__MaxSizeMb=512
```

When usage exceeds the limit, Beesharp targets **80%** using a **4-tier retention policy** on the oldest non-active runs first (preserving failures and summaries longest):

1. **Tier 1 (`OkLogs`):** removes logs of successful (`ok`) bees while keeping failed, slow, host, preflight, and shutdown logs.
2. **Tier 2 (`HeadersAndTraces`):** drops captured HTTP headers (`calls.headers_json`) and fetched distributed trace spans.
3. **Tier 3 (`SummaryOnly`):** snapshots per-endpoint p50/p95/error aggregates into `run_call_summaries`, then drops raw `calls` and excess logs (keeping capped failed-bee logs, charts, `/calls` overview, and source snapshots).
4. **Tier 4:** deletes the oldest runs completely and cleans up unreferenced source blobs.

If a **single active run** exceeds `MaxSizeMb` with no older runs left, Beesharp never aborts the run — it engages **progressive live shedding** (`> 100%` skips `ok` bee logs, `> 115%` also skips headers/traces/slow bee logs, `> 135%` keeps only bee summary rows). On **startup**, if the `.duckdb` file exceeds `MaxSizeMb` with reclaimable space, Beesharp compacts it in place before serving traffic.

## Examples

`examples/` includes standalone .NET 11 file-based scenario scripts (`#:package Beesharp.Core`) and a full Aspire-style embedded host:

- [`examples/catalog-browse.cs`](examples/catalog-browse.cs) — simulated shopping session with grouped settings, duration presets, and in-flight limits (no external API required).
- [`examples/http-health-check.cs`](examples/http-health-check.cs) — fetches a URL per bee and fails on error statuses or slow responses.
- [`examples/checkout-steps.cs`](examples/checkout-steps.cs) — C# 15 `union` step-machine scenario (`Log in → Search → Open product → Add to cart → Pay`) with dynamic repeats, retries, and simulated calls.
- [`examples/host-app/HostExample.csproj`](examples/host-app/HostExample.csproj) — embedded `Beesharp.Host` project with Blazor UI, plain .NET DI, a compiled `Scenario<TParams, TStep>`, and a strongly typed default preset (`dotnet run --project examples/host-app`).
- [`examples/tracing/`](examples/tracing/) — Docker Compose distributed-tracing stack (Beesharp + OpenTelemetry Collector + Jaeger v2 / optional Elastic + instrumented `shop-api` and `payment-api`). See [`docs/tracing.md`](docs/tracing.md).

## License

[MIT](LICENSE)
