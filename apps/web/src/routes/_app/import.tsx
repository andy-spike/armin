import { createFileRoute } from "@tanstack/react-router";
import { AnkiImportPage } from "@/features/anki-import/anki-import-page";
import { setOpenedAnkiFile } from "@/features/anki-import/opened-file-store";

export const Route = createFileRoute("/_app/import")({
  head: () => ({ meta: [{ title: "Import from Anki · Armin" }] }),
  onLeave: () => setOpenedAnkiFile(null),
  component: AnkiImportPage,
});
