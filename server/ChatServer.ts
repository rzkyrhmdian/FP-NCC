import { Context } from "@oak/oak";
import AuthService, { PublicUserProfile } from "./AuthService.ts";
import {
  ChatStorage,
  MemoryStorage,
  MessageImage,
  MessageReplyRef,
  PersistedPoll,
  PersistedState,
} from "./ChatStorage.ts";

export interface ClientSocket {
  readonly readyState: number;
  onopen: ((ev: Event) => unknown) | null;
  onclose: ((ev: CloseEvent) => unknown) | null;
  onmessage: ((ev: MessageEvent) => unknown) | null;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

type ManagedSocket = ClientSocket & { username?: string };
type AppEvent = { event: string; [key: string]: unknown };

export type Poll = {
  id: string;
  question: string;
  options: string[];
  votes: Record<string, string[]>;
  allowMultiple?: boolean;
  votedUsers: Set<string>;
  createdBy: string;
  room: string;
  status: "open" | "closed";
  createdAt: number;
  closedAt?: number;
};

export type SerializedPoll = PersistedPoll;

export type ChatMessage = {
  id: string;
  username: string;
  message: string;
  room: string;
  timestamp: number;
  type: "chat" | "system";
  image?: MessageImage;
  replyTo?: MessageReplyRef;
  poll?: SerializedPoll;
};

export type RoomSummary = {
  name: string;
  kind: "group" | "dm";
  memberCount: number;
  hasActivePoll: boolean;
  peer?: PublicUserProfile;
};

export type UserSummary = {
  username: string;
  displayName: string;
  avatarUrl: string | null;
  avatarColor: string;
  room: string;
};

export type ServerStats = {
  onlineUsers: number;
  roomsCount: number;
  activePolls: number;
};

type Room = {
  name: string;
  kind: "group" | "dm";
  participants?: string[];
  members: Set<string>;
  typingUsers: Set<string>;
  poll: Poll | null;
  messages: ChatMessage[];
};

export type ChatServerOptions = {
  storage?: ChatStorage;
  authService?: AuthService;
  persistDebounceMs?: number;
  rateLimitMaxEvents?: number;
  rateLimitWindowMs?: number;
};

const MAX_ROOM_MESSAGES = 100;
const MAX_USERNAME_LENGTH = 30;
const MAX_ROOM_NAME_LENGTH = 32;
const MAX_MESSAGE_LENGTH = 1000;
const MAX_POLL_QUESTION_LENGTH = 200;
const MAX_POLL_OPTIONS = 8;
const MAX_POLL_OPTION_LENGTH = 80;
const MAX_IMAGE_BYTES = 512 * 1024;
const ROOM_NAME_PATTERN = /^[a-z0-9][a-z0-9-_]{0,31}$/;
const IMAGE_URL_PATTERN = /^\/uploads\/images\/[a-f0-9-]+\.(webp|jpg|png)$/;
const ALLOWED_IMAGE_MIME = new Set(["image/webp", "image/jpeg", "image/png"]);
const WS_OPEN = 1;

export function getCookieValue(
  cookieHeader: string | null,
  name: string,
): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return null;
}

function validateImagePayload(raw: unknown): MessageImage | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.url !== "string" ||
    !IMAGE_URL_PATTERN.test(obj.url) ||
    typeof obj.width !== "number" ||
    !Number.isFinite(obj.width) ||
    obj.width <= 0 ||
    obj.width > 4096 ||
    typeof obj.height !== "number" ||
    !Number.isFinite(obj.height) ||
    obj.height <= 0 ||
    obj.height > 4096 ||
    typeof obj.sizeBytes !== "number" ||
    !Number.isFinite(obj.sizeBytes) ||
    obj.sizeBytes <= 0 ||
    obj.sizeBytes > MAX_IMAGE_BYTES ||
    typeof obj.mimeType !== "string" ||
    !ALLOWED_IMAGE_MIME.has(obj.mimeType)
  ) {
    return null;
  }

  const image: MessageImage = {
    url: obj.url,
    width: Math.round(obj.width),
    height: Math.round(obj.height),
    sizeBytes: Math.round(obj.sizeBytes),
    mimeType: obj.mimeType,
  };

  if (
    typeof obj.originalSizeBytes === "number" &&
    Number.isFinite(obj.originalSizeBytes) &&
    obj.originalSizeBytes > 0
  ) {
    image.originalSizeBytes = Math.round(obj.originalSizeBytes);
  }
  return image;
}

export default class ChatServer {
  private rooms: Map<string, Room> = new Map([
    [
      "global",
      {
        name: "global",
        kind: "group",
        members: new Set(),
        typingUsers: new Set(),
        poll: null,
        messages: [],
      },
    ],
  ]);
  private userRooms = new Map<string, string>();
  private connectedClients = new Map<string, ManagedSocket>();
  private rateLimitLog = new Map<string, number[]>();

  private storage: ChatStorage;
  private authService?: AuthService;
  private persistDebounceMs: number;
  private rateLimitMaxEvents: number;
  private rateLimitWindowMs: number;
  private persistTimer: number | null = null;
  private pendingPersist: Promise<void> = Promise.resolve();

