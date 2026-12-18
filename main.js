"use strict";
const { Plugin, MarkdownView, Notice, Modal } = require("obsidian");

// Listenpunkt (-, *, +, 1. oder 1)), optional in Zitat/Callout (>), dann [x]
const CHECKBOX_RE = /^(\s*(?:>\s*)*(?:[-*+]|\d+[.)])\s+\[)(.)(\])(\s|$)/;
const FENCE_RE = /^\s*(?:>\s*)*(```|~~~)/;

/**
 * Setzt alle Checkboxen im Text zurück.
 * Überspringt Frontmatter und Codeblöcke.
 * Gibt den neuen Text und die Anzahl geänderter Zeilen zurück.
 */
const TASK_DATE_RES = [
  /\s*[✅❌]\uFE0F?\s*\d{4}-\d{2}-\d{2}/g, // Tasks-Plugin: Erledigt-/Abgebrochen-Datum
  /\s*[\[(](?:completion|cancelled)::\s*\d{4}-\d{2}-\d{2}[\])]/g, // Dataview-Format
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

    // Frontmatter am Dateianfang überspringen
    if (i === 0 && line.trim() === "---") {
      let end = -1;
      for (let j = 1; j < lines.length; j++) {
        if (lines[j].trim() === "---") { end = j; break; }
      }
      if (end > 0) { i = end; continue; }
    }

    const fence = line.match(FENCE_RE);
    if (fence) {
      if (!inFence) { inFence = true; fenceMarker = fence[1]; }
      else if (fence[1] === fenceMarker) { inFence = false; }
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

module.exports = class ResetCheckboxesPlugin extends Plugin {
  async onload() {
    this.addCommand({
      id: "reset-all-checkboxes",
      name: "Reset all checkboxes in current note",
      icon: "square",
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (!view || !view.file) return false;
        if (!checking) this.reset(view, false);
        return true;
      },
    });

    this.addCommand({
      id: "reset-selected-checkboxes",
      name: "Reset checkboxes in selection",
      icon: "square-dashed-mouse-pointer",
      editorCheckCallback: (checking, editor, ctx) => {
        if (!(ctx instanceof MarkdownView) || !editor.somethingSelected()) return false;
        if (!checking) this.reset(ctx, true);
        return true;
      },
    });

    this.addRibbonIcon("rotate-ccw", "Reset checkboxes", () => {
      const view = this.app.workspace.getActiveViewOfType(MarkdownView);
      if (!view || !view.file) {
        new Notice("No Markdown note is open.");
        return;
      }
      this.reset(view);
    });
  }

  async reset(view, selectionOnly = false) {
    const editMode = view.getMode() === "source";
    const editor = editMode ? view.editor : null;
    const original = editMode ? editor.getValue() : await this.app.vault.read(view.file);

    // Auswahl: nur die berührten Zeilen, sonst ganze Notiz
    let from = 0, to = Infinity, scope = "note";
    if (editor && editor.somethingSelected()) {
      const a = editor.getCursor("from"), b = editor.getCursor("to");
      from = a.line;
      to = b.ch === 0 && b.line > a.line ? b.line - 1 : b.line;
      scope = "selection";
    }

    const { text, count } = resetCheckboxes(original, from, to);
    if (count === 0) {
      new Notice(`No checked checkboxes found in the ${scope}.`);
      return;
    }

    const label = `${count} checkbox${count === 1 ? "" : "es"}`;
    const ok = await confirmModal(this.app, `Reset ${label} in the ${scope}?`);
    if (!ok) return;

    if (editMode) {
      // Nur geänderte Zeilen anfassen: Cursor, Scroll und Undo bleiben erhalten
      const oldLines = original.split("\n");
      const newLines = text.split("\n");
      const changes = [];
      for (let i = 0; i < oldLines.length; i++) {
        if (oldLines[i] !== newLines[i]) {
          changes.push({
            from: { line: i, ch: 0 },
            to: { line: i, ch: oldLines[i].length },
            text: newLines[i],
          });
        }
      }
      editor.transaction({ changes });
    } else {
      await this.app.vault.process(view.file, (data) => resetCheckboxes(data).text);
    }

    new Notice(`${label} reset.`);
  }
};

function confirmModal(app, message) {
  return new Promise((resolve) => {
    const modal = new Modal(app);
    let answered = false;
    const done = (v) => { answered = true; resolve(v); modal.close(); };
    modal.titleEl.setText("Reset checkboxes");
    modal.contentEl.createEl("p", { text: message });
    const row = modal.contentEl.createDiv({ cls: "modal-button-container" });
    row.createEl("button", { text: "Cancel" }).addEventListener("click", () => done(false));
    const okBtn = row.createEl("button", { text: "Reset", cls: "mod-warning" });
    okBtn.addEventListener("click", () => done(true));
    modal.onClose = () => { if (!answered) resolve(false); };
    modal.open();
  });
}

module.exports.resetCheckboxes = resetCheckboxes;
