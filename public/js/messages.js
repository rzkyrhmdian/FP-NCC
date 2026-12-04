import {
  cancelReplyBtn,
  charCounterEl,
  closeChatSearchBtn,
  closeLightboxBtn,
  conversationEl,
  inChatSearchBarEl,
  inChatSearchCountEl,
  inChatSearchInputEl,
  infoMediaCardBtn,
  infoMediaCountEl,
  infoMediaListBtn,
  infoMediaListEl,
  inputElement,
  jumpLatestBtn,
  lightboxCaptionEl,
  lightboxImg,
  lightboxModal,
  messageForm,
  messageTemplateEl,
  replyBarAuthorEl,
  replyBarEl,
  replyBarPreviewEl,
  toggleChatSearchBtn,
  typingIndicatorEl,
} from "./dom.js";
import { openModal } from "./modals.js";
import { renderInlinePollCard } from "./polls.js";
import { MAX_MESSAGE_LENGTH, state } from "./state.js";
import {
  clearConversationState,
  formatBytes,
  formatDateLabel,
  formatTime,
  getDateKey,
  getRoomDisplayLabel,
  renderAvatar,
  resolveDisplayName,
  resolveDisplayNameRaw,
  setConversationState,
  showToast,
} from "./utils.js";

export function clearReplyBar() {
  state.activeReply = null;
  replyBarEl.hidden = true;
  replyBarAuthorEl.textContent = "";
  replyBarPreviewEl.textContent = "";
  inputElement.placeholder = `Tulis pesan untuk ${
    getRoomDisplayLabel(state.currentRoom)
  }...`;
}

export function setActiveReply(msg) {
  const preview = msg.poll
    ? `[Polling] ${msg.poll.question}`
    : msg.message || "";
  state.activeReply = {
    id: msg.id,
    username: msg.username,
    preview,
    hasImage: Boolean(msg.image),
  };
  const label = resolveDisplayNameRaw(msg.username);
  replyBarAuthorEl.textContent = `Membalas ${label} (@${msg.username})`;
  replyBarPreviewEl.textContent = msg.image
    ? preview ? `[Gambar] ${preview}` : "[Gambar]"
    : preview;
  replyBarEl.hidden = false;
  inputElement.placeholder = `Tulis balasan untuk ${label}...`;
  inputElement.focus();
}

export function updateTypingDisplay() {
  const names = [...state.typingUsers].map((u) => resolveDisplayNameRaw(u));
  if (names.length === 0) {
    typingIndicatorEl.hidden = true;
    typingIndicatorEl.textContent = "";
    return;
  }
  if (names.length === 1) {
    typingIndicatorEl.textContent = `${names[0]} sedang mengetik...`;
  } else if (names.length === 2) {
    typingIndicatorEl.textContent = `${names[0]} dan ${
      names[1]
    } sedang mengetik...`;
  } else {
    typingIndicatorEl.textContent = `${names.length} orang sedang mengetik...`;
  }
  typingIndicatorEl.hidden = false;
}

export function sendTypingState(isTyping) {
  if (state.isSelfTyping === isTyping) return;
  state.isSelfTyping = isTyping;
  if (state.socket && state.socket.readyState === WebSocket.OPEN) {
    state.socket.send(
      JSON.stringify({
        event: "typing",
        room: state.currentRoom,
        isTyping,
      }),
    );
  }
}

export function stopSelfTyping() {
  if (state.typingIdleTimer) {
    clearTimeout(state.typingIdleTimer);
    state.typingIdleTimer = null;
  }
  sendTypingState(false);
}

export function openInChatSearch() {
  inChatSearchBarEl.hidden = false;
  toggleChatSearchBtn.setAttribute("aria-expanded", "true");
  inChatSearchInputEl.focus();
}

export function closeInChatSearch(restoreFocus = false) {
  if (inChatSearchBarEl.hidden) return;
  inChatSearchBarEl.hidden = true;
  toggleChatSearchBtn.setAttribute("aria-expanded", "false");
  inChatSearchInputEl.value = "";
  const hadQuery = state.inChatSearchQuery.length > 0;
  state.inChatSearchQuery = "";
  inChatSearchCountEl.hidden = true;
  inChatSearchCountEl.textContent = "";
  if (hadQuery) {
    rerenderCurrentRoomMessages();
  }
  if (restoreFocus) {
    toggleChatSearchBtn.focus();
  }
}