  constructor(options: ChatServerOptions = {}) {
    this.storage = options.storage ?? new MemoryStorage();
    this.authService = options.authService;
    this.persistDebounceMs = options.persistDebounceMs ?? 150;
    this.rateLimitMaxEvents = options.rateLimitMaxEvents ?? 25;
    this.rateLimitWindowMs = options.rateLimitWindowMs ?? 5000;
  }

  public async init(): Promise<void> {
    if (this.authService) {
      if (this.storage.usesGranularWrites) {
        this.authService.setGranularHooks({
          onUserUpserted: (user) =>
            this.persistGranular(() => this.storage.upsertUser!(user)),
          onAliasChanged: (owner, target, alias) =>
            this.persistGranular(() =>
              this.storage.setUserAlias!(owner, target, alias)
            ),
          onSessionChanged: (change) => {
            if (change.action === "upsert") {
              this.persistGranular(() =>
                this.storage.upsertSession!(change.session)
              );
            } else {
              this.persistGranular(() =>
                this.storage.deleteSession!(change.token)
              );
            }
          },
        });
      } else {
        this.authService.setOnUsersChanged(() => this.schedulePersist());
        this.authService.setGranularHooks({
          onSessionChanged: () => this.schedulePersist(),
        });
      }
    }

    const saved = await this.storage.load();
    if (!saved) {
      if (this.storage.usesGranularWrites) {
        await this.storage.upsertRoom?.({ name: "global", kind: "group" });
      }
      return;
    }

    if (this.authService && Array.isArray(saved.users)) {
      this.authService.hydrateUsers(saved.users);
    }
    if (this.authService && Array.isArray(saved.sessions)) {
      this.authService.hydrateSessions(saved.sessions);
    }

    if (!Array.isArray(saved.rooms)) return;

    for (const savedRoom of saved.rooms) {
      if (!savedRoom || typeof savedRoom.name !== "string") {
        continue;
      }
      const isPersistedDm = savedRoom.kind === "dm" &&
        savedRoom.name.startsWith("dm:") &&
        Array.isArray(savedRoom.participants) &&
        savedRoom.participants.length === 2;
      if (!isPersistedDm && !ROOM_NAME_PATTERN.test(savedRoom.name)) {
        continue;
      }

      const hydratedMessages: ChatMessage[] = Array.isArray(savedRoom.messages)
        ? savedRoom.messages
          .filter(
            (m) =>
              m &&
              typeof m.username === "string" &&
              typeof m.message === "string" &&
              typeof m.timestamp === "number",
          )
          .slice(-MAX_ROOM_MESSAGES)
          .map((m) => {
            const img = validateImagePayload(m.image);
            const replyTo = m.replyTo &&
                typeof m.replyTo === "object" &&
                typeof m.replyTo.id === "string" &&
                typeof m.replyTo.username === "string" &&
                typeof m.replyTo.preview === "string"
              ? {
                id: m.replyTo.id,
                username: m.replyTo.username,
                preview: m.replyTo.preview,
                ...(m.replyTo.hasImage ? { hasImage: true } : {}),
              }
              : undefined;

            const hydratedMsgPoll = m.poll
              ? this.hydrateSerializedPoll(m.poll, savedRoom.name)
              : null;

            return {
              id: typeof m.id === "string" && m.id ? m.id : crypto.randomUUID(),
              username: m.username,
              message: m.message,
              room: savedRoom.name,
              timestamp: m.timestamp,
              type: m.type === "system" ? "system" : "chat",
              ...(img ? { image: img } : {}),
              ...(replyTo ? { replyTo } : {}),
              ...(hydratedMsgPoll ? { poll: hydratedMsgPoll } : {}),
            };
          })
        : [];

      const hydratedPoll: Poll | null = savedRoom.poll
        ? this.hydratePoll(savedRoom.poll, savedRoom.name)
        : null;

      const isDm = savedRoom.kind === "dm" &&
        Array.isArray(savedRoom.participants) &&
        savedRoom.participants.length === 2;
      const participants = isDm
        ? savedRoom.participants!.filter((p): p is string => typeof p === "string")
        : undefined;

      this.rooms.set(savedRoom.name, {
        name: savedRoom.name,
        kind: isDm && participants?.length === 2 ? "dm" : "group",
        ...(isDm && participants?.length === 2 ? { participants } : {}),
        members: new Set(),
        typingUsers: new Set(),
        poll: hydratedPoll,
        messages: hydratedMessages,
      });
    }

    const hadSavedGlobal = saved.rooms.some((r) => r?.name === "global");
    if (!this.rooms.has("global")) {
      this.rooms.set("global", {
        name: "global",
        kind: "group",
        members: new Set(),
        typingUsers: new Set(),
        poll: null,
        messages: [],
      });
    }
    if (this.storage.usesGranularWrites && !hadSavedGlobal) {
      await this.storage.upsertRoom?.({ name: "global", kind: "group" });
    }
  }

  private hydrateSerializedPoll(
    raw: PersistedPoll,
    roomName: string,
  ): SerializedPoll | null {
    const poll = this.hydratePoll(raw, roomName);
    return poll ? this.serializePoll(poll) : null;
  }

