# CI Coverage

Mechatron Prime CI selects the exact flake outputs listed in [`.mechatron-prime/targets`](../.mechatron-prime/targets):

- `packages.x86_64-linux.default` builds the release package.
- `checks.x86_64-linux.build` builds the package as a check.
- `checks.x86_64-linux.test` checks isolated configuration, required locale catalogs, the packaged GTK runtime, and release CLI behavior.
- `checks.x86_64-linux.pages` builds the interactive README in Chromium and compares its WebAssembly search results with the native CLI on the same synthetic tree.

The package check phase also runs `meson test --print-errorlogs`. Together, these targets provide reproducible x86_64 Linux Nix package and test coverage.

## Known Gap

The retired legacy workflow ran a direct Ubuntu 24 build with APT-installed dependencies, followed by `ninja -C build test`. The current Mechatron targets do not establish that direct native Ubuntu 24 environment. They validate the Nix build environment instead.

Do not describe the replacement as equivalent native Ubuntu coverage until a dedicated native Ubuntu job is added and reports a terminal result.
