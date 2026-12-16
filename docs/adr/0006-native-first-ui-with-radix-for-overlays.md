# 0006. Native elements first, Radix UI only for overlays

**Status:** Accepted

## Context

Hand-written accessible widgets are easy to get subtly wrong. Component libraries solve that but add
dependencies and style opinions.

## Decision

Use native HTML wherever it already provides the semantics (`button`, `input`, `select`, `textarea`,
checkbox, radio group, `table`). Use Radix UI primitives, unstyled and wrapped in the design tokens,
only for Dialog, Tabs and Dropdown Menu, where focus trapping, focus return, roving tabindex and
typeahead are hard to hand-roll. No styling library or variant library is used.

## Consequences

- Dialogs, tabs and menus pass keyboard, focus and ARIA tests in three browsers.
- Radix moves focus between menu items in a `setTimeout`, one macrotask after the key press. Scripted
  input that presses the next key immediately acts on the previous item. This was once mistaken for a
  defect; tests wait for the focused item between keys.
- Radix dialogs without a trigger do not restore focus, so the workspace restores it explicitly.
