import { assertEquals, assertExists } from "@std/assert";
import AuthService from "./AuthService.ts";
import ChatServer, { ClientSocket } from "./ChatServer.ts";
import { SupabaseMediaStore } from "./MediaStore.ts";
import { SupabaseStorage } from "./SupabaseStorage.ts";

type Row = Record<string, unknown>;

class MockSocket implements ClientSocket {
  public readyState = 1;
  public onopen: ((ev: Event) => unknown) | null = null;
  public onclose: ((ev: CloseEvent) => unknown) | null = null;
  public onmessage: ((ev: MessageEvent) => unknown) | null = null;
  public sent: Record<string, unknown>[] = [];

  public send(data: string): void {
    this.sent.push(JSON.parse(data));
  }

  public close(): void {
    this.readyState = 3;
  }

  public emitMessage(payload: Record<string, unknown>): void {
    this.onmessage?.({ data: JSON.stringify(payload) } as MessageEvent);
  }

  public lastEvent(name: string): Record<string, unknown> | undefined {
    for (let i = this.sent.length - 1; i >= 0; i--) {
      if (this.sent[i].event === name) return this.sent[i];
    }
    return undefined;
  }
}

class MockSupabaseBackend {
  public tables: Record<string, Row[]> = {
    chat_users: [],
    chat_user_aliases: [],
    chat_rooms: [],
    chat_room_participants: [],
    chat_polls: [],
    chat_poll_votes: [],
    chat_messages: [],
    chat_sessions: [],
  };
  public objects = new Map<string, { bytes: Uint8Array; contentType: string }>();
  public expectedKey: string;

  constructor(expectedKey: string) {
    this.expectedKey = expectedKey;
  }

