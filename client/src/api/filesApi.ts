export type FileMeta = {
  id: string;
  type: "image" | "pdf" | "file";
  originalName: string | null;
  storedName: string;
  senderName: string | null;
  uploadedAt: string;
  url: string;
};

export async function fetchFiles(): Promise<FileMeta[]> {
  const res = await fetch("/api/files");

  if (!res.ok) {
    throw new Error(`Failed to fetch files: ${res.status}`);
  }

  return res.json();
}
