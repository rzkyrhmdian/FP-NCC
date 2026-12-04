import { PersistedSession, PersistedUser } from "./ChatStorage.ts";

export const AVATAR_COLORS = [
  "#3730A3", // Indigo (9.93:1 with white)
  "#0F766E", // Teal (5.47:1 with white)
  "#15803D", // Emerald (5.02:1 with white)
  "#92400E", // Amber (7.09:1 with white)
  "#334155", // Slate (9.90:1 with white)
] as const;

export type PublicUserProfile = {
  username: string;
  displayName: string;
  avatarUrl: string | null;
  avatarColor: string;
};

export type OwnerUserProfile = PublicUserProfile & {
  aliases: Record<string, string>;
};

export type AuthResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string };

type TokenRecord = {
  expiresAt: number;
};

type SessionRecord = {
  username: string;
  expiresAt: number;
};

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_.-]{1,29}$/;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;
const MAX_DISPLAY_NAME_LENGTH = 40;
const MAX_ALIAS_LENGTH = 40;
const PBKDF2_ITERATIONS = 100_000;
const PAGE_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const SESSION_TTL_SHORT_MS = 24 * 60 * 60 * 1000;
const SESSION_TTL_LONG_MS = 30 * 24 * 60 * 60 * 1000;

function toHex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function generateSecureToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

async function hashPassword(
  password: string,
  saltHex?: string,
): Promise<{ hash: string; salt: string }> {
  const saltBytes = saltHex
    ? fromHex(saltHex)
    : crypto.getRandomValues(new Uint8Array(16));
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );
  return {
    hash: toHex(new Uint8Array(derived)),
    salt: toHex(saltBytes),
  };
}

function pickDefaultAvatarColor(username: string): string {
  let sum = 0;
  for (let i = 0; i < username.length; i += 1) {
    sum = (sum + username.charCodeAt(i)) % AVATAR_COLORS.length;
  }
  return AVATAR_COLORS[sum];
}

export type SessionChangeEvent =
  | { action: "upsert"; session: PersistedSession }
  | { action: "delete"; token: string };

export type AuthServiceOptions = {
  pagePassword: string;
  onUsersChanged?: () => void;
  onUserUpserted?: (user: PersistedUser) => void;
  onAliasChanged?: (
    ownerUsername: string,
    targetUsername: string,
    alias: string | null,
  ) => void;
  onSessionChanged?: (change: SessionChangeEvent) => void;
};

export default class AuthService {
  private pagePasswordBytes: Uint8Array;
  private pageTokens = new Map<string, TokenRecord>();
  private sessions = new Map<string, SessionRecord>();
  private users = new Map<string, PersistedUser>();
  private onUsersChanged?: () => void;
  private onUserUpserted?: (user: PersistedUser) => void;
  private onAliasChanged?: (
    ownerUsername: string,
    targetUsername: string,
    alias: string | null,
  ) => void;
  private onSessionChanged?: (change: SessionChangeEvent) => void;

  constructor(options: AuthServiceOptions) {
    this.pagePasswordBytes = new TextEncoder().encode(options.pagePassword);
    this.onUsersChanged = options.onUsersChanged;
    this.onUserUpserted = options.onUserUpserted;
    this.onAliasChanged = options.onAliasChanged;
    this.onSessionChanged = options.onSessionChanged;
  }

  public setOnUsersChanged(cb: () => void): void {
    this.onUsersChanged = cb;
  }

  public setGranularHooks(hooks: {
    onUserUpserted?: (user: PersistedUser) => void;
    onAliasChanged?: (
      ownerUsername: string,
      targetUsername: string,
      alias: string | null,
    ) => void;
    onSessionChanged?: (change: SessionChangeEvent) => void;
  }): void {
    this.onUserUpserted = hooks.onUserUpserted;
    this.onAliasChanged = hooks.onAliasChanged;
    this.onSessionChanged = hooks.onSessionChanged;
  }

