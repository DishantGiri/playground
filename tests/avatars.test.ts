import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  AVATARS,
  getAvatarById,
  getAvatarPath,
  getRandomAvatarId,
  getRandomNickname,
  isValidAvatarId,
  MAX_PLAYER_NAME_LENGTH,
  MIN_PLAYER_NAME_LENGTH,
  normalizeAvatarId,
  sanitizePlayerName,
  validatePlayerName,
} from "../src/lib/avatars";
import {
  clearRoomTimer,
  createRoom,
  getRoom,
  handleRoomAction,
  joinRoom,
} from "../src/lib/multiplayerStore";

test("Animated SVG Avatar Registry has 12 unique boys/girls avatars with SVG files on disk", () => {
  assert.equal(AVATARS.length, 12);
  assert.equal(AVATARS.filter((a) => a.category === "boys").length, 6);
  assert.equal(AVATARS.filter((a) => a.category === "girls").length, 6);

  const ids = new Set<string>();
  const paths = new Set<string>();
  for (const avatar of AVATARS) {
    assert.equal(ids.has(avatar.id), false);
    assert.equal(paths.has(avatar.path), false);
    ids.add(avatar.id);
    paths.add(avatar.path);

    assert.equal(avatar.path.startsWith("/avatars/"), true);
    assert.equal(avatar.path.endsWith(".svg"), true);

    const diskPath = path.join(process.cwd(), "public", avatar.path.replace(/^\//, ""));
    assert.equal(existsSync(diskPath), true);
  }
});

test("Avatar normalization maps legacy IDs/paths and blocks fake/SVG payloads", () => {
  assert.equal(normalizeAvatarId("ace"), "ace");
  assert.equal(normalizeAvatarId("NOVA"), "nova");
  assert.equal(normalizeAvatarId("fox"), "ace");
  assert.equal(normalizeAvatarId("bolt"), "nova");
  assert.equal(normalizeAvatarId("/svg/girls/Kiki.svg"), "kiki");
  assert.equal(normalizeAvatarId("/avatars/boys/Zig.svg"), "zig");
  assert.equal(normalizeAvatarId("<svg><script>alert(1)</script></svg>"), "ace");
  assert.equal(normalizeAvatarId("data:image/png;base64,AAAA"), "ace");

  assert.equal(isValidAvatarId("zuzu"), true);
  assert.equal(isValidAvatarId("unknown-avatar"), false);
  assert.equal(getAvatarById("pip").name, "Pip");
  assert.equal(getAvatarPath("lulu"), "/avatars/girls/Lulu.svg");

  const nextAvatar = getRandomAvatarId("ace");
  assert.equal(isValidAvatarId(nextAvatar), true);
  assert.notEqual(nextAvatar, "ace");

  const nextName = getRandomNickname("LazyPotato");
  assert.equal(nextName.length >= MIN_PLAYER_NAME_LENGTH, true);
  assert.notEqual(nextName, "LazyPotato");
});

test("Player name sanitization enforces length bounds and preserves Unicode", () => {
  assert.equal(sanitizePlayerName("   Abishek   Player  "), "Abishek Player");
  assert.equal(sanitizePlayerName("A\u0007B\nC"), "ABC");
  assert.equal(sanitizePlayerName("नमस्ते_Gamer"), "नमस्ते_Gamer");

  assert.deepEqual(validatePlayerName(""), {
    valid: false,
    cleaned: "",
    error: `Name must be at least ${MIN_PLAYER_NAME_LENGTH} characters.`,
  });
  assert.equal(validatePlayerName("X").valid, false);
  assert.equal(validatePlayerName("Ok").valid, true);

  const longName = "A".repeat(MAX_PLAYER_NAME_LENGTH + 5);
  assert.equal(sanitizePlayerName(longName).length, MAX_PLAYER_NAME_LENGTH);
  assert.equal(validatePlayerName("A".repeat(MAX_PLAYER_NAME_LENGTH)).valid, true);
});

test("Multiplayer store syncs normalized avatar IDs on create, join, and update_profile", () => {
  const created = createRoom("connect-4", "HostPlayer", undefined, { lobbyMode: true }, {
    avatar: "nova",
    clientId: "cid-host-test",
  });
  assert.equal(created.room.players[0].avatar, "nova");

  const joined = joinRoom(created.room.code, "GuestPlayer", {
    avatar: "<svg>evil</svg>",
    clientId: "cid-guest-test",
  });
  assert.equal(joined.success, true);
  assert.equal(joined.room?.players[1].avatar, "ace");

  const updated = handleRoomAction(
    created.room.code,
    joined.playerToken!,
    "update_profile",
    { name: "RenamedGuest", avatar: "zuzu" }
  );
  assert.equal(updated.success, true);

  const snapshot = getRoom(created.room.code, created.playerToken);
  const guest = snapshot.room?.players.find((p) => p.playerNumber === 2);
  assert.equal(guest?.name, "RenamedGuest");
  assert.equal(guest?.avatar, "zuzu");

  clearRoomTimer(created.room.code);
});
