# 0108. Matching recorded calls and downstream spans

- Status: Implemented
- Date: 2026-12-24

The same endpoint can appear in several scenario entries and steps. For trace
comparisons, use the entry, step, visit, endpoint, host, method and occurrence
within the visit. Use the actual parent span IDs within each trace to identify
the enclosing call, even when its own span was omitted by the exporter. Match
the path of operations below that call. Include service, kind, normalized HTTP
route, destination and database query where present. Align repeated siblings
in start order. Missing context can leave a span without a comparable example.

This narrows the percentile population in 0099. The Calls page and its slow
classification keep their existing rules. The hotspot report in 0065 still
sums repeated queries under equivalent parents within one call. Its baseline
now uses only matching typical calls. Missing spans supply no duration, so a
missing baseline has no factor. The CLI reports the context and sample count.

In the paired waterfall (0107), selecting a bar opens the inspector below the
comparison. Keep the original trace ID alongside the saved branch for the IDs
and copy action. Selecting, switching or closing details leaves the comparison
URL and percentile unchanged.
