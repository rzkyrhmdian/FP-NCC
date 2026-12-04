export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_POLL_OPTIONS = 8;
export const MAX_RAW_CHAT_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_COMPRESSED_CHAT_BYTES = 500 * 1024;
export const MAX_CHAT_IMAGE_DIM = 1280;
export const MAX_RAW_AVATAR_BYTES = 2 * 1024 * 1024;
export const AVATAR_SIZE_PX = 256;
export const ROOM_NAME_PATTERN = /^[a-z0-9][a-z0-9-_]{0,31}$/;

export const state = {
  authMode: "login",
  currentUser: null,
  profilesMap: new Map(),

  socket: null,
  connectionStatus: "connecting",
  activeConnId: 0,
  reconnectTimer: null,
  heartbeatTimer: null,
  reconnectAttempts: 0,
  needsRoomResync: false,

  currentRoom: "global",
  knownRooms: [{ name: "global", memberCount: 0, hasActivePoll: false }],
  latestOnlineUsers: [],
  currentRoomMessages: [],
  currentRoomPoll: null,
  unreadCounts: new Map(),
  typingUsers: new Set(),

  activePollId: null,
  isPollCollapsed: false,
  activeReply: null,
  pendingImageUpload: null,
  selectedAliasTarget: "",
  selectedAvatarColor: "#3730A3",
  modalOpenerEl: null,

  roomFilter: "all",
  roomSearchQuery: "",
  inChatSearchQuery: "",
  infoMediaView: "card",
  isRightPanelDesktopOpen: true,

  isSelfTyping: false,
  typingIdleTimer: null,
  toastTimer: null,
  lastRenderedRef: null,
};

// Cross-module action registry populated by main.js to keep module imports acyclic.
export const actions = {};
