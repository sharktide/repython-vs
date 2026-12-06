# reStructuredPython for VS Code

Syntax highlighting, Unicode-aware document symbols, header completions, snippets and lightweight diagnostics for REPY and header files.

The extension runs locally in the editor and does not execute source or send it to a service. Its conservative diagnostics are not a substitute for the compiler. Compiler-specific features depend on the installed package version.

Install the compiler with `python -m pip install restructuredpython`. See [documentation](https://restructuredpython.readthedocs.io) and [compiler development](https://github.com/sharktide/restructuredpython/pull/136), which is not yet a published release.

Set `restructuredpython.diagnostics.enabled` to false to disable lightweight diagnostics. Run `npm test` for scanner regressions. JavaScript is the canonical source; no transpilation step is required.

Licensed under [Apache-2.0](LICENSE).
