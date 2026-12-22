# 0102. Shared side panel borders

- Status: Implemented
- Date: 2026-12-18

## What
Desktop side panels use `Shared/SidebarResizer` and `sidebar-resize.js`. Drag the border to resize, drag past the minimum to collapse, or use the chevron. Arrow keys resize, Enter toggles and double-click resets the width.

## Why
A wide hit area makes a thin border easy to grab. The chevron appears on hover or keyboard focus and stays visible when collapsed or on touch screens. This keeps the charts and lists clear of extra controls.

## Consequences
The browser remembers widths in `beesharp.sidebars`. Panels can grow to the available space, leaving 20 px for access to the adjacent border. Collapse keeps the panel mounted so its selection survives. Navigation, saved traces and the 3D inspector share state with their existing toggles. Stacked layouts and phone sheets retain their own controls.