  public hydrateUsers(savedUsers: PersistedUser[] | undefined): void {
    if (!Array.isArray(savedUsers)) return;
    for (const u of savedUsers) {
      if (
        !u ||
        typeof u.username !== "string" ||
        typeof u.passwordHash !== "string" ||
        typeof u.passwordSalt !== "string"
      ) {
        continue;
      }
      const normalized = u.username.trim().toLowerCase();
      if (!USERNAME_PATTERN.test(normalized)) continue;

      const cleanAliases: Record<string, string> = {};
      if (u.aliases && typeof u.aliases === "object") {
        for (const [target, aliasVal] of Object.entries(u.aliases)) {
          if (
            typeof target === "string" &&
            typeof aliasVal === "string" &&
            aliasVal.trim().length > 0
          ) {
            cleanAliases[target.trim().toLowerCase()] = aliasVal
              .trim()
              .slice(0, MAX_ALIAS_LENGTH);
          }
        }
      }

      const color = (AVATAR_COLORS as readonly string[]).includes(u.avatarColor)
        ? u.avatarColor
        : pickDefaultAvatarColor(normalized);

      this.users.set(normalized, {
        username: normalized,
        displayName:
          typeof u.displayName === "string" && u.displayName.trim().length > 0
            ? u.displayName.trim().slice(0, MAX_DISPLAY_NAME_LENGTH)
            : normalized,
        passwordHash: u.passwordHash,
        passwordSalt: u.passwordSalt,
        avatarUrl:
          typeof u.avatarUrl === "string" &&
            u.avatarUrl.startsWith("/uploads/avatars/")
            ? u.avatarUrl
            : null,
        avatarColor: color,
        aliases: cleanAliases,
        createdAt: typeof u.createdAt === "number" ? u.createdAt : Date.now(),
      });
    }
  }

  public exportUsers(): PersistedUser[] {
    return [...this.users.values()].map((u) => structuredClone(u));
  }

  public hydrateSessions(savedSessions: PersistedSession[] | undefined): void {
    if (!Array.isArray(savedSessions)) return;
    const now = Date.now();
    for (const s of savedSessions) {
      if (
        !s ||
        typeof s.token !== "string" ||
        s.token.length === 0 ||
        typeof s.expiresAt !== "number" ||
        s.expiresAt <= now
      ) {
        continue;
      }
      if (s.kind === "page") {
        this.pageTokens.set(s.token, { expiresAt: s.expiresAt });
      } else if (
        s.kind === "user" &&
        typeof s.username === "string" &&
        s.username.length > 0
      ) {
        this.sessions.set(s.token, {
          username: s.username.toLowerCase(),
          expiresAt: s.expiresAt,
        });
      }
    }
  }

  public exportSessions(): PersistedSession[] {
    const now = Date.now();
    const out: PersistedSession[] = [];
    for (const [token, rec] of this.pageTokens.entries()) {
      if (rec.expiresAt > now) {
        out.push({ token, kind: "page", expiresAt: rec.expiresAt });
      }
    }
    for (const [token, rec] of this.sessions.entries()) {
      if (rec.expiresAt > now) {
        out.push({
          token,
          kind: "user",
          username: rec.username,
          expiresAt: rec.expiresAt,
        });
      }
    }
    return out;
  }

  public unlockPage(
    candidatePassword: string,
  ): AuthResult<{ pageToken: string }> {
    const candidateBytes = new TextEncoder().encode(candidatePassword);
    if (
      candidateBytes.length === 0 ||
      !constantTimeEqual(candidateBytes, this.pagePasswordBytes)
    ) {
      return {
        ok: false,
        code: "INVALID_PAGE_PASSWORD",
        message:
          "Kata sandi halaman salah. Periksa kembali atau hubungi pengelola ruang.",
      };
    }

    const pageToken = generateSecureToken();
    const expiresAt = Date.now() + PAGE_TOKEN_TTL_MS;
    this.pageTokens.set(pageToken, { expiresAt });
    this.onSessionChanged?.({
      action: "upsert",
      session: { token: pageToken, kind: "page", expiresAt },
    });
    return { ok: true, data: { pageToken } };
  }

  public isPageUnlocked(pageToken: string | null | undefined): boolean {
    if (!pageToken) return false;
    const rec = this.pageTokens.get(pageToken);
    if (!rec) return false;
    if (Date.now() > rec.expiresAt) {
      this.pageTokens.delete(pageToken);
      this.onSessionChanged?.({ action: "delete", token: pageToken });
      return false;
    }
    return true;
  }

  public lockPage(
    pageToken: string | null | undefined,
    sessionToken?: string | null,
  ): void {
    if (pageToken) {
      this.pageTokens.delete(pageToken);
      this.onSessionChanged?.({ action: "delete", token: pageToken });
    }
    if (sessionToken) {
      this.sessions.delete(sessionToken);
      this.onSessionChanged?.({ action: "delete", token: sessionToken });
    }
  }

