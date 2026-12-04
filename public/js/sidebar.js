import {
  cancelDmBtn,
  cancelRoomBtn,
  clearSidebarSearchBtn,
  closeRoomModalBtn,
  dmErrorEl,
  dmForm,
  dmTargetInput,
  dmUsersListEl,
  infoPollBtn,
  infoSearchBtn,
  quickNewRoomBtn,
  replyBarAuthorEl,
  roomErrorEl,
  roomFilterPillBtns,
  roomForm,
  roomListEl,
  roomModal,
  roomNameInput,
  roomsEmptyEl,
  sidebarSearchInput,
  tabNewDmBtn,
  tabNewGroupBtn,
  unreadFilterBadgeEl,
  userCountEl,
  userListEl,
} from "./dom.js";
import {
  closeModal,
  closeRightInfoPanel,
  closeSidebar,
  openModal,
} from "./modals.js";
import { ROOM_NAME_PATTERN, actions, state } from "./state.js";
import {
  clearInlineError,
  isUserOnline,
  renderAvatar,
  resolveDisplayNameRaw,
  showInlineError,
  updateHeaderUser,
  updateRoomHeader,
} from "./utils.js";

export function setNewChatTab(mode) {
  const isDm = mode === "dm";
  tabNewDmBtn.classList.toggle("auth-tab-active", isDm);
  tabNewGroupBtn.classList.toggle("auth-tab-active", !isDm);
  tabNewDmBtn.setAttribute("aria-selected", String(isDm));
  tabNewGroupBtn.setAttribute("aria-selected", String(!isDm));
  dmForm.hidden = !isDm;
  roomForm.hidden = isDm;
  clearInlineError(dmErrorEl);
  clearInlineError(roomErrorEl);
  if (isDm) {
    renderDmUserPicker();
    dmTargetInput.focus();
  } else {
    roomNameInput.focus();
  }
}

export function renderDmUserPicker() {
  dmUsersListEl.replaceChildren();
  const query = dmTargetInput.value.trim().toLowerCase().replace(/^@/, "");
  const allCandidates = new Map();

  for (const [uname, prof] of state.profilesMap.entries()) {
    if (state.currentUser && uname === state.currentUser.username) continue;
    allCandidates.set(uname, prof);
  }
  for (const u of state.latestOnlineUsers) {
    if (state.currentUser && u.username === state.currentUser.username) continue;
    if (!allCandidates.has(u.username)) {
      allCandidates.set(u.username, u);
    }
  }

  const list = [...allCandidates.values()].filter((u) => {
    if (!query) return true;
    const display = resolveDisplayNameRaw(u.username).toLowerCase();
    return u.username.toLowerCase().includes(query) || display.includes(query);
  });

  list.sort((a, b) => {
    const aOnline = isUserOnline(a.username) ? 1 : 0;
    const bOnline = isUserOnline(b.username) ? 1 : 0;
    if (aOnline !== bOnline) return bOnline - aOnline;
    return resolveDisplayNameRaw(a.username).localeCompare(
      resolveDisplayNameRaw(b.username),
    );
  });

  if (list.length === 0) {
    const empty = document.createElement("p");
    empty.className = "saved-alias-empty";
    empty.textContent = query
      ? "Tidak ada pengguna yang cocok."
      : "Belum ada pengguna lain yang terdaftar.";
    dmUsersListEl.appendChild(empty);
    return;
  }

  for (const u of list) {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dm-user-pick-btn";

    const av = document.createElement("span");
    av.className = "avatar avatar-36";
    av.setAttribute("aria-hidden", "true");
    renderAvatar(av, u.username);
    btn.appendChild(av);

    const meta = document.createElement("span");
    meta.className = "dm-user-pick-meta";
    const strong = document.createElement("strong");
    strong.textContent = resolveDisplayNameRaw(u.username);
    const small = document.createElement("small");
    small.textContent = `@${u.username}`;
    meta.appendChild(strong);
    meta.appendChild(small);
    btn.appendChild(meta);

    const online = isUserOnline(u.username);
    const chip = document.createElement("span");
    chip.className = online
      ? "dm-user-status-chip is-online"
      : "dm-user-status-chip";
    chip.textContent = online ? "Online" : "Offline";
    btn.appendChild(chip);

    btn.onclick = () => startPersonalChat(u.username);
    li.appendChild(btn);
    dmUsersListEl.appendChild(li);
  }
}

