# 0103. Collect sampled bees in the local Aspire example

- Status: Implemented
- Date: 2026-12-18

## What
The tracing example enables `TraceFetchOptions.FetchAll` for its local Jaeger query URL. Beesharp collects sampled bees in completion order up to the run cap. Other stores keep the selective policy in 0065. The Traces page follows the latest run while it is active and during the final fetch window.

## Why
A developer inspecting an arbitrary bee in the example expects its trace to be available. The shared-store policy can omit that bee. The previous page could also hold an empty index after a batch arrived.

## Consequences
The example waits six seconds for the exporters and polls each second. It limits queries to 20 per second and retains the default 500-trace cap. A batch interrupted by run completion saves its completed results before the final pass. The browser checks the latest count every two seconds and loads the index when the count changes, preserving the selected span.
