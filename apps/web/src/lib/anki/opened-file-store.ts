import type { OpenedAnkiFile } from "./opened-file";

let current: OpenedAnkiFile | null = null;

export function setOpenedAnkiFile(file: OpenedAnkiFile | null) {
  if (current && current !== file) current.reader.close();
  current = file;
}

export function getOpenedAnkiFile() {
  return current;
}