export function startPersonalChat(targetUsername) {
  const cleaned = (targetUsername || "").trim().replace(/^@/, "").toLowerCase();
  if (!cleaned) {
    showInlineError(dmErrorEl, "Masukkan username pengguna tujuan terlebih dahulu.");
    dmTargetInput.focus();
    return;
  }
  if (state.currentUser && cleaned === state.currentUser.username) {
    showInlineError(
      dmErrorEl,
      "Tidak dapat memulai chat personal dengan akun Anda sendiri.",
    );
    return;
  }
  if (state.socket && state.socket.readyState === WebSocket.OPEN) {
    state.socket.send(
      JSON.stringify({ event: "start-dm", targetUsername: cleaned }),
    );
  }
}

export function openCreateRoomModal(defaultMode = "dm") {
  if (globalThis.innerWidth < 1024) {
    closeSidebar(false);
  }
  clearInlineError(roomErrorEl);
  clearInlineError(dmErrorEl);
  roomForm.reset();
  dmForm.reset();
  setNewChatTab(defaultMode);
  openModal(
    roomModal,
    defaultMode === "dm" ? dmTargetInput : roomNameInput,
    quickNewRoomBtn,
  );
}

export function closeCreateRoomModal() {
  closeModal(roomModal);
  clearInlineError(roomErrorEl);
  clearInlineError(dmErrorEl);
}

export function updateUserList(users) {
  userListEl.replaceChildren();
  userCountEl.textContent = String(users.length);

  for (const user of users) {
    const isSelf = state.currentUser && user.username === state.currentUser.username;
    const li = document.createElement("li");
    if (isSelf) {
      li.classList.add("current-user");
    }

    const avatarWrap = document.createElement("span");
    avatarWrap.className = "avatar-status-wrap";
    avatarWrap.setAttribute("aria-hidden", "true");

    const avatarSpan = document.createElement("span");
    avatarSpan.className = "avatar avatar-36";
    renderAvatar(avatarSpan, user.username);
    avatarWrap.appendChild(avatarSpan);

    const presenceDot = document.createElement("span");
    presenceDot.className = "avatar-presence-dot avatar-presence-dot-light";
    avatarWrap.appendChild(presenceDot);

    li.appendChild(avatarWrap);

    const info = document.createElement("div");
    info.className = "user-row-info";

    const nameRow = document.createElement("div");
    nameRow.className = "user-name-row";

    const nameSpan = document.createElement("span");
    nameSpan.className = "user-name-label";
    nameSpan.textContent = resolveDisplayNameRaw(user.username);
    nameRow.appendChild(nameSpan);

    if (isSelf) {
      const selfTag = document.createElement("span");
      selfTag.className = "user-self-chip";
      selfTag.textContent = "Anda";
      nameRow.appendChild(selfTag);
    }
    info.appendChild(nameRow);

    const sub = document.createElement("span");
    sub.className = "user-sub-meta";
    const roomPart = user.room ? ` · #${user.room}` : "";
    sub.textContent = isSelf
      ? `Akun aktif${roomPart}`
      : `@${user.username}${roomPart}`;
    info.appendChild(sub);

    li.appendChild(info);

    if (isSelf) {
      const onlinePill = document.createElement("span");
      onlinePill.className = "user-online-chip";
      onlinePill.textContent = "Online";
      li.appendChild(onlinePill);
    } else {
      const actionsWrap = document.createElement("div");
      actionsWrap.className = "user-row-actions";

      const dmBtn = document.createElement("button");
      dmBtn.type = "button";
      dmBtn.className = "user-dm-btn";
      dmBtn.innerHTML =
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg><span>Chat</span>';
      dmBtn.setAttribute(
        "aria-label",
        `Mulai chat personal dengan @${user.username}`,
      );
      dmBtn.onclick = () => {
        if (globalThis.innerWidth < 1280) {
          closeRightInfoPanel(false);
        }
        startPersonalChat(user.username);
      };
      actionsWrap.appendChild(dmBtn);

      const aliasBtn = document.createElement("button");
      aliasBtn.type = "button";
      aliasBtn.className = "user-alias-btn";
      aliasBtn.title = "Atur nama khusus";
      aliasBtn.innerHTML =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>';
      aliasBtn.setAttribute(
        "aria-label",
        `Atur nama kustom untuk @${user.username}`,
      );
      aliasBtn.onclick = () => {
        if (globalThis.innerWidth < 1280) {
          closeRightInfoPanel(false);
        }
        actions.openAliasModal?.(user.username, aliasBtn);
      };
      actionsWrap.appendChild(aliasBtn);

      li.appendChild(actionsWrap);
    }

    userListEl.appendChild(li);
  }
}

