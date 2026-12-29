import { useNavigate } from "@tanstack/react-router";
import { AnkiFilePicker } from "@/features/anki-import/anki-file-picker";
import { Dialog } from "@/components/ui/dialog";
import { setOpenedAnkiFile } from "@/features/anki-import/opened-file-store";

export function AnkiImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Import from Anki"
      description="Bring your Anki decks into Armin."
      className="max-w-xl"
    >
      <AnkiFilePicker
        onOpened={(file) => {
          setOpenedAnkiFile(file);
          onClose();
          void navigate({ to: "/import" });
        }}
      />
    </Dialog>
  );
}
