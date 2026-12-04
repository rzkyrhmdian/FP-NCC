import {
  ChatStorage,
  MessageImage,
  MessageReplyRef,
  PersistedMessage,
  PersistedPoll,
  PersistedRoom,
  PersistedSession,
  PersistedState,
  PersistedUser,
} from "./ChatStorage.ts";

export type SupabaseStorageOptions = {
  url: string;
  serviceRoleKey: string;
  fetchImpl?: typeof fetch;
};

type UserRow = {
  username: string;
  display_name: string;
  password_hash: string;
  password_salt: string;
  avatar_url: string | null;
  avatar_color: string;
  created_at: number;
};

type AliasRow = {
  owner_username: string;
  target_username: string;
  alias: string;
};

type RoomRow = {
  name: string;
  kind: "group" | "dm";
  created_at: number;
};

type ParticipantRow = {
  room_name: string;
  username: string;
};

type PollRow = {
  id: string;
  room_name: string;
  question: string;
  options: string[];
  allow_multiple: boolean;
  created_by: string;
  status: "open" | "closed";
  created_at: number;
  closed_at: number | null;
};

type PollVoteRow = {
  poll_id: string;
  option_text: string;
  username: string;
};

type MessageRow = {
  id: string;
  room_name: string;
  username: string;
  message: string;
  timestamp: number;
  type: "chat" | "system";
  image: MessageImage | null;
  reply_to: MessageReplyRef | null;
  poll_id: string | null;
};

type SessionRow = {
  token: string;
  kind: "page" | "user";
  username: string | null;
  expires_at: number;
};

const PAGE_SIZE = 1000;

export class SupabaseStorage implements ChatStorage {
  public readonly usesGranularWrites = true;

