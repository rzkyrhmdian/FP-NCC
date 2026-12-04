import { assertEquals, assertExists } from "@std/assert";
import AuthService from "./AuthService.ts";
import ChatServer, { ClientSocket } from "./ChatServer.ts";
import { JsonFileStorage, MemoryStorage } from "./ChatStorage.ts";

class MockSocket implements ClientSocket {
  public readyState = 1; // OPEN
  public onopen: ((ev: Event) => unknown) | null = null;
  public onclose: ((ev: CloseEvent) => unknown) | null = null;
  public onmessage: ((ev: MessageEvent) => unknown) | null = null;
  public sent: Record<string, unknown>[] = [];
  public closeCode: number | null = null;
  public closeReason: string | null = null;

  public send(data: string): void {
    this.sent.push(JSON.parse(data));
  }

  public close(code?: number, reason?: string): void {
    this.readyState = 3; // CLOSED
    this.closeCode = code ?? 1000;
    this.closeReason = reason ?? "";
  }

  public emitMessage(payload: unknown): void {
    const raw = typeof payload === "string" ? payload : JSON.stringify(payload);
    this.onmessage?.({ data: raw } as MessageEvent);
  }

  public disconnect(): void {
    this.readyState = 3;
    this.onclose?.({ code: 1000 } as CloseEvent);
  }

  public lastEvent(eventName: string): Record<string, unknown> | undefined {
    for (let i = this.sent.length - 1; i >= 0; i -= 1) {
      if (this.sent[i].event === eventName) {
        return this.sent[i];
      }
    }
    return undefined;
  }

  public clearSent(): void {
    this.sent = [];
  }
}

Deno.test("rejects empty, reserved, and duplicate usernames with code 1008", async () => {
  const server = new ChatServer({
    storage: new MemoryStorage(),
    persistDebounceMs: 0,
  });
  await server.init();

  const emptySocket = new MockSocket();
  assertEquals(server.attachClient("   ", emptySocket), false);
  assertEquals(emptySocket.closeCode, 1008);

  const systemSocket = new MockSocket();
  assertEquals(server.attachClient("System", systemSocket), false);
  assertEquals(systemSocket.closeCode, 1008);

  const alice1 = new MockSocket();
  assertEquals(server.attachClient("Alice", alice1), true);

  const aliceDup = new MockSocket();
  assertEquals(server.attachClient("alice", aliceDup), false);
  assertEquals(aliceDup.closeCode, 1008);

  assertEquals(server.getStats().onlineUsers, 1);
  await server.dispose();
});

Deno.test("handles malformed payloads without crashing and sends structured errors", async () => {
  const server = new ChatServer({
    storage: new MemoryStorage(),
    persistDebounceMs: 0,
  });
  await server.init();

  const alice = new MockSocket();
  server.attachClient("Alice", alice);
  alice.clearSent();

  alice.emitMessage("{bad json");
  assertEquals(alice.lastEvent("error")?.code, "INVALID_JSON");

  alice.emitMessage([1, 2, 3]);
  assertEquals(alice.lastEvent("error")?.code, "INVALID_PAYLOAD");

  alice.emitMessage({ event: "send-message", message: "a".repeat(1001) });
  assertEquals(alice.lastEvent("error")?.code, "MESSAGE_TOO_LONG");

  await server.dispose();
});

Deno.test("room creation, switching, unread activity, and disconnect cleanup", async () => {
  const server = new ChatServer({
    storage: new MemoryStorage(),
    persistDebounceMs: 0,
  });
  await server.init();

  const alice = new MockSocket();
  const bob = new MockSocket();
  server.attachClient("Alice", alice);
  server.attachClient("Bob", bob);
  alice.clearSent();
  bob.clearSent();

  // Create room with spaces -> normalized slug
  alice.emitMessage({ event: "create-room", room: "Backend Dev" });
  assertEquals(alice.lastEvent("room-created")?.room, "backend-dev");

  // Duplicate room rejected
  alice.emitMessage({ event: "create-room", room: "backend-dev" });
  assertEquals(alice.lastEvent("error")?.code, "ROOM_EXISTS");

  // Alice switches to backend-dev while Bob stays in global
  alice.emitMessage({ event: "switch-room", room: "backend-dev" });
  const state = alice.lastEvent("room-state");
  assertEquals(state?.room, "backend-dev");
  assertEquals(state?.memberCount, 1);

  bob.clearSent();
  alice.emitMessage({
    event: "send-message",
    message: "Halo tim backend",
    room: "backend-dev",
  });
  // Bob does not receive backend-dev chat body, only lightweight room-activity notification
  assertEquals(bob.lastEvent("send-message"), undefined);
  assertEquals(bob.lastEvent("room-activity")?.room, "backend-dev");

  // Disconnect cleanup
  alice.disconnect();
  bob.disconnect();
  assertEquals(server.getStats().onlineUsers, 0);

  await server.dispose();
});