  public async register(
    rawUsername: string,
    password: string,
    rawDisplayName?: string,
    rememberMe = false,
  ): Promise<AuthResult<{ sessionToken: string; user: OwnerUserProfile }>> {
    const username = rawUsername.trim().toLowerCase();
    if (!USERNAME_PATTERN.test(username) || username === "system") {
      return {
        ok: false,
        code: "INVALID_USERNAME",
        message:
          "Username harus 2 sampai 30 karakter (huruf kecil, angka, titik, strip, atau garis bawah).",
      };
    }
    if (this.users.has(username)) {
      return {
        ok: false,
        code: "USERNAME_EXISTS",
        message:
          `Username @${username} sudah terdaftar. Gunakan username lain atau masuk ke akun Anda.`,
      };
    }
    if (
      typeof password !== "string" ||
      password.length < MIN_PASSWORD_LENGTH ||
      password.length > MAX_PASSWORD_LENGTH
    ) {
      return {
        ok: false,
        code: "INVALID_PASSWORD",
        message: `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`,
      };
    }

    const displayName = (rawDisplayName?.trim() || username).slice(
      0,
      MAX_DISPLAY_NAME_LENGTH,
    );
    const { hash, salt } = await hashPassword(password);

    const account: PersistedUser = {
      username,
      displayName,
      passwordHash: hash,
      passwordSalt: salt,
      avatarUrl: null,
      avatarColor: pickDefaultAvatarColor(username),
      aliases: {},
      createdAt: Date.now(),
    };

    this.users.set(username, account);
    this.onUserUpserted?.(structuredClone(account));
    this.onUsersChanged?.();

    const sessionToken = this.createSession(username, rememberMe);
    return {
      ok: true,
      data: {
        sessionToken,
        user: this.toOwnerProfile(account),
      },
    };
  }

  public async login(
    rawUsername: string,
    password: string,
    rememberMe = false,
  ): Promise<AuthResult<{ sessionToken: string; user: OwnerUserProfile }>> {
    const username = rawUsername.trim().toLowerCase();
    const account = this.users.get(username);
    if (!account || typeof password !== "string" || password.length === 0) {
      return {
        ok: false,
        code: "INVALID_CREDENTIALS",
        message: "Username atau kata sandi tidak cocok.",
      };
    }

    const derived = await hashPassword(password, account.passwordSalt);
    const matches = constantTimeEqual(
      fromHex(derived.hash),
      fromHex(account.passwordHash),
    );
    if (!matches) {
      return {
        ok: false,
        code: "INVALID_CREDENTIALS",
        message: "Username atau kata sandi tidak cocok.",
      };
    }

    const sessionToken = this.createSession(username, rememberMe);
    return {
      ok: true,
      data: {
        sessionToken,
        user: this.toOwnerProfile(account),
      },
    };
  }

  public logout(sessionToken: string | null | undefined): void {
    if (sessionToken) {
      this.sessions.delete(sessionToken);
      this.onSessionChanged?.({ action: "delete", token: sessionToken });
    }
  }

  public getSessionUser(
    sessionToken: string | null | undefined,
  ): OwnerUserProfile | null {
    if (!sessionToken) return null;
    const rec = this.sessions.get(sessionToken);
    if (!rec) return null;
    if (Date.now() > rec.expiresAt) {
      this.sessions.delete(sessionToken);
      this.onSessionChanged?.({ action: "delete", token: sessionToken });
      return null;
    }
    const account = this.users.get(rec.username);
    if (!account) return null;
    return this.toOwnerProfile(account);
  }

  public getPublicProfile(username: string): PublicUserProfile {
    const normalized = username.trim().toLowerCase();
    const account = this.users.get(normalized);
    if (!account) {
      return {
        username: normalized || username,
        displayName: username,
        avatarUrl: null,
        avatarColor: pickDefaultAvatarColor(normalized || username),
      };
    }
    return {
      username: account.username,
      displayName: account.displayName,
      avatarUrl: account.avatarUrl,
      avatarColor: account.avatarColor,
    };
  }

  public getAllPublicProfiles(): Record<string, PublicUserProfile> {
    const map: Record<string, PublicUserProfile> = {};
    for (const account of this.users.values()) {
      map[account.username] = {
        username: account.username,
        displayName: account.displayName,
        avatarUrl: account.avatarUrl,
        avatarColor: account.avatarColor,
      };
    }
    return map;
  }