export function renderRoomMediaList() {
  infoMediaListEl.replaceChildren();
  const mediaMessages = state.currentRoomMessages
    .filter((m) => m.image && m.image.url)
    .slice()
    .reverse();

  infoMediaCountEl.textContent = String(mediaMessages.length);

  if (mediaMessages.length === 0) {
    const empty = document.createElement("p");
    empty.className = "info-media-empty";
    empty.textContent = "Belum ada gambar dibagikan di room ini.";
    infoMediaListEl.appendChild(empty);
    return;
  }

  const isCardView = state.infoMediaView !== "list";

  for (const msg of mediaMessages.slice(0, 12)) {
    const labelText = msg.message ||
      `Gambar oleh ${resolveDisplayNameRaw(msg.username)}`;
    const dimsPart = msg.image.width && msg.image.height
      ? `${msg.image.width} × ${msg.image.height} · `
      : "";
    const openMedia = (opener) => {
      lightboxImg.src = msg.image.url;
      lightboxImg.alt = labelText;
      lightboxCaptionEl.textContent = labelText;
      openModal(lightboxModal, closeLightboxBtn, opener);
    };

    if (isCardView) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "info-media-preview-card";

      const stage = document.createElement("div");
      stage.className = "info-media-preview-stage";

      const img = document.createElement("img");
      img.className = "info-media-preview-img";
      img.src = msg.image.url;
      img.alt = labelText;
      img.loading = "lazy";
      stage.appendChild(img);

      const sizeBadge = document.createElement("span");
      sizeBadge.className = "info-media-size-pill";
      sizeBadge.textContent = formatBytes(msg.image.sizeBytes);
      stage.appendChild(sizeBadge);

      btn.appendChild(stage);

      const foot = document.createElement("div");
      foot.className = "info-media-preview-foot";

      const meta = document.createElement("span");
      meta.className = "info-media-meta";
      const title = document.createElement("strong");
      title.textContent = labelText;
      const details = document.createElement("span");
      details.textContent = `${dimsPart}${formatTime(msg.timestamp)}`;
      meta.appendChild(title);
      meta.appendChild(details);
      foot.appendChild(meta);

      const expandIcon = document.createElement("span");
      expandIcon.className = "info-media-expand-chip";
      expandIcon.setAttribute("aria-hidden", "true");
      expandIcon.innerHTML =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/></svg>';
      foot.appendChild(expandIcon);

      btn.appendChild(foot);
      btn.onclick = () => openMedia(btn);
      infoMediaListEl.appendChild(btn);
    } else {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "info-media-card";

      const thumb = document.createElement("img");
      thumb.className = "info-media-thumb";
      thumb.src = msg.image.url;
      thumb.alt = labelText;
      thumb.width = 48;
      thumb.height = 48;
      thumb.loading = "lazy";
      btn.appendChild(thumb);

      const meta = document.createElement("span");
      meta.className = "info-media-meta";
      const title = document.createElement("strong");
      title.textContent = labelText;
      const details = document.createElement("span");
      details.textContent = `${formatBytes(msg.image.sizeBytes)} · ${
        formatTime(msg.timestamp)
      }`;
      meta.appendChild(title);
      meta.appendChild(details);
      btn.appendChild(meta);

      const chev = document.createElement("span");
      chev.className = "info-media-chevron";
      chev.setAttribute("aria-hidden", "true");
      chev.innerHTML =
        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';
      btn.appendChild(chev);

      btn.onclick = () => openMedia(btn);
      infoMediaListEl.appendChild(btn);
    }
  }
}

export function getPreviousChatMessage() {
  return state.lastRenderedRef;
}

export function rerenderCurrentRoomMessages() {
  conversationEl.replaceChildren();
  state.lastRenderedRef = null;
  jumpLatestBtn.hidden = true;
  renderRoomMediaList();

  if (state.currentRoomMessages.length === 0) {
    inChatSearchCountEl.hidden = true;
    setConversationState(
      "Belum ada percakapan di room ini. Kirim pesan pertama untuk memulai diskusi.",
      "empty",
    );
    return;
  }

  let messagesToRender = state.currentRoomMessages;
  if (state.inChatSearchQuery) {
    messagesToRender = state.currentRoomMessages.filter((msg) => {
      const textMatch = (msg.message || "")
        .toLowerCase()
        .includes(state.inChatSearchQuery);
      const pollMatch = (msg.poll?.question || "")
        .toLowerCase()
        .includes(state.inChatSearchQuery);
      const userMatch = (msg.username || "")
        .toLowerCase()
        .includes(state.inChatSearchQuery);
      const displayMatch = resolveDisplayNameRaw(msg.username)
        .toLowerCase()
        .includes(state.inChatSearchQuery);
      return textMatch || pollMatch || userMatch || displayMatch;
    });
    inChatSearchCountEl.textContent = `${messagesToRender.length} cocok`;
    inChatSearchCountEl.hidden = false;
  } else {
    inChatSearchCountEl.hidden = true;
  }

  if (messagesToRender.length === 0) {
    setConversationState(
      `Tidak ada pesan yang cocok dengan "${
        inChatSearchInputEl.value.trim()
      }".`,
      "empty",
    );
    return;
  }

  for (const msg of messagesToRender) {
    appendSingleMessage(msg, state.lastRenderedRef);
  }
}

