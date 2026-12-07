# Modern REPY examples

These examples target the development compiler, not necessarily the current
PyPI release. The extrema example requires PR #206 or a later compiler
containing it. Install a compatible version of the compiler in a trusted
environment before running these samples. Native execution is opt-in; all
examples use synthetic data only.

From the repository root:

```sh
repycl examples/syntax.repy
repycl examples/native.repy
repycl examples/concurrency.repy
repycl examples/optimizer.repy
repy-inspect examples/optimizer.repy -O3
repy examples/project/repyconfig.toml --check
repy examples/project/repyconfig.toml -j 4 --incremental
```

- [syntax.repy](syntax.repy): braces/colons, headers, comments, pipeline
  chains and direct argument placeholders, None-only assignment and
  coalescing, unless, until, compile-time functions and constants,
  short-circuit logic, comparisons, power, shifts, indexing and unrolling.
- [native.repy](native.repy): equality counts on integers/bytes, seeded
  extrema, nested record lengths, fused record usage aggregation,
  integer/float buffer sums, dot product, native map/filter, conditional
  integer IR, substring membership and arbitrary-precision fallback.
- [concurrency.repy](concurrency.repy): explicit bounded asynchronous work
  with ordered results, not automatic parallelization or a global limiter.
- [optimizer.repy](optimizer.repy): O0 through O3, with read-only pass reports.
  Try repy-inspect with -O0, -O1, -O2 and -O3; not all passes improve runtime.
- [project](project/repyconfig.toml): explicit workers, incremental writes,
  header caching, exclusions and named configuration modes.
- [direct_c.py](direct_c.py): restricted direct C AOT scalar, reduction
  and while-loop kernels.
- [typed.repy](typed.repy): optional Cython typing, which deliberately opts
  into different arithmetic/type semantics.

AOT builds must use trusted source and a new output directory:

```sh
python -m pip install "restructuredpython[aot]"
repy-aot examples/direct_c.py --backend c --output-dir build-direct-c
repy-aot examples/typed.repy --typed --output-dir build-typed
repy-inspect examples/direct_c.py --direct-c
repy-profile record --output profile.json examples/native.repy
repy-profile plan profile.json --min-calls 1
```

Compare native execution with the fallback by setting REPY_PURE_PYTHON=1
before starting the interpreter. The native wrappers fall back on unsupported
types or overflow; typed Cython is a separate explicitly selected backend.
Do not infer a performance guarantee from these correctness examples.
Compiler scanning, batching, filesystem preflight and dispatch improvements
require no new source syntax and are best demonstrated using the compiler's
report-only benchmarks. Source maps are available via the Python API:

```python
from restructuredpython import parse_with_source_map
result = parse_with_source_map("if True {\n    value = 1 |> str\n}\n")
print(result.source, result.lookup(2))
```

The native example is not a billing, authorization or request-rate limiter.
