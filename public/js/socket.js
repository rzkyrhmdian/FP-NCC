import {
  conversationEl,
  dmErrorEl,
  dmForm,
  inputElement,
  pollErrorEl,
  pollModal,
  reconnectBtn,
  roomErrorEl,
  roomForm,
  roomModal,
} from "./dom.js";
import {
  appendSingleMessage,
  clearReplyBar,
  closeInChatSearch,
  getPreviousChatMessage,
  renderRoomMediaList,
  rerenderCurrentRoomMessages,
  stopSelfTyping,
  updateTypingDisplay,
} from "./messages.js";
import { closeSidebar } from "./modals.js";
import { clearPoll, renderInlinePollCard, renderPoll } from "./polls.js";
import {
  closeCreateRoomModal,
  refreshAllDisplayedIdentities,
  renderDmUserPicker,
  updateRoomList,
  updateUserList,
} from "./sidebar.js";
import { actions, state } from "./state.js";
import {
  clearInlineError,
  getRoomDisplayLabel,
  hideConnectionBanner,
  setConnectionStatus,
  setControlsEnabled,
  setConversationState,
  showConnectionBanner,
  showInlineError,
  showToast,
  updateHeaderUser,
  updateRoomHeader,
} from "./utils.js";

export function stopHeartbeat() {
  if (state.heartbeatTimer) {
    clearInterval(state.heartbeatTimer);
    state.heartbeatTimer = null;
  }
}

export function startHeartbeat(ws, connId) {
  stopHeartbeat();
  state.heartbeatTimer = setInterval(() => {
    if (connId !== state.activeConnId || ws.readyState !== WebSocket.OPEN) {
      stopHeartbeat();
      return;
    }
    ws.send(JSON.stringify({ event: "ping" }));
  }, 25000);
}

export function disconnectSocketSilently() {
  state.activeConnId += 1;
  if (state.reconnectTimer) {
    clearTimeout(state.reconnectTimer);
    state.reconnectTimer = null;
  }
  stopHeartbeat();
  stopSelfTyping();
  if (
    state.socket &&
    (state.socket.readyState === WebSocket.OPEN ||
      state.socket.readyState === WebSocket.CONNECTING)
  ) {
    state.socket.onclose = null;
    state.socket.onmessage = null;
    state.socket.onerror = null;
    state.socket.close();
  }
  state.socket = null;
}

export function scheduleReconnect() {
  if (state.reconnectTimer || !state.currentUser) return;
  if (state.reconnectAttempts >= 5) {
    showConnectionBanner(
      "Gagal menyambung otomatis setelah 5 percobaan. Periksa server lalu klik Sambungkan Ulang.",
      true,
    );
    return;
  }
  const delayMs = Math.min(10000, 2000 * (2 ** state.reconnectAttempts));
  state.reconnectAttempts += 1;
  state.reconnectTimer = setTimeout(() => {
    state.reconnectTimer = null;
    connectSocket();
  }, delayMs);
}

export function normalizeRoomsPayload(rawRooms) {
  if (!Array.isArray(rawRooms)) {
    return [{
      name: "global",
      kind: "group",
      memberCount: 0,
      hasActivePoll: false,
      peer: null,
    }];
  }
  return rawRooms.map((item) => {
    if (typeof item === "string") {
      return {
        name: item,
        kind: "group",
        memberCount: 0,
        hasActivePoll: false,
        peer: null,
      };
    }
    if (item.peer && typeof item.peer.username === "string") {
      state.profilesMap.set(item.peer.username, item.peer);
    }
    return {
      name: item.name,
      kind: item.kind === "dm" ? "dm" : "group",
      memberCount: Number(item.memberCount) || 0,
      hasActivePoll: Boolean(item.hasActivePoll),
      peer: item.peer ?? null,
    };
  });
}

export function switchToRoom(roomName) {
  if (roomName === state.currentRoom) {
    closeSidebar(false);
    return;
  }
  stopSelfTyping();
  clearReplyBar();
  closeInChatSearch(false);
  state.typingUsers.clear();
  updateTypingDisplay();
  state.unreadCounts.delete(roomName);

  state.currentRoom = roomName;
  state.currentRoomMessages = [];
  updateRoomHeader(roomName);
  clearPoll();
  renderRoomMediaList();
  setConversationState(
    `Memuat pesan untuk ${getRoomDisplayLabel(roomName)}...`,
    "loading",
  );

  if (state.socket && state.socket.readyState === WebSocket.OPEN) {
    state.socket.send(
      JSON.stringify({ event: "switch-room", room: roomName }),
    );
  }
  updateRoomList(state.knownRooms);
  closeSidebar(false);
  inputElement.focus();
}

