# reStructuredPython for VS Code

Edit Python-first REPY source with Python-based highlighting, explicit REPY
syntax scopes, snippets, completions and feature hovers. Ordinary Python
syntax is not reinterpreted by a regex diagnostic checker.

## Getting started

Install Python and a compatible version of the compiler:

```sh
python -m pip install restructuredpython
repy --version
```

The extension tracks development compiler syntax; new features may require
a newer compiler than the currently published package. The extension does
not install, update, or execute a compiler automatically.

Open a .repy or .cdata file. The editor supports braces and colons, include
headers, C-style standalone comments, pipelines and placeholders,
None-only coalescing and assignment, unless/until, const/constexpr,
and OPTIMIZE directives. Python's own grammar provides normal keywords,
strings, types, modern syntax, and numeric highlighting. Highlighting and
hover help are lexical, not a Python language server or type checker.

## Commands

In the Command Palette, search for **REPY**:

| Command | Behavior |
| --- | --- |
| Check Active File | repy FILE --check (no generated file writes) |
| Compile Active File | repy FILE (writes generated Python) |
| Run Active File | repycl FILE (executes trusted code) |
| Inspect Optimizations | repy-inspect FILE (read-only JSON report) |
| Check Project | Select repyconfig.toml and validate all sources |
| Compile Project | Select repyconfig.toml and compile project |

Save files before invoking a task. Results and compiler errors appear in the
task terminal; this release does not fabricate inline syntax diagnostics or
provide a debugger. Commands use argument arrays, not shell interpolation.
All commands require Workspace Trust and a filesystem file; no execution
on open, change, or save. Desktop and remote extension hosts are supported;
the browser-only extension host cannot execute local commands.

Configure executable paths with restructuredpython.compilerPath,
restructuredpython.runnerPath and restructuredpython.inspectorPath
(machine settings). Paths must name executables, not command strings.
restructuredpython.optimization defaults to "project", preserving compiler
configuration. Select 0–3 to explicitly override; inspection defaults to O0.

## Snippets and examples

Type repy-native, repy-count, repy-max, repy-min, repy-dot,
repy-record-sum, repy-unroll, repy-pipe, repy-placeholder, repy-coalesce,
repy-default, repy-def, const, constexpr, unless, until or include.
See [examples](examples/README.md) for runnable demonstrations, including
native kernels, compile-time expressions, syntax and project configuration.

Compiler docs: https://restructuredpython.readthedocs.io/  
Compiler repository: https://github.com/sharktide/restructuredpython

## Development

Run npm install and npm test (Node 20+). Tests cover the manifest,
command arguments, workspace trust, snippets and TextMate tokenization of
the extension's custom syntax. VS Code's bundled Python grammar is used
in the editor; tests run against both a small stand-in and a pinned copy of VS Code's actual Python grammar in CI.

License: Apache-2.0.
