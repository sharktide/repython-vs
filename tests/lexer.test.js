"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {analyze,scan}=require("../lexer");
test("Unicode declarations and UTF-16 positions",()=>{
    const source='变量 = "😀"\ncafé = 2\nif True {\n    pass\n} else {';
    const r=analyze(source);assert.deepEqual([...r.variables],["变量","café"]);assert.equal(r.findings[0].line,4);
    assert.equal(scan(source)[0].length,source.split("\n")[0].length);
});
test("ignore comments, strings, and Python semicolons",()=>{
    assert.equal(analyze('x = """\n} else {\n"""\n/*\n} except\n*/\n# } class\nx = 1;').findings.length,0);
});
test("avoid false positives inside ambiguous formatted literals",()=>{
    assert.equal(analyze('x = f"{ "hello |> world" }"\n} else {').findings.length,0);
});
test("symbols isolated across documents",()=>{
    assert.deepEqual([...analyze("a = 1").variables],["a"]);
    assert.deepEqual([...analyze("b = 2").variables],["b"]);
});