  private restBaseUrl: string;
  private serviceRoleKey: string;
  private fetchImpl: typeof fetch;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(options: SupabaseStorageOptions) {
    this.restBaseUrl = `${options.url.replace(/\/+$/, "")}/rest/v1`;
    this.serviceRoleKey = options.serviceRoleKey;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  public async load(): Promise<PersistedState | null> {
    const now = Date.now();
    const [
      userRows,
      aliasRows,
      roomRows,
      participantRows,
      pollRows,
      voteRows,
      messageRows,
      sessionRows,
    ] = await Promise.all([
      this.selectAll<UserRow>("chat_users", "select=*&order=created_at.asc"),
      this.selectAll<AliasRow>("chat_user_aliases", "select=*"),
      this.selectAll<RoomRow>("chat_rooms", "select=*&order=created_at.asc"),
      this.selectAll<ParticipantRow>("chat_room_participants", "select=*"),
      this.selectAll<PollRow>("chat_polls", "select=*&order=created_at.asc"),
      this.selectAll<PollVoteRow>("chat_poll_votes", "select=*"),
      this.selectAll<MessageRow>(
        "chat_messages",
        "select=*&order=timestamp.asc",
      ),
      this.selectAll<SessionRow>(
        "chat_sessions",
        `select=*&expires_at=gt.${now}`,
      ),
    ]);

    const aliasMap = new Map<string, Record<string, string>>();
    for (const row of aliasRows) {
      let map = aliasMap.get(row.owner_username);
      if (!map) {
        map = {};
        aliasMap.set(row.owner_username, map);
      }
      map[row.target_username] = row.alias;
    }

    const users: PersistedUser[] = userRows.map((row) => ({
      username: row.username,
      displayName: row.display_name,
      passwordHash: row.password_hash,
      passwordSalt: row.password_salt,
      avatarUrl: row.avatar_url ?? null,
      avatarColor: row.avatar_color,
      aliases: aliasMap.get(row.username) ?? {},
      createdAt: Number(row.created_at),
    }));

    const votesByPoll = new Map<string, Map<string, string[]>>();
    for (const vote of voteRows) {
      let optMap = votesByPoll.get(vote.poll_id);
      if (!optMap) {
        optMap = new Map();
        votesByPoll.set(vote.poll_id, optMap);
      }
      let voters = optMap.get(vote.option_text);
      if (!voters) {
        voters = [];
        optMap.set(vote.option_text, voters);
      }
      if (!voters.includes(vote.username)) {
        voters.push(vote.username);
      }
    }

    const pollsById = new Map<string, PersistedPoll>();
    const latestPollByRoom = new Map<string, PersistedPoll>();
    for (const row of pollRows) {
      const options = Array.isArray(row.options)
        ? row.options.filter((o): o is string => typeof o === "string")
        : [];
      const optVotesMap = votesByPoll.get(row.id);
      const votes: Record<string, string[]> = {};
      for (const opt of options) {
        votes[opt] = [...(optVotesMap?.get(opt) ?? [])];
      }
      const poll: PersistedPoll = {
        id: row.id,
        question: row.question,
        options,
        votes,
        ...(row.allow_multiple ? { allowMultiple: true } : {}),
        createdBy: row.created_by,
        room: row.room_name,
        status: row.status === "closed" ? "closed" : "open",
        createdAt: Number(row.created_at),
        ...(row.closed_at !== null && row.closed_at !== undefined
          ? { closedAt: Number(row.closed_at) }
          : {}),
      };
      pollsById.set(poll.id, poll);

      const prevLatest = latestPollByRoom.get(poll.room);
      if (!prevLatest || poll.createdAt >= prevLatest.createdAt) {
        latestPollByRoom.set(poll.room, poll);
      }
    }

    const participantsByRoom = new Map<string, string[]>();
    for (const row of participantRows) {
      let list = participantsByRoom.get(row.room_name);
      if (!list) {
        list = [];
        participantsByRoom.set(row.room_name, list);
      }
      if (!list.includes(row.username)) {
        list.push(row.username);
      }
    }

    const messagesByRoom = new Map<string, PersistedMessage[]>();
    for (const row of messageRows) {
      const linkedPoll = row.poll_id ? pollsById.get(row.poll_id) : undefined;
      const msg: PersistedMessage = {
        id: row.id,
        username: row.username,
        message: row.message ?? "",
        room: row.room_name,
        timestamp: Number(row.timestamp),
        type: row.type === "system" ? "system" : "chat",
        ...(row.image ? { image: row.image } : {}),
        ...(row.reply_to ? { replyTo: row.reply_to } : {}),
        ...(linkedPoll ? { poll: structuredClone(linkedPoll) } : {}),
      };
      let list = messagesByRoom.get(row.room_name);
      if (!list) {
        list = [];
        messagesByRoom.set(row.room_name, list);
      }
      list.push(msg);
    }

    const rooms: PersistedRoom[] = roomRows.map((row) => {
      const participants = participantsByRoom.get(row.name);
      return {
        name: row.name,
        ...(row.kind === "dm" ? { kind: "dm" as const } : {}),
        ...(row.kind === "dm" && participants && participants.length === 2
          ? { participants: [...participants].sort() }
          : {}),
        poll: latestPollByRoom.get(row.name) ?? null,
        messages: messagesByRoom.get(row.name) ?? [],
      };
    });

    const sessions: PersistedSession[] = sessionRows.map((row) => ({
      token: row.token,
      kind: row.kind === "page" ? "page" : "user",
      ...(row.username ? { username: row.username } : {}),
      expiresAt: Number(row.expires_at),
    }));

    return {
      version: 2,
      rooms,
      users,
      sessions,
    };
  }

  public save(state: PersistedState): Promise<void> {
    return this.enqueue(async () => {
      if (Array.isArray(state.users)) {
        for (const user of state.users) {
          await this.upsertUserNow(user);
          for (const [target, alias] of Object.entries(user.aliases ?? {})) {
            await this.setUserAliasNow(user.username, target, alias);
          }
        }
      }

      if (Array.isArray(state.sessions)) {
        for (const session of state.sessions) {
          await this.upsertSessionNow(session);
        }
      }

      for (const room of state.rooms) {
        await this.upsertRoomNow({
          name: room.name,
          kind: room.kind === "dm" ? "dm" : "group",
          participants: room.participants,
        });

        const syncedPollIds = new Set<string>();
        for (const msg of room.messages) {
          if (msg.poll && !syncedPollIds.has(msg.poll.id)) {
            await this.upsertPollNow(msg.poll);
            await this.syncAllPollVotesNow(msg.poll);
            syncedPollIds.add(msg.poll.id);
          }
          await this.insertMessageNow(msg);
        }

        if (room.poll && !syncedPollIds.has(room.poll.id)) {
          await this.upsertPollNow(room.poll);
          await this.syncAllPollVotesNow(room.poll);
        }
      }
    });
  }

  public upsertUser(user: PersistedUser): Promise<void> {
    return this.enqueue(() => this.upsertUserNow(user));
  }

  public setUserAlias(
    ownerUsername: string,
    targetUsername: string,
    alias: string | null,
  ): Promise<void> {
    return this.enqueue(() =>
      this.setUserAliasNow(ownerUsername, targetUsername, alias)
    );
  }

  public upsertRoom(room: {
    name: string;
    kind: "group" | "dm";
    participants?: string[];
  }): Promise<void> {
    return this.enqueue(() => this.upsertRoomNow(room));
  }

  public insertMessage(message: PersistedMessage): Promise<void> {
    return this.enqueue(() => this.insertMessageNow(message));
  }

  public upsertPoll(poll: PersistedPoll): Promise<void> {
    return this.enqueue(() => this.upsertPollNow(poll));
  }

  public replaceUserPollVotes(
    pollId: string,
    username: string,
    selectedOptions: string[],
  ): Promise<void> {
    return this.enqueue(async () => {
      await this.request(
        "DELETE",
        `chat_poll_votes?poll_id=eq.${encodeURIComponent(pollId)}&username=eq.${
          encodeURIComponent(username)
        }`,
      );
      if (selectedOptions.length > 0) {
        const rows: PollVoteRow[] = selectedOptions.map((opt) => ({
          poll_id: pollId,
          option_text: opt,
          username,
        }));
        await this.request(
          "POST",
          "chat_poll_votes?on_conflict=poll_id,option_text,username",
          rows,
          "return=minimal, resolution=merge-duplicates",
        );
      }
    });
  }

  public upsertSession(session: PersistedSession): Promise<void> {
    return this.enqueue(() => this.upsertSessionNow(session));
  }

  public deleteSession(token: string): Promise<void> {
    return this.enqueue(async () => {
      await this.request(
        "DELETE",
        `chat_sessions?token=eq.${encodeURIComponent(token)}`,
      );
    });
  }

  public flush(): Promise<void> {
    return this.writeQueue;
  }

  private enqueue(task: () => Promise<void>): Promise<void> {
    const next = this.writeQueue.then(task);
    this.writeQueue = next.catch((err) => {
      console.error("SupabaseStorage write error:", err);
    });
    return next;
  }

  private async upsertUserNow(user: PersistedUser): Promise<void> {
    const row: UserRow = {
      username: user.username,
      display_name: user.displayName,
      password_hash: user.passwordHash,
      password_salt: user.passwordSalt,
      avatar_url: user.avatarUrl,
      avatar_color: user.avatarColor,
      created_at: user.createdAt,
    };
    await this.request(
      "POST",
      "chat_users?on_conflict=username",
      row,
      "return=minimal, resolution=merge-duplicates",
    );
  }

  private async setUserAliasNow(
    ownerUsername: string,
    targetUsername: string,
    alias: string | null,
  ): Promise<void> {
    if (alias === null || alias.trim().length === 0) {
      await this.request(
        "DELETE",
        `chat_user_aliases?owner_username=eq.${
          encodeURIComponent(ownerUsername)
        }&target_username=eq.${encodeURIComponent(targetUsername)}`,
      );
      return;
    }

    const row: AliasRow = {
      owner_username: ownerUsername,
      target_username: targetUsername,
      alias,
    };
    await this.request(
      "POST",
      "chat_user_aliases?on_conflict=owner_username,target_username",
      row,
      "return=minimal, resolution=merge-duplicates",
    );
  }

  private async upsertRoomNow(room: {
    name: string;
    kind: "group" | "dm";
    participants?: string[];
  }): Promise<void> {
    const row: RoomRow = {
      name: room.name,
      kind: room.kind,
      created_at: Date.now(),
    };
    await this.request(
      "POST",
      "chat_rooms?on_conflict=name",
      row,
      "return=minimal, resolution=ignore-duplicates",
    );

    if (room.kind === "dm" && Array.isArray(room.participants)) {
      const rows: ParticipantRow[] = room.participants.map((username) => ({
        room_name: room.name,
        username,
      }));
      if (rows.length > 0) {
        await this.request(
          "POST",
          "chat_room_participants?on_conflict=room_name,username",
          rows,
          "return=minimal, resolution=ignore-duplicates",
        );
      }
    }
  }

  private async insertMessageNow(message: PersistedMessage): Promise<void> {
    const row: MessageRow = {
      id: message.id,
      room_name: message.room,
      username: message.username,
      message: message.message,
      timestamp: message.timestamp,
      type: message.type,
      image: message.image ?? null,
      reply_to: message.replyTo ?? null,
      poll_id: message.poll?.id ?? null,
    };
    await this.request(
      "POST",
      "chat_messages?on_conflict=id",
      row,
      "return=minimal, resolution=merge-duplicates",
    );
  }

  private async upsertPollNow(poll: PersistedPoll): Promise<void> {
    const row: PollRow = {
      id: poll.id,
      room_name: poll.room,
      question: poll.question,
      options: poll.options,
      allow_multiple: Boolean(poll.allowMultiple),
      created_by: poll.createdBy,
      status: poll.status,
      created_at: poll.createdAt,
      closed_at: typeof poll.closedAt === "number" ? poll.closedAt : null,
    };
    await this.request(
      "POST",
      "chat_polls?on_conflict=id",
      row,
      "return=minimal, resolution=merge-duplicates",
    );
  }

  private async syncAllPollVotesNow(poll: PersistedPoll): Promise<void> {
    await this.request(
      "DELETE",
      `chat_poll_votes?poll_id=eq.${encodeURIComponent(poll.id)}`,
    );
    const rows: PollVoteRow[] = [];
    for (const [opt, voters] of Object.entries(poll.votes ?? {})) {
      for (const username of voters) {
        rows.push({ poll_id: poll.id, option_text: opt, username });
      }
    }
    if (rows.length > 0) {
      await this.request(
        "POST",
        "chat_poll_votes?on_conflict=poll_id,option_text,username",
        rows,
        "return=minimal, resolution=merge-duplicates",
      );
    }
  }

  private async upsertSessionNow(session: PersistedSession): Promise<void> {
    const row: SessionRow = {
      token: session.token,
      kind: session.kind,
      username: session.username ?? null,
      expires_at: session.expiresAt,
    };
    await this.request(
      "POST",
      "chat_sessions?on_conflict=token",
      row,
      "return=minimal, resolution=merge-duplicates",
    );
  }

  private async selectAll<T>(table: string, query: string): Promise<T[]> {
    const all: T[] = [];
    let offset = 0;

    while (true) {
      const endpoint = `${this.restBaseUrl}/${table}?${query}`;
      const res = await this.fetchImpl(endpoint, {
        method: "GET",
        headers: {
          apikey: this.serviceRoleKey,
          Authorization: `Bearer ${this.serviceRoleKey}`,
          Accept: "application/json",
          "Range-Unit": "items",
          Range: `${offset}-${offset + PAGE_SIZE - 1}`,
        },
      });

      if (res.status === 416) {
        await res.body?.cancel().catch(() => {});
        break;
      }

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(
          `Supabase select ${table} failed (${res.status}): ${text}`,
        );
      }

      const batch = (await res.json()) as T[];
      if (!Array.isArray(batch) || batch.length === 0) {
        break;
      }
      all.push(...batch);
      if (batch.length < PAGE_SIZE) {
        break;
      }
      offset += PAGE_SIZE;
    }

    return all;
  }

  private async request(
    method: "POST" | "PATCH" | "DELETE",
    pathAndQuery: string,
    body?: unknown,
    prefer?: string,
  ): Promise<void> {
    const headers: Record<string, string> = {
      apikey: this.serviceRoleKey,
      Authorization: `Bearer ${this.serviceRoleKey}`,
    };
    if (prefer) {
      headers["Prefer"] = prefer;
    }
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    const res = await this.fetchImpl(`${this.restBaseUrl}/${pathAndQuery}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(
        `Supabase ${method} ${pathAndQuery} failed (${res.status}): ${text}`,
      );
    }
    await res.body?.cancel().catch(() => {});
  }
}
