import { Application, Context, isHttpError, Router, Status } from "@oak/oak";
import AuthService, { OwnerUserProfile } from "./AuthService.ts";
import ChatServer, { getCookieValue } from "./ChatServer.ts";
import { ChatStorage, JsonFileStorage } from "./ChatStorage.ts";
import MediaStore, { MediaStorage, SupabaseMediaStore } from "./MediaStore.ts";
import { SupabaseStorage } from "./SupabaseStorage.ts";

function loadDotEnvIfPresent(filePath = `${Deno.cwd()}/.env`): void {
  try {
    const raw = Deno.readTextFileSync(filePath);
    for (const rawLine of raw.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key && Deno.env.get(key) === undefined) {
        Deno.env.set(key, val);
      }
    }
  } catch {
    // Ignore when .env is absent (e.g., Render / Docker production environment).
  }
}

loadDotEnvIfPresent();

function readEnv(key: string, fallback: string): string {
  try {
    return Deno.env.get(key) ?? fallback;
  } catch {
    return fallback;
  }
}

const port = Number(readEnv("PORT", "8080")) || 8080;
const dataPath = readEnv("DATA_PATH", `${Deno.cwd()}/data/chat-state.json`);
const uploadsDir = readEnv("UPLOADS_DIR", `${Deno.cwd()}/data/uploads`);
const pagePassword = readEnv("PAGE_PASSWORD", "fp-ncc-2026");
const supabaseUrl = readEnv("SUPABASE_URL", "").trim();
const supabaseServiceRoleKey = readEnv("SUPABASE_SERVICE_ROLE_KEY", "").trim();
const supabaseBucket = readEnv("SUPABASE_STORAGE_BUCKET", "chat-media").trim() ||
  "chat-media";
const startedAt = Date.now();

if (Boolean(supabaseUrl) !== Boolean(supabaseServiceRoleKey)) {
  throw new Error(
    "Konfigurasi Supabase tidak lengkap: set keduanya SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY.",
  );
}

const useSupabase = Boolean(supabaseUrl && supabaseServiceRoleKey);
const storageMode: "supabase" | "local" = useSupabase ? "supabase" : "local";

const storage: ChatStorage = useSupabase
  ? new SupabaseStorage({
    url: supabaseUrl,
    serviceRoleKey: supabaseServiceRoleKey,
  })
  : new JsonFileStorage(dataPath);

const mediaStore: MediaStorage = useSupabase
  ? new SupabaseMediaStore({
    url: supabaseUrl,
    serviceRoleKey: supabaseServiceRoleKey,
    bucket: supabaseBucket,
  })
  : new MediaStore(uploadsDir);

const authService = new AuthService({ pagePassword });
const server = new ChatServer({
  storage,
  authService,
});

await server.init();
console.log(
  useSupabase
    ? `Storage backend: Supabase Postgres + Storage (bucket: ${supabaseBucket})`
    : `Storage backend: Local JSON (${dataPath}) + Local Media (${uploadsDir})`,
);

const PAGE_COOKIE = "fp_page_token";
const SESSION_COOKIE = "fp_session_token";

function isHttpsRequest(ctx: Context): boolean {
  const forwardedProto = ctx.request.headers.get("x-forwarded-proto") ?? "";
  return ctx.request.secure ||
    forwardedProto.split(",")[0].trim().toLowerCase() === "https";
}

function setAuthCookie(
  ctx: Context,
  name: string,
  value: string,
  maxAgeSeconds: number,
): void {
  const secureAttr = isHttpsRequest(ctx) ? "; Secure" : "";
  ctx.response.headers.append(
    "Set-Cookie",
    `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secureAttr}`,
  );
}

function clearAuthCookie(ctx: Context, name: string): void {
  const secureAttr = isHttpsRequest(ctx) ? "; Secure" : "";
  ctx.response.headers.append(
    "Set-Cookie",
    `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureAttr}`,
  );
}

