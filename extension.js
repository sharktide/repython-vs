"use strict";
const vscode = require("vscode");
const {analyze} = require("./lexer");
const {updateDiagnostics} = require("./errorChecker");
const lang = "restructuredpython";
const keywords = "False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case include".split(" ");
const functions = "abs all any bool bytes callable chr dict enumerate filter float format input int isinstance len list map max min open print range repr reversed round set sorted str sum tuple type zip".split(" ");
const headers = ["decorators",...["timer","logging","memoization","retry","access_control","strict_types"].map(x=>"decorators."+x)];
const options = ["profile=True","gct=True","trace=True","cache=True","parallel=True","unroll=4"];

function activate(context) {
    const collection = vscode.languages.createDiagnosticCollection(lang);
    const timers = new Map();
    function cancel(doc) {
        const key = doc.uri.toString();
        clearTimeout(timers.get(key)); timers.delete(key);
    }
    function refresh(doc) {
        cancel(doc);
        if (doc.languageId === lang) updateDiagnostics(doc, collection);
    }
    function schedule(doc) {
        if (doc.languageId !== lang) return;
        cancel(doc); timers.set(doc.uri.toString(),setTimeout(()=>refresh(doc),180));
    }
    function item(name, kind, detail) {
        const value = new vscode.CompletionItem(name,kind); value.detail=detail; return value;
    }
    const provider = vscode.languages.registerCompletionItemProvider(lang,{
        provideCompletionItems(doc,position) {
            const prefix = doc.lineAt(position.line).text.slice(0,position.character);
            if (/^\s*include\s+['"][^'"]*$/.test(prefix)) {
                const start = prefix.search(/['"]/) + 1;
                return headers.map(name=>{
                    const value=item(name,vscode.CompletionItemKind.Module,"Bundled REPY header");
                    value.range=new vscode.Range(position.line,start,position.line,position.character);return value;
                });
            }
            if (/^\s*<OPTIMIZE\b[^>]*$/.test(prefix)) return options.map(name=>item(name,vscode.CompletionItemKind.Property,"Optimization option; check installed compiler version"));
            if (/^\s*@[\w.]*$/.test(prefix)) return headers.slice(1).map(name=>item(name.split(".")[1],vscode.CompletionItemKind.Function,"Requires matching include"));
            const result=new Map();
            for(const name of keywords) result.set(name,item(name,vscode.CompletionItemKind.Keyword,"Python / REPY"));
            for(const name of functions) {
                const value=item(name,vscode.CompletionItemKind.Function,"Python built-in");
                value.insertText=new vscode.SnippetString(name+"($1)$0");result.set(name,value);
            }
            for(const name of analyze(doc.getText()).variables) result.set(name,item(name,vscode.CompletionItemKind.Variable,"Document symbol"));
            return [...result.values()];
        }
    },"@",".","<","'","\"",",");
    context.subscriptions.push(collection,provider,
        vscode.workspace.onDidChangeTextDocument(e=>schedule(e.document)),
        vscode.workspace.onDidOpenTextDocument(refresh),
        vscode.workspace.onDidCloseTextDocument(doc=>{cancel(doc);collection.delete(doc.uri);}),
        vscode.workspace.onDidChangeConfiguration(e=>{if(e.affectsConfiguration("restructuredpython.diagnostics"))vscode.workspace.textDocuments.forEach(refresh);}),
        {dispose(){for(const timer of timers.values())clearTimeout(timer);timers.clear();}});
    vscode.workspace.textDocuments.forEach(refresh);
}
function deactivate(){}
module.exports={activate,deactivate};
