const MAX_MESSAGE_LENGTH = 1000;
const MAX_POLL_OPTIONS = 8;
const MAX_RAW_CHAT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB raw input limit
const MAX_COMPRESSED_CHAT_BYTES = 500 * 1024; // 500 KB compressed target
const MAX_CHAT_IMAGE_DIM = 1280;
const MAX_RAW_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB raw avatar limit
const AVATAR_SIZE_PX = 256;
const ROOM_NAME_PATTERN = /^[a-z0-9][a-z0-9-_]{0,31}$/;

// Top-level Views
const bootViewEl = document.getElementById("boot-view");
const gateViewEl = document.getElementById("gate-view");
const authViewEl = document.getElementById("auth-view");
const appViewEl = document.getElementById("app-view");

// Gate Controls
const gateForm = document.getElementById("gate-form");
const gatePasswordInput = document.getElementById("gate-password");
const toggleGatePwBtn = document.getElementById("toggle-gate-pw");
const gateErrorEl = document.getElementById("gate-error");
const gateSubmitBtn = document.getElementById("gate-submit-btn");

// Auth Controls
const lockPageBtn = document.getElementById("lock-page-btn");
const lockPageMobileBtn = document.getElementById("lock-page-mobile-btn");
const tabLoginBtn = document.getElementById("tab-login");
const tabRegisterBtn = document.getElementById("tab-register");
const authTitleEl = document.getElementById("auth-title");
const authSubtitleEl = document.getElementById("auth-subtitle");
const authForm = document.getElementById("auth-form");
const authUsernameInput = document.getElementById("auth-username");
const authDisplayNameGroup = document.getElementById("auth-display-name-group");
const authDisplayNameInput = document.getElementById("auth-display-name");
const authPasswordInput = document.getElementById("auth-password");
const toggleAuthPwBtn = document.getElementById("toggle-auth-pw");
const authRememberInput = document.getElementById("auth-remember");
const authErrorEl = document.getElementById("auth-error");
const authSubmitBtn = document.getElementById("auth-submit-btn");
const authSwitchHintEl = document.getElementById("auth-switch-hint");

// App Workspace Controls
const conversationEl = document.getElementById("conversation");
const pinnedPollEl = document.getElementById("pinned-poll");
const headerRoomEl = document.getElementById("header-room");
const headerRoomAvatarEl = document.getElementById("header-room-avatar");
const headerRoomMembersEl = document.getElementById("header-room-members");
const openProfileBtn = document.getElementById("open-profile-btn");
const sidebarUserAvatarEl = document.getElementById("sidebar-user-avatar");
const sidebarOnlineDotEl = document.getElementById("sidebar-online-dot");
const sidebarStatusMiniDotEl = document.getElementById("sidebar-status-mini-dot");
const sidebarUserNameEl = document.getElementById("sidebar-user-name");
const sidebarUserHandleEl = document.getElementById("sidebar-user-handle");

const statusPillEl = document.getElementById("connection-status");
const statusTextEl = document.getElementById("connection-status-text");
const headerOnlineDotEl = document.getElementById("header-online-dot");

// Header Search & Right Info Panel Controls
const toggleChatSearchBtn = document.getElementById("toggle-chat-search-btn");
const inChatSearchBarEl = document.getElementById("in-chat-search-bar");
const inChatSearchInputEl = document.getElementById("in-chat-search-input");
const inChatSearchCountEl = document.getElementById("in-chat-search-count");
const closeChatSearchBtn = document.getElementById("close-chat-search-btn");

const toggleInfoBtn = document.getElementById("toggle-info-btn");
const rightInfoPanelEl = document.getElementById("right-info-panel");
const closeInfoPanelBtn = document.getElementById("close-info-panel-btn");
const infoRoomEmblemEl = document.getElementById("info-room-emblem");
const infoRoomNameEl = document.getElementById("info-room-name");
const infoRoomMetaEl = document.getElementById("info-room-meta");
const infoRoomBadgeEl = document.getElementById("info-room-badge");
const infoSearchBtn = document.getElementById("info-search-btn");
const infoPollBtn = document.getElementById("info-poll-btn");
const infoMediaCountEl = document.getElementById("info-media-count");
const infoMediaListEl = document.getElementById("info-media-list");

const inputElement = document.getElementById("data");
const charCounterEl = document.getElementById("char-counter");
const typingIndicatorEl = document.getElementById("typing-indicator");
const jumpLatestBtn = document.getElementById("jump-latest-btn");
const sendBtn = document.getElementById("send");
const crtRoomBtn = document.getElementById("crt-room-btn");

// Attachment Dropdown & Image Input
const attachBtn = document.getElementById("attach-btn");
const attachMenuEl = document.getElementById("attach-menu");
const menuSendImageBtn = document.getElementById("menu-send-image");
const menuCreatePollBtn = document.getElementById("menu-create-poll");
const imageFileInput = document.getElementById("image-file-input");

// Active Reply Bar
const replyBarEl = document.getElementById("reply-bar");
const replyBarAuthorEl = document.getElementById("reply-bar-author");
const replyBarPreviewEl = document.getElementById("reply-bar-preview");
const cancelReplyBtn = document.getElementById("cancel-reply-btn");

// Sidebar Controls
const sidebarEl = document.getElementById("sidebar");
const menuToggleBtn = document.getElementById("menu-toggle");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");
const quickNewRoomBtn = document.getElementById("quick-new-room-btn");
const sidebarSearchInput = document.getElementById("sidebar-search");
const roomFilterPillBtns = [
  ...document.querySelectorAll("#room-filter-pills .filter-pill"),
];
const roomsEmptyEl = document.getElementById("rooms-empty");
const roomModal = document.getElementById("room-modal");
const closeRoomModalBtn = document.getElementById("close-room-modal");
const cancelRoomBtn = document.getElementById("cancel-room-btn");
const tabNewDmBtn = document.getElementById("tab-new-dm");
const tabNewGroupBtn = document.getElementById("tab-new-group");
const dmForm = document.getElementById("dm-form");
const dmTargetInput = document.getElementById("dm-target-input");
const dmUsersListEl = document.getElementById("dm-users-list");
const dmErrorEl = document.getElementById("dm-error");
const cancelDmBtn = document.getElementById("cancel-dm-btn");
const startDmBtn = document.getElementById("start-dm-btn");
const roomForm = document.getElementById("room-form");
const roomNameInput = document.getElementById("room-name");
const roomErrorEl = document.getElementById("room-error");
const manageAliasesBtn = document.getElementById("manage-aliases-btn");
const aliasCountEl = document.getElementById("alias-count");

// Banners & Toasts
const bannerEl = document.getElementById("connection-banner");
const bannerTextEl = document.getElementById("connection-banner-text");
const reconnectBtn = document.getElementById("reconnect-btn");
const toastEl = document.getElementById("action-toast");
const toastTextEl = document.getElementById("action-toast-text");
const dismissToastBtn = document.getElementById("dismiss-toast-btn");

// Modal 1: Custom Alias
const aliasModal = document.getElementById("alias-modal");
const closeAliasModalBtn = document.getElementById("close-alias-modal");
const aliasOwnerHandleEl = document.getElementById("alias-owner-handle");
const aliasTargetCardEl = document.getElementById("alias-target-card");
const aliasTargetAvatarEl = document.getElementById("alias-target-avatar");
const aliasTargetUsernameEl = document.getElementById("alias-target-username");
const aliasTargetDisplayEl = document.getElementById("alias-target-display");
const aliasSelectGroupEl = document.getElementById("alias-select-group");
const aliasTargetInput = document.getElementById("alias-target-input");
const aliasForm = document.getElementById("alias-form");
const aliasInput = document.getElementById("alias-input");
const aliasPreviewAvatarEl = document.getElementById("alias-preview-avatar");
const aliasPreviewNameEl = document.getElementById("alias-preview-name");
const aliasPreviewHandleEl = document.getElementById("alias-preview-handle");
const aliasErrorEl = document.getElementById("alias-error");
const savedAliasesCountEl = document.getElementById("saved-aliases-count");
const savedAliasesListEl = document.getElementById("saved-aliases-list");
const resetAliasBtn = document.getElementById("reset-alias-btn");
const saveAliasBtn = document.getElementById("save-alias-btn");

// Modal 2: Profile & Photo
const profileModal = document.getElementById("profile-modal");
const closeProfileModalBtn = document.getElementById("close-profile-modal");
const profileAvatarPreviewEl = document.getElementById("profile-avatar-preview");
const profileAvatarCamBtn = document.getElementById("profile-avatar-cam-btn");
const uploadAvatarBtn = document.getElementById("upload-avatar-btn");
const removeAvatarBtn = document.getElementById("remove-avatar-btn");
const avatarFileInput = document.getElementById("avatar-file-input");
const avatarSwatchBtns = [...document.querySelectorAll(".avatar-swatch")];
const profileForm = document.getElementById("profile-form");
const profileUsernameInput = document.getElementById("profile-username");
const profileDisplayNameInput = document.getElementById("profile-display-name");
const profileNewPasswordInput = document.getElementById("profile-new-password");
const toggleProfilePwBtn = document.getElementById("toggle-profile-pw");
const profileErrorEl = document.getElementById("profile-error");
const logoutBtn = document.getElementById("logout-btn");
const cancelProfileBtn = document.getElementById("cancel-profile-btn");
const saveProfileBtn = document.getElementById("save-profile-btn");

// Modal 3: Image Upload & Compression Preview
const imageModal = document.getElementById("image-modal");
const closeImageModalBtn = document.getElementById("close-image-modal");
const imagePreviewImg = document.getElementById("image-preview-img");
const imageCompressionBannerEl = document.getElementById("image-compression-banner");
const imageOrigMetaEl = document.getElementById("image-orig-meta");
const imageCompMetaEl = document.getElementById("image-comp-meta");
const imageSendForm = document.getElementById("image-send-form");
const imageCaptionInput = document.getElementById("image-caption-input");
const imageUploadErrorEl = document.getElementById("image-upload-error");
const changeImageBtn = document.getElementById("change-image-btn");
const cancelImageBtn = document.getElementById("cancel-image-btn");
const confirmSendImageBtn = document.getElementById("confirm-send-image-btn");

// Modal 4: Create Poll
const pollModal = document.getElementById("poll-section");
const closePollModalBtn = document.getElementById("close-poll-modal");
const pollForm = document.getElementById("poll-form");
const pollQuestionInput = document.getElementById("poll-question");
const pollOptionsListEl = document.getElementById("poll-options-list");
const pollOptionCountEl = document.getElementById("poll-option-count");
const pollAllowMultipleInput = document.getElementById("poll-allow-multiple");
const pollErrorEl = document.getElementById("poll-error");
const cancelPollBtn = document.getElementById("cancel-poll-btn");

// Modal 5: Image Lightbox
const lightboxModal = document.getElementById("lightbox-modal");
const closeLightboxBtn = document.getElementById("close-lightbox-modal");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCaptionEl = document.getElementById("lightbox-caption");

// Application State
let authMode = "login";
let currentUser = null; // { username, displayName, avatarUrl, avatarColor, aliases }
const profilesMap = new Map(); // username -> { username, displayName, avatarUrl, avatarColor }

let socket = null;
let activeConnId = 0;
let reconnectTimer = null;
let heartbeatTimer = null;
let reconnectAttempts = 0;
let needsRoomResync = false;

let currentRoom = "global";
let knownRooms = [{ name: "global", memberCount: 0, hasActivePoll: false }];
let latestOnlineUsers = [];
let currentRoomMessages = [];
let currentRoomPoll = null;
const unreadCounts = new Map();
const typingUsers = new Set();

