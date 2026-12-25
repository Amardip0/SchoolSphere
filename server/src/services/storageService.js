import path from "node:path";
import crypto from "node:crypto";
import { mkdirSync } from "node:fs";
import { writeFile } from "node:fs/promises";

const localUploadsDir = path.join(process.cwd(), "uploads");

export function getStorageMode() {
  const mode = (process.env.STORAGE_MODE || "local").trim().toLowerCase();
  const hasCloudinary =
    Boolean(process.env.CLOUDINARY_CLOUD_NAME) &&
    Boolean(process.env.CLOUDINARY_API_KEY) &&
    Boolean(process.env.CLOUDINARY_API_SECRET);
  return mode === "cloudinary" && hasCloudinary ? "cloudinary" : "local";
}

export async function uploadAsset({ buffer, originalName, mimeType, folder = "schoolsphere" }) {
  const mode = getStorageMode();
  const safeName = path.basename(originalName || "file").replace(/[^a-zA-Z0-9._-]/g, "_");

  if (mode === "cloudinary") {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET.trim();
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    const form = new FormData();
    form.append("file", new Blob([buffer], { type: mimeType || "application/octet-stream" }), safeName);
    form.append("api_key", apiKey);
    form.append("timestamp", String(timestamp));
    form.append("folder", folder);
    form.append("signature", signature);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
      method: "POST",
      body: form,
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`Cloudinary upload failed (${response.status}): ${detail}`);
    }
    const data = await response.json();
    return {
      url: data.secure_url,
      fileName: originalName || safeName,
      provider: "cloudinary",
      publicId: data.public_id,
      size: buffer.length,
    };
  }

  mkdirSync(localUploadsDir, { recursive: true });
  const storedName = `${Date.now()}-${crypto.randomUUID()}-${safeName}`;
  await writeFile(path.join(localUploadsDir, storedName), buffer);
  return {
    url: `/api/uploads/${storedName}`,
    fileName: originalName || safeName,
    provider: "local",
    size: buffer.length,
  };
}
