"use strict";
const vscode = require("vscode");
const {analyze} = require("./lexer");

function updateDiagnostics(doc, collection) {
    if (!vscode.workspace.getConfiguration("restructuredpython",doc.uri).get("diagnostics.enabled",true)) {
        collection.delete(doc.uri); return;
    }
    collection.set(doc.uri, analyze(doc.getText()).findings.map(f => {
        const d = new vscode.Diagnostic(new vscode.Range(f.line,f.start,f.line,f.end),
            "Place the closing brace and following statement on separate lines.",vscode.DiagnosticSeverity.Error);
        d.code = f.code; d.source = "REPY"; return d;
    }));
}
module.exports = {updateDiagnostics};
