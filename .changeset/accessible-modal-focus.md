---
'frey-ui': patch
---

Keep background controls inert while a DropdownMenu or Popover is open. Restore
each layer before returning focus, preserve live announcements, and give Safari
focus guards directional names. Customize the names with `firstControlLabel`
and `lastControlLabel` on Content.
