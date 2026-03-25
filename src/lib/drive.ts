export async function uploadToDrive(
  file: File,
  subfolder?: string,
): Promise<{ fileId: string; webViewLink: string }> {
  // Step 1: Get a resumable upload URL from our server (uses service account)
  const initRes = await fetch("/api/drive-upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileName: file.name,
      mimeType: file.type,
      fileSize: file.size,
      subfolder,
    }),
  });

  if (!initRes.ok) {
    const errText = await initRes.text();
    console.error(`[Drive] Init upload failed (${initRes.status}):`, errText);
    let parsed: { error?: string } = {};
    try { parsed = JSON.parse(errText); } catch { /* not json */ }
    throw new Error(parsed.error || `Upload init failed (${initRes.status}): ${errText.substring(0, 200)}`);
  }

  const { uploadUrl, token } = await initRes.json();

  // Step 2: Upload the file directly to Google's resumable URL
  const uploadRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": file.type,
      "Content-Length": String(file.size),
    },
    body: file,
  });

  if (!uploadRes.ok) {
    const err = await uploadRes.text();
    throw new Error(`File upload failed: ${err}`);
  }

  const fileData = await uploadRes.json();
  const fileId = fileData.id;

  // Step 3: Set permissions so the file is viewable via link
  const permRes = await fetch("/api/drive-set-permissions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileId, token }),
  });

  if (!permRes.ok) {
    // File uploaded but permissions failed — still return the link
    console.error("Failed to set file permissions");
  }

  return {
    fileId,
    webViewLink: `https://drive.google.com/file/d/${fileId}/view`,
  };
}

export async function deleteFromDrive(
  fileId: string,
  accessToken: string,
): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?supportsAllDrives=true`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  if (!res.ok && res.status !== 404) {
    const err = await res.text();
    throw new Error(`Drive delete failed: ${err}`);
  }
}