let activePollId = null;
let isPollCollapsed = false;
let activeReply = null; // { id, username, preview, hasImage }
let pendingImageUpload = null; // { blob, previewUrl, width, height, mimeType, sizeBytes, originalSizeBytes, originalWidth, originalHeight, wasCompressed }
let selectedAliasTarget = "";
let selectedAvatarColor = "#3730A3";
let modalOpenerEl = null;

let roomFilter = "all";
let roomSearchQuery = "";
let inChatSearchQuery = "";
let isRightPanelDesktopOpen = true;

let isSelfTyping = false;
let typingIdleTimer = null;
let toastTimer = null;

// Utility Helpers
function formatTime(timestamp) {
  const date = new Date(timestamp || Date.now());
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function getDateKey(timestamp) {
  const d = new Date(timestamp || Date.now());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDateLabel(timestamp) {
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

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function getInitials(name) {
  const clean = (name || "?").trim();
  if (!clean) return "?";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function resolveDisplayNameRaw(username) {
  if (!username) return "Pengguna";
  if (username === "System") return "System";
  if (currentUser && username === currentUser.username) {
    return currentUser.displayName || username;
  }
  const alias = currentUser?.aliases?.[username];
  if (alias) return alias;
  const prof = profilesMap.get(username);
  if (prof?.displayName) return prof.displayName;
  return username;
}

function resolveDisplayName(username) {
  if (username === "System") return "System";
  const base = resolveDisplayNameRaw(username);
  if (currentUser && username === currentUser.username) {
    return `${base} (Anda)`;
  }
  return base;
}

function getUserAvatarInfo(username) {
  if (currentUser && username === currentUser.username) {
    return {
      avatarUrl: currentUser.avatarUrl,
      avatarColor: currentUser.avatarColor || "#3730A3",
    };
  }
  const prof = profilesMap.get(username);
  return {
    avatarUrl: prof?.avatarUrl ?? null,
    avatarColor: prof?.avatarColor ?? "#334155",
  };
}

function renderAvatar(container, username, overrideDisplayName = null) {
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

function setPasswordToggleState(btn, input, visible) {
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

function wirePasswordToggle(btn, input) {
  btn.addEventListener("click", () => {
    setPasswordToggleState(btn, input, input.type === "password");
  });
}

wirePasswordToggle(toggleGatePwBtn, gatePasswordInput);
wirePasswordToggle(toggleAuthPwBtn, authPasswordInput);
wirePasswordToggle(toggleProfilePwBtn, profileNewPasswordInput);

async function apiJson(path, options = {}) {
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

function setActiveTopView(viewName) {
  bootViewEl.hidden = viewName !== "boot";
  gateViewEl.hidden = viewName !== "gate";
  authViewEl.hidden = viewName !== "auth";
  appViewEl.hidden = viewName !== "app";
}

function showInlineError(el, msg) {
  el.textContent = msg;
  el.hidden = false;
}

function clearInlineError(el) {
  el.textContent = "";
  el.hidden = true;
}

// Auth Views & Boot State Machine
function setAuthMode(mode) {
  authMode = mode;
  clearInlineError(authErrorEl);
  const isRegister = mode === "register";
  tabLoginBtn.classList.toggle("auth-tab-active", !isRegister);
  tabRegisterBtn.classList.toggle("auth-tab-active", isRegister);
  tabLoginBtn.setAttribute("aria-selected", String(!isRegister));
  tabRegisterBtn.setAttribute("aria-selected", String(isRegister));
  authDisplayNameGroup.hidden = !isRegister;
  authPasswordInput.setAttribute(
    "autocomplete",
    isRegister ? "new-password" : "current-password",
  );
  authTitleEl.textContent = isRegister
    ? "Daftar Akun Baru"
    : "Masuk ke Akun Anda";
  authSubtitleEl.textContent = isRegister
    ? "Buat username dan kata sandi baru untuk menyimpan foto profil serta nama kontak kustom Anda."
    : "Gunakan username dan kata sandi akun untuk sinkronisasi foto profil serta daftar nama kustom Anda.";
  authSubmitBtn.textContent = isRegister ? "Daftar & Masuk" : "Masuk ke Chat";
  authSwitchHintEl.textContent = isRegister
    ? "Sudah punya akun? Pilih tab Masuk untuk masuk dengan username dan kata sandi Anda."
    : "Belum memiliki akun? Pilih tab Daftar Akun untuk membuat username, kata sandi, dan foto profil.";
}

tabLoginBtn.addEventListener("click", () => setAuthMode("login"));
tabRegisterBtn.addEventListener("click", () => setAuthMode("register"));

function enterWorkspace(user) {
  currentUser = user;
  profilesMap.set(user.username, {
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    avatarColor: user.avatarColor,
  });
  setActiveTopView("app");
  updateHeaderUser();
  renderRoomMediaList();
  connectSocket();
}

async function bootApp() {
  disconnectSocketSilently();
  setActiveTopView("boot");
  const res = await apiJson("/api/auth/status");
  if (!res.ok) {
    setActiveTopView("gate");
    showInlineError(
      gateErrorEl,
      "Gagal menghubungi server. Muat ulang halaman lalu coba lagi.",
    );
    return;
  }

  if (!res.data.pageUnlocked) {
    currentUser = null;
    setActiveTopView("gate");
    gatePasswordInput.focus();
    return;
  }

  if (!res.data.authenticated || !res.data.user) {
    currentUser = null;
    setAuthMode("login");
    setActiveTopView("auth");
    authUsernameInput.focus();
    return;
  }

  enterWorkspace(res.data.user);
}

gateForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearInlineError(gateErrorEl);
  const password = gatePasswordInput.value;
  if (!password) {
    showInlineError(gateErrorEl, "Masukkan kata sandi halaman terlebih dahulu.");
    gatePasswordInput.focus();
    return;
  }

  gateSubmitBtn.disabled = true;
  const res = await apiJson("/api/gate/unlock", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
  gateSubmitBtn.disabled = false;

  if (!res.ok) {
    showInlineError(
      gateErrorEl,
      res.data.message || "Kata sandi halaman salah.",
    );
    gatePasswordInput.select();
    return;
  }

  gateForm.reset();
  if (res.data.authenticated && res.data.user) {
    enterWorkspace(res.data.user);
  } else {
    setAuthMode("login");
    setActiveTopView("auth");
    authUsernameInput.focus();
  }
});

async function handleLockPage() {
  disconnectSocketSilently();
  await apiJson("/api/gate/lock", { method: "POST" });
  currentUser = null;
  authForm.reset();
  setActiveTopView("gate");
  gatePasswordInput.focus();
}

lockPageBtn.addEventListener("click", handleLockPage);
lockPageMobileBtn.addEventListener("click", handleLockPage);

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearInlineError(authErrorEl);

  const username = authUsernameInput.value.trim();
  const password = authPasswordInput.value;
  const displayName = authDisplayNameInput.value.trim();
  const rememberMe = authRememberInput.checked;

  if (!username) {
    showInlineError(authErrorEl, "Username tidak boleh kosong.");
    authUsernameInput.focus();
    return;
  }
  if (!password || password.length < 6) {
    showInlineError(authErrorEl, "Kata sandi minimal 6 karakter.");
    authPasswordInput.focus();
    return;
  }

  authSubmitBtn.disabled = true;
  const endpoint = authMode === "register"
    ? "/api/auth/register"
    : "/api/auth/login";
  const res = await apiJson(endpoint, {
    method: "POST",
    body: JSON.stringify({
      username,
      password,
      displayName: authMode === "register" ? displayName : undefined,
      rememberMe,
    }),
  });
  authSubmitBtn.disabled = false;

  if (res.status === 403 || res.data.code === "PAGE_LOCKED") {
    setActiveTopView("gate");
    showInlineError(
      gateErrorEl,
      "Sesi akses halaman kedaluwarsa. Masukkan kata sandi halaman lagi.",
    );
    gatePasswordInput.focus();
    return;
  }

  if (!res.ok || !res.data.user) {
    showInlineError(
      authErrorEl,
      res.data.message || "Gagal masuk ke akun.",
    );
    return;
  }

  authForm.reset();
  authRememberInput.checked = true;
  enterWorkspace(res.data.user);
});

// Connection & UI State Helpers
function setConnectionStatus(state) {
  statusPillEl.classList.remove(
    "status-connected",
    "status-connecting",
    "status-disconnected",
  );
  if (state === "connected") {
    statusPillEl.classList.add("status-connected");
    statusTextEl.textContent = "Online";
    sidebarOnlineDotEl.style.backgroundColor = "#15803D";
    sidebarStatusMiniDotEl.style.backgroundColor = "#15803D";
    headerOnlineDotEl.style.backgroundColor = "#15803D";
  } else if (state === "connecting") {
    statusPillEl.classList.add("status-connecting");
    statusTextEl.textContent = "Menyambungkan";
    sidebarOnlineDotEl.style.backgroundColor = "#F59E0B";
    sidebarStatusMiniDotEl.style.backgroundColor = "#F59E0B";
    headerOnlineDotEl.style.backgroundColor = "#F59E0B";
  } else {
    statusPillEl.classList.add("status-disconnected");
    statusTextEl.textContent = "Terputus";
    sidebarOnlineDotEl.style.backgroundColor = "#F87171";
    sidebarStatusMiniDotEl.style.backgroundColor = "#F87171";
    headerOnlineDotEl.style.backgroundColor = "#F87171";
  }
}

function updateHeaderUser() {
  if (!currentUser) return;
  sidebarUserNameEl.textContent = currentUser.displayName || currentUser.username;
  sidebarUserHandleEl.textContent = `@${currentUser.username}`;
  renderAvatar(sidebarUserAvatarEl, currentUser.username);
  aliasCountEl.textContent = String(
    Object.keys(currentUser.aliases || {}).length,
  );
}

function setControlsEnabled(enabled) {
  sendBtn.disabled = !enabled;
  attachBtn.disabled = !enabled;
  quickNewRoomBtn.disabled = !enabled;
  crtRoomBtn.disabled = !enabled;
  startDmBtn.disabled = !enabled;
  infoPollBtn.disabled = !enabled;
  if (!enabled) {
    closeAttachMenu();
  }
}

function showConnectionBanner(message, canReconnect) {
  bannerTextEl.textContent = message;
  reconnectBtn.hidden = !canReconnect;
  bannerEl.hidden = false;
}

function hideConnectionBanner() {
  bannerEl.hidden = true;
  bannerTextEl.textContent = "";
  reconnectBtn.hidden = true;
}

function showToast(message) {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  toastTextEl.textContent = message;
  toastEl.hidden = false;
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
    toastTimer = null;
  }, 5000);
}

function hideToast() {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  toastEl.hidden = true;
  toastTextEl.textContent = "";
}

dismissToastBtn.addEventListener("click", hideToast);

function setConversationState(text, kind) {
  conversationEl.replaceChildren();
  jumpLatestBtn.hidden = true;
  const stateEl = document.createElement("p");
  stateEl.className = `conversation-state conversation-state-${kind}`;
  stateEl.textContent = text;
  conversationEl.appendChild(stateEl);
}

function clearConversationState() {
  const existing = conversationEl.querySelector(".conversation-state");
  if (existing) {
    existing.remove();
  }
}

function clearPoll() {
  activePollId = null;
  isPollCollapsed = false;
  currentRoomPoll = null;
  pinnedPollEl.replaceChildren();
  pinnedPollEl.hidden = true;
}

function clearReplyBar() {
  activeReply = null;
  replyBarEl.hidden = true;
  replyBarAuthorEl.textContent = "";
  replyBarPreviewEl.textContent = "";
  inputElement.placeholder = `Tulis pesan untuk #${currentRoom}...`;
}

function setActiveReply(msg) {
  const preview = msg.poll
    ? `[Polling] ${msg.poll.question}`
    : msg.message || "";
  activeReply = {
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

cancelReplyBtn.addEventListener("click", clearReplyBar);

function updateTypingDisplay() {
  const names = [...typingUsers].map((u) => resolveDisplayNameRaw(u));
  if (names.length === 0) {
    typingIndicatorEl.hidden = true;
    typingIndicatorEl.textContent = "";
    return;
  }
  if (names.length === 1) {
    typingIndicatorEl.textContent = `${names[0]} sedang mengetik...`;
  } else if (names.length === 2) {
    typingIndicatorEl.textContent = `${names[0]} dan ${names[1]} sedang mengetik...`;
  } else {
    typingIndicatorEl.textContent = `${names.length} orang sedang mengetik...`;
  }
  typingIndicatorEl.hidden = false;
}

function sendTypingState(isTyping) {
  if (isSelfTyping === isTyping) return;
  isSelfTyping = isTyping;
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(
      JSON.stringify({ event: "typing", room: currentRoom, isTyping }),
    );
  }
}

function stopSelfTyping() {
  if (typingIdleTimer) {
    clearTimeout(typingIdleTimer);
    typingIdleTimer = null;
  }
  sendTypingState(false);
}

function isUserOnline(username) {
  return latestOnlineUsers.some((u) => u.username === username);
}

function getRoomSummary(roomName) {
  return knownRooms.find((r) => r.name === roomName) || null;
}

function getRoomDisplayLabel(roomName) {
  const found = getRoomSummary(roomName);
  if (found?.kind === "dm" && found.peer) {
    return resolveDisplayNameRaw(found.peer.username);
  }
  return `#${roomName}`;
}

function updateRoomHeader(room, memberCount = null) {
  const found = getRoomSummary(room);
  const isDm = found?.kind === "dm" && Boolean(found.peer);

  if (isDm && found.peer) {
    const peerName = resolveDisplayNameRaw(found.peer.username);
    const online = isUserOnline(found.peer.username);
    headerRoomEl.textContent = peerName;
    infoRoomNameEl.textContent = peerName;
    headerRoomMembersEl.textContent = `@${found.peer.username} | ${online ? "Online" : "Offline"
      }`;
    infoRoomMetaEl.textContent = `@${found.peer.username} (${online ? "Online" : "Offline"
      })`;
    infoRoomBadgeEl.textContent = "Chat Personal";
    renderAvatar(headerRoomAvatarEl, found.peer.username);
    renderAvatar(infoRoomEmblemEl, found.peer.username);
    if (!activeReply) {
      inputElement.placeholder = `Tulis pesan untuk ${peerName}...`;
    }
    return;
  }

  headerRoomEl.textContent = `#${room}`;
  infoRoomNameEl.textContent = `#${room}`;
  headerRoomAvatarEl.replaceChildren();
  headerRoomAvatarEl.style.backgroundColor = "";
  headerRoomAvatarEl.textContent = "#";
  infoRoomEmblemEl.replaceChildren();
  infoRoomEmblemEl.style.backgroundColor = "";
  infoRoomEmblemEl.textContent = "#";
  if (!activeReply) {
    inputElement.placeholder = `Tulis pesan untuk #${room}...`;
  }
  let count = memberCount;
  if (count === null) {
    count = found ? found.memberCount : 0;
  }
  headerRoomMembersEl.textContent = `${count} anggota`;
  infoRoomMetaEl.textContent = `${count} anggota di room ini`;
  const hasOpenPoll = Boolean(
    currentRoomMessages.some((m) => m.poll && m.poll.status === "open") ||
    (currentRoomPoll && currentRoomPoll.status === "open") ||
    found?.hasActivePoll,
  );
  infoRoomBadgeEl.textContent = hasOpenPoll ? "Polling Aktif" : "Room Aktif";
}

// Modal Accessibility & Focus Trap
function getOpenModal() {
  const modals = [
    lightboxModal,
    imageModal,
    roomModal,
    pollModal,
    aliasModal,
    profileModal,
  ];
  return modals.find((m) => !m.hidden) || null;
}

function getFocusableElements(container) {
  return [...container.querySelectorAll(
    'button:not([disabled]):not([hidden]), input:not([disabled]):not([hidden]), [tabindex]:not([tabindex="-1"])',
  )].filter((el) => el.offsetParent !== null);
}

function trapFocusInModal(modalEl, event) {
  if (event.key !== "Tab") return;
  const focusables = getFocusableElements(modalEl);
  if (focusables.length === 0) return;

  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function openModal(modalEl, focusEl, openerEl = document.activeElement) {
  modalOpenerEl = openerEl instanceof HTMLElement ? openerEl : null;
  modalEl.hidden = false;
  focusEl?.focus();
}

function closeModal(modalEl) {
  if (modalEl.hidden) return;
  modalEl.hidden = true;
  if (modalOpenerEl && modalOpenerEl.isConnected) {
    modalOpenerEl.focus();
  }
  modalOpenerEl = null;
}

// Responsive Left Sidebar & Right Info Panel Drawers
function syncDrawerBackdrop() {
  const leftOpen = sidebarEl.classList.contains("open");
  const rightOpen = rightInfoPanelEl.classList.contains("open");
  sidebarBackdrop.hidden = !(leftOpen || rightOpen);
}

function syncRightPanelAria() {
  const isWide = globalThis.innerWidth >= 1280;
  const isExpanded = isWide
    ? isRightPanelDesktopOpen && !rightInfoPanelEl.classList.contains("collapsed")
    : rightInfoPanelEl.classList.contains("open");
  toggleInfoBtn.setAttribute("aria-expanded", String(isExpanded));
}

function openSidebar() {
  rightInfoPanelEl.classList.remove("open");
  sidebarEl.classList.add("open");
  syncDrawerBackdrop();
  menuToggleBtn.setAttribute("aria-expanded", "true");
  syncRightPanelAria();
  sidebarSearchInput.focus();
}

function closeSidebar(restoreFocus = false) {
  if (!sidebarEl.classList.contains("open")) return;
  sidebarEl.classList.remove("open");
  syncDrawerBackdrop();
  menuToggleBtn.setAttribute("aria-expanded", "false");
  if (restoreFocus) {
    menuToggleBtn.focus();
  }
}

function openRightInfoPanel() {
  if (globalThis.innerWidth >= 1280) {
    isRightPanelDesktopOpen = true;
    rightInfoPanelEl.classList.remove("collapsed");
  } else {
    sidebarEl.classList.remove("open");
    menuToggleBtn.setAttribute("aria-expanded", "false");
    rightInfoPanelEl.classList.add("open");
    syncDrawerBackdrop();
    closeInfoPanelBtn.focus();
  }
  syncRightPanelAria();
}

function closeRightInfoPanel(restoreFocus = false) {
  if (globalThis.innerWidth >= 1280) {
    isRightPanelDesktopOpen = false;
    rightInfoPanelEl.classList.add("collapsed");
  } else if (rightInfoPanelEl.classList.contains("open")) {
    rightInfoPanelEl.classList.remove("open");
    syncDrawerBackdrop();
    if (restoreFocus) {
      toggleInfoBtn.focus();
    }
  }
  syncRightPanelAria();
}

function closeAllDrawers(restoreFocus = false) {
  const hadLeft = sidebarEl.classList.contains("open");
  const hadRight = rightInfoPanelEl.classList.contains("open");
  sidebarEl.classList.remove("open");
  rightInfoPanelEl.classList.remove("open");
  sidebarBackdrop.hidden = true;
  menuToggleBtn.setAttribute("aria-expanded", "false");
  syncRightPanelAria();
  if (restoreFocus) {
    if (hadRight) toggleInfoBtn.focus();
    else if (hadLeft) menuToggleBtn.focus();
  }
}

menuToggleBtn.addEventListener("click", () => {
  if (sidebarEl.classList.contains("open")) {
    closeSidebar(true);
  } else {
    openSidebar();
  }
});
toggleInfoBtn.addEventListener("click", () => {
  const isWide = globalThis.innerWidth >= 1280;
  if (isWide) {
    if (rightInfoPanelEl.classList.contains("collapsed")) {
      openRightInfoPanel();
    } else {
      closeRightInfoPanel(false);
    }
  } else if (rightInfoPanelEl.classList.contains("open")) {
    closeRightInfoPanel(true);
  } else {
    openRightInfoPanel();
  }
});
closeInfoPanelBtn.addEventListener("click", () => closeRightInfoPanel(true));
sidebarBackdrop.addEventListener("click", () => closeAllDrawers(true));
globalThis.addEventListener("resize", () => {
  if (globalThis.innerWidth >= 1280) {
    rightInfoPanelEl.classList.remove("open");
    rightInfoPanelEl.classList.toggle("collapsed", !isRightPanelDesktopOpen);
    sidebarEl.classList.remove("open");
    sidebarBackdrop.hidden = true;
    menuToggleBtn.setAttribute("aria-expanded", "false");
  } else if (globalThis.innerWidth >= 1024) {
    sidebarEl.classList.remove("open");
    syncDrawerBackdrop();
    menuToggleBtn.setAttribute("aria-expanded", "false");
  }
  syncRightPanelAria();
});
syncRightPanelAria();

// Sidebar Search, Filter Pills & New Chat / Create Room Modal
function setNewChatTab(mode) {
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

function renderDmUserPicker() {
  dmUsersListEl.replaceChildren();
  const query = dmTargetInput.value.trim().toLowerCase().replace(/^@/, "");
  const allCandidates = new Map();

  for (const [uname, prof] of profilesMap.entries()) {
    if (currentUser && uname === currentUser.username) continue;
    allCandidates.set(uname, prof);
  }
  for (const u of latestOnlineUsers) {
    if (currentUser && u.username === currentUser.username) continue;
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

function startPersonalChat(targetUsername) {
  const cleaned = (targetUsername || "").trim().replace(/^@/, "").toLowerCase();
  if (!cleaned) {
    showInlineError(dmErrorEl, "Masukkan username pengguna tujuan terlebih dahulu.");
    dmTargetInput.focus();
    return;
  }
  if (currentUser && cleaned === currentUser.username) {
    showInlineError(
      dmErrorEl,
      "Tidak dapat memulai chat personal dengan akun Anda sendiri.",
    );
    return;
  }
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(
      JSON.stringify({ event: "start-dm", targetUsername: cleaned }),
    );
  }
}

function openCreateRoomModal(defaultMode = "dm") {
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

function closeCreateRoomModal() {
  closeModal(roomModal);
  clearInlineError(roomErrorEl);
  clearInlineError(dmErrorEl);
}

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

sidebarSearchInput.addEventListener("input", () => {
  roomSearchQuery = sidebarSearchInput.value.trim().toLowerCase();
  updateRoomList(knownRooms);
});

for (const pillBtn of roomFilterPillBtns) {
  pillBtn.addEventListener("click", () => {
    roomFilter = pillBtn.dataset.filter || "all";
    for (const btn of roomFilterPillBtns) {
      const active = btn === pillBtn;
      btn.classList.toggle("filter-pill-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }
    updateRoomList(knownRooms);
  });
}

// In-Chat Search Controls
function openInChatSearch() {
  inChatSearchBarEl.hidden = false;
  toggleChatSearchBtn.setAttribute("aria-expanded", "true");
  inChatSearchInputEl.focus();
}

function closeInChatSearch(restoreFocus = false) {
  if (inChatSearchBarEl.hidden) return;
  inChatSearchBarEl.hidden = true;
  toggleChatSearchBtn.setAttribute("aria-expanded", "false");
  inChatSearchInputEl.value = "";
  const hadQuery = inChatSearchQuery.length > 0;
  inChatSearchQuery = "";
  inChatSearchCountEl.hidden = true;
  inChatSearchCountEl.textContent = "";
  if (hadQuery) {
    rerenderCurrentRoomMessages();
  }
  if (restoreFocus) {
    toggleChatSearchBtn.focus();
  }
}

toggleChatSearchBtn.addEventListener("click", () => {
  if (inChatSearchBarEl.hidden) {
    openInChatSearch();
  } else {
    closeInChatSearch(false);
  }
});

closeChatSearchBtn.addEventListener("click", () => closeInChatSearch(true));

inChatSearchInputEl.addEventListener("input", () => {
  inChatSearchQuery = inChatSearchInputEl.value.trim().toLowerCase();
  rerenderCurrentRoomMessages();
});

infoSearchBtn.addEventListener("click", () => {
  if (globalThis.innerWidth < 1280) {
    closeRightInfoPanel(false);
  }
  openInChatSearch();
});

infoPollBtn.addEventListener("click", () => {
  if (globalThis.innerWidth < 1280) {
    closeRightInfoPanel(false);
  }
  openCreatePollModal(infoPollBtn);
});

// WebSocket Connection Lifecycle
function stopHeartbeat() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
}

function startHeartbeat(ws, connId) {
  stopHeartbeat();
  heartbeatTimer = setInterval(() => {
    if (connId !== activeConnId || ws.readyState !== WebSocket.OPEN) {
      stopHeartbeat();
      return;
    }
    ws.send(JSON.stringify({ event: "ping" }));
  }, 25000);
}

function disconnectSocketSilently() {
  activeConnId += 1;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  stopHeartbeat();
  stopSelfTyping();
  if (
    socket &&
    (socket.readyState === WebSocket.OPEN ||
      socket.readyState === WebSocket.CONNECTING)
  ) {
    socket.onclose = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.close();
  }
  socket = null;
}

function scheduleReconnect() {
  if (reconnectTimer || !currentUser) return;
  if (reconnectAttempts >= 5) {
    showConnectionBanner(
      "Gagal menyambung otomatis setelah 5 percobaan. Periksa server lalu klik Sambungkan Ulang.",
      true,
    );
    return;
  }
  const delayMs = Math.min(10000, 2000 * (2 ** reconnectAttempts));
  reconnectAttempts += 1;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectSocket();
  }, delayMs);
}

function normalizeRoomsPayload(rawRooms) {
  if (!Array.isArray(rawRooms)) {
    return [{ name: "global", kind: "group", memberCount: 0, hasActivePoll: false, peer: null }];
  }
  return rawRooms.map((item) => {
    if (typeof item === "string") {
      return { name: item, kind: "group", memberCount: 0, hasActivePoll: false, peer: null };
    }
    if (item.peer && typeof item.peer.username === "string") {
      profilesMap.set(item.peer.username, item.peer);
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

function switchToRoom(roomName) {
  if (roomName === currentRoom) {
    closeSidebar(false);
    return;
  }
  stopSelfTyping();
  clearReplyBar();
  closeInChatSearch(false);
  typingUsers.clear();
  updateTypingDisplay();
  unreadCounts.delete(roomName);

  currentRoom = roomName;
  currentRoomMessages = [];
  updateRoomHeader(roomName);
  clearPoll();
  renderRoomMediaList();
  setConversationState(
    `Memuat pesan untuk ${getRoomDisplayLabel(roomName)}...`,
    "loading",
  );

  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ event: "switch-room", room: roomName }));
  }
  updateRoomList(knownRooms);
  closeSidebar(false);
  inputElement.focus();
}

function connectSocket() {
  if (!currentUser) return;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  stopHeartbeat();
  stopSelfTyping();
  typingUsers.clear();
  updateTypingDisplay();

  activeConnId += 1;
  const connId = activeConnId;

  if (
    socket &&
    (socket.readyState === WebSocket.OPEN ||
      socket.readyState === WebSocket.CONNECTING)
  ) {
    socket.onclose = null;
    socket.close();
  }

  setConnectionStatus("connecting");
  setControlsEnabled(false);
  setConversationState("Menghubungkan ke server dan memuat pesan room...", "loading");

  const url = new URL("./start_web_socket", location.href);
  url.protocol = url.protocol.replace("http", "ws");
  const ws = new WebSocket(url);
  socket = ws;

  ws.onopen = () => {
    if (connId !== activeConnId) return;
    reconnectAttempts = 0;
    setConnectionStatus("connected");
    updateHeaderUser();
    hideConnectionBanner();
    setControlsEnabled(true);
    startHeartbeat(ws, connId);
    inputElement.focus();
  };

  ws.onmessage = (event) => {
    if (connId !== activeConnId) return;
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
              profilesMap.set(u.username, {
                username: u.username,
                displayName: u.displayName || u.username,
                avatarUrl: u.avatarUrl ?? null,
                avatarColor: u.avatarColor || "#334155",
              });
            }
          }
          latestOnlineUsers = data.users;
          updateUserList(latestOnlineUsers);
          updateRoomList(knownRooms);
          updateRoomHeader(currentRoom);
          if (!roomModal.hidden && !dmForm.hidden) {
            renderDmUserPicker();
          }
        }
        break;
      case "profile-updated":
        if (data.profile && typeof data.profile.username === "string") {
          profilesMap.set(data.profile.username, data.profile);
          if (currentUser && data.profile.username === currentUser.username) {
            currentUser = { ...currentUser, ...data.profile };
            updateHeaderUser();
          }
          refreshAllDisplayedIdentities();
        }
        break;
      case "update-rooms":
        knownRooms = normalizeRoomsPayload(data.rooms);
        if (needsRoomResync && currentRoom !== "global") {
          needsRoomResync = false;
          if (knownRooms.some((r) => r.name === currentRoom)) {
            ws.send(JSON.stringify({ event: "switch-room", room: currentRoom }));
          } else {
            currentRoom = "global";
          }
        }
        updateRoomHeader(currentRoom);
        updateRoomList(knownRooms);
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
        if (typeof data.room === "string" && data.room !== currentRoom) {
          const prev = unreadCounts.get(data.room) || 0;
          unreadCounts.set(data.room, prev + 1);
          updateRoomList(knownRooms);
        }
        break;
      case "room-state":
        if (data.room === currentRoom) {
          if (data.profiles && typeof data.profiles === "object") {
            for (const [uname, prof] of Object.entries(data.profiles)) {
              profilesMap.set(uname, prof);
            }
          }
          if (data.peer && typeof data.peer.username === "string") {
            profilesMap.set(data.peer.username, data.peer);
          }
          currentRoomMessages = Array.isArray(data.messages)
            ? data.messages
            : [];
          typingUsers.clear();
          updateTypingDisplay();
          clearPoll();
          unreadCounts.delete(currentRoom);

          if (typeof data.memberCount === "number") {
            updateRoomHeader(currentRoom, data.memberCount);
          } else {
            updateRoomHeader(currentRoom);
          }

          rerenderCurrentRoomMessages();

          if (
            data.poll &&
            !currentRoomMessages.some((m) => m.poll?.id === data.poll.id)
          ) {
            renderPoll(data.poll);
          }
        }
        break;
      case "send-message":
        if (data.room === currentRoom) {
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
            currentRoomMessages.push(msgObj);
            if (currentRoomMessages.length > 100) {
              currentRoomMessages.shift();
            }
            if (msgObj.image) {
              renderRoomMediaList();
            }
            if (msgObj.poll) {
              updateRoomHeader(currentRoom);
            }
          }
          if (inChatSearchQuery) {
            rerenderCurrentRoomMessages();
          } else {
            appendSingleMessage(msgObj, getPreviousChatMessage());
          }
        }
        break;
      case "poll-created":
        if (data.room === currentRoom && data.poll) {
          updateRoomHeader(currentRoom);
        }
        break;
      case "poll-updated":
        if (data.room === currentRoom && data.poll) {
          let updatedInline = false;
          for (const m of currentRoomMessages) {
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
          } else if (!updatedInline && currentRoomPoll?.id === data.poll.id) {
            renderPoll(data.poll);
          }
          updateRoomHeader(currentRoom);
        }
        break;
      case "user-typing":
        if (
          data.room === currentRoom &&
          data.username !== currentUser?.username
        ) {
          if (data.isTyping) {
            typingUsers.add(data.username);
          } else {
            typingUsers.delete(data.username);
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
    if (connId !== activeConnId) return;
    stopHeartbeat();
    stopSelfTyping();
    typingUsers.clear();
    updateTypingDisplay();
    setControlsEnabled(false);
    setConnectionStatus("disconnected");

    if (event.code === 1008) {
      bootApp();
      return;
    }

    if (event.code === 4001) {
      showConnectionBanner(
        "Sesi chat dibuka di tab lain. Klik Sambungkan Ulang untuk memakai tab ini.",
        true,
      );
      return;
    }

    needsRoomResync = true;
    showConnectionBanner(
      "Koneksi ke server terputus. Periksa jaringan atau klik Sambungkan Ulang.",
      true,
    );
    scheduleReconnect();
  };

  ws.onerror = () => {
    if (connId !== activeConnId) return;
    if (ws.readyState !== WebSocket.OPEN) {
      setConnectionStatus("disconnected");
      showConnectionBanner(
        "Tidak dapat terhubung ke server chat. Pastikan server berjalan lalu coba lagi.",
        true,
      );
    }
  };
}

reconnectBtn.addEventListener("click", () => {
  reconnectAttempts = 0;
  connectSocket();
});

// Identity Refresh Across UI
function refreshAllDisplayedIdentities() {
  updateHeaderUser();
  updateUserList(latestOnlineUsers);
  updateRoomList(knownRooms);
  updateRoomHeader(currentRoom);
  rerenderCurrentRoomMessages();
  if (currentRoomPoll) {
    renderPoll(currentRoomPoll);
  }
  updateTypingDisplay();
  if (activeReply) {
    const label = resolveDisplayNameRaw(activeReply.username);
    replyBarAuthorEl.textContent = `Membalas ${label} (@${activeReply.username})`;
  }
}

// Users, Rooms & Shared Media Rendering
function updateUserList(users) {
  const userList = document.getElementById("users");
  const userCountEl = document.getElementById("user-count");
  userList.replaceChildren();
  userCountEl.textContent = String(users.length);

  for (const user of users) {
    const isSelf = currentUser && user.username === currentUser.username;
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

    const nameSpan = document.createElement("span");
    nameSpan.className = "user-name-label";
    nameSpan.textContent = resolveDisplayName(user.username);
    info.appendChild(nameSpan);

    const sub = document.createElement("span");
    sub.className = "user-sub-meta";
    const roomPart = user.room ? `#${user.room}` : "";
    sub.textContent = isSelf
      ? `Akun aktif ${roomPart}`.trim()
      : `@${user.username} ${roomPart}`.trim();
    info.appendChild(sub);

    li.appendChild(info);

    if (!isSelf) {
      const actionsWrap = document.createElement("div");
      actionsWrap.className = "user-row-actions";

      const dmBtn = document.createElement("button");
      dmBtn.type = "button";
      dmBtn.className = "user-dm-btn";
      dmBtn.textContent = "Chat";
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
      aliasBtn.textContent = "Atur";
      aliasBtn.setAttribute(
        "aria-label",
        `Atur nama kustom untuk @${user.username}`,
      );
      aliasBtn.onclick = () => {
        if (globalThis.innerWidth < 1280) {
          closeRightInfoPanel(false);
        }
        openAliasModal(user.username, aliasBtn);
      };
      actionsWrap.appendChild(aliasBtn);

      li.appendChild(actionsWrap);
    }

    userList.appendChild(li);
  }
}

function updateRoomList(rooms) {
  const roomList = document.getElementById("rooms");
  roomList.replaceChildren();

  const filtered = rooms.filter((room) => {
    const unread = unreadCounts.get(room.name) || 0;
    const isDm = room.kind === "dm";
    const matchesFilter = roomFilter === "all" ||
      (roomFilter === "dm" && isDm) ||
      (roomFilter === "group" && !isDm) ||
      (roomFilter === "unread" && unread > 0 && room.name !== currentRoom);
    if (!matchesFilter) return false;
    if (!roomSearchQuery) return true;
    if (isDm && room.peer) {
      const peerDisplay = resolveDisplayNameRaw(room.peer.username).toLowerCase();
      return peerDisplay.includes(roomSearchQuery) ||
        room.peer.username.toLowerCase().includes(roomSearchQuery);
    }
    return room.name.toLowerCase().includes(roomSearchQuery);
  });

  roomsEmptyEl.hidden = filtered.length > 0;

  for (const room of filtered) {
    const isDm = room.kind === "dm" && Boolean(room.peer);
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "room-btn";

    if (room.name === currentRoom) {
      btn.classList.add("active-room");
      btn.setAttribute("aria-current", "true");
    }

    if (isDm && room.peer) {
      const avWrap = document.createElement("span");
      avWrap.className = "avatar-status-wrap";
      avWrap.setAttribute("aria-hidden", "true");

      const av = document.createElement("span");
      av.className = "avatar avatar-44";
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

    const unread = unreadCounts.get(room.name) || 0;
    if (unread > 0 && room.name !== currentRoom) {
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
      subSpan.textContent = `@${room.peer.username} | ${online ? "Online" : "Offline"
        }`;
    } else {
      subSpan.textContent = room.hasActivePoll
        ? `${room.memberCount} anggota | Polling aktif`
        : `${room.memberCount} anggota`;
    }
    subRow.appendChild(subSpan);

    body.appendChild(subRow);
    btn.appendChild(body);

    btn.onclick = () => switchToRoom(room.name);

    li.appendChild(btn);
    roomList.appendChild(li);
  }
}

function renderRoomMediaList() {
  infoMediaListEl.replaceChildren();
  const mediaMessages = currentRoomMessages
    .filter((m) => m.image && m.image.url)
    .slice()
    .reverse();

  infoMediaCountEl.textContent = `${mediaMessages.length} gambar`;

  if (mediaMessages.length === 0) {
    const empty = document.createElement("p");
    empty.className = "info-media-empty";
    empty.textContent = "Belum ada gambar dibagikan di room ini.";
    infoMediaListEl.appendChild(empty);
    return;
  }

  for (const msg of mediaMessages.slice(0, 12)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "info-media-card";

    const thumb = document.createElement("img");
    thumb.className = "info-media-thumb";
    thumb.src = msg.image.url;
    thumb.alt = msg.message || `Gambar dari ${resolveDisplayNameRaw(msg.username)}`;
    thumb.width = 44;
    thumb.height = 44;
    btn.appendChild(thumb);

    const meta = document.createElement("span");
    meta.className = "info-media-meta";

    const title = document.createElement("strong");
    title.textContent = msg.message || `Gambar oleh ${resolveDisplayNameRaw(msg.username)}`;
    meta.appendChild(title);

    const details = document.createElement("span");
    details.textContent =
      `${formatBytes(msg.image.sizeBytes)} | ${formatTime(msg.timestamp)}`;
    meta.appendChild(details);

    btn.appendChild(meta);
    btn.onclick = () => {
      lightboxImg.src = msg.image.url;
      lightboxImg.alt = thumb.alt;
      lightboxCaptionEl.textContent = msg.message ||
        `Gambar dari ${resolveDisplayNameRaw(msg.username)}`;
      openModal(lightboxModal, closeLightboxBtn, btn);
    };

    infoMediaListEl.appendChild(btn);
  }
}

// Message Rendering (Avatars, Quoted Replies, Inline Compressed Images)
let lastRenderedRef = null;

function getPreviousChatMessage() {
  return lastRenderedRef;
}

function rerenderCurrentRoomMessages() {
  conversationEl.replaceChildren();
  lastRenderedRef = null;
  jumpLatestBtn.hidden = true;
  renderRoomMediaList();

  if (currentRoomMessages.length === 0) {
    inChatSearchCountEl.hidden = true;
    setConversationState(
      "Belum ada percakapan di room ini. Kirim pesan pertama untuk memulai diskusi.",
      "empty",
    );
    return;
  }

  let messagesToRender = currentRoomMessages;
  if (inChatSearchQuery) {
    messagesToRender = currentRoomMessages.filter((msg) => {
      const textMatch = (msg.message || "")
        .toLowerCase()
        .includes(inChatSearchQuery);
      const userMatch = (msg.username || "")
        .toLowerCase()
        .includes(inChatSearchQuery);
      const displayMatch = resolveDisplayNameRaw(msg.username)
        .toLowerCase()
        .includes(inChatSearchQuery);
      return textMatch || userMatch || displayMatch;
    });
    inChatSearchCountEl.textContent = `${messagesToRender.length} cocok`;
    inChatSearchCountEl.hidden = false;
  } else {
    inChatSearchCountEl.hidden = true;
  }

  if (messagesToRender.length === 0) {
    setConversationState(
      `Tidak ada pesan yang cocok dengan "${inChatSearchInputEl.value.trim()}".`,
      "empty",
    );
    return;
  }

  for (const msg of messagesToRender) {
    appendSingleMessage(msg, lastRenderedRef);
  }
}

function scrollToMessageById(targetId) {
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

function appendSingleMessage(msg, prevRef) {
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

  const template = document.getElementById("message");
  const clone = template.content.cloneNode(true);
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

  const isSelf = currentUser && msg.username === currentUser.username;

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
      ? msg.replyTo.preview
        ? `[Gambar] ${msg.replyTo.preview}`
        : "[Gambar]"
      : msg.replyTo.preview;
    quoteBtn.onclick = () => scrollToMessageById(msg.replyTo.id);
  } else {
    quoteBtn.hidden = true;
  }

  if (msg.image && msg.image.url) {
    imageWrapEl.hidden = false;
    imageEl.src = msg.image.url;
    imageEl.alt = msg.message || `Gambar dari ${resolveDisplayNameRaw(msg.username)}`;
    imageEl.width = msg.image.width || 640;
    imageEl.height = msg.image.height || 360;

    const compPart = msg.image.originalSizeBytes &&
      msg.image.originalSizeBytes > msg.image.sizeBytes
      ? `Dikompresi: ${formatBytes(msg.image.originalSizeBytes)} -> ${formatBytes(msg.image.sizeBytes)}`
      : `Ukuran: ${formatBytes(msg.image.sizeBytes)}`;
    imageMetaEl.textContent = `${compPart} | ${msg.image.width} x ${msg.image.height}`;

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
  lastRenderedRef = {
    username: msg.username,
    timestamp: ts,
    type: msgType,
    dateKey,
  };
}

conversationEl.addEventListener("scroll", () => {
  const isScrolledUp = Math.abs(conversationEl.scrollTop) > 180;
  jumpLatestBtn.hidden = !isScrolledUp;
});

jumpLatestBtn.addEventListener("click", () => {
  conversationEl.scrollTop = 0;
  jumpLatestBtn.hidden = true;
});

// Composer & Typing
function updateCharCounter() {
  const len = inputElement.value.length;
  if (len >= 800) {
    charCounterEl.textContent = `${len}/${MAX_MESSAGE_LENGTH}`;
    charCounterEl.classList.toggle("char-counter-warn", len >= 950);
    charCounterEl.hidden = false;
  } else {
    charCounterEl.hidden = true;
  }
}

inputElement.addEventListener("input", () => {
  updateCharCounter();
  if (!socket || socket.readyState !== WebSocket.OPEN) return;

  if (inputElement.value.trim().length > 0) {
    sendTypingState(true);
    if (typingIdleTimer) clearTimeout(typingIdleTimer);
    typingIdleTimer = setTimeout(() => {
      typingIdleTimer = null;
      sendTypingState(false);
    }, 2500);
  } else {
    stopSelfTyping();
  }
});

inputElement.addEventListener("blur", stopSelfTyping);

const form = document.getElementById("form");
form.onsubmit = (e) => {
  e.preventDefault();
  const message = inputElement.value.trim();
  if (!message || !socket || socket.readyState !== WebSocket.OPEN) return;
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
    room: currentRoom,
    ...(activeReply ? { replyToId: activeReply.id } : {}),
  };
  clearReplyBar();
  socket.send(JSON.stringify(payload));
};

// Room Form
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
  if (knownRooms.some((r) => r.name === normalized)) {
    showInlineError(roomErrorEl, `Room #${normalized} sudah tersedia.`);
    roomNameInput.focus();
    return;
  }
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ event: "create-room", room: normalized }));
  }
};