export function scrollToMessageById(targetId) {
  const target = conversationEl.querySelector(
    `[data-message-id="${CSS.escape(targetId)}"]`,
  );
  if (!target) {
    showToast("Pesan asal sudah tidak berada di riwayat 100 pesan terakhir.");
    return;
  }
  target.scrollIntoView({ behavior: "smooth", block: "center" });
  target.classList.add("message-highlight");
  setTimeout(() => {
    target.classList.remove("message-highlight");
  }, 1500);
}

export function appendSingleMessage(msg, prevRef) {
  clearConversationState();
  const ts = msg.timestamp || Date.now();
  const dateKey = getDateKey(ts);
  const msgType = msg.type || "chat";

  if (!prevRef || prevRef.dateKey !== dateKey) {
    const divider = document.createElement("div");
    divider.className = "date-divider";
    divider.textContent = formatDateLabel(ts);
    conversationEl.prepend(divider);
  }

  const isGrouped = Boolean(
    prevRef &&
      msgType === "chat" &&
      prevRef.type === "chat" &&
      prevRef.username === msg.username &&
      prevRef.dateKey === dateKey &&
      ts - prevRef.timestamp <= 120000,
  );

  const clone = messageTemplateEl.content.cloneNode(true);
  const article = clone.querySelector(".message-item");
  const avatarEl = clone.querySelector(".message-avatar");
  const authorEl = clone.querySelector(".message-author");
  const handleEl = clone.querySelector(".message-handle");
  const timeEl = clone.querySelector(".message-time");
  const replyBtn = clone.querySelector(".message-reply-btn");
  const quoteBtn = clone.querySelector(".msg-reply-quote");
  const quoteAuthorEl = clone.querySelector(".msg-reply-author");
  const quotePreviewEl = clone.querySelector(".msg-reply-preview");
  const imageWrapEl = clone.querySelector(".msg-image-wrap");
  const imageBtn = clone.querySelector(".msg-image-btn");
  const imageEl = clone.querySelector(".msg-image");
  const imageMetaEl = clone.querySelector(".msg-image-meta");
  const pollWrapEl = clone.querySelector(".msg-poll-wrap");
  const bodyEl = clone.querySelector(".message-body");

  article.dataset.messageId = msg.id || "";

  const isSelf = state.currentUser && msg.username === state.currentUser.username;

  if (msgType === "system") {
    article.classList.add("message-system");
    authorEl.textContent = "System";
    handleEl.hidden = true;
  } else if (isSelf) {
    article.classList.add("message-self");
    authorEl.textContent = resolveDisplayName(msg.username);
    handleEl.hidden = true;
    renderAvatar(avatarEl, msg.username);
  } else {
    article.classList.add("message-other");
    authorEl.textContent = resolveDisplayName(msg.username);
    handleEl.textContent = `@${msg.username}`;
    handleEl.hidden = false;
    renderAvatar(avatarEl, msg.username);
  }

  if (isGrouped) {
    article.classList.add("message-grouped");
  }

  timeEl.textContent = formatTime(ts);
  timeEl.setAttribute("datetime", new Date(ts).toISOString());

  if (msgType === "chat") {
    replyBtn.onclick = () => setActiveReply(msg);
  }

  if (msg.replyTo) {
    quoteBtn.hidden = false;
    const replyDisplay = resolveDisplayNameRaw(msg.replyTo.username);
    quoteAuthorEl.textContent = `${replyDisplay} (@${msg.replyTo.username})`;
    quotePreviewEl.textContent = msg.replyTo.hasImage
      ? msg.replyTo.preview ? `[Gambar] ${msg.replyTo.preview}` : "[Gambar]"
      : msg.replyTo.preview;
    quoteBtn.onclick = () => scrollToMessageById(msg.replyTo.id);
  } else {
    quoteBtn.hidden = true;
  }

  if (msg.image && msg.image.url) {
    imageWrapEl.hidden = false;
    imageEl.src = msg.image.url;
    imageEl.alt = msg.message ||
      `Gambar dari ${resolveDisplayNameRaw(msg.username)}`;
    imageEl.width = msg.image.width || 640;
    imageEl.height = msg.image.height || 360;

    const compPart = msg.image.originalSizeBytes &&
        msg.image.originalSizeBytes > msg.image.sizeBytes
      ? `Dikompresi: ${formatBytes(msg.image.originalSizeBytes)} -> ${
        formatBytes(msg.image.sizeBytes)
      }`
      : `Ukuran: ${formatBytes(msg.image.sizeBytes)}`;
    imageMetaEl.textContent =
      `${compPart} | ${msg.image.width} x ${msg.image.height}`;

    imageBtn.onclick = () => {
      lightboxImg.src = msg.image.url;
      lightboxImg.alt = imageEl.alt;
      lightboxCaptionEl.textContent = msg.message ||
        `Gambar dari ${resolveDisplayNameRaw(msg.username)}`;
      openModal(lightboxModal, closeLightboxBtn, imageBtn);
    };
  } else {
    imageWrapEl.hidden = true;
  }

  if (msg.poll && msg.poll.id) {
    pollWrapEl.hidden = false;
    pollWrapEl.dataset.pollId = msg.poll.id;
    renderInlinePollCard(pollWrapEl, msg.poll);
  } else {
    pollWrapEl.hidden = true;
  }

  if (msg.message) {
    bodyEl.textContent = msg.message;
    bodyEl.hidden = false;
  } else {
    bodyEl.textContent = "";
    bodyEl.hidden = true;
  }

  conversationEl.prepend(clone);
  state.lastRenderedRef = {
    username: msg.username,
    timestamp: ts,
    type: msgType,
    dateKey,
  };
}