function getPageToken(ctx: Context): string | null {
  return getCookieValue(ctx.request.headers.get("cookie"), PAGE_COOKIE);
}

function getSessionToken(ctx: Context): string | null {
  return getCookieValue(ctx.request.headers.get("cookie"), SESSION_COOKIE);
}

function requirePageAccess(ctx: Context): boolean {
  const token = getPageToken(ctx);
  if (!authService.isPageUnlocked(token)) {
    ctx.response.status = Status.Forbidden;
    ctx.response.body = {
      code: "PAGE_LOCKED",
      message: "Masukkan kata sandi halaman terlebih dahulu.",
    };
    return false;
  }
  return true;
}

function requireSession(ctx: Context): OwnerUserProfile | null {
  if (!requirePageAccess(ctx)) return null;
  const user = authService.getSessionUser(getSessionToken(ctx));
  if (!user) {
    ctx.response.status = Status.Unauthorized;
    ctx.response.body = {
      code: "UNAUTHORIZED",
      message: "Silakan masuk ke akun Anda terlebih dahulu.",
    };
    return null;
  }
  return user;
}

async function readJsonBody(
  ctx: Context,
): Promise<Record<string, unknown> | null> {
  if (!ctx.request.hasBody) return null;
  try {
    const body = await ctx.request.body.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return null;
    }
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

const app = new Application();
const router = new Router();

app.use(async (ctx, next) => {
  ctx.response.headers.set("X-Content-Type-Options", "nosniff");
  ctx.response.headers.set("X-Frame-Options", "DENY");
  ctx.response.headers.set("Referrer-Policy", "no-referrer");
  ctx.response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  await next();
});

router.get("/health", (ctx: Context) => {
  ctx.response.status = Status.OK;
  ctx.response.body = {
    status: "ok",
    storage: storageMode,
    uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    ...server.getStats(),
  };
});

router.get("/api/auth/status", (ctx: Context) => {
  const pageUnlocked = authService.isPageUnlocked(getPageToken(ctx));
  const user = pageUnlocked
    ? authService.getSessionUser(getSessionToken(ctx))
    : null;
  ctx.response.status = Status.OK;
  ctx.response.body = {
    pageUnlocked,
    authenticated: Boolean(user),
    user,
  };
});

router.post("/api/gate/unlock", async (ctx: Context) => {
  const body = await readJsonBody(ctx);
  const password = typeof body?.password === "string" ? body.password : "";
  const result = authService.unlockPage(password);
  if (!result.ok) {
    ctx.response.status = Status.Unauthorized;
    ctx.response.body = { code: result.code, message: result.message };
    return;
  }

  setAuthCookie(ctx, PAGE_COOKIE, result.data.pageToken, 86400);
  const existingUser = authService.getSessionUser(getSessionToken(ctx));
  ctx.response.status = Status.OK;
  ctx.response.body = {
    ok: true,
    authenticated: Boolean(existingUser),
    user: existingUser,
  };
});

router.post("/api/gate/lock", (ctx: Context) => {
  authService.lockPage(getPageToken(ctx), getSessionToken(ctx));
  clearAuthCookie(ctx, PAGE_COOKIE);
  clearAuthCookie(ctx, SESSION_COOKIE);
  ctx.response.status = Status.OK;
  ctx.response.body = { ok: true };
});

router.post("/api/auth/register", async (ctx: Context) => {
  if (!requirePageAccess(ctx)) return;
  const body = await readJsonBody(ctx);
  const username = typeof body?.username === "string" ? body.username : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const displayName = typeof body?.displayName === "string"
    ? body.displayName
    : undefined;
  const rememberMe = Boolean(body?.rememberMe);

  const result = await authService.register(
    username,
    password,
    displayName,
    rememberMe,
  );
  if (!result.ok) {
    ctx.response.status = result.code === "USERNAME_EXISTS"
      ? Status.Conflict
      : Status.BadRequest;
    ctx.response.body = { code: result.code, message: result.message };
    return;
  }

  setAuthCookie(
    ctx,
    SESSION_COOKIE,
    result.data.sessionToken,
    rememberMe ? 30 * 86400 : 86400,
  );
  ctx.response.status = Status.Created;
  ctx.response.body = { user: result.data.user };
});

router.post("/api/auth/login", async (ctx: Context) => {
  if (!requirePageAccess(ctx)) return;
  const body = await readJsonBody(ctx);
  const username = typeof body?.username === "string" ? body.username : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const rememberMe = Boolean(body?.rememberMe);

  const result = await authService.login(username, password, rememberMe);
  if (!result.ok) {
    ctx.response.status = Status.Unauthorized;
    ctx.response.body = { code: result.code, message: result.message };
    return;
  }

  setAuthCookie(
    ctx,
    SESSION_COOKIE,
    result.data.sessionToken,
    rememberMe ? 30 * 86400 : 86400,
  );
  ctx.response.status = Status.OK;
  ctx.response.body = { user: result.data.user };
});

router.post("/api/auth/logout", (ctx: Context) => {
  authService.logout(getSessionToken(ctx));
  clearAuthCookie(ctx, SESSION_COOKIE);
  ctx.response.status = Status.OK;
  ctx.response.body = { ok: true };
});

router.patch("/api/profile", async (ctx: Context) => {
  const user = requireSession(ctx);
  if (!user) return;

  const body = await readJsonBody(ctx);
  if (!body) {
    ctx.response.status = Status.BadRequest;
    ctx.response.body = {
      code: "INVALID_BODY",
      message: "Payload JSON tidak valid.",
    };
    return;
  }

  const patch: {
    displayName?: string;
    avatarColor?: string;
    avatarUrl?: string | null;
    newPassword?: string;
  } = {};

  if (typeof body.displayName === "string") {
    patch.displayName = body.displayName;
  }
  if (typeof body.avatarColor === "string") {
    patch.avatarColor = body.avatarColor;
  }
  if (body.removeAvatar === true) {
    patch.avatarUrl = null;
  }
  if (typeof body.newPassword === "string" && body.newPassword.length > 0) {
    patch.newPassword = body.newPassword;
  }

  const result = await authService.updateProfile(user.username, patch);
  if (!result.ok) {
    ctx.response.status = Status.BadRequest;
    ctx.response.body = { code: result.code, message: result.message };
    return;
  }

  server.notifyProfileUpdated(user.username);
  ctx.response.status = Status.OK;
  ctx.response.body = { user: result.data };
});

router.post("/api/profile/avatar", async (ctx: Context) => {
  const user = requireSession(ctx);
  if (!user) return;

  try {
    const form = await ctx.request.body.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      ctx.response.status = Status.BadRequest;
      ctx.response.body = {
        code: "MISSING_FILE",
        message: "File foto profil tidak ditemukan.",
      };
      return;
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const saved = await mediaStore.saveImage("avatars", bytes);
    if (!saved.ok) {
      ctx.response.status = Status.BadRequest;
      ctx.response.body = { code: saved.code, message: saved.message };
      return;
    }

    const updated = await authService.updateProfile(user.username, {
      avatarUrl: saved.data.url,
    });
    if (!updated.ok) {
      ctx.response.status = Status.BadRequest;
      ctx.response.body = { code: updated.code, message: updated.message };
      return;
    }

    server.notifyProfileUpdated(user.username);
    ctx.response.status = Status.OK;
    ctx.response.body = { user: updated.data };
  } catch {
    ctx.response.status = Status.BadRequest;
    ctx.response.body = {
      code: "INVALID_UPLOAD",
      message: "Gagal memproses unggahan foto profil.",
    };
  }
});

router.put("/api/aliases/:targetUsername", async (ctx) => {
  const user = requireSession(ctx);
  if (!user) return;

  const target = ctx.params.targetUsername ?? "";
  const body = await readJsonBody(ctx);
  const alias = typeof body?.alias === "string" ? body.alias : "";

  const result = authService.setAlias(user.username, target, alias);
  if (!result.ok) {
    ctx.response.status = Status.BadRequest;
    ctx.response.body = { code: result.code, message: result.message };
    return;
  }

  ctx.response.status = Status.OK;
  ctx.response.body = { aliases: result.data.aliases };
});

router.post("/api/uploads/image", async (ctx: Context) => {
  const user = requireSession(ctx);
  if (!user) return;

  try {
    const form = await ctx.request.body.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      ctx.response.status = Status.BadRequest;
      ctx.response.body = {
        code: "MISSING_FILE",
        message: "File gambar tidak ditemukan.",
      };
      return;
    }

    const width = Number(form.get("width")) || 1280;
    const height = Number(form.get("height")) || 720;
    const originalSizeBytes = Number(form.get("originalSizeBytes")) || undefined;

    const bytes = new Uint8Array(await file.arrayBuffer());
    const saved = await mediaStore.saveImage("images", bytes);
    if (!saved.ok) {
      ctx.response.status = Status.BadRequest;
      ctx.response.body = { code: saved.code, message: saved.message };
      return;
    }

    ctx.response.status = Status.Created;
    ctx.response.body = {
      url: saved.data.url,
      width: Math.max(1, Math.min(4096, Math.round(width))),
      height: Math.max(1, Math.min(4096, Math.round(height))),
      sizeBytes: saved.data.sizeBytes,
      ...(originalSizeBytes ? { originalSizeBytes: Math.round(originalSizeBytes) } : {}),
      mimeType: saved.data.mimeType,
    };
  } catch {
    ctx.response.status = Status.BadRequest;
    ctx.response.body = {
      code: "INVALID_UPLOAD",
      message: "Gagal memproses unggahan gambar.",
    };
  }
});