// Attachment Dropdown Menu
function openAttachMenu() {
  attachMenuEl.hidden = false;
  attachBtn.setAttribute("aria-expanded", "true");
  menuSendImageBtn.focus();
}

function closeAttachMenu(restoreFocus = false) {
  if (attachMenuEl.hidden) return;
  attachMenuEl.hidden = true;
  attachBtn.setAttribute("aria-expanded", "false");
  if (restoreFocus) {
    attachBtn.focus();
  }
}

attachBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  if (attachMenuEl.hidden) {
    openAttachMenu();
  } else {
    closeAttachMenu(false);
  }
});

document.addEventListener("click", (e) => {
  if (
    !attachMenuEl.hidden &&
    !attachMenuEl.contains(e.target) &&
    !attachBtn.contains(e.target)
  ) {
    closeAttachMenu(false);
  }
});

menuSendImageBtn.addEventListener("click", () => {
  closeAttachMenu(false);
  imageFileInput.value = "";
  imageFileInput.click();
});

menuCreatePollBtn.addEventListener("click", () => {
  closeAttachMenu(false);
  openCreatePollModal(attachBtn);
});

// Client-Side Image Compression (Canvas -> WebP/JPEG)
function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(new Error("Gagal membaca file gambar."));
    };
    img.src = objUrl;
  });
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function compressChatImage(file) {
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) {
    throw new Error("Format gambar harus JPG, PNG, atau WebP.");
  }
  if (file.size > MAX_RAW_CHAT_IMAGE_BYTES) {
    throw new Error("Ukuran file gambar mentah maksimal 5 MB.");
  }

  const img = await loadImageFromFile(file);
  const origW = img.naturalWidth || 1280;
  const origH = img.naturalHeight || 720;

  if (
    origW <= MAX_CHAT_IMAGE_DIM &&
    origH <= MAX_CHAT_IMAGE_DIM &&
    file.size <= MAX_COMPRESSED_CHAT_BYTES
  ) {
    return {
      blob: file,
      width: origW,
      height: origH,
      mimeType: file.type,
      sizeBytes: file.size,
      originalSizeBytes: file.size,
      originalWidth: origW,
      originalHeight: origH,
      wasCompressed: false,
    };
  }

  const scale = Math.min(1, MAX_CHAT_IMAGE_DIM / Math.max(origW, origH));
  let targetW = Math.max(1, Math.round(origW * scale));
  let targetH = Math.max(1, Math.round(origH * scale));

  const renderAt = async (w, h, mime, quality) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, w, h);
    let blob = await canvasToBlob(canvas, mime, quality);
    if (!blob || blob.type !== mime) {
      blob = await canvasToBlob(canvas, "image/jpeg", quality);
    }
    return blob;
  };

  let bestBlob = null;
  for (const q of [0.84, 0.72, 0.60, 0.48]) {
    const candidate = await renderAt(targetW, targetH, "image/webp", q);
    if (candidate) {
      bestBlob = candidate;
      if (candidate.size <= MAX_COMPRESSED_CHAT_BYTES) {
        break;
      }
    }
  }

  if (bestBlob && bestBlob.size > MAX_COMPRESSED_CHAT_BYTES) {
    targetW = Math.max(1, Math.round(targetW * 0.75));
    targetH = Math.max(1, Math.round(targetH * 0.75));
    for (const q of [0.68, 0.50]) {
      const candidate = await renderAt(targetW, targetH, "image/webp", q);
      if (candidate) {
        bestBlob = candidate;
        if (candidate.size <= MAX_COMPRESSED_CHAT_BYTES) {
          break;
        }
      }
    }
  }

  if (!bestBlob || bestBlob.size > MAX_COMPRESSED_CHAT_BYTES) {
    throw new Error(
      "Gambar masih melebihi 500 KB setelah dikompresi. Pilih gambar yang lebih kecil.",
    );
  }

  return {
    blob: bestBlob,
    width: targetW,
    height: targetH,
    mimeType: bestBlob.type || "image/webp",
    sizeBytes: bestBlob.size,
    originalSizeBytes: file.size,
    originalWidth: origW,
    originalHeight: origH,
    wasCompressed: true,
  };
}

