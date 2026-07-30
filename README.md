# Mermaid Studio

## Open the app

Double-click **`Start Mermaid Studio.command`**.

Leave the Terminal window it opens running while you use Mermaid Studio. Press
**Control-C** in that window when you are finished.

## What is in this folder

- **`Start Mermaid Studio.command`** — the only file you need for normal use.
- **`Studio Files/`** — the application, saved diagrams, reference material,
  documentation, and developer files. You normally do not need to open it.

Inside Mermaid Studio:

- **Local AI** generates diagram JSON with the model running on this Mac.
- **Attach source file** lets the local model analyze Word, PowerPoint, Excel,
  PDF, text, and OpenDocument files up to 30 MB.
- **Import into Renderer** turns that JSON into an editable visual diagram.
- **Workspace** opens diagrams already saved in `Studio Files/diagrams/`.
- **Save to Folder** saves the current diagram there for later.

The local server and model use this Mac only. The app's file access is limited
to its own `Studio Files/diagrams/` workspace.
