"use strict";
const vscode = require("vscode");
const path = require("node:path");
const FEATURES = {
  "include": "Module-level, root-confined header inclusion. Example: include 'shared.cdata'.",
  "unless": "Negated conditional; lowers to if not (condition).",
  "until": "Pre-test loop; lowers to while not (condition).",
  "const": "Bounded compile-time immutable value. Names can still be reassigned at runtime.",
  "constexpr": "Pure single-expression function usable in later const declarations. Runtime calls remain ordinary Python.",
  "|>": "Pipeline callable application; ? marks one direct call argument.",
  "?": "A single direct positional or keyword argument placeholder in a pipeline stage.",
  "??": "Parenthesized None-only coalescing with a simple-name left operand; fallback is lazy.",
  "??=": "Lazy None-only assignment to an existing simple name.",
  "OPTIMIZE": "Explicit optimization directive. native=True selects a recognized guarded kernel; unroll=N selects bounded expansion.",
  "native": "Opt-in C kernel with Python fallback. Unsupported function shapes fail compilation.",
  "unroll": "Explicit bounded loop expansion. Default factor limit 128; hard ceiling 4096."
};
const KEYWORDS = "False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case type".split(" ");
const BUILTINS = "abs all any bool bytes dict enumerate filter float int isinstance len list map max min next object print range repr reversed set sorted str sum tuple zip".split(" ");
function commandSpec(action, filename, settings) {
    const optimization = settings.optimization === "project" ? [] : ["-O", settings.optimization];
    if (action === "run") return { executable: settings.runnerPath, args: [...optimization, filename] };
    if (action === "inspect") return { executable: settings.inspectorPath, args: [...optimization, filename] };
    return { executable: settings.compilerPath, args: [...optimization, filename, ...((action === "check" || action === "checkProject") ? ["--check"] : [])] };
}
function getSettings(uri) {
    const c = vscode.workspace.getConfiguration("restructuredpython", uri);
    const optimization = c.get("optimization", "project");
    return {compilerPath:c.get("compilerPath","repy"),runnerPath:c.get("runnerPath","repycl"),
        inspectorPath:c.get("inspectorPath","repy-inspect"),optimization:["project","0","1","2","3"].includes(optimization)?optimization:"project"};
}
function featureAt(line, offset) {
    // Operators use explicit ranges instead of treating ? or | as word characters.
    const tokens = /\?\?=|\?\?|\|>|\?|\b(?:include|unless|until|const|constexpr|OPTIMIZE|native|unroll)\b/g;
    for (const match of line.matchAll(tokens)) {
        if (offset >= match.index && offset < match.index + match[0].length) return match[0];
    }
}
function isFilesystem(uri) { return uri.scheme === "file" || (uri.scheme === "vscode-remote" && Boolean(vscode.env.remoteName)); }
async function selectedFile(project) {
    const doc = vscode.window.activeTextEditor?.document;
    if (project) {
        if (doc && isFilesystem(doc.uri) && path.basename(doc.uri.fsPath) === "repyconfig.toml") {
            if (doc.isDirty) { vscode.window.showWarningMessage("Save repyconfig.toml before running a REPY task."); return; }
            return doc.uri;
        }
        const selected = await vscode.window.showOpenDialog({canSelectMany:false,filters:{TOML:["toml"]},openLabel:"Select repyconfig.toml"});
        if (!selected || path.basename(selected[0].fsPath) !== "repyconfig.toml") return;
        const open = vscode.workspace.textDocuments.find(d=>d.uri.toString()===selected[0].toString());
        if (open?.isDirty) { vscode.window.showWarningMessage("Save repyconfig.toml before running a REPY task."); return; }
        return selected[0];
    }
    if (!doc || doc.languageId !== "restructuredpython" || !/\.repy$/i.test(doc.uri.fsPath) || doc.isUntitled || doc.isDirty) {
        vscode.window.showWarningMessage("Open and save a .repy file before running a REPY task."); return;
    }
    return doc.uri;
}
async function runTask(action) {
    if (!vscode.workspace.isTrusted) { vscode.window.showWarningMessage("REPY tasks require a trusted workspace."); return; }
    const uri = await selectedFile(action.endsWith("Project"));
    if (!uri) return;
    if (!isFilesystem(uri)) { vscode.window.showWarningMessage("REPY tasks require a filesystem file in the extension host."); return; }
    const spec = commandSpec(action, uri.fsPath, getSettings(uri));
    if (typeof spec.executable !== "string" || !spec.executable.trim()) { vscode.window.showWarningMessage("Configure a REPY executable path first."); return; }
    const scope = vscode.workspace.getWorkspaceFolder(uri) || vscode.TaskScope.Global;
    const task = new vscode.Task({type:"restructuredpython",action},scope,"REPY: "+action,"REPY",
        new vscode.ProcessExecution(spec.executable,spec.args,{cwd:path.dirname(uri.fsPath)}),[]);
    task.presentationOptions = {reveal:vscode.TaskRevealKind.Always,clear:true,panel:vscode.TaskPanelKind.Dedicated};
    try { await vscode.tasks.executeTask(task); }
    catch (error) { vscode.window.showErrorMessage("Unable to start REPY task. Check the installed compiler and executable path."); }
}
function activate(context) {
    const selector = {language:"restructuredpython"};
    context.subscriptions.push(vscode.languages.registerCompletionItemProvider(selector,{
        provideCompletionItems() {
            const items = Object.entries(FEATURES).map(([label,description])=>{
                const item = new vscode.CompletionItem(label,vscode.CompletionItemKind.Keyword);
                item.documentation = new vscode.MarkdownString(description);
                return item;
            });
            for (const label of KEYWORDS) items.push(new vscode.CompletionItem(label,vscode.CompletionItemKind.Keyword));
            for (const label of BUILTINS) items.push(new vscode.CompletionItem(label,vscode.CompletionItemKind.Function));
            return items;
        }
    }));
    context.subscriptions.push(vscode.languages.registerHoverProvider(selector,{
        provideHover(document,position) {
            const feature = featureAt(document.lineAt(position.line).text,position.character);
            if (feature) return new vscode.Hover(new vscode.MarkdownString(FEATURES[feature]));
        }
    }));
    for (const action of ["check","compile","run","inspect","checkProject","compileProject"]) {
        context.subscriptions.push(vscode.commands.registerCommand("restructuredpython."+action,()=>runTask(action)));
    }
}
function deactivate() {}
module.exports = {activate,deactivate,commandSpec,featureAt};
