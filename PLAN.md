# PLAN

## Deferred

- [ ] Profile and reduce `./test` wall time without weakening its independent unit, CLI, package, or static-analysis controls. Deferred at owner request 2026-10-21. Curiosity poke: avoid paying separately for equivalent compilation or analysis evidence.
- Replace the GTK3 GUI with a cross-platform desktop app. First expose search, indexing and shared configuration through a cross-platform C ABI that other languages can call via FFI. Build the new GUI against that interface, considering GPUI with `gpui_component`. Verify feature parity and keep the CLI working before retiring GTK3. (tags: #desktop #ffi, impact: 10, exposure: 10, upfront: 9, carrying: 6, id: 01a294fd809977d092ce452ad55c6962)

## Recent Completed

- [x] Fix stale output in the interactive README and migrate the workspace to Elm. Verified real Wasm matches against the CLI, error recovery, mid-line edits, static fallback and painted output from 320 to 3440 pixels. (tags: #pages #elm, impact: 5, exposure: 5, upfront: 5, carrying: 3, id: 01a294fd95bd7aee8b51d1f62bf0100c, done: 2026-12-20T16:30:35.289467146-05:00)

- [x] Verify the native CLI and browser example, fix a busy database read during result printing, and publish the [interactive README](https://pmarreck.github.io/fsearch/README.html). Confirmed live desktop, mobile, reset and fallback behavior. (id: 01a293cc8743770a9d02e9f093e3c5ce, impact: 5, exposure: 8, upfront: 5, carrying: 3, done: 2026-12-20T11:01:00-05:00, commit: bc593738)

- [x] Review documentation and data contracts. Retain the existing GLib settings, binary index, JSON inspection output and TSV history; document their roles without migrating user data. (id: 01a29400a7ed7b0bbb59db973e5c6d09, impact: 5, exposure: 6, upfront: 2, carrying: 1, done: 2026-12-20T10:10:03-05:00)

- [x] Repoint stale dirtree notes and annotate all 324 entries visible in the default tree. Completed 2026-10-21 14:31 EDT.
- [x] Classify and remove the obsolete historical translation patch from the inbox. Completed 2026-10-21 14:24 EDT.
- [x] Correct the canonical Mechatron Prime CI badge and record replacement-coverage gaps for the disabled legacy workflow. Completed 2026-10-21 14:18 EDT.
- [x] Retire the handled historical CI receipt from the tracked inbox. Completed 2026-10-14 14:55 EDT.
- [x] Add the exact-commit Mechatron Prime CI target manifest and prove each declared flake target locally. Completed 2026-10-14 14:47 EDT.
- [x] Document `FSEARCH_UI=CLI` and `--gui`/`--cli` frontend selection in the live command-line help. Completed 2026-07-24 13:00 EDT.
- [x] Prevent exported caller shell functions from crossing the isolated-test boundary. Completed 2026-07-24 13:00 EDT.
