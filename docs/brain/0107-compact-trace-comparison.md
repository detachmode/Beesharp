# 0107. One view for comparing spans

- Status: Implemented
- Date: 2026-12-24

The paired waterfall (0106) already shows both durations. During comparison,
move the percentile picker into the toolbar and replace the duplicate table
and pinned inspector with a signed change per pair (example minus original).
The original is the solid upper bar and the saved example is striped below it.
The toolbar shows the percentile target, which may differ from the saved duration.

Open either bar for its complete span details. The example root needs an explicit
inspector action because its branch URL is already the current address. Original
returns to the starting selection. Ordinary span inspection still shows self
time, attributes, IDs and the distribution used to select the example.