async function compressAvatarFile(file) {
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) {
    throw new Error("Foto profil harus berformat JPG, PNG, atau WebP.");
  }
  if (file.size > MAX_RAW_AVATAR_BYTES) {
    throw new Error("Ukuran foto profil mentah maksimal 2 MB.");
  }

  const img = await loadImageFromFile(file);
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = Math.floor((img.naturalWidth - side) / 2);
  const sy = Math.floor((img.naturalHeight - side) / 2);

  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_SIZE_PX;
  canvas.height = AVATAR_SIZE_PX;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIZE_PX, AVATAR_SIZE_PX);

  let blob = await canvasToBlob(canvas, "image/webp", 0.84);
  if (!blob || blob.type !== "image/webp") {
    blob = await canvasToBlob(canvas, "image/jpeg", 0.84);
  }
  if (!blob) {
    throw new Error("Gagal memproses foto profil.");
  }
  return blob;
}

function clearPendingImage() {
  if (pendingImageUpload?.previewUrl) {
    URL.revokeObjectURL(pendingImageUpload.previewUrl);
  }
  pendingImageUpload = null;
  imagePreviewImg.src = "";
}

imageFileInput.addEventListener("change", async () => {
  const file = imageFileInput.files?.[0];
  if (!file) return;
  clearInlineError(imageUploadErrorEl);

  try {
    const result = await compressChatImage(file);
    clearPendingImage();
    const previewUrl = URL.createObjectURL(result.blob);
    pendingImageUpload = { ...result, previewUrl };

    imagePreviewImg.src = previewUrl;
    imagePreviewImg.width = result.width;
    imagePreviewImg.height = result.height;

    imageOrigMetaEl.textContent =
      `${formatBytes(result.originalSizeBytes)} | ${result.originalWidth} x ${result.originalHeight}`;
    imageCompMetaEl.textContent =
      `${formatBytes(result.sizeBytes)} | ${result.width} x ${result.height}`;

    if (result.wasCompressed) {
      const savedPct = Math.max(
        0,
        Math.round((1 - result.sizeBytes / result.originalSizeBytes) * 100),
      );
      imageCompressionBannerEl.textContent =
        `Ukuran melebihi batas. Gambar dikompresi otomatis (hemat ${savedPct}%) agar cepat dimuat di room #${currentRoom}.`;
    } else {
      imageCompressionBannerEl.textContent =
        `Ukuran gambar sudah memenuhi batas maksimal (<= 1280px dan <= 500 KB) untuk room #${currentRoom}.`;
    }

    imageCaptionInput.value = "";
    openModal(imageModal, imageCaptionInput, attachBtn);
  } catch (err) {
    showToast(err instanceof Error ? err.message : "Gagal memproses gambar.");
  }
});