router.get("/uploads/:category/:filename", async (ctx) => {
  if (!requirePageAccess(ctx)) return;
  const category = ctx.params.category;
  const filename = ctx.params.filename;
  if (
    (category !== "images" && category !== "avatars") ||
    typeof filename !== "string"
  ) {
    ctx.response.status = Status.NotFound;
    ctx.response.body = "Not Found";
    return;
  }

  const media = await mediaStore.readImage(category, filename);
  if (!media) {
    ctx.response.status = Status.NotFound;
    ctx.response.body = "Not Found";
    return;
  }

  ctx.response.status = Status.OK;
  ctx.response.headers.set("Content-Type", media.mimeType);
  ctx.response.headers.set("Cache-Control", "private, max-age=86400");
  ctx.response.body = media.bytes;
});

router.get("/start_web_socket", (ctx: Context) => server.handleConnection(ctx));

app.use(router.routes());
app.use(router.allowedMethods());
app.use(async (context) => {
  try {
    await context.send({
      root: `${Deno.cwd()}/public`,
      index: "index.html",
    });
  } catch (err) {
    if (isHttpError(err) && err.status === Status.NotFound) {
      context.response.status = Status.NotFound;
      context.response.body = "Not Found";
      return;
    }
    throw err;
  }
});

const abortController = new AbortController();
const shutdown = async () => {
  console.log("Shutting down server and flushing chat state...");
  await server.dispose();
  abortController.abort();
};

try {
  Deno.addSignalListener("SIGINT", () => {
    shutdown();
  });
  if (Deno.build.os !== "windows") {
    Deno.addSignalListener("SIGTERM", () => {
      shutdown();
    });
  }
} catch {
  // Ignore if signal listeners are unavailable.
}

console.log(`Listening at http://localhost:${port}`);
await app.listen({
  hostname: "0.0.0.0",
  port,
  signal: abortController.signal,
});