  private hydratePoll(raw: PersistedPoll, roomName: string): Poll | null {
    if (
      !raw ||
      typeof raw.id !== "string" ||
      typeof raw.question !== "string" ||
      !Array.isArray(raw.options) ||
      raw.options.length < 2
    ) {
      return null;
    }
    const votedUsers = new Set<string>();
    const normalizedVotes: Record<string, string[]> = {};
    for (const opt of raw.options) {
      const voters = Array.isArray(raw.votes?.[opt])
        ? raw.votes[opt].filter((v): v is string => typeof v === "string")
        : [];
      normalizedVotes[opt] = voters;
      for (const voter of voters) {
        votedUsers.add(voter);
      }
    }
    return {
      id: raw.id,
      question: raw.question,
      options: [...raw.options],
      votes: normalizedVotes,
      votedUsers,
      ...(raw.allowMultiple ? { allowMultiple: true } : {}),
      createdBy: typeof raw.createdBy === "string" ? raw.createdBy : "Unknown",
      room: roomName,
      status: raw.status === "closed" ? "closed" : "open",
      createdAt: typeof raw.createdAt === "number" ? raw.createdAt : Date.now(),
      ...(typeof raw.closedAt === "number" ? { closedAt: raw.closedAt } : {}),
    };
  }

  private canAccessRoom(username: string, room: Room | undefined): boolean {
    if (!room) return false;
    if (room.kind !== "dm") return true;
    return Boolean(room.participants?.includes(username));
  }

  private roomHasOpenPoll(room: Room): boolean {
    if (room.messages.some((m) => m.poll && m.poll.status === "open")) {
      return true;
    }
    return Boolean(room.poll && room.poll.status === "open");
  }

  public getStats(): ServerStats {
    let activePolls = 0;
    for (const room of this.rooms.values()) {
      if (this.roomHasOpenPoll(room)) {
        activePolls += 1;
      }
    }
    return {
      onlineUsers: this.connectedClients.size,
      roomsCount: this.rooms.size,
      activePolls,
    };
  }

  public async flush(): Promise<void> {
    if (this.persistTimer !== null) {
      clearTimeout(this.persistTimer);
      this.persistTimer = null;
      await this.writeStateNow();
    } else {
      await this.pendingPersist;
    }
  }

  public async dispose(): Promise<void> {
    await this.flush();
  }

  public notifyProfileUpdated(username: string): void {
    if (!this.authService) return;
    const profile = this.authService.getPublicProfile(username);
    this.broadcast({ event: "profile-updated", profile });
    this.broadcastUsers();
  }

  public async handleConnection(ctx: Context): Promise<void> {
    const socket = await ctx.upgrade() as ManagedSocket;

    if (this.authService) {
      const cookieHeader = ctx.request.headers.get("cookie");
      const pageToken = getCookieValue(cookieHeader, "fp_page_token") ??
        ctx.request.headers.get("x-page-token");
      const sessionToken = getCookieValue(cookieHeader, "fp_session_token") ??
        ctx.request.url.searchParams.get("token");

      if (!this.authService.isPageUnlocked(pageToken)) {
        socket.close(1008, "Kata sandi halaman belum diverifikasi");
        return;
      }

      const user = this.authService.getSessionUser(sessionToken);
      if (!user) {
        socket.close(1008, "Sesi login tidak valid atau kedaluwarsa");
        return;
      }

      this.attachClient(user.username, socket, { replaceExisting: true });
      return;
    }

    const rawUsername = ctx.request.url.searchParams.get("username");
    this.attachClient(rawUsername, socket);
  }

  public attachClient(
    rawUsername: string | null,
    socket: ManagedSocket,
    options: { replaceExisting?: boolean } = {},
  ): boolean {
    const username = rawUsername?.trim() ?? "";

    if (
      !username ||
      username.length > MAX_USERNAME_LENGTH ||
      username.toLowerCase() === "system"
    ) {
      socket.close(1008, `Username ${username} is already taken or invalid`);
      return false;
    }

    const existingKey = this.findActiveUsername(username);
    if (existingKey) {
      if (!options.replaceExisting) {
        socket.close(1008, `Username ${username} is already taken or invalid`);
        return false;
      }
      const oldSocket = this.connectedClients.get(existingKey);
      if (oldSocket) {
        oldSocket.onclose = null;
        oldSocket.onmessage = null;
        oldSocket.close(4001, "Sesi dibuka di jendela baru");
      }
      this.connectedClients.delete(existingKey);
      const oldRoom = this.userRooms.get(existingKey);
      if (oldRoom) {
        this.rooms.get(oldRoom)?.members.delete(existingKey);
        this.userRooms.delete(existingKey);
      }
      for (const r of this.rooms.values()) {
        r.members.delete(existingKey);
        r.typingUsers.delete(existingKey);
      }
    }

    socket.username = username;
    socket.onclose = () => this.clientDisconnected(username);
    socket.onmessage = (m) => this.handleMessage(username, m);

    this.connectedClients.set(username, socket);
    console.log(`New client connected: ${username}`);

    const onReady = () => {
      if (this.connectedClients.get(username) !== socket) return;

      this.rooms.get("global")?.members.add(username);
      this.userRooms.set(username, "global");

      this.broadcastUsers();
      this.broadcastRooms();
      this.sendRoomState(socket, "global", username);
      if (!existingKey) {
        const display = this.resolvePublicName(username);
        this.broadcastSystemMessage(
          "global",
          `${display} bergabung ke room #global`,
        );
      }
    };

    if (socket.readyState === WS_OPEN) {
      onReady();
    } else {
      socket.onopen = onReady;
    }
    return true;
  }