function closeImageSendModal() {
  closeModal(imageModal);
  clearPendingImage();
  clearInlineError(imageUploadErrorEl);
}

closeImageModalBtn.addEventListener("click", closeImageSendModal);
cancelImageBtn.addEventListener("click", closeImageSendModal);
imageModal.addEventListener("click", (e) => {
  if (e.target === imageModal) closeImageSendModal();
});
changeImageBtn.addEventListener("click", () => {
  imageFileInput.value = "";
  imageFileInput.click();
});

imageSendForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!pendingImageUpload || !socket || socket.readyState !== WebSocket.OPEN) {
    return;
  }
  clearInlineError(imageUploadErrorEl);
  confirmSendImageBtn.disabled = true;

  try {
    const fd = new FormData();
    const ext = pendingImageUpload.mimeType.includes("png")
      ? "png"
      : pendingImageUpload.mimeType.includes("jpeg")
        ? "jpg"
        : "webp";
    fd.append("file", pendingImageUpload.blob, `image.${ext}`);
    fd.append("width", String(pendingImageUpload.width));
    fd.append("height", String(pendingImageUpload.height));
    fd.append(
      "originalSizeBytes",
      String(pendingImageUpload.originalSizeBytes),
    );

    const res = await apiJson("/api/uploads/image", {
      method: "POST",
      body: fd,
    });
    if (!res.ok) {
      showInlineError(
        imageUploadErrorEl,
        res.data.message || "Gagal mengunggah gambar.",
      );
      confirmSendImageBtn.disabled = false;
      return;
    }

    const caption = imageCaptionInput.value.trim();
    const payload = {
      event: "send-message",
      message: caption,
      image: res.data,
      room: currentRoom,
      ...(activeReply ? { replyToId: activeReply.id } : {}),
    };
    clearReplyBar();
    socket.send(JSON.stringify(payload));
    closeImageSendModal();
  } catch {
    showInlineError(
      imageUploadErrorEl,
      "Terjadi kesalahan jaringan saat mengunggah gambar.",
    );
  } finally {
    confirmSendImageBtn.disabled = false;
  }
});