  public async updateProfile(
    username: string,
    patch: {
      displayName?: string;
      avatarColor?: string;
      avatarUrl?: string | null;
      newPassword?: string;
    },
  ): Promise<AuthResult<OwnerUserProfile>> {
    const account = this.users.get(username.toLowerCase());
    if (!account) {
      return {
        ok: false,
        code: "USER_NOT_FOUND",
        message: "Akun tidak ditemukan.",
      };
    }

    if (typeof patch.displayName === "string") {
      const trimmed = patch.displayName.trim();
      if (trimmed.length === 0 || trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
        return {
          ok: false,
          code: "INVALID_DISPLAY_NAME",
          message: `Nama tampilan harus 1 sampai ${MAX_DISPLAY_NAME_LENGTH} karakter.`,
        };
      }
      account.displayName = trimmed;
    }

    if (typeof patch.avatarColor === "string") {
      if (!(AVATAR_COLORS as readonly string[]).includes(patch.avatarColor)) {
        return {
          ok: false,
          code: "INVALID_AVATAR_COLOR",
          message: "Pilihan warna avatar tidak valid.",
        };
      }
      account.avatarColor = patch.avatarColor;
    }

    if (patch.avatarUrl !== undefined) {
      if (
        patch.avatarUrl !== null &&
        !/^\/uploads\/avatars\/[a-f0-9-]+\.(webp|jpg|png)$/.test(
          patch.avatarUrl,
        )
      ) {
        return {
          ok: false,
          code: "INVALID_AVATAR_URL",
          message: "URL foto profil tidak valid.",
        };
      }
      account.avatarUrl = patch.avatarUrl;
    }

    if (typeof patch.newPassword === "string" && patch.newPassword.length > 0) {
      if (
        patch.newPassword.length < MIN_PASSWORD_LENGTH ||
        patch.newPassword.length > MAX_PASSWORD_LENGTH
      ) {
        return {
          ok: false,
          code: "INVALID_PASSWORD",
          message: `Kata sandi baru minimal ${MIN_PASSWORD_LENGTH} karakter.`,
        };
      }
      const { hash, salt } = await hashPassword(patch.newPassword);
      account.passwordHash = hash;
      account.passwordSalt = salt;
    }

    this.onUserUpserted?.(structuredClone(account));
    this.onUsersChanged?.();
    return { ok: true, data: this.toOwnerProfile(account) };
  }

  public setAlias(
    ownerUsername: string,
    rawTargetUsername: string,
    rawAlias: string,
  ): AuthResult<{ aliases: Record<string, string> }> {
    const owner = this.users.get(ownerUsername.toLowerCase());
    if (!owner) {
      return {
        ok: false,
        code: "USER_NOT_FOUND",
        message: "Akun tidak ditemukan.",
      };
    }
    const target = rawTargetUsername.trim().toLowerCase();
    if (!target || target === owner.username) {
      return {
        ok: false,
        code: "INVALID_TARGET",
        message: "Nama kustom hanya dapat diatur untuk pengguna lain.",
      };
    }

    const cleanedAlias = rawAlias.trim();
    if (cleanedAlias.length === 0) {
      delete owner.aliases[target];
      this.onAliasChanged?.(owner.username, target, null);
    } else if (cleanedAlias.length > MAX_ALIAS_LENGTH) {
      return {
        ok: false,
        code: "INVALID_ALIAS",
        message: `Nama kustom maksimal ${MAX_ALIAS_LENGTH} karakter.`,
      };
    } else {
      owner.aliases[target] = cleanedAlias;
      this.onAliasChanged?.(owner.username, target, cleanedAlias);
    }

    this.onUsersChanged?.();
    return { ok: true, data: { aliases: { ...owner.aliases } } };
  }

  private createSession(username: string, rememberMe: boolean): string {
    const token = generateSecureToken();
    const ttl = rememberMe ? SESSION_TTL_LONG_MS : SESSION_TTL_SHORT_MS;
    const expiresAt = Date.now() + ttl;
    this.sessions.set(token, {
      username,
      expiresAt,
    });
    this.onSessionChanged?.({
      action: "upsert",
      session: { token, kind: "user", username, expiresAt },
    });
    return token;
  }

  private toOwnerProfile(account: PersistedUser): OwnerUserProfile {
    return {
      username: account.username,
      displayName: account.displayName,
      avatarUrl: account.avatarUrl,
      avatarColor: account.avatarColor,
      aliases: { ...account.aliases },
    };
  }
}