  private findActiveUsername(candidate: string): string | null {
    const lowered = candidate.toLowerCase();
    for (const existing of this.connectedClients.keys()) {
      if (existing.toLowerCase() === lowered) {
        return existing;
      }
    }
    return null;
  }

  private resolvePublicName(username: string): string {
    if (!this.authService) return username;
    return this.authService.getPublicProfile(username).displayName || username;
  }

  private isRateLimited(username: string): boolean {
    const now = Date.now();
    const cutoff = now - this.rateLimitWindowMs;
    const history = (this.rateLimitLog.get(username) ?? []).filter(
      (ts) => ts > cutoff,
    );
    if (history.length >= this.rateLimitMaxEvents) {
      this.rateLimitLog.set(username, history);
      return true;
    }
    history.push(now);
    this.rateLimitLog.set(username, history);
    return false;
  }

  private sendError(username: string, code: string, message: string): void {
    const socket = this.connectedClients.get(username);
    if (socket && socket.readyState === WS_OPEN) {
      socket.send(JSON.stringify({ event: "error", code, message }));
    }
  }

  private clearTyping(username: string, roomName: string): void {
    const room = this.rooms.get(roomName);
    if (!room || !room.typingUsers.has(username)) return;
    room.typingUsers.delete(username);
    this.broadcastToRoomExcept(roomName, username, {
      event: "user-typing",
      username,
      room: roomName,
      isTyping: false,
    });
  }