// Lightbox Modal
closeLightboxBtn.addEventListener("click", () => closeModal(lightboxModal));
lightboxModal.addEventListener("click", (e) => {
  if (e.target === lightboxModal) closeModal(lightboxModal);
});

// Custom Alias Modal
function renderSavedAliasesList() {
  savedAliasesListEl.replaceChildren();
  const entries = Object.entries(currentUser?.aliases || {});
  savedAliasesCountEl.textContent = String(entries.length);

  if (entries.length === 0) {
    const empty = document.createElement("p");
    empty.className = "saved-alias-empty";
    empty.textContent = "Belum ada nama kustom yang disimpan di akun Anda.";
    savedAliasesListEl.appendChild(empty);
    return;
  }

  for (const [targetUsername, aliasVal] of entries) {
    const li = document.createElement("li");
    li.className = "saved-alias-row";

    const info = document.createElement("div");
    info.className = "saved-alias-info";

    const av = document.createElement("span");
    av.className = "avatar avatar-32";
    av.setAttribute("aria-hidden", "true");
    renderAvatar(av, targetUsername, aliasVal);
    info.appendChild(av);

    const txt = document.createElement("div");
    txt.className = "saved-alias-text";
    const strong = document.createElement("strong");
    strong.textContent = aliasVal;
    const small = document.createElement("small");
    small.textContent = `Username asli: @${targetUsername}`;
    txt.appendChild(strong);
    txt.appendChild(small);
    info.appendChild(txt);
    li.appendChild(info);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "danger-outline-btn";
    delBtn.textContent = "Hapus";
    delBtn.setAttribute(
      "aria-label",
      `Hapus nama kustom untuk @${targetUsername}`,
    );
    delBtn.onclick = () => submitAliasUpdate(targetUsername, "");
    li.appendChild(delBtn);

    savedAliasesListEl.appendChild(li);
  }
}

function updateAliasPreview() {
  const target = selectedAliasTarget ||
    aliasTargetInput.value.trim().toLowerCase() ||
    "pengguna";
  const typed = aliasInput.value.trim();
  const prof = profilesMap.get(target);
  const previewName = typed || prof?.displayName || target;
  aliasPreviewNameEl.textContent = previewName;
  aliasPreviewHandleEl.textContent = `@${target}`;
  renderAvatar(aliasPreviewAvatarEl, target, previewName);
}

function openAliasModal(targetUsername = "", opener = document.activeElement) {
  if (!currentUser) return;
  clearInlineError(aliasErrorEl);
  aliasOwnerHandleEl.textContent = `@${currentUser.username}`;
  selectedAliasTarget = targetUsername ? targetUsername.toLowerCase() : "";

  if (selectedAliasTarget) {
    aliasTargetCardEl.hidden = false;
    aliasSelectGroupEl.hidden = true;
    const prof = profilesMap.get(selectedAliasTarget);
    aliasTargetUsernameEl.textContent = `Username asli: @${selectedAliasTarget}`;
    aliasTargetDisplayEl.textContent = prof?.displayName
      ? `Nama tampilan bawaan: ${prof.displayName}`
      : "Pengguna chat";
    renderAvatar(aliasTargetAvatarEl, selectedAliasTarget);
    aliasInput.value = currentUser.aliases?.[selectedAliasTarget] || "";
  } else {
    aliasTargetCardEl.hidden = true;
    aliasSelectGroupEl.hidden = false;
    aliasTargetInput.value = "";
    aliasInput.value = "";
  }

  renderSavedAliasesList();
  updateAliasPreview();
  openModal(
    aliasModal,
    selectedAliasTarget ? aliasInput : aliasTargetInput,
    opener,
  );
}

aliasInput.addEventListener("input", () => {
  clearInlineError(aliasErrorEl);
  updateAliasPreview();
});
aliasTargetInput.addEventListener("input", () => {
  clearInlineError(aliasErrorEl);
  const candidate = aliasTargetInput.value.trim().toLowerCase();
  if (candidate && currentUser?.aliases?.[candidate] && !aliasInput.value) {
    aliasInput.value = currentUser.aliases[candidate];
  }
  updateAliasPreview();
});

async function submitAliasUpdate(targetUsername, aliasValue) {
  if (!currentUser) return false;
  clearInlineError(aliasErrorEl);
  saveAliasBtn.disabled = true;
  const res = await apiJson(
    `/api/aliases/${encodeURIComponent(targetUsername)}`,
    {
      method: "PUT",
      body: JSON.stringify({ alias: aliasValue }),
    },
  );
  saveAliasBtn.disabled = false;

  if (!res.ok) {
    showInlineError(
      aliasErrorEl,
      res.data.message || "Gagal menyimpan nama kustom.",
    );
    return false;
  }

  currentUser.aliases = res.data.aliases || {};
  renderSavedAliasesList();
  refreshAllDisplayedIdentities();
  return true;
}

aliasForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const target = (selectedAliasTarget || aliasTargetInput.value)
    .trim()
    .toLowerCase();
  if (!target) {
    showInlineError(aliasErrorEl, "Masukkan username target terlebih dahulu.");
    aliasTargetInput.focus();
    return;
  }
  if (target === currentUser?.username) {
    showInlineError(
      aliasErrorEl,
      "Nama kustom hanya dapat diatur untuk pengguna lain.",
    );
    return;
  }
  const ok = await submitAliasUpdate(target, aliasInput.value.trim());
  if (ok) {
    closeModal(aliasModal);
  }
});

resetAliasBtn.addEventListener("click", async () => {
  const target = (selectedAliasTarget || aliasTargetInput.value)
    .trim()
    .toLowerCase();
  if (!target) {
    aliasInput.value = "";
    updateAliasPreview();
    return;
  }
  const ok = await submitAliasUpdate(target, "");
  if (ok) {
    aliasInput.value = "";
    updateAliasPreview();
  }
});

closeAliasModalBtn.addEventListener("click", () => closeModal(aliasModal));
aliasModal.addEventListener("click", (e) => {
  if (e.target === aliasModal) closeModal(aliasModal);
});
manageAliasesBtn.addEventListener("click", () => {
  if (globalThis.innerWidth < 1280) {
    closeRightInfoPanel(false);
  }
  openAliasModal("", manageAliasesBtn);
});

