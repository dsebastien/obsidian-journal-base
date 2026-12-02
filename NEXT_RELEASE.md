This release keeps your selected day in the Periodic Review view, and removes a code feature that older iOS versions do not support.

### Fixed

- The Periodic Review view now keeps the selected day when it rebuilds itself. That happens when you show or hide a column in the view options, or when you turn a period type on or off in the plugin settings. Before, the Daily column came back with no day selected and an empty note area, so you had to click the day again.

### Mobile

- The date format code no longer uses a regular expression feature (lookbehind) that iOS versions before 16.4 do not support. Date formats work exactly as before.

### Maintenance

- The libraries inside the plugin (date handling, settings validation) are updated, and the code passes the newest official Obsidian plugin lint rules.

No setting changed, and there is nothing to do after the update.