export function updateRoomList(rooms) {
  roomListEl.replaceChildren();

  let totalUnread = 0;
  for (const r of rooms) {
    if (r.name !== state.currentRoom) {
      totalUnread += state.unreadCounts.get(r.name) || 0;
    }
  }
  if (unreadFilterBadgeEl) {
    unreadFilterBadgeEl.textContent = String(totalUnread);
    unreadFilterBadgeEl.hidden = totalUnread === 0;
  }

  const filtered = rooms.filter((room) => {
    const unread = state.unreadCounts.get(room.name) || 0;
    const isDm = room.kind === "dm";
    const matchesFilter = state.roomFilter === "all" ||
      (state.roomFilter === "dm" && isDm) ||
      (state.roomFilter === "group" && !isDm) ||
      (state.roomFilter === "unread" &&
        unread > 0 &&
        room.name !== state.currentRoom);
    if (!matchesFilter) return false;
    if (!state.roomSearchQuery) return true;
    if (isDm && room.peer) {
      const peerDisplay = resolveDisplayNameRaw(room.peer.username).toLowerCase();
      return peerDisplay.includes(state.roomSearchQuery) ||
        room.peer.username.toLowerCase().includes(state.roomSearchQuery);
    }
    return room.name.toLowerCase().includes(state.roomSearchQuery);
  });

  roomsEmptyEl.hidden = filtered.length > 0;
  if (filtered.length === 0) return;

  const groups = filtered.filter((r) => r.kind !== "dm");
  const personals = filtered.filter((r) => r.kind === "dm");

  const buildRoomRow = (room) => {
    const isDm = room.kind === "dm" && Boolean(room.peer);
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "room-btn";

    if (room.name === state.currentRoom) {
      btn.classList.add("active-room");
      btn.setAttribute("aria-current", "true");
    }

    if (isDm && room.peer) {
      const avWrap = document.createElement("span");
      avWrap.className = "avatar-status-wrap";
      avWrap.setAttribute("aria-hidden", "true");

      const av = document.createElement("span");
      av.className = "avatar avatar-40";
      renderAvatar(av, room.peer.username);
      avWrap.appendChild(av);

      if (isUserOnline(room.peer.username)) {
        const dot = document.createElement("span");
        dot.className = "avatar-presence-dot";
        avWrap.appendChild(dot);
      }
      btn.appendChild(avWrap);
    } else {
      const iconSpan = document.createElement("span");
      iconSpan.className = "room-btn-icon";
      iconSpan.setAttribute("aria-hidden", "true");
      iconSpan.textContent = "#";
      btn.appendChild(iconSpan);
    }

    const body = document.createElement("span");
    body.className = "room-btn-body";

    const topRow = document.createElement("span");
    topRow.className = "room-btn-top-row";

    const nameSpan = document.createElement("span");
    nameSpan.className = "room-btn-name";
    nameSpan.textContent = isDm && room.peer
      ? resolveDisplayNameRaw(room.peer.username)
      : `#${room.name}`;
    topRow.appendChild(nameSpan);

    const badges = document.createElement("span");
    badges.className = "room-btn-badges";

    if (room.hasActivePoll) {
      const pollBadge = document.createElement("span");
      pollBadge.className = "room-badge room-badge-poll";
      pollBadge.textContent = "Poll";
      badges.appendChild(pollBadge);
    }

    const unread = state.unreadCounts.get(room.name) || 0;
    if (unread > 0 && room.name !== state.currentRoom) {
      const unreadBadge = document.createElement("span");
      unreadBadge.className = "room-badge room-badge-unread";
      unreadBadge.textContent = String(unread);
      unreadBadge.setAttribute(
        "aria-label",
        `${unread} aktivitas belum dibaca`,
      );
      badges.appendChild(unreadBadge);
    }

    topRow.appendChild(badges);
    body.appendChild(topRow);

    const subRow = document.createElement("span");
    subRow.className = "room-btn-sub-row";

    const subSpan = document.createElement("span");
    subSpan.className = "room-btn-sub";
    if (isDm && room.peer) {
      const online = isUserOnline(room.peer.username);
      subSpan.textContent = `@${room.peer.username} · ${online ? "Online" : "Offline"
        }`;
    } else {
      subSpan.textContent = room.hasActivePoll
        ? `${room.memberCount} anggota · Polling aktif`
        : `${room.memberCount} anggota aktif`;
    }
    subRow.appendChild(subSpan);

    body.appendChild(subRow);
    btn.appendChild(body);

    btn.onclick = () => actions.switchToRoom?.(room.name);

    li.appendChild(btn);
    return li;
  };

  const renderGroupSection = (title, items) => {
    const section = document.createElement("div");
    section.className = "room-group-section";

    const head = document.createElement("div");
    head.className = "room-group-head";

    const label = document.createElement("span");
    label.className = "room-group-label";
    label.textContent = title;
    head.appendChild(label);

    const count = document.createElement("span");
    count.className = "room-group-count";
    count.textContent = String(items.length);
    head.appendChild(count);

    section.appendChild(head);

    const ul = document.createElement("ul");
    ul.className = "room-group-list";
    for (const room of items) {
      ul.appendChild(buildRoomRow(room));
    }
    section.appendChild(ul);
    roomListEl.appendChild(section);
  };

  if (groups.length > 0) {
    renderGroupSection("Room & Grup", groups);
  }
  if (personals.length > 0) {
    renderGroupSection("Pesan Langsung", personals);
  }
}