export function updateCharCounter() {
  const len = inputElement.value.length;
  if (len >= 800) {
    charCounterEl.textContent = `${len}/${MAX_MESSAGE_LENGTH}`;
    charCounterEl.classList.toggle("char-counter-warn", len >= 950);
    charCounterEl.hidden = false;
  } else {
    charCounterEl.hidden = true;
  }
}

export function initMessages() {
  cancelReplyBtn.addEventListener("click", clearReplyBar);

  const setMediaView = (mode) => {
    state.infoMediaView = mode;
    const isCard = mode === "card";
    infoMediaCardBtn?.classList.toggle("is-active", isCard);
    infoMediaListBtn?.classList.toggle("is-active", !isCard);
    infoMediaCardBtn?.setAttribute("aria-pressed", String(isCard));
    infoMediaListBtn?.setAttribute("aria-pressed", String(!isCard));
    renderRoomMediaList();
  };
  infoMediaCardBtn?.addEventListener("click", () => setMediaView("card"));
  infoMediaListBtn?.addEventListener("click", () => setMediaView("list"));

  toggleChatSearchBtn.addEventListener("click", () => {
    if (inChatSearchBarEl.hidden) {
      openInChatSearch();
    } else {
      closeInChatSearch(false);
    }
  });

  closeChatSearchBtn.addEventListener("click", () => closeInChatSearch(true));

  inChatSearchInputEl.addEventListener("input", () => {
    state.inChatSearchQuery = inChatSearchInputEl.value.trim().toLowerCase();
    rerenderCurrentRoomMessages();
  });

  conversationEl.addEventListener("scroll", () => {
    const isScrolledUp = Math.abs(conversationEl.scrollTop) > 180;
    jumpLatestBtn.hidden = !isScrolledUp;
  });

  jumpLatestBtn.addEventListener("click", () => {
    conversationEl.scrollTop = 0;
    jumpLatestBtn.hidden = true;
  });

  inputElement.addEventListener("input", () => {
    updateCharCounter();
    if (!state.socket || state.socket.readyState !== WebSocket.OPEN) return;

    if (inputElement.value.trim().length > 0) {
      sendTypingState(true);
      if (state.typingIdleTimer) clearTimeout(state.typingIdleTimer);
      state.typingIdleTimer = setTimeout(() => {
        state.typingIdleTimer = null;
        sendTypingState(false);
      }, 2500);
    } else {
      stopSelfTyping();
    }
  });

  inputElement.addEventListener("blur", stopSelfTyping);

  messageForm.onsubmit = (e) => {
    e.preventDefault();
    const message = inputElement.value.trim();
    if (!message || !state.socket || state.socket.readyState !== WebSocket.OPEN) {
      return;
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      showToast(`Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`);
      return;
    }
    stopSelfTyping();
    inputElement.value = "";
    updateCharCounter();

    const payload = {
      event: "send-message",
      message,
      room: state.currentRoom,
      ...(state.activeReply ? { replyToId: state.activeReply.id } : {}),
    };
    clearReplyBar();
    state.socket.send(JSON.stringify(payload));
  };
}