// Profile & Photo Modal
function selectAvatarSwatch(color) {
  selectedAvatarColor = color;
  for (const btn of avatarSwatchBtns) {
    const isMatch = btn.dataset.color === color;
    btn.setAttribute("aria-checked", String(isMatch));
    btn.textContent = isMatch && currentUser
      ? getInitials(currentUser.displayName)
      : "";
  }
  if (currentUser && !currentUser.avatarUrl) {
    profileAvatarPreviewEl.style.backgroundColor = color;
  }
}

for (const btn of avatarSwatchBtns) {
  btn.addEventListener("click", () => {
    if (btn.dataset.color) {
      selectAvatarSwatch(btn.dataset.color);
    }
  });
}

function openProfileModal(opener = document.activeElement) {
  if (!currentUser) return;
  clearInlineError(profileErrorEl);
  profileUsernameInput.value = `@${currentUser.username}`;
  profileDisplayNameInput.value = currentUser.displayName;
  profileNewPasswordInput.value = "";
  setPasswordToggleState(toggleProfilePwBtn, profileNewPasswordInput, false);
  renderAvatar(profileAvatarPreviewEl, currentUser.username);
  selectAvatarSwatch(currentUser.avatarColor || "#3730A3");
  removeAvatarBtn.disabled = !currentUser.avatarUrl;
  openModal(profileModal, profileDisplayNameInput, opener);
}

openProfileBtn.addEventListener("click", () => {
  closeSidebar(false);
  openProfileModal(openProfileBtn);
});
closeProfileModalBtn.addEventListener("click", () => closeModal(profileModal));
cancelProfileBtn.addEventListener("click", () => closeModal(profileModal));
profileModal.addEventListener("click", (e) => {
  if (e.target === profileModal) closeModal(profileModal);
});

uploadAvatarBtn.addEventListener("click", () => {
  avatarFileInput.value = "";
  avatarFileInput.click();
});
if (profileAvatarCamBtn) {
  profileAvatarCamBtn.addEventListener("click", () => {
    uploadAvatarBtn.click();
  });
}

avatarFileInput.addEventListener("change", async () => {
  const file = avatarFileInput.files?.[0];
  if (!file || !currentUser) return;
  clearInlineError(profileErrorEl);

  uploadAvatarBtn.disabled = true;
  try {
    const blob = await compressAvatarFile(file);
    const fd = new FormData();
    const ext = blob.type.includes("jpeg") ? "jpg" : "webp";
    fd.append("file", blob, `avatar.${ext}`);

    const res = await apiJson("/api/profile/avatar", {
      method: "POST",
      body: fd,
    });
    if (!res.ok || !res.data.user) {
      showInlineError(
        profileErrorEl,
        res.data.message || "Gagal mengunggah foto profil.",
      );
      return;
    }

    currentUser = res.data.user;
    renderAvatar(profileAvatarPreviewEl, currentUser.username);
    removeAvatarBtn.disabled = !currentUser.avatarUrl;
    refreshAllDisplayedIdentities();
  } catch (err) {
    showInlineError(
      profileErrorEl,
      err instanceof Error ? err.message : "Gagal memproses foto profil.",
    );
  } finally {
    uploadAvatarBtn.disabled = false;
  }
});

removeAvatarBtn.addEventListener("click", async () => {
  if (!currentUser || !currentUser.avatarUrl) return;
  clearInlineError(profileErrorEl);
  removeAvatarBtn.disabled = true;

  const res = await apiJson("/api/profile", {
    method: "PATCH",
    body: JSON.stringify({ removeAvatar: true }),
  });

  if (!res.ok || !res.data.user) {
    removeAvatarBtn.disabled = false;
    showInlineError(
      profileErrorEl,
      res.data.message || "Gagal menghapus foto profil.",
    );
    return;
  }

  currentUser = res.data.user;
  renderAvatar(profileAvatarPreviewEl, currentUser.username);
  selectAvatarSwatch(currentUser.avatarColor);
  refreshAllDisplayedIdentities();
});

profileForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;
  clearInlineError(profileErrorEl);

  const displayName = profileDisplayNameInput.value.trim();
  const newPassword = profileNewPasswordInput.value;
  if (!displayName) {
    showInlineError(profileErrorEl, "Nama tampilan tidak boleh kosong.");
    profileDisplayNameInput.focus();
    return;
  }
  if (newPassword && newPassword.length < 6) {
    showInlineError(profileErrorEl, "Kata sandi baru minimal 6 karakter.");
    profileNewPasswordInput.focus();
    return;
  }

  saveProfileBtn.disabled = true;
  const res = await apiJson("/api/profile", {
    method: "PATCH",
    body: JSON.stringify({
      displayName,
      avatarColor: selectedAvatarColor,
      ...(newPassword ? { newPassword } : {}),
    }),
  });
  saveProfileBtn.disabled = false;

  if (!res.ok || !res.data.user) {
    showInlineError(
      profileErrorEl,
      res.data.message || "Gagal menyimpan profil.",
    );
    return;
  }

  currentUser = res.data.user;
  refreshAllDisplayedIdentities();
  closeModal(profileModal);
});

logoutBtn.addEventListener("click", async () => {
  disconnectSocketSilently();
  await apiJson("/api/auth/logout", { method: "POST" });
  currentUser = null;
  closeModal(profileModal);
  setAuthMode("login");
  setActiveTopView("auth");
  authUsernameInput.focus();
});

// Poll Modal (Dynamic Option Inputs + Reorder + Allow Multiple) & Rendering
function collectPollOptionsFromInputs() {
  const inputs = [...pollOptionsListEl.querySelectorAll(".poll-editor-input")];
  const seen = new Set();
  const options = [];
  for (const inp of inputs) {
    const cleaned = inp.value.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      options.push(cleaned);
    }
  }
  return options;
}

function updatePollOptionCounter() {
  const options = collectPollOptionsFromInputs();
  pollOptionCountEl.textContent = `${options.length}/${MAX_POLL_OPTIONS}`;
}

function createPollOptionRow(initialValue = "") {
  const row = document.createElement("div");
  row.className = "poll-editor-row";

  const input = document.createElement("input");
  input.type = "text";
  input.className = "poll-editor-input";
  input.maxLength = 80;
  input.placeholder = "Tambah opsi...";
  input.autocomplete = "off";
  input.value = initialValue;
  input.setAttribute("aria-label", "Opsi polling");

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "poll-row-icon-btn";
  removeBtn.title = "Hapus opsi";
  removeBtn.setAttribute("aria-label", "Hapus opsi");
  removeBtn.innerHTML =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

  const moveBtn = document.createElement("button");
  moveBtn.type = "button";
  moveBtn.className = "poll-row-icon-btn";
  moveBtn.title = "Geser urutan opsi ke atas";
  moveBtn.setAttribute("aria-label", "Geser urutan opsi ke atas");
  moveBtn.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="9" y2="9"/><line x1="4" x2="20" y1="15" y2="15"/></svg>';

  input.addEventListener("input", () => {
    clearInlineError(pollErrorEl);
    updatePollOptionCounter();
    const rows = [...pollOptionsListEl.querySelectorAll(".poll-editor-row")];
    const isLast = rows[rows.length - 1] === row;
    if (
      isLast &&
      input.value.trim().length > 0 &&
      rows.length < MAX_POLL_OPTIONS
    ) {
      pollOptionsListEl.appendChild(createPollOptionRow(""));
    }
    syncPollRowButtons();
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const rows = [...pollOptionsListEl.querySelectorAll(".poll-editor-row")];
      const idx = rows.indexOf(row);
      if (idx >= 0 && idx < rows.length - 1) {
        rows[idx + 1].querySelector(".poll-editor-input")?.focus();
      } else if (
        input.value.trim().length > 0 &&
        rows.length < MAX_POLL_OPTIONS
      ) {
        const nextRow = createPollOptionRow("");
        pollOptionsListEl.appendChild(nextRow);
        syncPollRowButtons();
        nextRow.querySelector(".poll-editor-input")?.focus();
      }
    }
  });

  removeBtn.addEventListener("click", () => {
    const rows = [...pollOptionsListEl.querySelectorAll(".poll-editor-row")];
    if (rows.length <= 2) {
      input.value = "";
      input.focus();
    } else {
      row.remove();
    }
    updatePollOptionCounter();
    syncPollRowButtons();
  });

  moveBtn.addEventListener("click", () => {
    const prev = row.previousElementSibling;
    if (prev) {
      pollOptionsListEl.insertBefore(row, prev);
      syncPollRowButtons();
      moveBtn.focus();
    }
  });

  row.appendChild(input);
  row.appendChild(removeBtn);
  row.appendChild(moveBtn);
  return row;
}

function syncPollRowButtons() {
  const rows = [...pollOptionsListEl.querySelectorAll(".poll-editor-row")];
  rows.forEach((row, idx) => {
    const inp = row.querySelector(".poll-editor-input");
    const btns = row.querySelectorAll(".poll-row-icon-btn");
    const removeBtn = btns[0];
    const moveBtn = btns[1];
    if (inp) {
      inp.setAttribute("aria-label", `Opsi polling ${idx + 1}`);
    }
    if (removeBtn) {
      const canHide = rows.length <= 2 && !(inp && inp.value.trim());
      removeBtn.hidden = canHide;
    }
    if (moveBtn) {
      moveBtn.disabled = idx === 0;
    }
  });
}

function resetCreatePollForm() {
  pollForm.reset();
  pollAllowMultipleInput.checked = false;
  pollOptionsListEl.replaceChildren(
    createPollOptionRow(""),
    createPollOptionRow(""),
  );
  updatePollOptionCounter();
  syncPollRowButtons();
}

function openCreatePollModal(opener) {
  clearInlineError(pollErrorEl);
  resetCreatePollForm();
  openModal(pollModal, pollQuestionInput, opener);
}

pollQuestionInput.addEventListener("input", () => clearInlineError(pollErrorEl));

function closeCreatePollModal() {
  closeModal(pollModal);
  clearInlineError(pollErrorEl);
}

closePollModalBtn.addEventListener("click", closeCreatePollModal);
cancelPollBtn.addEventListener("click", closeCreatePollModal);
pollModal.addEventListener("click", (e) => {
  if (e.target === pollModal) closeCreatePollModal();
});

pollForm.onsubmit = (e) => {
  e.preventDefault();
  clearInlineError(pollErrorEl);

  const question = pollQuestionInput.value.trim();
  const options = collectPollOptionsFromInputs();
  const allowMultiple = pollAllowMultipleInput.checked;

  if (!question) {
    showInlineError(pollErrorEl, "Pertanyaan polling tidak boleh kosong.");
    pollQuestionInput.focus();
    return;
  }
  if (options.length < 2) {
    showInlineError(
      pollErrorEl,
      "Isi minimal 2 opsi pilihan yang unik.",
    );
    const firstEmpty = [...pollOptionsListEl.querySelectorAll(".poll-editor-input")]
      .find((inp) => !inp.value.trim());
    (firstEmpty || pollOptionsListEl.querySelector(".poll-editor-input"))?.focus();
    return;
  }
  if (options.length > MAX_POLL_OPTIONS) {
    showInlineError(
      pollErrorEl,
      `Maksimal ${MAX_POLL_OPTIONS} opsi per polling.`,
    );
    return;
  }

  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(
      JSON.stringify({
        event: "create-poll",
        question,
        options,
        allowMultiple,
        room: currentRoom,
      }),
    );
    resetCreatePollForm();
    closeCreatePollModal();
  }
};

function getUserVoteOptions(poll) {
  const chosen = new Set();
  if (!poll || !poll.votes || !currentUser) return chosen;
  for (const [option, voters] of Object.entries(poll.votes)) {
    if (Array.isArray(voters) && voters.includes(currentUser.username)) {
      chosen.add(option);
    }
  }
  return chosen;
}

