export type MediaCategory = "images" | "avatars";

export type SavedMedia = {
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
};

export type MediaResult =
  | { ok: true; data: SavedMedia }
  | { ok: false; code: string; message: string };

const MAX_UPLOAD_BYTES = 512 * 1024; // 512 KB cap after client compression
const SAFE_FILENAME_PATTERN = /^[a-f0-9-]+\.(webp|jpg|png)$/;

export function detectImageFormat(
  bytes: Uint8Array,
): { mimeType: string; ext: "webp" | "jpg" | "png" } | null {
  if (bytes.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mimeType: "image/png", ext: "png" };
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mimeType: "image/jpeg", ext: "jpg" };
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mimeType: "image/webp", ext: "webp" };
  }

  return null;
}

export interface MediaStorage {
  saveImage(category: MediaCategory, bytes: Uint8Array): Promise<MediaResult>;
  readImage(
    category: MediaCategory,
    filename: string,
  ): Promise<{ bytes: Uint8Array; mimeType: string } | null>;
}

function validateImageBytes(
  bytes: Uint8Array,
):
  | { ok: true; detected: { mimeType: string; ext: "webp" | "jpg" | "png" } }
  | { ok: false; code: string; message: string } {
  if (bytes.length === 0) {
    return {
      ok: false,
      code: "EMPTY_FILE",
      message: "File gambar kosong.",
    };
  }

  if (bytes.length > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      code: "FILE_TOO_LARGE",
      message:
        "Ukuran gambar setelah kompresi melebihi batas maksimal 500 KB.",
    };
  }

  const detected = detectImageFormat(bytes);
  if (!detected) {
    return {
      ok: false,
      code: "UNSUPPORTED_FORMAT",
      message: "Format gambar harus JPG, PNG, atau WebP yang valid.",
    };
  }

  return { ok: true, detected };
}

export default class MediaStore implements MediaStorage {
  private baseDir: string;

  constructor(baseDir: string) {
    this.baseDir = baseDir;
  }

  public async saveImage(
    category: MediaCategory,
    bytes: Uint8Array,
  ): Promise<MediaResult> {
    const validated = validateImageBytes(bytes);
    if (!validated.ok) return validated;
    const { detected } = validated;

    const dir = `${this.baseDir}/${category}`;
    await Deno.mkdir(dir, { recursive: true });

    const filename = `${crypto.randomUUID()}.${detected.ext}`;
    const fullPath = `${dir}/${filename}`;
    await Deno.writeFile(fullPath, bytes);

    return {
      ok: true,
      data: {
        url: `/uploads/${category}/${filename}`,
        filename,
        mimeType: detected.mimeType,
        sizeBytes: bytes.length,
      },
    };
  }

  public async readImage(
    category: MediaCategory,
    filename: string,
  ): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
    if (!SAFE_FILENAME_PATTERN.test(filename)) {
      return null;
    }
    const fullPath = `${this.baseDir}/${category}/${filename}`;
    try {
      const bytes = await Deno.readFile(fullPath);
      const detected = detectImageFormat(bytes);
      if (!detected) return null;
      return { bytes, mimeType: detected.mimeType };
    } catch {
      return null;
    }
  }
}

export type SupabaseMediaStoreOptions = {
  url: string;
  serviceRoleKey: string;
  bucket?: string;
  fetchImpl?: typeof fetch;
};

export class SupabaseMediaStore implements MediaStorage {
  private baseUrl: string;
  private serviceRoleKey: string;
  private bucket: string;
  private fetchImpl: typeof fetch;

  constructor(options: SupabaseMediaStoreOptions) {
    this.baseUrl = options.url.replace(/\/+$/, "");
    this.serviceRoleKey = options.serviceRoleKey;
    this.bucket = (options.bucket ?? "chat-media").trim() || "chat-media";
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  public async saveImage(
    category: MediaCategory,
    bytes: Uint8Array,
  ): Promise<MediaResult> {
    const validated = validateImageBytes(bytes);
    if (!validated.ok) return validated;
    const { detected } = validated;

    const filename = `${crypto.randomUUID()}.${detected.ext}`;
    const objectPath = `${category}/${filename}`;
    const endpoint = `${this.baseUrl}/storage/v1/object/${
      encodeURIComponent(this.bucket)
    }/${objectPath}`;

    try {
      const res = await this.fetchImpl(endpoint, {
        method: "POST",
        headers: {
          apikey: this.serviceRoleKey,
          Authorization: `Bearer ${this.serviceRoleKey}`,
          "Content-Type": detected.mimeType,
          "x-upsert": "false",
        },
        body: bytes as BodyInit,
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error(
          `SupabaseMediaStore upload failed (${res.status}):`,
          errText,
        );
        return {
          ok: false,
          code: "STORAGE_UPLOAD_FAILED",
          message: "Gagal mengunggah gambar ke penyimpanan cloud.",
        };
      }
      await res.body?.cancel().catch(() => {});

      return {
        ok: true,
        data: {
          url: `/uploads/${category}/${filename}`,
          filename,
          mimeType: detected.mimeType,
          sizeBytes: bytes.length,
        },
      };
    } catch (err) {
      console.error("SupabaseMediaStore upload error:", err);
      return {
        ok: false,
        code: "STORAGE_UPLOAD_FAILED",
        message: "Gagal terhubung ke penyimpanan cloud.",
      };
    }
  }

  public async readImage(
    category: MediaCategory,
    filename: string,
  ): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
    if (!SAFE_FILENAME_PATTERN.test(filename)) {
      return null;
    }

    const endpoint = `${this.baseUrl}/storage/v1/object/${
      encodeURIComponent(this.bucket)
    }/${category}/${filename}`;

    try {
      const res = await this.fetchImpl(endpoint, {
        method: "GET",
        headers: {
          apikey: this.serviceRoleKey,
          Authorization: `Bearer ${this.serviceRoleKey}`,
        },
      });
      if (!res.ok) {
        await res.body?.cancel().catch(() => {});
        return null;
      }

      const bytes = new Uint8Array(await res.arrayBuffer());
      const detected = detectImageFormat(bytes);
      if (!detected) return null;
      return { bytes, mimeType: detected.mimeType };
    } catch {
      return null;
    }
  }
}