Deno.test("poll isolation per room, option dedup, change vote, and creator-only close", async () => {
  const server = new ChatServer({
    storage: new MemoryStorage(),
    persistDebounceMs: 0,
  });
  await server.init();

  const alice = new MockSocket();
  const bob = new MockSocket();
  server.attachClient("Alice", alice);
  server.attachClient("Bob", bob);

  alice.emitMessage({ event: "create-room", room: "design" });
  alice.emitMessage({
    event: "create-poll",
    question: "Makan siang?",
    options: ["Soto", "soto", "Bakso", "Nasi Goreng"],
    room: "global",
  });

  const created = alice.lastEvent("poll-created")?.poll as Record<
    string,
    unknown
  >;
  assertExists(created);
  assertEquals(created.options, ["Soto", "Bakso", "Nasi Goreng"]);
  assertEquals(created.status, "open");

  // Bob votes Soto then changes vote to Bakso
  bob.emitMessage({ event: "vote", option: "Soto", room: "global" });
  bob.emitMessage({ event: "vote", option: "Bakso", room: "global" });
  const updated = alice.lastEvent("poll-updated")?.poll as Record<
    string,
    unknown
  >;
  const votes = updated.votes as Record<string, string[]>;
  assertEquals(votes["Soto"], []);
  assertEquals(votes["Bakso"], ["Bob"]);

  // Non-creator cannot close poll
  bob.clearSent();
  bob.emitMessage({ event: "close-poll", room: "global" });
  assertEquals(bob.lastEvent("error")?.code, "FORBIDDEN");

  // Creator closes poll
  alice.emitMessage({ event: "close-poll", room: "global" });
  const closed = bob.lastEvent("poll-updated")?.poll as Record<
    string,
    unknown
  >;
  assertEquals(closed.status, "closed");

  // Voting after close is rejected
  alice.clearSent();
  alice.emitMessage({ event: "vote", option: "Nasi Goreng", room: "global" });
  assertEquals(alice.lastEvent("error")?.code, "POLL_CLOSED");

  // Poll in design room stays isolated from global
  alice.emitMessage({ event: "switch-room", room: "design" });
  assertEquals(alice.lastEvent("room-state")?.poll, null);

  await server.dispose();
});

Deno.test("typing indicator broadcasts to peers only and heartbeat ping/pong works", async () => {
  const server = new ChatServer({
    storage: new MemoryStorage(),
    persistDebounceMs: 0,
    rateLimitMaxEvents: 3,
    rateLimitWindowMs: 5000,
  });
  await server.init();

  const alice = new MockSocket();
  const bob = new MockSocket();
  server.attachClient("Alice", alice);
  server.attachClient("Bob", bob);
  alice.clearSent();
  bob.clearSent();

  // Heartbeat does not consume rate limit
  for (let i = 0; i < 5; i += 1) {
    alice.emitMessage({ event: "ping" });
  }
  assertEquals(alice.lastEvent("pong")?.event, "pong");

  // Typing goes to Bob, not echoed to Alice
  alice.emitMessage({ event: "typing", isTyping: true });
  assertEquals(alice.lastEvent("user-typing"), undefined);
  assertEquals(bob.lastEvent("user-typing")?.username, "Alice");
  assertEquals(bob.lastEvent("user-typing")?.isTyping, true);

  // Sending a message clears typing state
  alice.emitMessage({ event: "send-message", message: "Pesan 1" });
  assertEquals(bob.lastEvent("user-typing")?.isTyping, false);

  // Rate limit triggers after exceeding 3 stateful events in window
  alice.emitMessage({ event: "send-message", message: "Pesan 2" });
  alice.emitMessage({ event: "send-message", message: "Pesan 3" });
  alice.emitMessage({ event: "send-message", message: "Pesan 4" });
  assertEquals(alice.lastEvent("error")?.code, "RATE_LIMITED");

  await server.dispose();
});