  public fetch: typeof fetch = async (input, init) => {
    const url = new URL(typeof input === "string" ? input : input.toString());
    const method = (init?.method ?? "GET").toUpperCase();
    const headers = new Headers(init?.headers);

    if (
      headers.get("apikey") !== this.expectedKey ||
      headers.get("authorization") !== `Bearer ${this.expectedKey}`
    ) {
      return new Response(JSON.stringify({ message: "Unauthorized" }), {
        status: 401,
      });
    }

    // Supabase Storage API mock
    if (url.pathname.startsWith("/storage/v1/object/")) {
      const key = url.pathname.slice("/storage/v1/object/".length);
      if (method === "POST") {
        const buf = init?.body instanceof Uint8Array
          ? new Uint8Array(init.body)
          : new Uint8Array(
            await new Response(init?.body ?? null).arrayBuffer(),
          );
        this.objects.set(key, {
          bytes: buf,
          contentType: headers.get("content-type") ?? "application/octet-stream",
        });
        return new Response(JSON.stringify({ Key: key }), { status: 200 });
      }
      if (method === "GET") {
        const obj = this.objects.get(key);
        if (!obj) {
          return new Response("Not Found", { status: 404 });
        }
        return new Response(obj.bytes as BodyInit, {
          status: 200,
          headers: { "Content-Type": obj.contentType },
        });
      }
      return new Response("Method Not Allowed", { status: 405 });
    }

    // Supabase PostgREST API mock
    if (!url.pathname.startsWith("/rest/v1/")) {
      return new Response("Not Found", { status: 404 });
    }
    const table = url.pathname.slice("/rest/v1/".length);
    const rows = this.tables[table];
    if (!rows) {
      return new Response(`Unknown table ${table}`, { status: 404 });
    }

    if (method === "GET") {
      let filtered = [...rows];
      for (const [k, v] of url.searchParams.entries()) {
        if (k === "select" || k === "order") continue;
        if (v.startsWith("eq.")) {
          const expected = v.slice(3);
          filtered = filtered.filter((r) => String(r[k]) === expected);
        } else if (v.startsWith("gt.")) {
          const min = Number(v.slice(3));
          filtered = filtered.filter((r) => Number(r[k]) > min);
        }
      }
      const order = url.searchParams.get("order");
      if (order) {
        const [col, dir] = order.split(".");
        filtered.sort((a, b) =>
          dir === "desc"
            ? Number(b[col]) - Number(a[col])
            : Number(a[col]) - Number(b[col])
        );
      }

      const range = headers.get("range");
      if (range) {
        const [startStr, endStr] = range.split("-");
        const start = Number(startStr);
        const end = Number(endStr);
        if (start > 0 && start >= filtered.length) {
          return new Response("", { status: 416 });
        }
        filtered = filtered.slice(start, end + 1);
      }

      return new Response(JSON.stringify(filtered), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (method === "POST") {
      const parsed = JSON.parse(String(init?.body ?? "null"));
      const incoming: Row[] = Array.isArray(parsed) ? parsed : [parsed];
      const conflictCols = (url.searchParams.get("on_conflict") ?? "")
        .split(",")
        .filter(Boolean);
      const prefer = headers.get("prefer") ?? "";
      const ignoreDupes = prefer.includes("ignore-duplicates");

      for (const item of incoming) {
        const idx = conflictCols.length > 0
          ? rows.findIndex((existing) =>
            conflictCols.every((c) => existing[c] === item[c])
          )
          : -1;
        if (idx >= 0) {
          if (!ignoreDupes) {
            rows[idx] = { ...rows[idx], ...item };
          }
        } else {
          rows.push({ ...item });
        }
      }
      return new Response(null, { status: 201 });
    }

    if (method === "DELETE") {
      const filters: [string, string][] = [];
      for (const [k, v] of url.searchParams.entries()) {
        if (v.startsWith("eq.")) {
          filters.push([k, v.slice(3)]);
        }
      }
      this.tables[table] = rows.filter(
        (r) => !filters.every(([k, expected]) => String(r[k]) === expected),
      );
      return new Response(null, { status: 204 });
    }

    return new Response("Method Not Allowed", { status: 405 });
  };
}

function makeWebpBytes(): Uint8Array {
  const bytes = new Uint8Array(24);
  bytes.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  bytes.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  return bytes;
}

Deno.test("SupabaseStorage persists relational users, aliases, rooms, DM, polls, votes, and sessions across restarts", async () => {
  const mock = new MockSupabaseBackend("test-service-role-key");
  const makeStorage = () =>
    new SupabaseStorage({
      url: "https://demo.supabase.co",
      serviceRoleKey: "test-service-role-key",
      fetchImpl: mock.fetch,
    });

  // Instance 1 (before simulated Render restart)
  const auth1 = new AuthService({ pagePassword: "rahasia" });
  const server1 = new ChatServer({
    storage: makeStorage(),
    authService: auth1,
  });
  await server1.init();

  const gate = auth1.unlockPage("rahasia");
  assertEquals(gate.ok, true);
  const pageToken = gate.ok ? gate.data.pageToken : "";

  const regAlice = await auth1.register("alice", "sandi123", "Alice");
  const regBob = await auth1.register("bob", "sandi123", "Bob");
  assertEquals(regAlice.ok, true);
  assertEquals(regBob.ok, true);
  const aliceSession = regAlice.ok ? regAlice.data.sessionToken : "";

  // Private alias set and updated
  auth1.setAlias("alice", "bob", "Bobi Kampus");
  auth1.setAlias("bob", "alice", "Sementara");
  auth1.setAlias("bob", "alice", ""); // deleted cleanly

  const aliceSock = new MockSocket();
  const bobSock = new MockSocket();
  server1.attachClient("alice", aliceSock, { replaceExisting: true });
  server1.attachClient("bob", bobSock, { replaceExisting: true });

  // Group room + message + inline multi-answer poll + concurrent votes
  aliceSock.emitMessage({ event: "create-room", room: "kuliah" });
  aliceSock.emitMessage({ event: "switch-room", room: "kuliah" });
  bobSock.emitMessage({ event: "switch-room", room: "kuliah" });

  aliceSock.emitMessage({ event: "send-message", message: "Halo dari Supabase!" });
  aliceSock.emitMessage({
    event: "create-poll",
    room: "kuliah",
    question: "Hari kumpul?",
    options: ["Senin", "Rabu", "Jumat"],
    allowMultiple: true,
  });
  const pollMsg = bobSock.lastEvent("send-message");
  assertExists(pollMsg);
  const pollId = (pollMsg.poll as Record<string, unknown>).id as string;

  aliceSock.emitMessage({
    event: "vote",
    room: "kuliah",
    pollId,
    option: "Senin",
  });
  bobSock.emitMessage({
    event: "vote",
    room: "kuliah",
    pollId,
    option: "Senin",
  });
  bobSock.emitMessage({
    event: "vote",
    room: "kuliah",
    pollId,
    option: "Jumat",
  });
  // Bob toggles "Senin" off: Alice's vote on "Senin" must stay intact
  bobSock.emitMessage({
    event: "vote",
    room: "kuliah",
    pollId,
    option: "Senin",
  });
  aliceSock.emitMessage({ event: "close-poll", room: "kuliah", pollId });

  // Private DM between alice & bob
  aliceSock.emitMessage({ event: "start-dm", targetUsername: "bob" });
  const dmRoom = aliceSock.lastEvent("dm-ready")?.room as string;
  assertEquals(dmRoom, "dm:alice__bob");
  aliceSock.emitMessage({ event: "switch-room", room: dmRoom });
  aliceSock.emitMessage({ event: "send-message", message: "Pesan DM privat" });

  await server1.dispose();

  // Verify relational tables hold normalized rows
  assertEquals(mock.tables.chat_users.length, 2);
  assertEquals(mock.tables.chat_user_aliases.length, 1);
  assertEquals(mock.tables.chat_rooms.length, 3); // global, kuliah, dm:alice__bob
  assertEquals(mock.tables.chat_room_participants.length, 2);
  assertEquals(mock.tables.chat_polls.length, 1);
  assertEquals(mock.tables.chat_poll_votes.length, 2); // alice->Senin, bob->Jumat
  assertEquals(mock.tables.chat_messages.length, 3);

  // Instance 2 (after simulated Render cold restart)
  const auth2 = new AuthService({ pagePassword: "rahasia" });
  const server2 = new ChatServer({
    storage: makeStorage(),
    authService: auth2,
  });
  await server2.init();

  // Sessions survive restart
  assertEquals(auth2.isPageUnlocked(pageToken), true);
  const restoredAlice = auth2.getSessionUser(aliceSession);
  assertExists(restoredAlice);
  assertEquals(restoredAlice.username, "alice");
  assertEquals(restoredAlice.aliases["bob"], "Bobi Kampus");

  const viewer = new MockSocket();
  server2.attachClient("bob", viewer, { replaceExisting: true });
  viewer.emitMessage({ event: "switch-room", room: "kuliah" });
  const kuliahState = viewer.lastEvent("room-state");
  assertExists(kuliahState);
  const kuliahMsgs = kuliahState.messages as {
    message: string;
    poll?: Record<string, unknown>;
  }[];
  assertEquals(kuliahMsgs.length, 2);
  assertEquals(kuliahMsgs[0].message, "Halo dari Supabase!");
  const restoredPoll = kuliahMsgs[1].poll;
  assertExists(restoredPoll);
  assertEquals(restoredPoll.status, "closed");
  assertEquals(restoredPoll.allowMultiple, true);
  assertEquals((restoredPoll.votes as Record<string, string[]>)["Senin"], ["alice"]);
  assertEquals((restoredPoll.votes as Record<string, string[]>)["Jumat"], ["bob"]);

  viewer.emitMessage({ event: "switch-room", room: dmRoom });
  const dmState = viewer.lastEvent("room-state");
  assertExists(dmState);
  assertEquals(dmState.roomKind, "dm");
  assertEquals(
    (dmState.messages as { message: string }[])[0].message,
    "Pesan DM privat",
  );

  // Logout deletes persisted session from chat_sessions
  auth2.logout(aliceSession);
  await server2.dispose();

  const auth3 = new AuthService({ pagePassword: "rahasia" });
  const server3 = new ChatServer({
    storage: makeStorage(),
    authService: auth3,
  });
  await server3.init();
  assertEquals(auth3.getSessionUser(aliceSession), null);
  await server3.dispose();
});

Deno.test("SupabaseMediaStore validates uploads, stores in private bucket, and reads back safely", async () => {
  const mock = new MockSupabaseBackend("test-media-key");
  const media = new SupabaseMediaStore({
    url: "https://demo.supabase.co",
    serviceRoleKey: "test-media-key",
    bucket: "chat-media",
    fetchImpl: mock.fetch,
  });

  // Reject invalid format and oversized uploads before hitting Supabase
  const invalid = await media.saveImage("images", new Uint8Array(32));
  assertEquals(invalid.ok, false);
  if (!invalid.ok) assertEquals(invalid.code, "UNSUPPORTED_FORMAT");

  const tooBig = await media.saveImage("images", new Uint8Array(600 * 1024));
  assertEquals(tooBig.ok, false);
  if (!tooBig.ok) assertEquals(tooBig.code, "FILE_TOO_LARGE");

  // Upload valid WebP
  const webp = makeWebpBytes();
  const saved = await media.saveImage("images", webp);
  assertEquals(saved.ok, true);
  if (!saved.ok) return;

  assertEquals(saved.data.url.startsWith("/uploads/images/"), true);
  assertEquals(saved.data.mimeType, "image/webp");
  assertEquals(mock.objects.has(`chat-media/images/${saved.data.filename}`), true);

  // Read back through private bucket proxy
  const loaded = await media.readImage("images", saved.data.filename);
  assertExists(loaded);
  assertEquals(loaded.mimeType, "image/webp");
  assertEquals(loaded.bytes.length, webp.length);

  // Path traversal rejected
  const traversal = await media.readImage("images", "../avatars/evil.webp");
  assertEquals(traversal, null);

  // Non-existent valid filename returns null
  const missing = await media.readImage(
    "images",
    "123e4567-e89b-12d3-a456-426614174000.webp",
  );
  assertEquals(missing, null);
});