function renderInlinePollCard(container, poll) {
  container.replaceChildren();
  const userVotes = getUserVoteOptions(poll);
  const hasVoted = userVotes.size > 0;
  const isClosed = poll.status === "closed";
  const showResults = hasVoted || isClosed;

  const counts = poll.options.map((opt) =>
    Array.isArray(poll.votes[opt]) ? poll.votes[opt].length : 0
  );
  const totalVotes = counts.reduce((sum, n) => sum + n, 0);
  const maxVotes = counts.length > 0 ? Math.max(...counts) : 0;

  const card = document.createElement("div");
  card.className = "inline-poll-card";

  const head = document.createElement("div");
  head.className = "inline-poll-head";

  const titleRow = document.createElement("div");
  titleRow.className = "inline-poll-title-row";

  const qEl = document.createElement("strong");
  qEl.className = "inline-poll-question";
  qEl.textContent = poll.question;
  titleRow.appendChild(qEl);

  const badge = document.createElement("span");
  badge.className = isClosed
    ? "poll-status-badge poll-status-closed"
    : "poll-status-badge poll-status-open";
  badge.textContent = isClosed ? "Ditutup" : "Polling";
  titleRow.appendChild(badge);
  head.appendChild(titleRow);

  const meta = document.createElement("span");
  meta.className = "inline-poll-meta";
  const modeLabel = poll.allowMultiple ? "Pilih satu atau lebih" : "Pilih satu";
  meta.textContent = `${modeLabel} | ${totalVotes} suara`;
  head.appendChild(meta);

  card.appendChild(head);

  const optionsWrap = document.createElement("div");
  optionsWrap.className = "inline-poll-options";

  for (const option of poll.options) {
    const voters = Array.isArray(poll.votes[option]) ? poll.votes[option] : [];
    const voteCount = voters.length;
    const percentage = totalVotes > 0
      ? Math.round((voteCount / totalVotes) * 100)
      : 0;
    const isChosen = userVotes.has(option);
    const isWinner = isClosed && maxVotes > 0 && voteCount === maxVotes;

    const item = document.createElement("div");
    item.className = "poll-option-item";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "inline-poll-option-btn";
    if (isChosen) {
      btn.classList.add("poll-option-selected");
      btn.setAttribute("aria-pressed", "true");
    } else {
      btn.setAttribute("aria-pressed", "false");
    }
    if (isWinner) {
      btn.classList.add("poll-option-winner");
    }
    btn.disabled = isClosed;

    if (showResults) {
      const bar = document.createElement("span");
      bar.className = "poll-progress-bar";
      bar.style.width = `${percentage}%`;
      bar.setAttribute("aria-hidden", "true");
      btn.appendChild(bar);
    }

    const tags = [];
    if (isChosen) tags.push("[Pilihan Anda]");
    if (isWinner) tags.push("[Terbanyak]");

    const labelSpan = document.createElement("span");
    labelSpan.className = "poll-option-label";
    labelSpan.textContent = tags.length > 0
      ? `${option} ${tags.join(" ")}`
      : option;

    const countSpan = document.createElement("span");
    countSpan.className = "poll-option-count";
    countSpan.textContent = showResults
      ? `${voteCount} (${percentage}%)`
      : `${voteCount}`;

    btn.appendChild(labelSpan);
    btn.appendChild(countSpan);

    btn.onclick = () => {
      if (
        isClosed ||
        (!poll.allowMultiple && isChosen) ||
        !socket ||
        socket.readyState !== WebSocket.OPEN
      ) {
        return;
      }
      socket.send(
        JSON.stringify({
          event: "vote",
          option,
          room: currentRoom,
          pollId: poll.id,
        }),
      );
    };

    item.appendChild(btn);

    if (voters.length > 0) {
      const voterList = document.createElement("small");
      voterList.className = "poll-voters";
      const displayVoters = voters.map((v) => resolveDisplayNameRaw(v));
      voterList.textContent = `Pemilih: ${displayVoters.join(", ")}`;
      item.appendChild(voterList);
    }

    optionsWrap.appendChild(item);
  }

  card.appendChild(optionsWrap);

  if (!isClosed && currentUser && poll.createdBy === currentUser.username) {
    const footer = document.createElement("div");
    footer.className = "inline-poll-footer";
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "inline-poll-close-btn";
    closeBtn.textContent = "Tutup Polling";
    closeBtn.onclick = () => {
      if (!socket || socket.readyState !== WebSocket.OPEN) return;
      socket.send(
        JSON.stringify({
          event: "close-poll",
          room: currentRoom,
          pollId: poll.id,
        }),
      );
    };
    footer.appendChild(closeBtn);
    card.appendChild(footer);
  }

  container.appendChild(card);
}

function renderPoll(poll) {
  currentRoomPoll = poll;
  if (poll.id !== activePollId) {
    activePollId = poll.id;
    isPollCollapsed = globalThis.innerWidth < 640;
  }

  const userVotes = getUserVoteOptions(poll);
  const hasVoted = userVotes.size > 0;
  const isClosed = poll.status === "closed";
  const showResults = hasVoted || isClosed;

  pinnedPollEl.replaceChildren();
  pinnedPollEl.hidden = false;

  const box = document.createElement("div");
  box.className = "poll-box";

  const counts = poll.options.map((opt) =>
    Array.isArray(poll.votes[opt]) ? poll.votes[opt].length : 0
  );
  const totalVotes = counts.reduce((sum, n) => sum + n, 0);
  const maxVotes = counts.length > 0 ? Math.max(...counts) : 0;

  const header = document.createElement("div");
  header.className = "poll-header";

  const titleGroup = document.createElement("div");
  titleGroup.className = "poll-title-group";

  const questionRow = document.createElement("div");
  questionRow.className = "poll-question-row";

  const title = document.createElement("strong");
  title.className = "poll-question";
  title.textContent = poll.question;

  const statusBadge = document.createElement("span");
  statusBadge.className = isClosed
    ? "poll-status-badge poll-status-closed"
    : "poll-status-badge poll-status-open";
  statusBadge.textContent = isClosed ? "[Polling Ditutup]" : "[Terbuka]";

  questionRow.appendChild(title);
  questionRow.appendChild(statusBadge);

  const meta = document.createElement("span");
  meta.className = "poll-meta";
  const modeLabel = poll.allowMultiple ? "Multi-pilih" : "1 pilihan";
  meta.textContent =
    `Oleh ${resolveDisplayNameRaw(poll.createdBy)} | ${modeLabel} | ${totalVotes} suara`;

  titleGroup.appendChild(questionRow);
  titleGroup.appendChild(meta);

  const actions = document.createElement("div");
  actions.className = "poll-header-actions";

  if (!isClosed && currentUser && poll.createdBy === currentUser.username) {
    const closePollBtn = document.createElement("button");
    closePollBtn.type = "button";
    closePollBtn.className = "poll-close-btn";
    closePollBtn.textContent = "Tutup Polling";
    closePollBtn.onclick = () => {
      if (!socket || socket.readyState !== WebSocket.OPEN) return;
      socket.send(JSON.stringify({ event: "close-poll", room: currentRoom }));
    };
    actions.appendChild(closePollBtn);
  }

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "poll-toggle-btn";
  toggleBtn.setAttribute("aria-expanded", String(!isPollCollapsed));
  toggleBtn.textContent = isPollCollapsed ? "Tampilkan" : "Sembunyikan";
  toggleBtn.onclick = () => {
    isPollCollapsed = !isPollCollapsed;
    renderPoll(poll);
  };
  actions.appendChild(toggleBtn);

  header.appendChild(titleGroup);
  header.appendChild(actions);
  box.appendChild(header);

  if (!isPollCollapsed) {
    const body = document.createElement("div");
    body.className = "poll-body";

    if (!isClosed && (hasVoted || poll.allowMultiple)) {
      const hint = document.createElement("p");
      hint.className = "poll-hint";
      hint.textContent = poll.allowMultiple
        ? "Pilih satu atau lebih opsi. Klik lagi untuk membatalkan pilihan."
        : "Klik opsi lain jika ingin mengubah pilihan Anda.";
      body.appendChild(hint);
    }

    const optionsList = document.createElement("div");
    optionsList.className = "poll-options-list";

    for (const option of poll.options) {
      const voters = Array.isArray(poll.votes[option]) ? poll.votes[option] : [];
      const voteCount = voters.length;
      const percentage = totalVotes > 0
        ? Math.round((voteCount / totalVotes) * 100)
        : 0;
      const isChosen = userVotes.has(option);
      const isWinner = isClosed && maxVotes > 0 && voteCount === maxVotes;

      const optionWrap = document.createElement("div");
      optionWrap.className = "poll-option-item";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "poll-option-btn";
      if (isChosen) {
        btn.classList.add("poll-option-selected");
        btn.setAttribute("aria-pressed", "true");
      } else {
        btn.setAttribute("aria-pressed", "false");
      }
      if (isWinner) {
        btn.classList.add("poll-option-winner");
      }
      btn.disabled = isClosed;

      if (showResults) {
        const bar = document.createElement("span");
        bar.className = "poll-progress-bar";
        bar.style.width = `${percentage}%`;
        bar.setAttribute("aria-hidden", "true");
        btn.appendChild(bar);
      }

      const tags = [];
      if (isChosen) tags.push("[Pilihan Anda]");
      if (isWinner) tags.push("[Terbanyak]");

      const labelSpan = document.createElement("span");
      labelSpan.className = "poll-option-label";
      labelSpan.textContent = tags.length > 0
        ? `${option} ${tags.join(" ")}`
        : option;

      const countSpan = document.createElement("span");
      countSpan.className = "poll-option-count";
      countSpan.textContent = showResults
        ? `${voteCount} suara (${percentage}%)`
        : `${voteCount} suara`;

      btn.appendChild(labelSpan);
      btn.appendChild(countSpan);

      btn.onclick = () => {
        if (
          isClosed ||
          (!poll.allowMultiple && isChosen) ||
          !socket ||
          socket.readyState !== WebSocket.OPEN
        ) {
          return;
        }
        socket.send(
          JSON.stringify({
            event: "vote",
            option,
            room: currentRoom,
          }),
        );
      };

      optionWrap.appendChild(btn);

      const voterList = document.createElement("small");
      voterList.className = "poll-voters";
      const displayVoters = voters.map((v) => resolveDisplayNameRaw(v));
      voterList.textContent = displayVoters.length > 0
        ? `Pemilih: ${displayVoters.join(", ")}`
        : "Belum ada pemilih";
      optionWrap.appendChild(voterList);

      optionsList.appendChild(optionWrap);
    }

    body.appendChild(optionsList);
    box.appendChild(body);
  }

  pinnedPollEl.appendChild(box);
}

// Global Keyboard Handler (Modals Focus Trap + Escape Priority)
document.addEventListener("keydown", (event) => {
  const openModalEl = getOpenModal();
  if (openModalEl) {
    if (event.key === "Escape") {
      if (openModalEl === imageModal) {
        closeImageSendModal();
      } else if (openModalEl === roomModal) {
        closeCreateRoomModal();
      } else if (openModalEl === pollModal) {
        closeCreatePollModal();
      } else {
        closeModal(openModalEl);
      }
    } else {
      trapFocusInModal(openModalEl, event);
    }
    return;
  }

  if (event.key !== "Escape") return;

  if (!attachMenuEl.hidden) {
    closeAttachMenu(true);
  } else if (!inChatSearchBarEl.hidden) {
    closeInChatSearch(true);
  } else if (!replyBarEl.hidden) {
    clearReplyBar();
  } else if (rightInfoPanelEl.classList.contains("open")) {
    closeRightInfoPanel(true);
  } else if (sidebarEl.classList.contains("open")) {
    closeSidebar(true);
  }
});

// Initialize App
bootApp();