Deno.test("JsonFileStorage persists rooms, messages, and polls across server restarts", async () => {
  const tempDir = await Deno.makeTempDir();
  const filePath = `${tempDir}/chat-state.json`;

  try {
    const storage1 = new JsonFileStorage(filePath);
    const server1 = new ChatServer({ storage: storage1, persistDebounceMs: 0 });
    await server1.init();

    const alice = new MockSocket();
    server1.attachClient("Alice", alice);
    alice.emitMessage({ event: "create-room", room: "kuliah" });
    alice.emitMessage({ event: "switch-room", room: "kuliah" });
    alice.emitMessage({
      event: "send-message",
      message: "Catatan pertemuan 7",
    });
    alice.emitMessage({
      event: "create-poll",
      question: "Jadwal demo?",
      options: ["Senin", "Selasa"],
      room: "kuliah",
    });
    alice.emitMessage({ event: "vote", option: "Selasa", room: "kuliah" });
    await server1.dispose();

    // Restart with a brand new server instance
    const storage2 = new JsonFileStorage(filePath);
    const server2 = new ChatServer({ storage: storage2, persistDebounceMs: 0 });
    await server2.init();

    const bob = new MockSocket();
    server2.attachClient("Bob", bob);
    bob.emitMessage({ event: "switch-room", room: "kuliah" });

    const roomState = bob.lastEvent("room-state");
    assertExists(roomState);
    const messages = roomState.messages as {
      message: string;
      poll?: Record<string, unknown>;
    }[];
    assertEquals(messages.length, 2);
    assertEquals(messages[0].message, "Catatan pertemuan 7");
    assertEquals(messages[1].poll?.question, "Jadwal demo?");

    const poll = roomState.poll as Record<string, unknown>;
    assertExists(poll);
    assertEquals(poll.question, "Jadwal demo?");
    assertEquals((poll.votes as Record<string, string[]>)["Selasa"], ["Alice"]);

    await server2.dispose();
  } finally {
    try {
      await Deno.remove(tempDir, { recursive: true });
    } catch {
      await new Promise((r) => setTimeout(r, 50));
      await Deno.remove(tempDir, { recursive: true }).catch(() => {});
    }
  }
});

Deno.test("image attachments, reply-to-message linking, and external URL validation", async () => {
  const server = new ChatServer({
    storage: new MemoryStorage(),
    persistDebounceMs: 0,
  });
  await server.init();

  const alice = new MockSocket();
  const bob = new MockSocket();
  server.attachClient("alice", alice);
  server.attachClient("bob", bob);

  // Untrusted external image URL is rejected
  alice.clearSent();
  alice.emitMessage({
    event: "send-message",
    message: "Bad image",
    image: {
      url: "https://evil.example/a.png",
      width: 640,
      height: 360,
      sizeBytes: 12000,
      mimeType: "image/png",
    },
  });
  assertEquals(alice.lastEvent("error")?.code, "INVALID_IMAGE");

  // Valid uploaded compressed WebP image without caption succeeds
  const validUrl = "/uploads/images/123e4567-e89b-12d3-a456-426614174000.webp";
  alice.emitMessage({
    event: "send-message",
    message: "",
    image: {
      url: validUrl,
      width: 1280,
      height: 720,
      sizeBytes: 340000,
      originalSizeBytes: 2800000,
      mimeType: "image/webp",
    },
  });

  const imgMsg = bob.lastEvent("send-message");
  assertExists(imgMsg);
  assertExists(imgMsg.id);
  assertEquals((imgMsg.image as Record<string, unknown>).url, validUrl);

  // Bob replies to Alice's image message
  bob.emitMessage({
    event: "send-message",
    message: "Gambarnya jelas!",
    replyToId: imgMsg.id,
  });

  const replyMsg = alice.lastEvent("send-message");
  assertExists(replyMsg);
  const replyRef = replyMsg.replyTo as Record<string, unknown>;
  assertExists(replyRef);
  assertEquals(replyRef.id, imgMsg.id);
  assertEquals(replyRef.username, "alice");
  assertEquals(replyRef.hasImage, true);

  await server.dispose();
});

