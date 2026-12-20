# FSearch Pages build

On x86-64 Linux, run `nix build .#pages -o result-pages` and open
`result-pages/README.html`. No HTTP server is needed. The landing page
and `README.html` are identical. Publish only the generated output, never
the checkout. The fork uses the root of the `gh-pages` branch.

Edit the opening, example, Nix quick start and glob table in the root
README. The generator reads those sections at build time. The build runs
Chromium via Playwright and renders a preview of the actual page. The
terminal uses a local Berkeley Mono installation when available and
otherwise the browser's monospace font. No font is distributed.

## Search boundary

Elm owns the interactive workspace, including the native input, presets,
search requests and file list. The Pages derivation runs elm-format,
elm-test-rs and elm-review offline and embeds the optimized program.
The initial HTML retains the example and sample files without scripts.
The output-only Ghostty element erases the full display before each frame.
The Playwright check inspects painted pixels, including after a short reply.

The JavaScript matcher adapter recognizes one term and chooses the basename
or path. Invalid regexes produce an explicit error in the demo; the full
CLI treats them as a search that matches nothing.
FSearch's unchanged `src/fsearch_glob.c` converts globs using a build-only
subset of GLib's string API. PCRE2 compiles and matches the patterns.
Both are built together with Zig's C compiler for wasm32-wasi. The browser
grants no WASI capabilities. The matcher has a 16 MiB memory ceiling and
per-match depth, heap and work limits. No GTK app, shell, persistent index,
network search or file contents are involved.

`files.json` is a plain UTF-8 JSON array of unique absolute file paths
under `/demo/` in display order. Directories are implicit. No sizes,
timestamps, symlinks or file data are exported. The fixture started with
[gen_fake_fs_tree](https://github.com/pmarreck/gen_fake_fs_tree):

```bash
gen-fake-tree --seed 42 --max-depth 3 --max-files 22 --max-size 8M --path sample
```

The manifest is excluded. Directory and base names were shortened by hand,
retaining the tree shape and extensions. The checked-in list is the fixture,
not a dependency on the generator. The parity test materializes empty files
from it under an isolated temporary root, builds a native index and strips
only that temporary prefix before comparing results.
