# Mermaid Studio

Go up one folder and double-click **`Start Mermaid Studio.command`**.

Or, if Terminal is already open inside **`Studio Files`**, run the single
command **`npm start`**.

That one launcher:

1. Starts Ollama when the local AI is not already running.
2. Builds the current Mermaid Studio app.
3. Starts a private server on this Mac.
4. Opens Mermaid Studio in your browser.

Leave the Terminal window open while you use Studio. Press **Control-C** in that
window when you want to stop it.

## The folders that matter

- **`diagrams/`** — editable `.studio.json` diagrams you can open, update, and
  save from inside Studio.
- **`Mermaid Studio.html`** — the generated standalone editor. It still works
  without the local AI, but the launcher is the normal way to use Studio.
- **`.mermaid-studio/`** — hidden local workspace memory created by the launcher.
  It remembers recent opens, saves, and AI generations. It never leaves this Mac.

Everything else is developer material used to build and verify the editor.

## What the local AI can see

The local assistant is deliberately limited to:

- the extracted text of a source file you explicitly attach
- the current diagram when you explicitly choose to revise it
- a saved diagram you explicitly select as a reference

That is the whole prompt. Workspace file listings and recent activity stay on
disk for the app's own use and are no longer sent to the model at all.
Attached files are read in memory and are not copied into the workspace. Long
attachments are read section-by-section (the dialog shows progress), and the
model returns a phases + steps + substeps outline you review before importing.
It does not receive unrestricted access to your Mac or the rest of your files.
