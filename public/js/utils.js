import {
  aliasCountEl,
  appViewEl,
  attachBtn,
  authViewEl,
  bannerEl,
  bannerTextEl,
  bootViewEl,
  conversationEl,
  crtRoomBtn,
  dismissToastBtn,
  gateViewEl,
  headerOnlineDotEl,
  headerRoomAvatarEl,
  headerRoomEl,
  headerRoomMembersEl,
  infoPollBtn,
  infoRoomBadgeEl,
  infoRoomBadgeWrapEl,
  infoRoomEmblemEl,
  infoRoomMetaEl,
  infoRoomNameEl,
  inputElement,
  jumpLatestBtn,
  quickNewRoomBtn,
  reconnectBtn,
  sendBtn,
  sidebarOnlineDotEl,
  sidebarStatusLabelEl,
  sidebarUserAvatarEl,
  sidebarUserHandleEl,
  sidebarUserNameEl,
  startDmBtn,
  statusPillEl,
  statusTextEl,
  toastEl,
  toastTextEl,
} from "./dom.js";
import { actions, state } from "./state.js";

export function formatTime(timestamp) {
  const date = new Date(timestamp || Date.now());
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function getDateKey(timestamp) {
  const d = new Date(timestamp || Date.now());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${
    String(d.getDate()).padStart(2, "0")
  }`;
}

export function formatDateLabel(timestamp) {
  const targetKey = getDateKey(timestamp);
  const now = new Date();
  const todayKey = getDateKey(now.getTime());
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = getDateKey(yesterday.getTime());

  if (targetKey === todayKey) return "Hari ini";
  if (targetKey === yesterdayKey) return "Kemarin";
  return new Date(timestamp).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function getInitials(name) {
  const clean = (name || "?").trim();
  if (!clean) return "?";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function resolveDisplayNameRaw(username) {
  if (!username) return "Pengguna";
  if (username === "System") return "System";
  if (state.currentUser && username === state.currentUser.username) {
    return state.currentUser.displayName || username;
  }
  const alias = state.currentUser?.aliases?.[username];
  if (alias) return alias;
  const prof = state.profilesMap.get(username);
  if (prof?.displayName) return prof.displayName;
  return username;
}

export function resolveDisplayName(username) {
  if (username === "System") return "System";
  const base = resolveDisplayNameRaw(username);
  if (state.currentUser && username === state.currentUser.username) {
    return `${base} (Anda)`;
  }
  return base;
}

export function getUserAvatarInfo(username) {
  if (state.currentUser && username === state.currentUser.username) {
    return {
      avatarUrl: state.currentUser.avatarUrl,
      avatarColor: state.currentUser.avatarColor || "#3730A3",
    };
  }
  const prof = state.profilesMap.get(username);
  return {
    avatarUrl: prof?.avatarUrl ?? null,
    avatarColor: prof?.avatarColor ?? "#334155",
  };
}

export function renderAvatar(container, username, overrideDisplayName = null) {
  container.replaceChildren();
  const info = getUserAvatarInfo(username);
  if (info.avatarUrl) {
    container.style.backgroundColor = info.avatarColor;
    const img = document.createElement("img");
    img.src = info.avatarUrl;
    img.alt = "";
    container.appendChild(img);
    return;
  }
  container.style.backgroundColor = info.avatarColor;
  container.textContent = getInitials(
    overrideDisplayName || resolveDisplayNameRaw(username),
  );
}

export function setPasswordToggleState(btn, input, visible) {
  input.type = visible ? "text" : "password";
  btn.setAttribute("aria-pressed", String(visible));
  const labelEl = btn.querySelector(".pw-toggle-text");
  if (labelEl) {
    labelEl.textContent = visible ? "Sembunyikan" : "Tampilkan";
  } else {
    btn.textContent = visible ? "Sembunyikan" : "Tampilkan";
  }
  const eyeShow = btn.querySelector(".pw-eye-show");
  const eyeHide = btn.querySelector(".pw-eye-hide");
  if (eyeShow) eyeShow.hidden = visible;
  if (eyeHide) eyeHide.hidden = !visible;
}

export function wirePasswordToggle(btn, input) {
  btn.addEventListener("click", () => {
    setPasswordToggleState(btn, input, input.type === "password");
  });
}

export async function apiJson(path, options = {}) {
  const res = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.body && !(options.body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {}),
      ...(options.headers || {}),
    },
  });
  let payload = {};
  try {
    payload = await res.json();
  } catch {
    payload = {};
  }
  return { ok: res.ok, status: res.status, data: payload };
}

export function setActiveTopView(viewName) {
  bootViewEl.hidden = viewName !== "boot";
  gateViewEl.hidden = viewName !== "gate";
  authViewEl.hidden = viewName !== "auth";
  appViewEl.hidden = viewName !== "app";
}

export function showInlineError(el, msg) {
  el.textContent = msg;
  el.hidden = false;
}

export function clearInlineError(el) {
  el.textContent = "";
  el.hidden = true;
}

export function setConnectionStatus(connState) {
  state.connectionStatus = connState;
  sidebarStatusLabelEl?.classList.remove("is-connecting", "is-disconnected");
  if (connState === "connected") {
    sidebarOnlineDotEl.style.backgroundColor = "#22C55E";
    if (sidebarStatusLabelEl) {
      sidebarStatusLabelEl.textContent = "Online";
    }
  } else if (connState === "connecting") {
    sidebarOnlineDotEl.style.backgroundColor = "#F59E0B";
    if (sidebarStatusLabelEl) {
      sidebarStatusLabelEl.textContent = "Menyambungkan";
      sidebarStatusLabelEl.classList.add("is-connecting");
    }
  } else {
    sidebarOnlineDotEl.style.backgroundColor = "#F87171";
    if (sidebarStatusLabelEl) {
      sidebarStatusLabelEl.textContent = "Terputus";
      sidebarStatusLabelEl.classList.add("is-disconnected");
    }
  }
  updateRoomHeader(state.currentRoom);
}

export function updateHeaderUser() {
  if (!state.currentUser) return;
  sidebarUserNameEl.textContent =
    state.currentUser.displayName || state.currentUser.username;
  sidebarUserHandleEl.textContent = `@${state.currentUser.username}`;
  renderAvatar(sidebarUserAvatarEl, state.currentUser.username);
  aliasCountEl.textContent = String(
    Object.keys(state.currentUser.aliases || {}).length,
  );
}

export function setControlsEnabled(enabled) {
  sendBtn.disabled = !enabled;
  attachBtn.disabled = !enabled;
  quickNewRoomBtn.disabled = !enabled;
  crtRoomBtn.disabled = !enabled;
  startDmBtn.disabled = !enabled;
  infoPollBtn.disabled = !enabled;
  if (!enabled) {
    actions.closeAttachMenu?.();
  }
}

export function showConnectionBanner(message, canReconnect) {
  bannerTextEl.textContent = message;
  reconnectBtn.hidden = !canReconnect;
  bannerEl.hidden = false;
}

export function hideConnectionBanner() {
  bannerEl.hidden = true;
  bannerTextEl.textContent = "";
  reconnectBtn.hidden = true;
}

export function showToast(message) {
  if (state.toastTimer) {
    clearTimeout(state.toastTimer);
    state.toastTimer = null;
  }
  toastTextEl.textContent = message;
  toastEl.hidden = false;
  state.toastTimer = setTimeout(() => {
    toastEl.hidden = true;
    state.toastTimer = null;
  }, 5000);
}

export function hideToast() {
  if (state.toastTimer) {
    clearTimeout(state.toastTimer);
    state.toastTimer = null;
  }
  toastEl.hidden = true;
  toastTextEl.textContent = "";
}

export function setConversationState(text, kind) {
  conversationEl.replaceChildren();
  jumpLatestBtn.hidden = true;
  const stateEl = document.createElement("p");
  stateEl.className = `conversation-state conversation-state-${kind}`;
  stateEl.textContent = text;
  conversationEl.appendChild(stateEl);
}

export function clearConversationState() {
  const existing = conversationEl.querySelector(".conversation-state");
  if (existing) {
    existing.remove();
  }
}

export function isUserOnline(username) {
  return state.latestOnlineUsers.some((u) => u.username === username);
}

export function getRoomSummary(roomName) {
  return state.knownRooms.find((r) => r.name === roomName) || null;
}

export function getRoomDisplayLabel(roomName) {
  const found = getRoomSummary(roomName);
  if (found?.kind === "dm" && found.peer) {
    return resolveDisplayNameRaw(found.peer.username);
  }
  return `#${roomName}`;
}

export function updateRoomHeader(room, memberCount = null) {
  const found = getRoomSummary(room);
  const isDm = found?.kind === "dm" && Boolean(found.peer);
  const isConnected = state.connectionStatus === "connected";

  statusPillEl.classList.remove(
    "status-connected",
    "status-connecting",
    "status-disconnected",
    "status-muted",
  );

  if (isDm && found.peer) {
    const peerName = resolveDisplayNameRaw(found.peer.username);
    const online = isUserOnline(found.peer.username);
    headerRoomEl.textContent = peerName;
    infoRoomNameEl.textContent = peerName;
    headerRoomAvatarEl.classList.add("is-dm");
    infoRoomEmblemEl.classList.add("is-dm");
    renderAvatar(headerRoomAvatarEl, found.peer.username);
    renderAvatar(infoRoomEmblemEl, found.peer.username);

    headerOnlineDotEl.hidden = !isConnected;
    headerOnlineDotEl.style.backgroundColor = online ? "#15803D" : "#94A3B8";

    if (!isConnected) {
      statusTextEl.hidden = false;
      headerRoomMembersEl.hidden = true;
      if (state.connectionStatus === "connecting") {
        statusPillEl.classList.add("status-connecting");
        statusTextEl.textContent = "Menyambungkan...";
      } else {
        statusPillEl.classList.add("status-disconnected");
        statusTextEl.textContent = "Terputus";
      }
    } else {
      statusTextEl.hidden = true;
      headerRoomMembersEl.hidden = false;
      headerRoomMembersEl.textContent = `@${found.peer.username} · ${
        online ? "Online" : "Offline"
      }`;
      statusPillEl.classList.add(online ? "status-connected" : "status-muted");
    }

    infoRoomMetaEl.textContent = `@${found.peer.username} · Chat personal`;
    infoRoomBadgeEl.textContent = online ? "Online" : "Offline";
    infoRoomBadgeWrapEl?.classList.toggle("is-offline", !online);

    if (!state.activeReply) {
      inputElement.placeholder = `Tulis pesan untuk ${peerName}...`;
    }
    return;
  }

  headerRoomEl.textContent = `#${room}`;
  infoRoomNameEl.textContent = `#${room}`;
  headerRoomAvatarEl.classList.remove("is-dm");
  infoRoomEmblemEl.classList.remove("is-dm");
  headerRoomAvatarEl.replaceChildren();
  headerRoomAvatarEl.style.backgroundColor = "";
  headerRoomAvatarEl.textContent = "#";
  infoRoomEmblemEl.replaceChildren();
  infoRoomEmblemEl.style.backgroundColor = "";
  infoRoomEmblemEl.textContent = "#";
  headerOnlineDotEl.hidden = true;

  if (!state.activeReply) {
    inputElement.placeholder = `Tulis pesan untuk #${room}...`;
  }
  let count = memberCount;
  if (count === null) {
    count = found ? found.memberCount : 0;
  }

  if (!isConnected) {
    statusTextEl.hidden = false;
    headerRoomMembersEl.hidden = true;
    if (state.connectionStatus === "connecting") {
      statusPillEl.classList.add("status-connecting");
      statusTextEl.textContent = "Menyambungkan...";
    } else {
      statusPillEl.classList.add("status-disconnected");
      statusTextEl.textContent = "Terputus";
    }
  } else {
    statusTextEl.hidden = true;
    headerRoomMembersEl.hidden = false;
    headerRoomMembersEl.textContent = `${count} anggota aktif`;
    statusPillEl.classList.add("status-muted");
  }

  infoRoomMetaEl.textContent = `${count} anggota di room ini · Room publik`;
  const hasOpenPoll = Boolean(
    state.currentRoomMessages.some((m) => m.poll && m.poll.status === "open") ||
      (state.currentRoomPoll && state.currentRoomPoll.status === "open") ||
      found?.hasActivePoll,
  );
  infoRoomBadgeEl.textContent = hasOpenPoll ? "Polling Aktif" : "Aktif";
  infoRoomBadgeWrapEl?.classList.remove("is-offline");
}

export function initUtils() {
  dismissToastBtn.addEventListener("click", hideToast);
}
