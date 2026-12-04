import { assertEquals, assertExists, assertNotEquals } from "@std/assert";
import AuthService, { AVATAR_COLORS } from "./AuthService.ts";
import { JsonFileStorage } from "./ChatStorage.ts";
import MediaStore, { detectImageFormat } from "./MediaStore.ts";

Deno.test("page password gate unlock, verification, and lock lifecycle", () => {
  const auth = new AuthService({ pagePassword: "secret-page-pass" });

  const fail = auth.unlockPage("wrong-pass");
  assertEquals(fail.ok, false);
  if (!fail.ok) {
    assertEquals(fail.code, "INVALID_PAGE_PASSWORD");
  }

  const success = auth.unlockPage("secret-page-pass");
  assertEquals(success.ok, true);
  if (success.ok) {
    assertEquals(auth.isPageUnlocked(success.data.pageToken), true);
    auth.lockPage(success.data.pageToken);
    assertEquals(auth.isPageUnlocked(success.data.pageToken), false);
  }
});

Deno.test("account registration, PBKDF2 login, profile update, and logout", async () => {
  const auth = new AuthService({ pagePassword: "demo" });

  const reg = await auth.register("JhonDoe", "sandi123", "Jhon Doe", true);
  assertEquals(reg.ok, true);
  if (!reg.ok) return;

  assertEquals(reg.data.user.username, "jhondoe");
  assertEquals(reg.data.user.displayName, "Jhon Doe");
  assertEquals(
    (AVATAR_COLORS as readonly string[]).includes(reg.data.user.avatarColor),
    true,
  );

  // Duplicate username rejected
  const dup = await auth.register("jhondoe", "sandi123");
  assertEquals(dup.ok, false);
  if (!dup.ok) assertEquals(dup.code, "USERNAME_EXISTS");

  // Reserved username rejected
  const sys = await auth.register("system", "sandi123");
  assertEquals(sys.ok, false);
  if (!sys.ok) assertEquals(sys.code, "INVALID_USERNAME");

  // Password login verification
  const badLogin = await auth.login("jhondoe", "wrongpass");
  assertEquals(badLogin.ok, false);

  const goodLogin = await auth.login("jhondoe", "sandi123");
  assertEquals(goodLogin.ok, true);
  if (!goodLogin.ok) return;

  // Profile update + password change
  const updated = await auth.updateProfile("jhondoe", {
    displayName: "Jhon D.",
    avatarColor: "#0F766E",
    avatarUrl: "/uploads/avatars/123e4567-e89b-12d3-a456-426614174000.webp",
    newPassword: "new-password-99",
  });
  assertEquals(updated.ok, true);
  if (updated.ok) {
    assertEquals(updated.data.displayName, "Jhon D.");
    assertEquals(updated.data.avatarColor, "#0F766E");
    assertExists(updated.data.avatarUrl);
  }

  // Old password fails, new password succeeds
  assertEquals((await auth.login("jhondoe", "sandi123")).ok, false);
  assertEquals((await auth.login("jhondoe", "new-password-99")).ok, true);

  // Public profile never leaks passwordHash or aliases
  const pub = auth.getPublicProfile("jhondoe") as Record<string, unknown>;
  assertEquals("passwordHash" in pub, false);
  assertEquals("aliases" in pub, false);

  // Logout revokes session
  auth.logout(goodLogin.data.sessionToken);
  assertEquals(auth.getSessionUser(goodLogin.data.sessionToken), null);
});

Deno.test("custom contact aliases remain strictly private per account and persist across restarts", async () => {
  const tempDir = await Deno.makeTempDir();
  const statePath = `${tempDir}/state.json`;

  try {
    const storage = new JsonFileStorage(statePath);
    const auth1 = new AuthService({
      pagePassword: "demo",
      onUsersChanged: () => {
        storage.save({ version: 2, rooms: [], users: auth1.exportUsers() });
      },
    });

    await auth1.register("alice", "pass1234", "Alice");
    await auth1.register("bob", "pass1234", "Bob");
    await auth1.register("charlie", "pass1234", "Charlie");

    // Self alias rejected
    const selfAlias = auth1.setAlias("alice", "alice", "Me");
    assertEquals(selfAlias.ok, false);

    // Alice sets private alias for Bob
    const res = auth1.setAlias("alice", "bob", "Budi (Ketua Tim)");
    assertEquals(res.ok, true);
    assertEquals(res.ok && res.data.aliases["bob"], "Budi (Ketua Tim)");

    // Ensure persistence completes
    await storage.save({ version: 2, rooms: [], users: auth1.exportUsers() });

    // Simulate restart
    const loaded = await storage.load();
    const auth2 = new AuthService({ pagePassword: "demo" });
    auth2.hydrateUsers(loaded?.users);

    const aliceAfter = await auth2.login("alice", "pass1234");
    const charlieAfter = await auth2.login("charlie", "pass1234");
    assertEquals(aliceAfter.ok, true);
    assertEquals(charlieAfter.ok, true);

    if (aliceAfter.ok && charlieAfter.ok) {
      assertEquals(aliceAfter.data.user.aliases["bob"], "Budi (Ketua Tim)");
      assertEquals(charlieAfter.data.user.aliases["bob"], undefined);
    }

    // Exported hashes keep unique salts per user
    const exported = auth2.exportUsers();
    assertNotEquals(exported[0].passwordSalt, exported[1].passwordSalt);
  } finally {
    await Deno.remove(tempDir, { recursive: true });
  }
});

Deno.test("MediaStore validates magic bytes, enforces 512 KB cap, and blocks path traversal", async () => {
  const tempDir = await Deno.makeTempDir();
  try {
    const store = new MediaStore(tempDir);

    // Valid PNG header bytes
    const validPng = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    ]);
    assertEquals(detectImageFormat(validPng)?.mimeType, "image/png");

    const saved = await store.saveImage("images", validPng);
    assertEquals(saved.ok, true);
    if (saved.ok) {
      assertEquals(saved.data.url.startsWith("/uploads/images/"), true);
      const readBack = await store.readImage("images", saved.data.filename);
      assertExists(readBack);
      assertEquals(readBack.mimeType, "image/png");
    }

    // Fake file pretending to be an image (HTML content)
    const fakeHtml = new TextEncoder().encode("<html><script>alert(1)</script></html>");
    const fakeRes = await store.saveImage("images", fakeHtml);
    assertEquals(fakeRes.ok, false);
    if (!fakeRes.ok) assertEquals(fakeRes.code, "UNSUPPORTED_FORMAT");

    // Oversized image (> 512 KB)
    const oversized = new Uint8Array(600 * 1024);
    oversized.set(validPng, 0);
    const bigRes = await store.saveImage("images", oversized);
    assertEquals(bigRes.ok, false);
    if (!bigRes.ok) assertEquals(bigRes.code, "FILE_TOO_LARGE");

    // Path traversal blocked
    assertEquals(await store.readImage("images", "../chat-state.json"), null);
    assertEquals(await store.readImage("avatars", "..\\secret.png"), null);
  } finally {
    await Deno.remove(tempDir, { recursive: true });
  }
});