export function connectSocket() {
  if (!state.currentUser) return;
  if (state.reconnectTimer) {
    clearTimeout(state.reconnectTimer);
    state.reconnectTimer = null;
  }
  stopHeartbeat();
  stopSelfTyping();
  state.typingUsers.clear();
  updateTypingDisplay();

  state.activeConnId += 1;
  const connId = state.activeConnId;

  if (
    state.socket &&
    (state.socket.readyState === WebSocket.OPEN ||
      state.socket.readyState === WebSocket.CONNECTING)
  ) {
    state.socket.onclose = null;
    state.socket.close();
  }

  setConnectionStatus("connecting");
  setControlsEnabled(false);
  setConversationState(
    "Menghubungkan ke server dan memuat pesan room...",
    "loading",
  );

  const url = new URL("./start_web_socket", location.href);
  url.protocol = url.protocol.replace("http", "ws");
  const ws = new WebSocket(url);
  state.socket = ws;

  ws.onopen = () => {
    if (connId !== state.activeConnId) return;
    state.reconnectAttempts = 0;
    setConnectionStatus("connected");
    updateHeaderUser();
    hideConnectionBanner();
    setControlsEnabled(true);
    startHeartbeat(ws, connId);
    inputElement.focus();
  };

  ws.onmessage = (event) => {
    if (connId !== state.activeConnId) return;
    let data;
    try {
      data = JSON.parse(event.data);
    } catch {
      return;
    }

    switch (data.event) {
      case "pong":
        break;
      case "update-users":
        if (Array.isArray(data.users)) {
          for (const u of data.users) {
            if (u && typeof u.username === "string") {
              state.profilesMap.set(u.username, {
                username: u.username,
                displayName: u.displayName || u.username,
                avatarUrl: u.avatarUrl ?? null,
                avatarColor: u.avatarColor || "#334155",
              });
            }
          }
          state.latestOnlineUsers = data.users;
          updateUserList(state.latestOnlineUsers);
          updateRoomList(state.knownRooms);
          updateRoomHeader(state.currentRoom);
          if (!roomModal.hidden && !dmForm.hidden) {
            renderDmUserPicker();
          }
        }
        break;
      case "profile-updated":
        if (data.profile && typeof data.profile.username === "string") {
          state.profilesMap.set(data.profile.username, data.profile);
          if (
            state.currentUser &&
            data.profile.username === state.currentUser.username
          ) {
            state.currentUser = { ...state.currentUser, ...data.profile };
            updateHeaderUser();
          }
          refreshAllDisplayedIdentities();
        }
        break;
      case "update-rooms":
        state.knownRooms = normalizeRoomsPayload(data.rooms);
        if (state.needsRoomResync && state.currentRoom !== "global") {
          state.needsRoomResync = false;
          if (state.knownRooms.some((r) => r.name === state.currentRoom)) {
            ws.send(
              JSON.stringify({ event: "switch-room", room: state.currentRoom }),
            );
          } else {
            state.currentRoom = "global";
          }
        }
        updateRoomHeader(state.currentRoom);
        updateRoomList(state.knownRooms);
        break;
      case "room-created":
        clearInlineError(roomErrorEl);
        roomForm.reset();
        closeCreateRoomModal();
        if (typeof data.room === "string") {
          switchToRoom(data.room);
        }
        break;
      case "dm-ready":
        clearInlineError(dmErrorEl);
        dmForm.reset();
        closeCreateRoomModal();
        if (typeof data.room === "string") {
          switchToRoom(data.room);
        }
        break;
      case "room-activity":
        if (
          typeof data.room === "string" &&
          data.room !== state.currentRoom
        ) {
          const prev = state.unreadCounts.get(data.room) || 0;
          state.unreadCounts.set(data.room, prev + 1);
          updateRoomList(state.knownRooms);
        }
        break;
      case "room-state":
        if (data.room === state.currentRoom) {
          if (data.profiles && typeof data.profiles === "object") {
            for (const [uname, prof] of Object.entries(data.profiles)) {
              state.profilesMap.set(uname, prof);
            }
          }
          if (data.peer && typeof data.peer.username === "string") {
            state.profilesMap.set(data.peer.username, data.peer);
          }
          state.currentRoomMessages = Array.isArray(data.messages)
            ? data.messages
            : [];
          state.typingUsers.clear();
          updateTypingDisplay();
          clearPoll();
          state.unreadCounts.delete(state.currentRoom);

          if (typeof data.memberCount === "number") {
            updateRoomHeader(state.currentRoom, data.memberCount);
          } else {
            updateRoomHeader(state.currentRoom);
          }

          rerenderCurrentRoomMessages();

          if (
            data.poll &&
            !state.currentRoomMessages.some((m) => m.poll?.id === data.poll.id)
          ) {
            renderPoll(data.poll);
          }
        }
        break;
      case "send-message":
        if (data.room === state.currentRoom) {
          const msgObj = {
            id: data.id || crypto.randomUUID(),
            username: data.username,
            message: data.message || "",
            room: data.room,
            timestamp: data.timestamp || Date.now(),
            type: data.type || "chat",
            ...(data.image ? { image: data.image } : {}),
            ...(data.replyTo ? { replyTo: data.replyTo } : {}),
            ...(data.poll ? { poll: data.poll } : {}),
          };
          if (msgObj.type === "chat") {
            state.currentRoomMessages.push(msgObj);
            if (state.currentRoomMessages.length > 100) {
              state.currentRoomMessages.shift();
            }
            if (msgObj.image) {
              renderRoomMediaList();
            }
            if (msgObj.poll) {
              updateRoomHeader(state.currentRoom);
            }
          }
          if (state.inChatSearchQuery) {
            rerenderCurrentRoomMessages();
          } else {
            appendSingleMessage(msgObj, getPreviousChatMessage());
          }
        }
        break;
      case "poll-created":
        if (data.room === state.currentRoom && data.poll) {
          updateRoomHeader(state.currentRoom);
        }
        break;
      case "poll-updated":
        if (data.room === state.currentRoom && data.poll) {
          let updatedInline = false;
          for (const m of state.currentRoomMessages) {
            if (m.poll && m.poll.id === data.poll.id) {
              m.poll = data.poll;
              updatedInline = true;
            }
          }
          const inlineNode = conversationEl.querySelector(
            `.msg-poll-wrap[data-poll-id="${CSS.escape(data.poll.id)}"]`,
          );
          if (inlineNode) {
            renderInlinePollCard(inlineNode, data.poll);
          } else if (
            !updatedInline &&
            state.currentRoomPoll?.id === data.poll.id
          ) {
            renderPoll(data.poll);
          }
          updateRoomHeader(state.currentRoom);
        }
        break;
      case "user-typing":
        if (
          data.room === state.currentRoom &&
          data.username !== state.currentUser?.username
        ) {
          if (data.isTyping) {
            state.typingUsers.add(data.username);
          } else {
            state.typingUsers.delete(data.username);
          }
          updateTypingDisplay();
        }
        break;
      case "error":
        if (
          data.code === "INVALID_ROOM_NAME" ||
          data.code === "ROOM_EXISTS"
        ) {
          showInlineError(roomErrorEl, data.message || "Gagal membuat room.");
        } else if (
          data.code === "INVALID_DM_TARGET" ||
          data.code === "USER_NOT_FOUND"
        ) {
          if (!roomModal.hidden) {
            showInlineError(
              dmErrorEl,
              data.message || "Gagal memulai chat personal.",
            );
          } else {
            showToast(data.message || "Gagal memulai chat personal.");
          }
        } else if (data.code === "INVALID_POLL" && !pollModal.hidden) {
          showInlineError(
            pollErrorEl,
            data.message || "Data polling tidak valid.",
          );
        } else {
          showToast(data.message || "Terjadi kesalahan pada permintaan.");
        }
        break;
    }
  };

  ws.onclose = (event) => {
    if (connId !== state.activeConnId) return;
    stopHeartbeat();
    stopSelfTyping();
    state.typingUsers.clear();
    updateTypingDisplay();
    setControlsEnabled(false);
    setConnectionStatus("disconnected");

    if (event.code === 1008) {
      actions.bootApp?.();
      return;
    }

    if (event.code === 4001) {
      showConnectionBanner(
        "Sesi chat dibuka di tab lain. Klik Sambungkan Ulang untuk memakai tab ini.",
        true,
      );
      return;
    }

    state.needsRoomResync = true;
    showConnectionBanner(
      "Koneksi ke server terputus. Periksa jaringan atau klik Sambungkan Ulang.",
      true,
    );
    scheduleReconnect();
  };

  ws.onerror = () => {
    if (connId !== state.activeConnId) return;
    if (ws.readyState !== WebSocket.OPEN) {
      setConnectionStatus("disconnected");
      showConnectionBanner(
        "Tidak dapat terhubung ke server chat. Pastikan server berjalan lalu coba lagi.",
        true,
      );
    }
  };
}

export function initSocket() {
  reconnectBtn.addEventListener("click", () => {
    state.reconnectAttempts = 0;
    connectSocket();
  });
}
