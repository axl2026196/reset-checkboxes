var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.js
var main_exports = {};
__export(main_exports, {
  default: () => ResetCheckboxesPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");
var CHECKBOX_RE = /^(\s*(?:>\s*)*(?:[-*+]|\d+[.)])\s+\[)(.)(\])(\s|$)/;
var FENCE_RE = /^\s*(?:>\s*)*(```|~~~)/;
var TASK_DATE_RES = [
  /\s*[✅❌]\uFE0F?\s*\d{4}-\d{2}-\d{2}/g,
  // Tasks-Plugin: Erledigt-/Abgebrochen-Datum
  /\s*[\[(](?:completion|cancelled)::\s*\d{4}-\d{2}-\d{2}[\])]/g
  // Dataview-Format
];
function stripTaskDates(line) {
  for (const re of TASK_DATE_RES) line = line.replace(re, "");
  return line;
}
function resetCheckboxes(text, fromLine = 0, toLine = Infinity) {
  const lines = text.split("\n");
  let count = 0;
  let inFence = false;
  let fenceMarker = "";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && line.trim() === "---") {
      let end = -1;
      for (let j = 1; j < lines.length; j++) {
        if (lines[j].trim() === "---") {
          end = j;
          break;
        }
      }
      if (end > 0) {
        i = end;
        continue;
      }
    }
    const fence = line.match(FENCE_RE);
    if (fence) {
      if (!inFence) {
        inFence = true;
        fenceMarker = fence[1];
      } else if (fence[1] === fenceMarker) {
        inFence = false;
      }
      continue;
    }
    if (inFence) continue;
    if (i < fromLine || i > toLine) continue;
    const m = line.match(CHECKBOX_RE);
    if (m && m[2] !== " ") {
      lines[i] = stripTaskDates(m[1] + " " + m[3] + line.slice(m[0].length - m[4].length));
      count++;
    }
  }
  return { text: lines.join("\n"), count };
}
var HEADING_RE = /^(#{1,6})\s+(\S.*?)\s*#*\s*$/;
function findSection(text, cursorLine) {
  const lines = text.split("\n");
  let inFence = false;
  let fenceMarker = "";
  let current = null;
  let startAt = 0;
  if (lines[0] && lines[0].trim() === "---") {
    for (let j = 1; j < lines.length; j++) {
      if (lines[j].trim() === "---") {
        startAt = j + 1;
        break;
      }
    }
  }
  for (let i = startAt; i < lines.length; i++) {
    const line = lines[i];
    const fence = line.match(FENCE_RE);
    if (fence) {
      if (!inFence) {
        inFence = true;
        fenceMarker = fence[1];
      } else if (fence[1] === fenceMarker) {
        inFence = false;
      }
      continue;
    }
    if (inFence) continue;
    const h = line.match(HEADING_RE);
    if (!h) continue;
    const level = h[1].length;
    if (i <= cursorLine) {
      current = { from: i, level, title: h[2] };
    } else if (current && level <= current.level) {
      return { from: current.from, to: i - 1, title: current.title };
    }
  }
  return current ? { from: current.from, to: lines.length - 1, title: current.title } : null;
}
var ResetCheckboxesPlugin = class extends import_obsidian.Plugin {
  async onload() {
    this.addCommand({
      id: "reset-all-checkboxes",
      name: "Reset all checkboxes in current note",
      icon: "square",
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(import_obsidian.MarkdownView);
        if (!view || !view.file) return false;
        if (!checking) this.reset(view);
        return true;
      }
    });
    this.addCommand({
      id: "reset-section-checkboxes",
      name: "Reset checkboxes in current section",
      icon: "list-checks",
      editorCheckCallback: (checking, editor, ctx) => {
        if (!(ctx instanceof import_obsidian.MarkdownView) || ctx.getMode() !== "source") return false;
        if (!checking) this.reset(ctx, "section");
        return true;
      }
    });
    this.addCommand({
      id: "reset-selected-checkboxes",
      name: "Reset checkboxes in selection",
      icon: "square-dashed-mouse-pointer",
      editorCheckCallback: (checking, editor, ctx) => {
        if (!(ctx instanceof import_obsidian.MarkdownView) || !editor.somethingSelected()) return false;
        if (!checking) this.reset(ctx, "selection");
        return true;
      }
    });
    this.addRibbonIcon("list-restart", "Reset checkboxes", () => {
      const view = this.app.workspace.getActiveViewOfType(import_obsidian.MarkdownView);
      if (!view || !view.file) {
        new import_obsidian.Notice("No Markdown note is open.");
        return;
      }
      this.reset(view);
    });
  }
  async reset(view, mode = "auto") {
    const editMode = view.getMode() === "source";
    const editor = editMode ? view.editor : null;
    const original = editMode ? editor.getValue() : await this.app.vault.read(view.file);
    let from = 0, to = Infinity, scope = "note";
    if (mode === "section" && editor) {
      const section = findSection(original, editor.getCursor("head").line);
      if (!section) {
        new import_obsidian.Notice("Cursor is not inside a section.");
        return;
      }
      from = section.from;
      to = section.to;
      scope = `section "${section.title}"`;
    } else if (editor && editor.somethingSelected()) {
      const a = editor.getCursor("from"), b = editor.getCursor("to");
      from = a.line;
      to = b.ch === 0 && b.line > a.line ? b.line - 1 : b.line;
      scope = "selection";
    }
    const { text, count } = resetCheckboxes(original, from, to);
    if (count === 0) {
      new import_obsidian.Notice(`No checked checkboxes found in the ${scope}.`);
      return;
    }
    const label = `${count} checkbox${count === 1 ? "" : "es"}`;
    const ok = await confirmModal(this.app, `Reset ${label} in the ${scope}?`);
    if (!ok) return;
    if (editMode) {
      const oldLines = original.split("\n");
      const newLines = text.split("\n");
      const changes = [];
      for (let i = 0; i < oldLines.length; i++) {
        if (oldLines[i] !== newLines[i]) {
          changes.push({
            from: { line: i, ch: 0 },
            to: { line: i, ch: oldLines[i].length },
            text: newLines[i]
          });
        }
      }
      editor.transaction({ changes });
    } else {
      await this.app.vault.process(view.file, (data) => resetCheckboxes(data).text);
    }
    new import_obsidian.Notice(`${label} reset.`);
  }
};
function confirmModal(app, message) {
  return new Promise((resolve) => {
    const modal = new import_obsidian.Modal(app);
    let answered = false;
    const done = (v) => {
      answered = true;
      resolve(v);
      modal.close();
    };
    modal.titleEl.setText("Reset checkboxes");
    modal.contentEl.createEl("p", { text: message });
    const row = modal.contentEl.createDiv({ cls: "modal-button-container" });
    row.createEl("button", { text: "Cancel" }).addEventListener("click", () => done(false));
    const okBtn = row.createEl("button", { text: "Reset", cls: "mod-warning" });
    okBtn.addEventListener("click", () => done(true));
    modal.onClose = () => {
      if (!answered) resolve(false);
    };
    modal.open();
  });
}