Deno.test("AuthService + ChatServer persist users, notify profile updates, and replace stale sockets", async () => {
  const tempDir = await Deno.makeTempDir();
  const filePath = `${tempDir}/state.json`;

  try {
    const auth1 = new AuthService({ pagePassword: "demo" });
    const server1 = new ChatServer({
      storage: new JsonFileStorage(filePath),
      authService: auth1,
      persistDebounceMs: 0,
    });
    await server1.init();

    await auth1.register("jhondoe", "sandi123", "Jhon Doe");
    await auth1.register("budi", "sandi123", "Budi");

    const jhonSock1 = new MockSocket();
    const budiSock = new MockSocket();
    server1.attachClient("jhondoe", jhonSock1, { replaceExisting: true });
    server1.attachClient("budi", budiSock, { replaceExisting: true });

    // Replacing socket closes old socket cleanly with code 4001
    const jhonSock2 = new MockSocket();
    server1.attachClient("jhondoe", jhonSock2, { replaceExisting: true });
    assertEquals(jhonSock1.closeCode, 4001);

    // Update profile and broadcast to online peers
    await auth1.updateProfile("jhondoe", {
      displayName: "Jhon D.",
      avatarUrl: "/uploads/avatars/123e4567-e89b-12d3-a456-426614174000.webp",
    });
    server1.notifyProfileUpdated("jhondoe");

    const profileEvt = budiSock.lastEvent("profile-updated")?.profile as Record<
      string,
      unknown
    >;
    assertExists(profileEvt);
    assertEquals(profileEvt.displayName, "Jhon D.");
    assertEquals(
      profileEvt.avatarUrl,
      "/uploads/avatars/123e4567-e89b-12d3-a456-426614174000.webp",
    );

    jhonSock2.emitMessage({
      event: "send-message",
      message: "Pesan terautentikasi",
    });
    await server1.dispose();

    // Restart and confirm both users and messages reload from v2 JSON storage
    const auth2 = new AuthService({ pagePassword: "demo" });
    const server2 = new ChatServer({
      storage: new JsonFileStorage(filePath),
      authService: auth2,
      persistDebounceMs: 0,
    });
    await server2.init();

    const loginRes = await auth2.login("jhondoe", "sandi123");
    assertEquals(loginRes.ok, true);
    if (loginRes.ok) {
      assertEquals(loginRes.data.user.displayName, "Jhon D.");
    }

    const sockAfter = new MockSocket();
    server2.attachClient("budi", sockAfter, { replaceExisting: true });
    const state = sockAfter.lastEvent("room-state");
    assertExists(state);
    assertEquals((state.messages as { message: string }[])[0].message, "Pesan terautentikasi");
    assertExists((state.profiles as Record<string, unknown>)["jhondoe"]);

    await server2.dispose();
  } finally {
    try {
      await Deno.remove(tempDir, { recursive: true });
    } catch {
      await new Promise((r) => setTimeout(r, 50));
      await Deno.remove(tempDir, { recursive: true }).catch(() => {});
    }
  }
});

