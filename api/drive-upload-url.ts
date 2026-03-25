import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createSign } from "crypto";

const DRIVE_FOLDER_ID = process.env.GOOGLE_DRIVE_FOLDER_ID || "";
const SERVICE_ACCOUNT_EMAIL = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "";
const SERVICE_ACCOUNT_KEY = (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || "").replace(/\\n/g, "\n");

async function getServiceAccountToken(): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      iss: SERVICE_ACCOUNT_EMAIL,
      scope: "https://www.googleapis.com/auth/drive",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  ).toString("base64url");

  const sign = createSign("RSA-SHA256");
  sign.update(`${header}.${payload}`);
  const signature = sign.sign(SERVICE_ACCOUNT_KEY, "base64url");

  const jwt = `${header}.${payload}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });

  if (!tokenRes.ok) {
    const err = await tokenRes.text();
    console.error(`[Drive] Token exchange failed (${tokenRes.status}):`, err);
    console.error("[Drive] Service account email:", SERVICE_ACCOUNT_EMAIL);
    console.error("[Drive] Private key starts with:", SERVICE_ACCOUNT_KEY.substring(0, 40));
    throw new Error(`Token exchange failed (${tokenRes.status}): ${err}`);
  }

  const data = await tokenRes.json();
  return data.access_token;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  console.log("[Drive] Handler called, method:", req.method);

  try {
    if (req.method !== "POST") {
      return res.status(405).json({ error: "Method not allowed" });
    }

    console.log("[Drive] Checking env vars...");
    if (!SERVICE_ACCOUNT_EMAIL || !SERVICE_ACCOUNT_KEY || !DRIVE_FOLDER_ID) {
      console.error("[Drive] Missing env vars:", {
        hasEmail: !!SERVICE_ACCOUNT_EMAIL,
        hasKey: !!SERVICE_ACCOUNT_KEY,
        hasFolderId: !!DRIVE_FOLDER_ID,
      });
      return res.status(500).json({
        error: "Drive service account not configured. Check GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY, and GOOGLE_DRIVE_FOLDER_ID env vars.",
      });
    }

    const { fileName, mimeType, subfolder, fileSize } = req.body as {
      fileName: string;
      mimeType: string;
      subfolder?: string;
      fileSize?: number;
    };

    console.log("[Drive] Request:", { fileName, mimeType, subfolder, fileSize });

    if (!fileName || !mimeType) {
      return res.status(400).json({ error: "fileName and mimeType required" });
    }

    // Enforce 10MB limit server-side
    const MAX_SIZE = 10 * 1024 * 1024;
    if (fileSize && fileSize > MAX_SIZE) {
      return res.status(400).json({ error: "File too large. Maximum size is 10MB." });
    }

    console.log("[Drive] Getting service account token...");
    const token = await getServiceAccountToken();
    console.log("[Drive] Token acquired");

    // Create or find the application subfolder
    let parentId = DRIVE_FOLDER_ID;
    if (subfolder) {
      const folderParts = subfolder.split("/");
      for (const part of folderParts) {
        // Check if folder already exists
        const searchRes = await fetch(
          `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
            `name='${part}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
          )}&supportsAllDrives=true&includeItemsFromAllDrives=true`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        const searchData = await searchRes.json();

        if (searchData.files && searchData.files.length > 0) {
          parentId = searchData.files[0].id;
        } else {
          // Create the folder
          const createRes = await fetch(
            "https://www.googleapis.com/drive/v3/files?supportsAllDrives=true",
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                name: part,
                mimeType: "application/vnd.google-apps.folder",
                parents: [parentId],
              }),
            },
          );
          const createData = await createRes.json();
          parentId = createData.id;
          console.log(`[Drive] Created folder: ${part} (${parentId})`);
        }
      }
    }

    const metadata = {
      name: fileName,
      parents: [parentId],
    };
    console.log("[Drive] Metadata:", JSON.stringify(metadata));

    const initRes = await fetch(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "X-Upload-Content-Type": mimeType,
        },
        body: JSON.stringify(metadata),
      },
    );

    if (!initRes.ok) {
      const err = await initRes.text();
      console.error(`[Drive] Google API error (${initRes.status}):`, err);
      return res.status(500).json({ error: `Google Drive API error (${initRes.status}): ${err}` });
    }

    const uploadUrl = initRes.headers.get("Location");
    if (!uploadUrl) {
      console.error("[Drive] No Location header");
      return res.status(500).json({ error: "No upload URL returned from Google" });
    }

    console.log("[Drive] Upload session created successfully");
    return res.status(200).json({ uploadUrl, token });
  } catch (err) {
    console.error("[Drive] Unexpected error:", err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : "Unknown error",
    });
  }
}
