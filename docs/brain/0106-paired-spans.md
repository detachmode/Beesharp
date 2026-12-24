# 0106. Paired spans in the trace waterfall

- Status: Implemented
- Date: 2026-12-24

When an inspector percentile opens a saved example (0099), show the original
span above the example for each operation. The waterfall and duration table
share the same parent and visit matching. A missing counterpart has an empty
track and a dash. Each populated track links to its own bee and branch.

Both branch roots start at zero on one millisecond scale. Preserve child start
offsets relative to their own root, including negative offsets from clock skew.
This separates changes in work inside the branch from time spent reaching it.
Keep the selected rank visible even when two percentiles use the same example.
