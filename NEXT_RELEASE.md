This release makes the Periodic Review view open faster, mostly when some of its columns are folded.

### Faster

- A folded column no longer creates a note editor or builds its period list when the view opens. That includes the columns that the "Remember column state" setting restores as folded. Before, those hidden editors stayed active and did useless work, for other plugins too when they act on every editor. Now a column does that work when you open it, with the right period already selected. Thanks to the user who reported it (#57).
- Each column builds its period list once when the view opens. Before, the view built the lists several times. In a test with two years of notes, the first open built 514 list items before and 25 now.
- When a periodic note changes, the view only re-reads the notes of the open columns.
- A column that you fold yourself keeps its editor, so your cursor position, scroll position and undo history are still there when you open it again.

### Security

- Dependencies updated to clear security advisories.

No setting changed, and there is nothing to do after the update.