Deno.test("ChatServer persists inline polls in room messages, supports multi-answer voting and per-poll closing", async () => {
  const tempDir = await Deno.makeTempDir();
  const filePath = `${tempDir}/polls-state.json`;

  try {
    const server1 = new ChatServer({
      storage: new JsonFileStorage(filePath),
      persistDebounceMs: 0,
    });
    await server1.init();

    const alice = new MockSocket();
    const bob = new MockSocket();
    server1.attachClient("alice", alice);
    server1.attachClient("bob", bob);

    // Poll 1: allowMultiple = true
    alice.emitMessage({
      event: "create-poll",
      room: "global",
      question: "Jadwal kumpul?",
      options: ["Senin", "Selasa", "Rabu"],
      allowMultiple: true,
    });
    const msgPoll1 = bob.lastEvent("send-message");
    assertExists(msgPoll1);
    const poll1 = msgPoll1.poll as Record<string, unknown>;
    assertExists(poll1);
    assertEquals(poll1.question, "Jadwal kumpul?");
    assertEquals(poll1.allowMultiple, true);

    // Poll 2: single choice in the same room
    alice.emitMessage({
      event: "create-poll",
      room: "global",
      question: "Tempat makan?",
      options: ["Kantin", "Kafe"],
      allowMultiple: false,
    });
    const msgPoll2 = bob.lastEvent("send-message");
    assertExists(msgPoll2);
    const poll2 = msgPoll2.poll as Record<string, unknown>;
    assertExists(poll2);
    assertEquals(poll2.question, "Tempat makan?");
    assertEquals(Boolean(poll2.allowMultiple), false);

    // Bob votes on two options in poll 1 by pollId
    bob.emitMessage({
      event: "vote",
      room: "global",
      pollId: poll1.id,
      option: "Senin",
    });
    bob.emitMessage({
      event: "vote",
      room: "global",
      pollId: poll1.id,
      option: "Rabu",
    });
    let updated = alice.lastEvent("poll-updated")?.poll as Record<string, unknown>;
    assertEquals(updated.id, poll1.id);
    let votes1 = updated.votes as Record<string, string[]>;
    assertEquals(votes1["Senin"], ["bob"]);
    assertEquals(votes1["Rabu"], ["bob"]);

    // Bob toggles "Senin" off in poll 1
    bob.emitMessage({
      event: "vote",
      room: "global",
      pollId: poll1.id,
      option: "Senin",
    });
    updated = alice.lastEvent("poll-updated")?.poll as Record<string, unknown>;
    votes1 = updated.votes as Record<string, string[]>;
    assertEquals(votes1["Senin"], []);
    assertEquals(votes1["Rabu"], ["bob"]);

    // Bob cannot close poll 1 (only creator can)
    bob.emitMessage({ event: "close-poll", room: "global", pollId: poll1.id });
    assertEquals(bob.lastEvent("error")?.code, "FORBIDDEN");

    // Alice closes poll 1 while poll 2 stays open
    alice.emitMessage({ event: "close-poll", room: "global", pollId: poll1.id });
    const closedPoll1 = bob.lastEvent("poll-updated")?.poll as Record<string, unknown>;
    assertEquals(closedPoll1.id, poll1.id);
    assertEquals(closedPoll1.status, "closed");

    // Bob can still vote on poll 2
    bob.emitMessage({
      event: "vote",
      room: "global",
      pollId: poll2.id,
      option: "Kafe",
    });
    const updatedPoll2 = alice.lastEvent("poll-updated")?.poll as Record<string, unknown>;
    assertEquals(updatedPoll2.id, poll2.id);
    assertEquals((updatedPoll2.votes as Record<string, string[]>)["Kafe"], ["bob"]);

    await server1.dispose();

    // Restart and confirm both inline polls persist inside room messages
    const server2 = new ChatServer({
      storage: new JsonFileStorage(filePath),
      persistDebounceMs: 0,
    });
    await server2.init();

    const viewer = new MockSocket();
    server2.attachClient("bob", viewer);
    const state = viewer.lastEvent("room-state");
    assertExists(state);
    const messages = state.messages as { poll?: Record<string, unknown> }[];
    const persistedPolls = messages.filter((m) => m.poll).map((m) => m.poll!);
    assertEquals(persistedPolls.length, 2);
    assertEquals(persistedPolls[0].status, "closed");
    assertEquals((persistedPolls[0].votes as Record<string, string[]>)["Rabu"], ["bob"]);
    assertEquals(persistedPolls[1].status, "open");
    assertEquals((persistedPolls[1].votes as Record<string, string[]>)["Kafe"], ["bob"]);

    await server2.dispose();
  } finally {
    try {
      await Deno.remove(tempDir, { recursive: true });
    } catch {
      await new Promise((r) => setTimeout(r, 50));
      await Deno.remove(tempDir, { recursive: true }).catch(() => {});
    }
  }
});

