[![Mechatron Prime CI](https://img.shields.io/endpoint?url=https%3A%2F%2Fthelio-nixos.tail66c90.ts.net%2Fbadges%2Ffsearch.json&style=for-the-badge)](https://thelio-nixos.tail66c90.ts.net/mechatron-prime/)
[![Localized catalogs](https://img.shields.io/badge/localized%20catalogs-64%2F64%20required-brightgreen?style=for-the-badge)](#localization)

# FSearch

Find files from the Linux desktop or your shell without walking the directory tree on every search.
FSearch shares one index and one set of filters between its GTK app and CLI. For example, find
PNG and JPEG XL images anywhere below the current directory:

```console
$ fsearch --cli --search 'glob:**/*.{png,jxl}'
/demo/Studio/Brand/Logo.png
/demo/Studio/Exports/frame-02.png
/demo/poster.jxl
/demo/Work/Archive/Print/proof.jxl
```

The example uses a synthetic, already indexed directory. The CLI prints absolute paths to stdout
and a match count to stderr. On your machine, choose a directory to index first.

```bash
nix build
./result/bin/fsearch config roots add "$PWD" --rescan
./result/bin/fsearch --cli --search 'glob:**/*.{png,jxl}'
```

**[Try FSearch in your browser](https://pmarreck.github.io/fsearch/README.html)**.
Search 22 sample files with the real glob converter and PCRE2 in WebAssembly.
The demo supports a single query term and never reads your files.

This is a [fork of FSearch](https://github.com/cboxdoerfer/fsearch). Use this checkout for the CLI,
extended globs and Nix build. Distribution packages below refer to upstream.

[CLI reference](#command-line-interface) · [Shared configuration](#shared-gui-and-cli-configuration) ·
[Nix development](#nix-development) · [Desktop screenshot](data/screenshots/01-main_window_headerbar.png)

## Features

- Instant (as you type) results
- [Advanced search syntax](https://github.com/cboxdoerfer/fsearch/wiki/Search-syntax)
- Wildcard support
- RegEx support
- Filter support (only search for files, folders or everything)
- Include and exclude specific folders to be indexed
- Ability to exclude certain files/folders from index using wildcard expressions
- Fast sort by filename, path, size or modification time
- Customizable interface (e.g., switch between traditional UI with menubar and client-side decorations)
- Scriptable CLI search with current-directory, explicit-path, and global scopes
- Shared GUI/CLI configuration commands with machine-readable JSON output
- Extended `glob:` queries with recursive matching, alternatives, ranges, and escaping

## Command-Line Interface

The GUI remains the default when `fsearch` is launched without an interface selector. Use `--cli` for one command, or
set `FSEARCH_UI=CLI` to make CLI mode the default in a shell or profile:

```bash
fsearch --cli --search invoice
FSEARCH_UI=CLI fsearch --search invoice
```

`--gui` explicitly selects the graphical application. Interface selectors are processed from left to right, so the
last `--gui` or `--cli` wins. This makes it possible to override `FSEARCH_UI=CLI` for one invocation:

```bash
fsearch --gui
```

Use the mode-specific help for the complete live command summary. Bare `fsearch --help` describes the graphical
application and points to both CLI help entry points.

```bash
fsearch --cli --help
fsearch config --help
fsearch --cli --about
```

### Search scope

CLI searches print matching absolute paths from the existing FSearch index. Unlike the GUI, CLI search is scoped to
the current directory by default:

```bash
fsearch --cli --search AGENTS
```

Use `--path` to search recursively below another indexed directory, including paths containing spaces, or `--global`
to search every indexed location:

```bash
fsearch --cli --path "$HOME/Documents" --search invoice
fsearch --cli --path "$HOME/Project Files" --search 'ext:pdf'
fsearch --cli --global --search 'ext:jpg;png'
```

`--path` and `--global` may appear in any option order. When conflicting scope options are repeated, the later option
wins.

### Query syntax

CLI mode uses the same query parser and saved search settings as the GUI. A space is an implicit `AND`; `AND` or `&&`
makes it explicit. `OR` or `||` selects alternatives, `NOT` or `!` negates a term, and parentheses group expressions.
Quote the entire query for the shell whenever it contains spaces or shell metacharacters.

```bash
fsearch --cli --global --search 'report AND ext:pdf'
fsearch --cli --global --search '(draft OR final) !archive'
```

Common query modifiers are:

| Modifier | Meaning | Example |
|----------|---------|---------|
| `file:` | Match files only; with `glob:`, match the filename instead of the full path | `file:size:>20mb` |
| `folder:` | Match folders | `folder:Projects` |
| `path:` | Match against the complete path | `path:"Project Files"` |
| `ext:` | Match one or more semicolon-separated extensions | `ext:jpg;png` |
| `size:` | Compare indexed file size | `size:>20mb` |
| `dm:` | Match indexed modification dates | `dm:today` |
| `case:` | Force case-sensitive matching for the following term | `case:AGENTS` |
| `regex:` | Interpret the following term as a PCRE2 regular expression | `file:regex:".+\.pdf$"` |
| `glob:` | Interpret the following term as the extended glob syntax below | `glob:**/*.png` |

Modifiers compose. For example, this matches either conventional agent-instruction filename at any depth,
case-sensitively:

```bash
fsearch --cli --global --search 'case:glob:"**/{AGENTS,CLAUDE}.md"'
```

Regular-expression matching follows the shared case setting. Prefix the expression with `case:` when it must be
case-sensitive regardless of that setting:

```bash
fsearch --cli --global --search 'case:regex:"(AGENTS|CLAUDE)\.md$"'
```

#### Extended glob syntax

`glob:` searches complete paths by default. Add `file:` when the pattern should inspect only the filename. This is
important because `*` does not cross a directory separator, while `**` does.

| Syntax | Meaning |
|--------|---------|
| `*` | Zero or more characters except `/` |
| `**` | Zero or more characters including `/` |
| `**/` | Zero or more directory levels |
| `?` | Exactly one non-`/` character |
| `[a-c]` | One character in a range |
| `[abc]` | One character from a set |
| `{png,jpg}` | One of the listed alternatives |
| `{01..12}` | An inclusive numeric range |
| `\*` | A literal `*`; escaping also protects other glob metacharacters |

Examples:

```bash
fsearch --cli --global --search 'glob:**/*.{png,jpg}'
fsearch --cli --global --search 'glob:**/report-{01..12}.pdf'
fsearch --cli --global --search 'file:glob:README.??'
fsearch --cli --global --search 'case:glob:"**/Project Files/**/[A-C]*.md"'
```

### Result limits and output

CLI mode prints one matching path per line. The default limit is 100 results, which prevents an unexpectedly broad
query from flooding the terminal. Configure it in any of three ways:

```bash
fsearch --cli --global --search report --limit 250
FSEARCH_RESULT_LIMIT=250 fsearch --cli --global --search report
fsearch --cli --global --search report --unlimit
fsearch --cli --global --search report --unlimited
```

`--limit` overrides `FSEARCH_RESULT_LIMIT`. `--unlimit` and `--unlimited` are exact synonyms and disable the cap. As
with other conflicting options, the later CLI option wins, so `--unlimit --limit 20` is capped at 20.

When a query exceeds its limit, FSearch prints the bounded paths followed by a styled cap notice. Otherwise, it prints
the total match count to stderr. For a path-only stream, disable the cap and redirect stderr independently:

```bash
fsearch --cli --global --search 'ext:pdf' --unlimit 2>/dev/null
```

### Index loading, updates, and interruption

CLI mode and the GUI use the same persisted index and the same refresh policy; neither walks the filesystem for every
query. The default `auto` policy rebuilds when the index is missing or unreadable, its configured roots or exclusions
changed, or an active root's last scan is at least two hours old. The update notice goes to stderr. On an interactive
terminal, an indeterminate status line reports the observed entry count, scan rate, and current path without inventing
a completion percentage.

Override one invocation without changing the saved configuration:

```bash
fsearch --cli --global --refresh --search invoice
fsearch --cli --global --refresh-index --search invoice
fsearch --cli --global --no-reindex --search invoice
fsearch --cli --global --reindex-interval 1800 --search invoice
```

`--refresh` and `--refresh-index` are synonyms and always rescan before searching. `--no-reindex` never scans: it can
search a readable stale index and reports that choice on stderr, but fails clearly if no readable index exists.
`--reindex-interval SECONDS` changes only the age threshold for that invocation; `0` disables age-based rebuilding but
does not suppress a rebuild required by a missing index or changed configuration. When refresh options conflict, the
later command-line option wins.

The same defaults can be set for one process with `FSEARCH_REFRESH_MODE=auto|always|never` and
`FSEARCH_REFRESH_INTERVAL=SECONDS`. Environment values override the saved configuration; CLI refresh options override
both. Neither environment variables nor CLI options write configuration files.

To rescan the configured index without searching:

```bash
fsearch --cli --update-database
fsearch --cli -u
```

On Unix, `Ctrl-C` cancels an active load, scan, or search and exits with status 130.

### Shared GUI and CLI configuration

`fsearch config` views and changes the same persisted configuration used by both interfaces. It does not require
`--cli`. Search settings apply to CLI queries as well as GUI queries, and roots, exclusions, and saved filters remain
shared. Close the GUI before mutating configuration; the CLI detects a running GUI and refuses the change rather than
risk having stale in-memory GUI state overwrite it.

Run `fsearch config path` to locate the shared GLib key file (normally
`$XDG_CONFIG_HOME/fsearch/fsearch.conf`, defaulting to `~/.config/fsearch/fsearch.conf`).
It includes machine-specific roots. The binary index lives separately at
`$XDG_DATA_HOME/fsearch/fsearch.db` (default `~/.local/share/fsearch/fsearch.db`).
Keep these local. The JSON commands below are inspection output, not a second preferences file.

General configuration commands:

| Command | Purpose |
|---------|---------|
| `fsearch config path` | Print the active configuration file path |
| `fsearch config show [SECTION] [--json]` | Show all scalar settings or one section |
| `fsearch config get KEY [--json]` | Print one typed scalar setting |
| `fsearch config set KEY VALUE` | Set a boolean, integer, string, or enumerated setting |
| `fsearch config unset KEY` | Restore one scalar setting to its built-in default |
| `fsearch config reset [KEY\|SECTION] --yes [--rescan]` | Reset one key, one section, or everything |
| `fsearch config doctor` | Check whether configuration and index state agree |

Run `fsearch config show` to discover every scalar key and its current value. The available sections are `search`,
`database`, `application`, `window`, `ui`, `columns`, `sort`, and `dialogs`.

```bash
fsearch config show search
fsearch config show search --json
fsearch config get search.match-case
fsearch config set search.match-case true
fsearch config unset search.match-case
fsearch config get database.refresh-mode
fsearch config set database.refresh-interval 7200
fsearch config reset search --yes
fsearch config doctor
```

`database.refresh-mode` accepts `auto`, `always`, or `never`; `database.refresh-interval` is a non-negative number of
seconds and defaults to `7200`. These are shared application settings, so they apply consistently to GUI launches and
CLI searches. A value of `0` disables only automatic age-based refreshes.

#### Indexed roots

```bash
fsearch config roots list
fsearch config roots list --json
fsearch config roots add "$HOME/Code" --monitor --one-file-system --rescan
fsearch config roots set "$HOME/Code" --scan-after-launch --rescan-every 3600
fsearch config roots remove "$HOME/Code" --rescan
```

`roots add` and `roots set` accept `--active`/`--inactive`, `--monitor`/`--no-monitor`,
`--one-file-system`/`--no-one-file-system`, `--scan-after-launch`/`--no-scan-after-launch`, and
`--rescan-every SECONDS`; zero disables periodic rescanning. Add `--rescan` to rebuild immediately.

#### Index exclusions

```bash
fsearch config excludes list
fsearch config excludes list --json
fsearch config excludes add '*.tmp' --type wildcard --scope basename --target files
fsearch config excludes add '/private/.*' --type regex --scope full-path --target both --rescan
fsearch config excludes hidden true --rescan
fsearch config excludes remove '*.tmp' --type wildcard --scope basename --target files
```

Exclusions may be `fixed`, `wildcard`, or `regex`; may inspect `full-path` or `basename`; and may target `both`, `files`,
or `folders`. New exclusions can be `--active` or `--inactive`. The same selectors identify the rule removed by
`excludes remove`.

#### Saved filters

```bash
fsearch config filters list
fsearch config filters list --json
fsearch config filters add 'Large PDFs' --query 'ext:pdf size:>20mb' --macro largepdfs
fsearch config filters set 'Large PDFs' --query 'ext:pdf size:>100mb' --case
fsearch config filters remove 'Large PDFs'
fsearch config filters reset
```

`filters add` and `filters set` accept `--query QUERY`, `--macro MACRO`, `--case`/`--no-case`,
`--path`/`--no-path`, and `--regex`/`--no-regex`. Paired switches and other conflicting options use the later value.

Root and exclusion changes mark the existing index stale. The next CLI or GUI startup rebuilds it under the default
`auto` refresh policy, or `--rescan` can apply the change immediately. `show`, `get`, and collection `list` commands
support `--json` for scripts. Use the nested help pages for the canonical syntax:

```bash
fsearch config roots --help
fsearch config excludes --help
fsearch config filters --help
```

## Requirements

- GTK 3.22
- GLib 2.60
- glibc 2.19 or musl 1.1.15 (other C standard libraries might work too, those are just the ones I verified)
- PCRE2 (libpcre2) 10.21
- ICU 4.4

## Download

These are **upstream** packages. For the CLI in this fork, use [Nix](#nix-development).

The **Development** packages are primarily intended for testing and adventurous users.


| Distribution                                                                                          | Stable                                                                                                                     | Development                                                                            |
|-------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------|
| Ubuntu                                                                                                | [PPA Stable](https://launchpad.net/~christian-boxdoerfer/+archive/ubuntu/fsearch-stable)                                   | [PPA Daily](https://launchpad.net/~christian-boxdoerfer/+archive/ubuntu/fsearch-daily) |
| Arch Linux                                                                                            | [AUR](https://aur.archlinux.org/packages/fsearch/)                                                                         | [AUR (git)](https://aur.archlinux.org/packages/fsearch-git/)                           |
| Fedora/RHEL/CentOS                                                                                    | [COPR Stable](https://copr.fedorainfracloud.org/coprs/cboxdoerfer/fsearch/)                                                | [COPR Nightly](https://copr.fedorainfracloud.org/coprs/cboxdoerfer/fsearch_nightly/)   |
| Debian                                                                                                | [OpenBuildService](https://software.opensuse.org//download.html?project=home%3Acboxdoerfer&package=fsearch#manualDebian)   |                                                                                        |
| openSUSE                                                                                              | [OpenBuildService](https://software.opensuse.org//download.html?project=home%3Acboxdoerfer&package=fsearch#manualopenSUSE) |                                                                                        |
| Flatpak ([limited features](https://github.com/cboxdoerfer/fsearch/wiki/Flatpak-version-limitations)) | [Flathub](https://flathub.org/apps/details/io.github.cboxdoerfer.FSearch)                                                  |                                                                                        |
| Solus*                                                                                             | [Solus Repository](https://dev.getsol.us/source/fsearch/)                                                                  |                                                                                        |
| FreeBSD*                                                                                           | [FreshPorts](https://www.freshports.org/sysutils/fsearch)                                                                  |                                                                                        |

(*) Not maintained by me

## Roadmap

<https://github.com/cboxdoerfer/fsearch/wiki/Roadmap>

## Build Instructions

<https://github.com/cboxdoerfer/fsearch/wiki/Build-instructions>

## Nix Development

This fork provides a pinned Nix environment:

- `nix build` builds the optimized package.
- `nix run . -- --cli --help` runs the CLI frontend without installing it.
- `nix run . -- --cli --global --search 'ext:pdf'` runs an indexed search.
- `nix run . -- config --help` shows the shared configuration CLI.
- `nix flake check` builds and runs unit plus CLI integration checks.
- `./build`, `./test`, and `./bm` provide the corresponding project commands. `./bm` measures glob conversion at four input sizes and records the results in `tests/benchmark/glob-scaling.tsv`.

## Localization

This fork localizes FSearch with AI-assisted machine translation, applied directly to the shipped catalogs via `tools/translate-po` and gated by strict PO, gettext, and exact printf-placeholder validation before every commit.

> Upstream project uses a slow, human-gated Weblate translation service that has taken years to add just a handful of translations when AI does high quality translation in a single afternoon. One of these things is the correct thing to be offended by.

All 64 required catalogs are complete and enforced: Amharic (`am`), Arabic (`ar`), Azerbaijani (`az`), Basque (`eu`),
Bengali (`bn`), Bosnian (`bs`), Brazilian Portuguese (`pt_BR`), Bulgarian (`bg`), Catalan (`ca`), Central Atlas
Tamazight (`tzm`), Croatian (`hr`), Danish (`da`), Dari (`prs`), Dutch (`nl`), English (United Kingdom) (`en_GB`),
Estonian (`et`), Filipino (`fil`), Finnish (`fi`), French (`fr`), French (Canada) (`frc`), Galician (`gl`), Georgian
(`ka`), German (`de`), Greek (`el`), Hausa (`ha`), Hebrew (`he`), Hindi (`hi`), Hungarian (`hu`), Icelandic (`is`),
Indonesian (`id`), Irish (`ga`), Italian (`it`), Japanese (`ja`), Khmer (`km`), Korean (`ko`), Lithuanian (`lt`),
Macedonian (`mk`), Marathi (`mr`), Norwegian Bokmal (`nb_NO`), Pashto (`ps`), Persian (`fa`), Polish (`pl`), Portuguese
(`pt`), Punjabi (`pa`), Romanian (`ro`), Russian (`ru`), Simplified Chinese (`zh_CN`), Slovak (`sk`), Slovenian (`sl`),
Spanish (`es`), Standard Moroccan Tamazight (`zgh`), Swahili (`sw`), Swedish (`sv`), Tamil (`ta`), Telugu (`te`), Thai
(`th`), Traditional Chinese (`zh_Hant`), Turkish (`tr`), Ukrainian (`uk`), Urdu (`ur`), Vietnamese (`vi`), and Yoruba
(`yo`). Interlingue (`ie`) remains an upstream catalog but is deliberately unenforced because the available translation
sources did not meet its semantic-quality floor; Igbo (`ig`) is not shipped as a catalog for the same reason.

`./test` and `nix flake check` block on the required-catalog gate. It verifies the exact blessed 64-locale set,
catalog presence, template keys, gettext and printf correctness, and zero fuzzy or untranslated entries:

```bash
nix develop -c bash tools/check-required-locales . --strict
```

`tests/i18n/test_catalogs . --complete` intentionally checks every PO file, including the retained incomplete
Interlingue catalog, so it is not the release-completeness command for this fork.

`tools/translate-po --dry-run po/LANGUAGE.po` reports the outstanding strings in one catalog without changing it.
`tools/translate-po --apply po/LANGUAGE.po` uses the OpenAI backend by default. The local Ollama backend needs no
OpenAI credential and defaults to the installed `gemma4:12b` model:

```bash
tools/translate-po --apply --backend ollama po/LANGUAGE.po
```

Set `FSEARCH_OLLAMA_URL` to use a non-default Ollama endpoint, select a different local model with `--model`, or use
`FSEARCH_TRANSLATE_BACKEND=ollama` to make the local backend the default for a translation session. Both backends send
bounded streamed batches and replace a catalog only after every batch completes and passes PO, gettext, and exact
printf-placeholder validation. OpenAI defaults to 20 entries per batch; local Ollama defaults to 5 after real ten-entry
batches repeatedly omitted content under its practical context budget, and `FSEARCH_TRANSLATE_BATCH_SIZE` explicitly
overrides either default. Ollama returns only a JSON array of translation strings; the helper keeps PO structure source-owned
and renders those strings into its existing `msgstr` slots locally. The source PO header is restored before validation when
a legacy PO response contains one, while a headerless PO body is preserved intact; model metadata churn therefore cannot
alter the catalog header. If a local response then fails PO, placeholder, keyword, slot-count, or
completeness validation, only that batch is retried at most twice; HTTP/API and incomplete-stream failures stop
immediately. A catalog is still replaced only after every batch passes.

The checked-in `po/LOCALE_NAMES` mapping provides every request with both a human-readable target language and its locale
code, for example `Irish (ga)`; the required-locale gate rejects a missing, duplicate, malformed, or drifted mapping.

## Current Limitations

* Sorting lots of results by *Type* can be very slow, since gathering that information is expensive, and the data isn't
  indexed. This also means that when the view is sorted by *Type*, searching will reset the sort order to *Name*.
* Using the *Move to Trash* option doesn't update the database index, so trashed files/folders show up in the result
  list as if nothing happened to them.

## Why yet another search utility?

Performance. On Windows I really like to use Everything Search Engine. It provides instant results as you type for all
your files and lots of useful features (regex, filters, bookmarks, ...). On Linux I couldn't find anything that's even
remotely as fast and powerful.

Before I started working on FSearch, I took a look at existing solutions. I tried MATE Search Tool (formerly GNOME
Search Tool), Recoll, Krusader (locate based search), SpaceFM File Search, Nautilus, ANGRYsearch and Catfish, to find
out whether it makes sense to improve those. However, they're not exactly what I was looking for:

- standalone application (not part of a file manager)
- written in a language with C like performance
- no dependencies to any specific desktop environment
- Qt5 or GTK3 based
- small memory usage (both hard drive and RAM)
- target audience: advanced users

## Why GTK3 and not Qt5?

I like both of them, and my long term goal is to provide console, GTK3 and Qt5 interfaces, or at least make it easy for
others to build those. However, for the time being it's only GTK3 because I like C more than C++, and I'm more familiar
with GTK development.

## Questions?

Email: christian.boxdoerfer[AT]posteo.de