  private handleMessage(username: string, message: MessageEvent): void {
    if (typeof message.data !== "string") {
      return;
    }

    let data: Record<string, unknown>;
    try {
      const parsed = JSON.parse(message.data);
      if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed) ||
        typeof parsed.event !== "string"
      ) {
        this.sendError(
          username,
          "INVALID_PAYLOAD",
          "Format pesan tidak valid.",
        );
        return;
      }
      data = parsed as Record<string, unknown>;
    } catch {
      this.sendError(username, "INVALID_JSON", "Payload JSON tidak valid.");
      return;
    }

    if (data.event === "ping") {
      const socket = this.connectedClients.get(username);
      if (socket && socket.readyState === WS_OPEN) {
        socket.send(JSON.stringify({ event: "pong", timestamp: Date.now() }));
      }
      return;
    }

    if (data.event === "typing") {
      if (typeof data.isTyping !== "boolean") return;
      const roomName = this.userRooms.get(username) || "global";
      const room = this.rooms.get(roomName);
      if (!room) return;

      if (data.isTyping) {
        room.typingUsers.add(username);
      } else {
        room.typingUsers.delete(username);
      }
      this.broadcastToRoomExcept(roomName, username, {
        event: "user-typing",
        username,
        room: roomName,
        isTyping: data.isTyping,
      });
      return;
    }

    if (this.isRateLimited(username)) {
      this.sendError(
        username,
        "RATE_LIMITED",
        "Terlalu banyak aktivitas dalam waktu singkat. Tunggu sebentar.",
      );
      return;
    }

    switch (data.event) {
      case "send-message": {
        const rawText = typeof data.message === "string" ? data.message : "";
        const trimmedMessage = rawText.trim();
        if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
          this.sendError(
            username,
            "MESSAGE_TOO_LONG",
            `Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`,
          );
          return;
        }

        let validImage: MessageImage | undefined;
        if (data.image !== undefined && data.image !== null) {
          const parsedImg = validateImagePayload(data.image);
          if (!parsedImg) {
            this.sendError(
              username,
              "INVALID_IMAGE",
              "Lampiran gambar tidak valid atau melebihi batas ukuran.",
            );
            return;
          }
          validImage = parsedImg;
        }

        if (trimmedMessage.length === 0 && !validImage) {
          return;
        }

        const room = this.userRooms.get(username) || "global";
        this.clearTyping(username, room);

        const roomObj = this.rooms.get(room);
        if (!this.canAccessRoom(username, roomObj)) {
          return;
        }
        let replyTo: MessageReplyRef | undefined;
        if (typeof data.replyToId === "string" && data.replyToId && roomObj) {
          const target = roomObj.messages.find((m) => m.id === data.replyToId);
          if (target) {
            const previewText = target.poll
              ? `[Polling] ${target.poll.question}`
              : target.message;
            replyTo = {
              id: target.id,
              username: target.username,
              preview: previewText.slice(0, 120),
              ...(target.image ? { hasImage: true } : {}),
            };
          }
        }

        const chatMsg: ChatMessage = {
          id: crypto.randomUUID(),
          username,
          message: trimmedMessage,
          room,
          timestamp: Date.now(),
          type: "chat",
          ...(validImage ? { image: validImage } : {}),
          ...(replyTo ? { replyTo } : {}),
        };

        if (roomObj) {
          roomObj.messages.push(chatMsg);
          if (roomObj.messages.length > MAX_ROOM_MESSAGES) {
            roomObj.messages.shift();
          }
          if (this.storage.usesGranularWrites && this.storage.insertMessage) {
            const insertMessage = this.storage.insertMessage.bind(this.storage);
            this.persistGranular(() => insertMessage(chatMsg));
          } else {
            this.schedulePersist();
          }
        }
        this.broadcastToRoom(room, {
          event: "send-message",
          ...chatMsg,
        });
        this.broadcastRoomActivity(room, username);
        break;
      }

      case "create-room": {
        if (typeof data.room !== "string") {
          return;
        }
        const normalized = data.room
          .trim()
          .toLowerCase()
          .replaceAll(/\s+/g, "-");
        if (
          normalized.length === 0 ||
          normalized.length > MAX_ROOM_NAME_LENGTH ||
          !ROOM_NAME_PATTERN.test(normalized)
        ) {
          this.sendError(
            username,
            "INVALID_ROOM_NAME",
            `Nama room hanya boleh huruf, angka, tanda hubung (-), atau garis bawah (_), maksimal ${MAX_ROOM_NAME_LENGTH} karakter.`,
          );
          return;
        }
        if (this.rooms.has(normalized)) {
          this.sendError(
            username,
            "ROOM_EXISTS",
            `Room #${normalized} sudah tersedia.`,
          );
          return;
        }

        this.rooms.set(normalized, {
          name: normalized,
          kind: "group",
          members: new Set(),
          typingUsers: new Set(),
          poll: null,
          messages: [],
        });
        if (this.storage.usesGranularWrites && this.storage.upsertRoom) {
          const upsertRoom = this.storage.upsertRoom.bind(this.storage);
          this.persistGranular(() =>
            upsertRoom({ name: normalized, kind: "group" })
          );
        } else {
          this.schedulePersist();
        }
        this.broadcastRooms();

        const socket = this.connectedClients.get(username);
        if (socket && socket.readyState === WS_OPEN) {
          socket.send(
            JSON.stringify({ event: "room-created", room: normalized }),
          );
        }
        break;
      }

      case "start-dm": {
        if (typeof data.targetUsername !== "string") {
          return;
        }
        const rawTarget = data.targetUsername.trim().replace(/^@/, "");
        const target = this.authService ? rawTarget.toLowerCase() : rawTarget;
        if (!target) {
          this.sendError(
            username,
            "INVALID_DM_TARGET",
            "Masukkan username pengguna tujuan terlebih dahulu.",
          );
          return;
        }
        if (target === username) {
          this.sendError(
            username,
            "INVALID_DM_TARGET",
            "Tidak dapat memulai chat personal dengan akun Anda sendiri.",
          );
          return;
        }

        const targetExists = this.authService
          ? Boolean(this.authService.getAllPublicProfiles()[target])
          : this.connectedClients.has(target);
        if (!targetExists) {
          this.sendError(
            username,
            "USER_NOT_FOUND",
            `Pengguna @${target} tidak ditemukan.`,
          );
          return;
        }

        const pair = [username, target].sort();
        const dmRoomName = `dm:${pair[0]}__${pair[1]}`;
        if (!this.rooms.has(dmRoomName)) {
          this.rooms.set(dmRoomName, {
            name: dmRoomName,
            kind: "dm",
            participants: pair,
            members: new Set(),
            typingUsers: new Set(),
            poll: null,
            messages: [],
          });
          if (this.storage.usesGranularWrites && this.storage.upsertRoom) {
            const upsertRoom = this.storage.upsertRoom.bind(this.storage);
            this.persistGranular(() =>
              upsertRoom({
                name: dmRoomName,
                kind: "dm",
                participants: pair,
              })
            );
          } else {
            this.schedulePersist();
          }
          this.broadcastRooms();
        }

        const socket = this.connectedClients.get(username);
        if (socket && socket.readyState === WS_OPEN) {
          socket.send(
            JSON.stringify({ event: "dm-ready", room: dmRoomName }),
          );
        }
        break;
      }

      case "switch-room": {
        const targetRoomName = typeof data.room === "string" ? data.room : "";
        const targetRoom = targetRoomName
          ? this.rooms.get(targetRoomName)
          : undefined;
        if (!targetRoom || !this.canAccessRoom(username, targetRoom)) {
          this.sendError(
            username,
            "ROOM_NOT_FOUND",
            "Room tujuan tidak ditemukan atau tidak dapat diakses.",
          );
          return;
        }
        const prevRoom = this.userRooms.get(username);
        const prevRoomObj = prevRoom ? this.rooms.get(prevRoom) : undefined;
        if (prevRoom && prevRoom !== targetRoomName) {
          this.clearTyping(username, prevRoom);
          prevRoomObj?.members.delete(username);
        }

        this.userRooms.set(username, targetRoomName);
        targetRoom.members.add(username);

        const socket = this.connectedClients.get(username);
        if (socket) {
          this.sendRoomState(socket, targetRoomName, username);
        }

        if (prevRoom && prevRoom !== targetRoomName) {
          this.broadcastRooms();
          this.broadcastUsers();
          const display = this.resolvePublicName(username);
          if (prevRoomObj && prevRoomObj.kind !== "dm" && targetRoom.kind !== "dm") {
            this.broadcastSystemMessage(
              prevRoom,
              `${display} pindah ke room #${targetRoomName}`,
            );
          }
          if (targetRoom.kind !== "dm") {
            this.broadcastSystemMessage(
              targetRoomName,
              `${display} bergabung ke room #${targetRoomName}`,
            );
          }
        }
        break;
      }

      case "create-poll": {
        const targetRoomObj = typeof data.room === "string"
          ? this.rooms.get(data.room)
          : undefined;
        if (
          typeof data.question !== "string" ||
          !Array.isArray(data.options) ||
          !targetRoomObj ||
          !this.canAccessRoom(username, targetRoomObj)
        ) {
          this.sendError(
            username,
            "INVALID_POLL",
            "Data polling tidak lengkap.",
          );
          return;
        }

        const question = data.question.trim();
        if (
          question.length === 0 ||
          question.length > MAX_POLL_QUESTION_LENGTH
        ) {
          this.sendError(
            username,
            "INVALID_POLL",
            `Pertanyaan polling harus 1 sampai ${MAX_POLL_QUESTION_LENGTH} karakter.`,
          );
          return;
        }

        const seen = new Set<string>();
        const options: string[] = [];
        for (const rawOpt of data.options) {
          if (typeof rawOpt !== "string") continue;
          const cleaned = rawOpt.trim();
          if (
            cleaned.length === 0 ||
            cleaned.length > MAX_POLL_OPTION_LENGTH
          ) {
            continue;
          }
          const key = cleaned.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            options.push(cleaned);
          }
        }

        if (options.length < 2 || options.length > MAX_POLL_OPTIONS) {
          this.sendError(
            username,
            "INVALID_POLL",
            `Polling membutuhkan 2 sampai ${MAX_POLL_OPTIONS} opsi unik (masing-masing maksimal ${MAX_POLL_OPTION_LENGTH} karakter).`,
          );
          return;
        }

        const allowMultiple = Boolean(data.allowMultiple);
        const now = Date.now();
        const newPoll: Poll = {
          id: crypto.randomUUID(),
          question,
          options,
          votes: Object.fromEntries(options.map((opt) => [opt, []])),
          ...(allowMultiple ? { allowMultiple: true } : {}),
          createdBy: username,
          room: targetRoomObj.name,
          votedUsers: new Set(),
          status: "open",
          createdAt: now,
        };
        const serializedPoll = this.serializePoll(newPoll);
        targetRoomObj.poll = newPoll;

        const pollMsg: ChatMessage = {
          id: crypto.randomUUID(),
          username,
          message: "",
          room: targetRoomObj.name,
          timestamp: now,
          type: "chat",
          poll: serializedPoll,
        };
        targetRoomObj.messages.push(pollMsg);
        if (targetRoomObj.messages.length > MAX_ROOM_MESSAGES) {
          targetRoomObj.messages.shift();
        }
        if (
          this.storage.usesGranularWrites &&
          this.storage.upsertPoll &&
          this.storage.insertMessage
        ) {
          const upsertPoll = this.storage.upsertPoll.bind(this.storage);
          const insertMessage = this.storage.insertMessage.bind(this.storage);
          const pollCopy = structuredClone(serializedPoll);
          const msgCopy = structuredClone(pollMsg);
          this.persistGranular(async () => {
            await upsertPoll(pollCopy);
            await insertMessage(msgCopy);
          });
        } else {
          this.schedulePersist();
        }

        this.broadcastToRoom(targetRoomObj.name, {
          event: "send-message",
          ...pollMsg,
        });
        this.broadcastToRoom(targetRoomObj.name, {
          event: "poll-created",
          poll: serializedPoll,
          room: targetRoomObj.name,
        });
        this.broadcastRooms();
        this.broadcastRoomActivity(targetRoomObj.name, username);
        break;
      }

      case "vote": {
        if (typeof data.option !== "string" || typeof data.room !== "string") {
          return;
        }
        const roomObj = this.rooms.get(data.room);
        if (!roomObj || !this.canAccessRoom(username, roomObj)) {
          return;
        }

        const requestedPollId = typeof data.pollId === "string" && data.pollId
          ? data.pollId
          : null;
        let targetMsg: ChatMessage | undefined;
        for (let i = roomObj.messages.length - 1; i >= 0; i--) {
          const m = roomObj.messages[i];
          if (m.poll && (!requestedPollId || m.poll.id === requestedPollId)) {
            targetMsg = m;
            break;
          }
        }

        const pollObj: SerializedPoll | null = targetMsg?.poll ??
          (roomObj.poll && (!requestedPollId || roomObj.poll.id === requestedPollId)
            ? this.serializePoll(roomObj.poll)
            : null);

        if (!pollObj || !pollObj.options.includes(data.option)) {
          return;
        }
        if (pollObj.status === "closed") {
          this.sendError(
            username,
            "POLL_CLOSED",
            "Polling ini sudah ditutup dan tidak menerima suara baru.",
          );
          return;
        }

        if (pollObj.allowMultiple) {
          const alreadyVotedOption = pollObj.votes[data.option].includes(username);
          if (alreadyVotedOption) {
            pollObj.votes[data.option] = pollObj.votes[data.option].filter(
              (v) => v !== username,
            );
          } else {
            pollObj.votes[data.option].push(username);
          }
        } else {
          let currentChoice: string | null = null;
          for (const [opt, voters] of Object.entries(pollObj.votes)) {
            if (voters.includes(username)) {
              currentChoice = opt;
              break;
            }
          }

          if (currentChoice === data.option) {
            return;
          }

          if (currentChoice !== null) {
            pollObj.votes[currentChoice] = pollObj.votes[currentChoice].filter(
              (v) => v !== username,
            );
          }

          pollObj.votes[data.option].push(username);
        }

        if (targetMsg) {
          targetMsg.poll = pollObj;
        }
        if (roomObj.poll && roomObj.poll.id === pollObj.id) {
          roomObj.poll.votes = pollObj.votes;
          const hasAnyVote = Object.values(pollObj.votes).some((voters) =>
            voters.includes(username)
          );
          if (hasAnyVote) {
            roomObj.poll.votedUsers.add(username);
          } else {
            roomObj.poll.votedUsers.delete(username);
          }
        }

        if (
          this.storage.usesGranularWrites &&
          this.storage.replaceUserPollVotes
        ) {
          const replaceUserPollVotes = this.storage.replaceUserPollVotes.bind(
            this.storage,
          );
          const selectedOptions = Object.entries(pollObj.votes)
            .filter(([, voters]) => voters.includes(username))
            .map(([opt]) => opt);
          const pollId = pollObj.id;
          this.persistGranular(() =>
            replaceUserPollVotes(pollId, username, selectedOptions)
          );
        } else {
          this.schedulePersist();
        }

        this.broadcastToRoom(data.room, {
          event: "poll-updated",
          poll: pollObj,
          room: data.room,
        });
        break;
      }

      case "close-poll": {
        if (typeof data.room !== "string") {
          return;
        }
        const roomObj = this.rooms.get(data.room);
        if (!roomObj || !this.canAccessRoom(username, roomObj)) {
          return;
        }

        const requestedPollId = typeof data.pollId === "string" && data.pollId
          ? data.pollId
          : null;
        let targetMsg: ChatMessage | undefined;
        for (let i = roomObj.messages.length - 1; i >= 0; i--) {
          const m = roomObj.messages[i];
          if (m.poll && (!requestedPollId || m.poll.id === requestedPollId)) {
            targetMsg = m;
            break;
          }
        }

        const pollObj: SerializedPoll | null = targetMsg?.poll ??
          (roomObj.poll && (!requestedPollId || roomObj.poll.id === requestedPollId)
            ? this.serializePoll(roomObj.poll)
            : null);

        if (!pollObj || pollObj.status === "closed") {
          return;
        }
        if (pollObj.createdBy !== username) {
          this.sendError(
            username,
            "FORBIDDEN",
            "Hanya pembuat polling yang dapat menutup polling ini.",
          );
          return;
        }

        pollObj.status = "closed";
        pollObj.closedAt = Date.now();

        if (targetMsg) {
          targetMsg.poll = pollObj;
        }
        if (roomObj.poll && roomObj.poll.id === pollObj.id) {
          roomObj.poll.status = "closed";
          roomObj.poll.closedAt = pollObj.closedAt;
        }

        if (this.storage.usesGranularWrites && this.storage.upsertPoll) {
          const upsertPoll = this.storage.upsertPoll.bind(this.storage);
          const pollCopy = structuredClone(pollObj);
          this.persistGranular(() => upsertPoll(pollCopy));
        } else {
          this.schedulePersist();
        }

        this.broadcastToRoom(data.room, {
          event: "poll-updated",
          poll: pollObj,
          room: data.room,
        });
        this.broadcastRooms();
        break;
      }
    }
  }

  private persistGranular(task: () => Promise<void>): void {
    const next = this.pendingPersist
      .catch(() => {})
      .then(() => task())
      .catch((err) => {
        console.error("Failed to persist relational update:", err);
      });
    this.pendingPersist = next;
  }

  private schedulePersist(): void {
    if (this.storage.usesGranularWrites) {
      return;
    }
    if (this.persistDebounceMs <= 0) {
      this.pendingPersist = this.writeStateNow();
      return;
    }
    if (this.persistTimer !== null) {
      clearTimeout(this.persistTimer);
    }
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      this.pendingPersist = this.writeStateNow();
    }, this.persistDebounceMs);
  }

  private writeStateNow(): Promise<void> {
    const state: PersistedState = {
      version: 2,
      rooms: [...this.rooms.values()].map((room) => ({
        name: room.name,
        ...(room.kind === "dm" ? { kind: "dm" as const } : {}),
        ...(room.participants ? { participants: room.participants } : {}),
        poll: room.poll ? this.serializePoll(room.poll) : null,
        messages: room.messages,
      })),
      ...(this.authService
        ? {
          users: this.authService.exportUsers(),
          sessions: this.authService.exportSessions(),
        }
        : {}),
    };
    return this.storage.save(state);
  }

  private resolvePeerProfile(room: Room, viewer: string): PublicUserProfile | undefined {
    if (room.kind !== "dm" || !room.participants) return undefined;
    const peerUsername = room.participants.find((p) => p !== viewer);
    if (!peerUsername) return undefined;
    if (this.authService) {
      return this.authService.getPublicProfile(peerUsername);
    }
    return {
      username: peerUsername,
      displayName: peerUsername,
      avatarUrl: null,
      avatarColor: "#334155",
    };
  }

  private sendRoomState(
    socket: ManagedSocket,
    roomName: string,
    viewerUsername?: string,
  ): void {
    const room = this.rooms.get(roomName);
    if (!room || socket.readyState !== WS_OPEN) return;

    const profiles: Record<string, PublicUserProfile> = this.authService
      ? this.authService.getAllPublicProfiles()
      : {};
    const peer = viewerUsername
      ? this.resolvePeerProfile(room, viewerUsername)
      : undefined;

    socket.send(
      JSON.stringify({
        event: "room-state",
        room: roomName,
        roomKind: room.kind,
        ...(peer ? { peer } : {}),
        messages: room.messages,
        poll: room.poll ? this.serializePoll(room.poll) : null,
        memberCount: room.kind === "dm" ? 2 : room.members.size,
        profiles,
      }),
    );
  }

  private serializePoll(poll: Poll): SerializedPoll {
    return {
      id: poll.id,
      question: poll.question,
      options: poll.options,
      ...(poll.allowMultiple ? { allowMultiple: true } : {}),
      createdBy: poll.createdBy,
      votes: poll.votes,
      room: poll.room,
      status: poll.status,
      createdAt: poll.createdAt,
      ...(typeof poll.closedAt === "number" ? { closedAt: poll.closedAt } : {}),
    };
  }

  private clientDisconnected(username: string): void {
    this.connectedClients.delete(username);
    this.rateLimitLog.delete(username);
    const room = this.userRooms.get(username);
    if (room) {
      this.clearTyping(username, room);
      this.rooms.get(room)?.members.delete(username);
      this.userRooms.delete(username);
    }
    for (const r of this.rooms.values()) {
      r.members.delete(username);
      r.typingUsers.delete(username);
    }
    this.broadcastUsers();
    this.broadcastRooms();
    if (room) {
      const roomObj = this.rooms.get(room);
      if (roomObj && roomObj.kind !== "dm") {
        const display = this.resolvePublicName(username);
        this.broadcastSystemMessage(room, `${display} keluar dari chat`);
      }
    }
    console.log(`Client ${username} disconnected`);
  }

  private broadcastSystemMessage(room: string, message: string): void {
    this.broadcastToRoom(room, {
      event: "send-message",
      id: crypto.randomUUID(),
      username: "System",
      message,
      room,
      timestamp: Date.now(),
      type: "system",
    });
  }

  private broadcastRooms(): void {
    for (const [viewer, client] of this.connectedClients.entries()) {
      if (client.readyState !== WS_OPEN) continue;
      const rooms: RoomSummary[] = [];
      for (const room of this.rooms.values()) {
        if (!this.canAccessRoom(viewer, room)) continue;
        const peer = this.resolvePeerProfile(room, viewer);
        rooms.push({
          name: room.name,
          kind: room.kind,
          memberCount: room.kind === "dm" ? 2 : room.members.size,
          hasActivePoll: this.roomHasOpenPoll(room),
          ...(peer ? { peer } : {}),
        });
      }
      client.send(JSON.stringify({ event: "update-rooms", rooms }));
    }
  }

  private broadcastUsers(): void {
    const usernames = [...this.connectedClients.keys()];
    const users: UserSummary[] = usernames.map((username) => {
      const profile = this.authService?.getPublicProfile(username);
      const activeRoomName = this.userRooms.get(username) || "global";
      const activeRoom = this.rooms.get(activeRoomName);
      return {
        username,
        displayName: profile?.displayName ?? username,
        avatarUrl: profile?.avatarUrl ?? null,
        avatarColor: profile?.avatarColor ?? "#334155",
        room: activeRoom?.kind === "dm" ? "" : activeRoomName,
      };
    });
    this.broadcast({ event: "update-users", usernames, users });
  }

  private broadcastRoomActivity(room: string, sender: string): void {
    const roomObj = this.rooms.get(room);
    if (!roomObj) return;
    const payload = JSON.stringify({
      event: "room-activity",
      room,
      from: sender,
    });
    for (const [username, client] of this.connectedClients.entries()) {
      if (
        username !== sender &&
        this.userRooms.get(username) !== room &&
        this.canAccessRoom(username, roomObj) &&
        client.readyState === WS_OPEN
      ) {
        client.send(payload);
      }
    }
  }

  private broadcast(message: AppEvent): void {
    const messageString = JSON.stringify(message);
    for (const client of this.connectedClients.values()) {
      if (client.readyState === WS_OPEN) {
        client.send(messageString);
      }
    }
  }

  private broadcastToRoom(room: string, message: AppEvent): void {
    const messageStr = JSON.stringify(message);
    const members = this.rooms.get(room)?.members ?? new Set();

    for (const username of members) {
      const client = this.connectedClients.get(username);
      if (client && client.readyState === WS_OPEN) {
        client.send(messageStr);
      }
    }
  }

  private broadcastToRoomExcept(
    room: string,
    excludedUsername: string,
    message: AppEvent,
  ): void {
    const messageStr = JSON.stringify(message);
    const members = this.rooms.get(room)?.members ?? new Set();

    for (const username of members) {
      if (username === excludedUsername) continue;
      const client = this.connectedClients.get(username);
      if (client && client.readyState === WS_OPEN) {
        client.send(messageStr);
      }
    }
  }
}
