"use strict";

const assignment = /^\s*([\p{ID_Start}_][\p{ID_Continue}_]*)\s*=(?!=)/u;
const declaration = /^\s*(?:async\s+)?(?:def|class)\s+([\p{ID_Start}_][\p{ID_Continue}_]*)/u;
const misplaced = /^\s*}\s+(else|elif|except|def|class|case)\b/;
const codes = {else:"REPY-0001",elif:"REPY-0001",except:"REPY-0002",def:"REPY-0003",class:"REPY-0004",case:"REPY-0005"};

// Conservative UTF-16 scanner. Ambiguous formatted strings suppress diagnostics
// for the remainder of the document instead of guessing about nested fields.
function scan(text) {
    let quote = null, block = false, uncertain = false;
    return text.split(/\r\n|\r|\n/).map(line => {
        const mask = line.split("");
        for (let i = 0; i < line.length;) {
            if (uncertain) {mask.fill(" ", i); break;}
            if (block) {
                const end = line.indexOf("*/", i);
                if (end < 0) {mask.fill(" ", i); break;}
                mask.fill(" ", i, end + 2); i = end + 2; block = false; continue;
            }
            if (quote) {
                if (line[i] === "\\") {mask.fill(" ", i, Math.min(i + 2, line.length)); i += 2; continue;}
                if (line.startsWith(quote, i)) {mask.fill(" ", i, i + quote.length); i += quote.length; quote = null; continue;}
                mask[i++] = " "; continue;
            }
            if (line[i] === "#") {mask.fill(" ", i); break;}
            if (line.startsWith("/*", i) && !line.slice(0, i).trim()) {
                block = true; mask.fill(" ", i, i + 2); i += 2; continue;
            }
            const char = line[i];
            if (char === "'" || char === '"') {
                if (/(?:^|[^\p{ID_Continue}_])(?:[fFtT][rR]?|[rR][fFtT])$/u.test(line.slice(0, i))) {
                    const end = line.indexOf(char, i + 1);
                    if (end < 0 || line.startsWith(char.repeat(3), i) || /[\\{]/.test(line.slice(i + 1, end))) {
                        uncertain = true; mask.fill(" ", i); break;
                    }
                }
                quote = line.startsWith(char.repeat(3), i) ? char.repeat(3) : char;
                mask.fill(" ", i, i + quote.length); i += quote.length; continue;
            }
            i++;
        }
        if (quote?.length === 1 && !line.endsWith("\\")) quote = null;
        return mask.join("");
    });
}

function analyze(text) {
    const variables = new Set(), findings = [];
    let depth = 0;
    scan(text).forEach((mask, line) => {
        for (const pattern of [assignment, declaration]) {
            const match = pattern.exec(mask);
            if (match) variables.add(match[1]);
        }
        if (depth === 0) {
            const match = misplaced.exec(mask);
            if (match) findings.push({line,start:mask.indexOf("}"),end:match[0].length,code:codes[match[1]]});
        }
        const blockOpen = /^\s*(?:async\s+)?(?:if|elif|else|for|while|def|class|try|except|finally|with|match|case)\b.*\{\s*$/.test(mask)
            && !/(?:\b(?:in|is|and|or|not)|[=,+*/%&|^~-])\s*\{\s*$/.test(mask);
        for (let i=0;i<mask.length;i++) {
            if ("([{".includes(mask[i])) {
                if (!(depth === 0 && blockOpen && i === mask.lastIndexOf("{"))) depth++;
            } else if (")]}".includes(mask[i])) depth=Math.max(0,depth-1);
        }
    });
    return {variables,findings};
}
module.exports = {scan,analyze};
