import { DRIVE_FOLDER_ID } from "./firebase";

const DRIVE_UPLOAD_URL = "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart";
const DRIVE_API_URL = "https://www.googleapis.com/drive/v3/files";

export async function uploadToDrive(
  file: File,
  accessToken: string,
  subfolder?: string,
): Promise<{ fileId: string; webViewLink: string }> {
  // Create metadata — upload directly to the shared drive folder
  const metadata: Record<string, unknown> = {
    name: subfolder ? `${subfolder}/${file.name}` : file.name,
    parents: [DRIVE_FOLDER_ID],
  };

  const form = new FormData();
  form.append(
    "metadata",
    new Blob([JSON.stringify(metadata)], { type: "application/json" }),
  );
  form.append("file", file);

  const res = await fetch(DRIVE_UPLOAD_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: form,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Drive upload failed: ${err}`);
  }

  const data = await res.json();

  // Make the file readable by anyone with the link
  await fetch(`${DRIVE_API_URL}/${data.id}/permissions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      role: "reader",
      type: "anyone",
    }),
  });

  return {
    fileId: data.id,
    webViewLink: `https://drive.google.com/file/d/${data.id}/view`,
  };
}

export async function deleteFromDrive(
  fileId: string,
  accessToken: string,
): Promise<void> {
  const res = await fetch(`${DRIVE_API_URL}/${fileId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok && res.status !== 404) {
    const err = await res.text();
    throw new Error(`Drive delete failed: ${err}`);
  }
}