Deno.test("ChatServer personal chat (DM) isolates rooms to participants and persists across restarts", async () => {
  const tempDir = await Deno.makeTempDir();
  const filePath = `${tempDir}/dm-state.json`;

  try {
    const auth1 = new AuthService({ pagePassword: "demo" });
    const server1 = new ChatServer({
      storage: new JsonFileStorage(filePath),
      authService: auth1,
      persistDebounceMs: 0,
    });
    await server1.init();

    await auth1.register("alice", "sandi123", "Alice A.");
    await auth1.register("bob", "sandi123", "Bob B.");
    await auth1.register("charlie", "sandi123", "Charlie C.");

    const alice = new MockSocket();
    const bob = new MockSocket();
    const charlie = new MockSocket();
    server1.attachClient("alice", alice, { replaceExisting: true });
    server1.attachClient("bob", bob, { replaceExisting: true });
    server1.attachClient("charlie", charlie, { replaceExisting: true });

    // Alice starts a personal chat with Bob
    alice.emitMessage({ event: "start-dm", targetUsername: "bob" });
    const dmReady = alice.lastEvent("dm-ready");
    assertExists(dmReady);
    const dmRoomName = dmReady.room as string;
    assertEquals(dmRoomName.startsWith("dm:"), true);

    // Alice and Bob see the DM room in update-rooms with peer info; Charlie does NOT
    const aliceRooms = (alice.lastEvent("update-rooms")?.rooms ?? []) as Record<string, unknown>[];
    const aliceDm = aliceRooms.find((r) => r.name === dmRoomName);
    assertExists(aliceDm);
    assertEquals(aliceDm.kind, "dm");
    assertEquals((aliceDm.peer as Record<string, unknown>).username, "bob");

    const bobRooms = (bob.lastEvent("update-rooms")?.rooms ?? []) as Record<string, unknown>[];
    const charlieRooms = (charlie.lastEvent("update-rooms")?.rooms ?? []) as Record<string, unknown>[];
    assertEquals(bobRooms.some((r) => r.name === dmRoomName), true);
    assertEquals(charlieRooms.some((r) => r.name === dmRoomName), false);

    // Charlie cannot switch into Alice & Bob's DM room
    charlie.emitMessage({ event: "switch-room", room: dmRoomName });
    assertEquals(charlie.lastEvent("error")?.code, "ROOM_NOT_FOUND");

    // Alice switches to DM and sends a private message
    alice.emitMessage({ event: "switch-room", room: dmRoomName });
    alice.emitMessage({ event: "send-message", message: "Halo Bob, ini rahasia!" });

    // Bob gets room-activity for DM, Charlie does not
    const bobActivity = bob.lastEvent("room-activity");
    assertExists(bobActivity);
    assertEquals(bobActivity.room, dmRoomName);
    const charlieActivity = charlie.lastEvent("room-activity");
    assertEquals(charlieActivity?.room === dmRoomName, false);

    await server1.dispose();

    // Restart and confirm DM room and message persist privately
    const auth2 = new AuthService({ pagePassword: "demo" });
    const server2 = new ChatServer({
      storage: new JsonFileStorage(filePath),
      authService: auth2,
      persistDebounceMs: 0,
    });
    await server2.init();

    const bob2 = new MockSocket();
    const charlie2 = new MockSocket();
    server2.attachClient("bob", bob2, { replaceExisting: true });
    server2.attachClient("charlie", charlie2, { replaceExisting: true });

    const bobRoomsAfter = (bob2.lastEvent("update-rooms")?.rooms ?? []) as Record<string, unknown>[];
    const charlieRoomsAfter = (charlie2.lastEvent("update-rooms")?.rooms ?? []) as Record<string, unknown>[];
    assertEquals(bobRoomsAfter.some((r) => r.name === dmRoomName), true);
    assertEquals(charlieRoomsAfter.some((r) => r.name === dmRoomName), false);

    bob2.emitMessage({ event: "switch-room", room: dmRoomName });
    const bobDmState = bob2.lastEvent("room-state");
    assertExists(bobDmState);
    assertEquals(bobDmState.roomKind, "dm");
    assertEquals(
      (bobDmState.messages as { message: string }[])[0].message,
      "Halo Bob, ini rahasia!",
    );

    await server2.dispose();
  } finally {
    try {
      await Deno.remove(tempDir, { recursive: true });
    } catch {
      await new Promise((r) => setTimeout(r, 50));
      await Deno.remove(tempDir, { recursive: true }).catch(() => {});
    }
  }
});
