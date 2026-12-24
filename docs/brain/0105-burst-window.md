# 0105. Bursts at the edge of the scenario chart

- Status: Implemented
- Date: 2026-12-24

The canvas Dock (0082) uses the bee list's start times to decide which members
belong in a window. Include the left edge, exclude the right edge, and keep the
live end open. A burst can straddle a boundary because its starts have jitter.

Reserve space for visible columns before drawing them. This keeps edge bursts
inside the plot without shifting the time grid in the middle. Round the number
of columns that fit and balance the bees across them so a small resize can
combine two neighbours without pairing the entire burst.
