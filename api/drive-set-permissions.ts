import type { VercelRequest, VercelResponse } from "@vercel/node";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { fileId, token } = req.body as { fileId: string; token: string };

  if (!fileId || !token) {
    return res.status(400).json({ error: "fileId and token required" });
  }

  try {
    const permRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}/permissions?supportsAllDrives=true`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          role: "reader",
          type: "anyone",
        }),
      },
    );

    if (!permRes.ok) {
      const err = await permRes.text();
      return res.status(500).json({ error: `Failed to set permissions: ${err}` });
    }

    return res.status(200).json({
      webViewLink: `https://drive.google.com/file/d/${fileId}/view`,
    });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : "Unknown error",
    });
  }
}
