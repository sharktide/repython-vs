"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const manifest = require("../package.json");
const grammar = require("../syntaxes/restructuredpython.tmLanguage.json");
const snippets = require("../snippets/repy.json");
const fs = require("node:fs");
const path = require("node:path");
const tm = require("vscode-textmate");
const onig = require("vscode-oniguruma");

let registered = {};
let warnings = [];
const mock = { workspace:{isTrusted:false},
  window:{showWarningMessage:message=>warnings.push(message)},
  languages:{registerCompletionItemProvider:()=>({dispose(){}}),registerHoverProvider:()=>({dispose(){}})},
  commands:{registerCommand:(name,handler)=>{registered[name]=handler;return {dispose(){}};}} };
const load = Module._load;
Module._load = function(request,...args){return request==="vscode"?mock:load.call(this,request,...args);};
const extension = require("../extension");
Module._load = load;

test("commands use explicit argument arrays and preserve default settings",()=>{
    const settings={compilerPath:"/a b/repy",runnerPath:"repycl",inspectorPath:"repy-inspect",optimization:"project"};
    const filename="/path with spaces/a; echo test.repy";
    assert.deepEqual(extension.commandSpec("check",filename,settings),{executable:"/a b/repy",args:[filename,"--check"]});
    assert.deepEqual(extension.commandSpec("run",filename,{...settings,optimization:"3"}),{executable:"repycl",args:["-O","3",filename]});
    assert.deepEqual(extension.commandSpec("inspect",filename,settings),{executable:"repy-inspect",args:[filename]});
    assert.deepEqual(extension.commandSpec("checkProject","repyconfig.toml",settings).args,["repyconfig.toml","--check"]);
});
test("all commands are registered and denied in untrusted workspaces",async()=>{
    const subscriptions=[];
    extension.activate({subscriptions});
    for(const entry of manifest.contributes.commands){
        assert.equal(typeof registered[entry.command],"function");
        await registered[entry.command]();
    }
    assert.equal(warnings.length,manifest.contributes.commands.length);
    assert.equal(subscriptions.length,manifest.contributes.commands.length+2);
});
test("hover operator detection and required snippets",()=>{
    assert.equal(extension.featureAt("x ??= 1",3),"??=");
    assert.equal(extension.featureAt("x |> str",3),"|>");
    assert.equal(extension.featureAt("until done {",2),"until");
    const prefixes=Object.values(snippets).map(x=>x.prefix);
    for(const name of ["until","constexpr","repy-coalesce","repy-native","repy-count","repy-min","repy-max","repy-dot"])assert.ok(prefixes.includes(name));
    for(const contribution of [...manifest.contributes.grammars,...manifest.contributes.snippets]){
        assert.ok(fs.existsSync(path.resolve(__dirname,"..",contribution.path)));
    }
});
test("TextMate REPY tokens, Python strings and comments",async()=>{
    const wasm=fs.readFileSync(require.resolve("vscode-oniguruma/release/onig.wasm"));
    await onig.loadWASM(wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength));
    const python={scopeName:"source.python",patterns:[{include:"#string"},{name:"keyword.control.python",match:"\\b(?:if|for|def|return)\\b"}],repository:{string:{patterns:[{name:"string.quoted.double.python",begin:'"',end:'"'},{name:"string.quoted.single.python",begin:"'",end:"'"}]}}};
    const injection = require("../syntaxes/repy-injection.tmLanguage.json");
    const actual = process.env.REPY_PYTHON_GRAMMAR ? JSON.parse(fs.readFileSync(process.env.REPY_PYTHON_GRAMMAR,"utf8")) : python;
    const registry=new tm.Registry({getInjections:scope=>scope===grammar.scopeName?[injection.scopeName]:[],onigLib:Promise.resolve({createOnigScanner:s=>new onig.OnigScanner(s),createOnigString:s=>new onig.OnigString(s)}),loadGrammar:async scope=>scope===grammar.scopeName?grammar:scope==="source.python"?actual:scope===injection.scopeName?injection:null});
    const loaded=await registry.loadGrammar(grammar.scopeName);
    function scopes(line,fragment){
        const start=line.indexOf(fragment);
        return loaded.tokenizeLine(line).tokens.find(t=>t.startIndex<=start&&t.endIndex>start).scopes;
    }
    assert.ok(scopes("until done {","until").includes("keyword.control.restructuredpython"));
    assert.ok(scopes("const SIZE = 2","const").includes("storage.type.const.restructuredpython"));
    assert.ok(scopes("constexpr f(x) = x","constexpr").includes("storage.type.constexpr.restructuredpython"));
    assert.ok(scopes("x ??= 1","??=").includes("keyword.operator.assignment.null.restructuredpython"));
    assert.ok(scopes("x |> f(?)","|>").includes("keyword.operator.pipeline.restructuredpython"));
    assert.ok(scopes("x |> f(?)","?").includes("variable.language.placeholder.restructuredpython"));
    assert.ok(scopes('x = "??="',"??=").some(scope=>scope.startsWith("string.")));
    assert.ok(scopes("# |>","|>").includes("comment.line.number-sign.python"));
    assert.ok(scopes("<OPTIMIZE native=True>","OPTIMIZE").includes("keyword.control.directive.restructuredpython"));
    assert.ok(!scopes("until = 1","until").includes("keyword.control.restructuredpython"));
    registry.dispose();
});
