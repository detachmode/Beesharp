# 0109. Shared interface icons

- Status: Accepted
- Date: 2026-12-24

## What
Use `Shared/AppIcon.razor` for controls and run states. Define each shape once in
`Shared/AppIcons.razor` on a 24-unit grid with a default stroke of 1.85 units.
Navigation colors identify destinations. Utility controls can inherit their button
foreground to keep contrast across the button roles in 0087.

## Why
The same action had different drawings in menus, cards and toolbars. Runs and
Scenarios also shared a chart. Runs now uses a play triangle inside a history
arrow. Scenarios keeps the chart. The green check, red cross, amber clock and
blue pulse distinguish outcomes and activity by shape as well as color.

## Consequences
The static pulse replaces the loop animation. Controls own their accessible
names and hit areas. The interactive 3D orientation cube retains its individual
click targets. Native select chevrons and the boot error dismiss button work
without a mounted sprite. The BeeSharp logo is independent.