export function refreshAllDisplayedIdentities() {
  updateHeaderUser();
  updateUserList(state.latestOnlineUsers);
  updateRoomList(state.knownRooms);
  updateRoomHeader(state.currentRoom);
  actions.rerenderCurrentRoomMessages?.();
  if (state.currentRoomPoll) {
    actions.renderPoll?.(state.currentRoomPoll);
  }
  actions.updateTypingDisplay?.();
  if (state.activeReply) {
    const label = resolveDisplayNameRaw(state.activeReply.username);
    replyBarAuthorEl.textContent =
      `Membalas ${label} (@${state.activeReply.username})`;
  }
}

export function initSidebar() {
  tabNewDmBtn.addEventListener("click", () => setNewChatTab("dm"));
  tabNewGroupBtn.addEventListener("click", () => setNewChatTab("group"));

  dmTargetInput.addEventListener("input", () => {
    clearInlineError(dmErrorEl);
    renderDmUserPicker();
  });
  dmForm.addEventListener("submit", (e) => {
    e.preventDefault();
    clearInlineError(dmErrorEl);
    startPersonalChat(dmTargetInput.value);
  });

  quickNewRoomBtn.addEventListener("click", () => openCreateRoomModal("dm"));
  closeRoomModalBtn.addEventListener("click", closeCreateRoomModal);
  cancelRoomBtn.addEventListener("click", closeCreateRoomModal);
  cancelDmBtn.addEventListener("click", closeCreateRoomModal);
  roomModal.addEventListener("click", (e) => {
    if (e.target === roomModal) closeCreateRoomModal();
  });

  roomNameInput.addEventListener("input", () => clearInlineError(roomErrorEl));
  roomForm.onsubmit = (e) => {
    e.preventDefault();
    clearInlineError(roomErrorEl);
    const normalized = roomNameInput.value
      .trim()
      .toLowerCase()
      .replaceAll(/\s+/g, "-");

    if (!normalized) {
      showInlineError(roomErrorEl, "Masukkan nama room terlebih dahulu.");
      roomNameInput.focus();
      return;
    }
    if (!ROOM_NAME_PATTERN.test(normalized)) {
      showInlineError(
        roomErrorEl,
        "Gunakan huruf, angka, tanda hubung (-), atau garis bawah (_).",
      );
      roomNameInput.focus();
      return;
    }
    if (state.knownRooms.some((r) => r.name === normalized)) {
      showInlineError(roomErrorEl, `Room #${normalized} sudah tersedia.`);
      roomNameInput.focus();
      return;
    }
    if (state.socket && state.socket.readyState === WebSocket.OPEN) {
      state.socket.send(
        JSON.stringify({ event: "create-room", room: normalized }),
      );
    }
  };

  sidebarSearchInput.addEventListener("input", () => {
    state.roomSearchQuery = sidebarSearchInput.value.trim().toLowerCase();
    if (clearSidebarSearchBtn) {
      clearSidebarSearchBtn.hidden = sidebarSearchInput.value.length === 0;
    }
    updateRoomList(state.knownRooms);
  });

  clearSidebarSearchBtn?.addEventListener("click", () => {
    sidebarSearchInput.value = "";
    state.roomSearchQuery = "";
    clearSidebarSearchBtn.hidden = true;
    updateRoomList(state.knownRooms);
    sidebarSearchInput.focus();
  });

  for (const pillBtn of roomFilterPillBtns) {
    pillBtn.addEventListener("click", () => {
      state.roomFilter = pillBtn.dataset.filter || "all";
      for (const btn of roomFilterPillBtns) {
        const active = btn === pillBtn;
        btn.classList.toggle("filter-pill-active", active);
        btn.setAttribute("aria-pressed", String(active));
      }
      updateRoomList(state.knownRooms);
    });
  }

  infoSearchBtn.addEventListener("click", () => {
    if (globalThis.innerWidth < 1280) {
      closeRightInfoPanel(false);
    }
    actions.openInChatSearch?.();
  });

  infoPollBtn.addEventListener("click", () => {
    if (globalThis.innerWidth < 1280) {
      closeRightInfoPanel(false);
    }
    actions.openCreatePollModal?.(infoPollBtn);
  });
}
