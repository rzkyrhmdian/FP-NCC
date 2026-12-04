// Top-level Views
export const bootViewEl = document.getElementById("boot-view");
export const gateViewEl = document.getElementById("gate-view");
export const authViewEl = document.getElementById("auth-view");
export const appViewEl = document.getElementById("app-view");

// Gate Controls
export const gateForm = document.getElementById("gate-form");
export const gatePasswordInput = document.getElementById("gate-password");
export const toggleGatePwBtn = document.getElementById("toggle-gate-pw");
export const gateErrorEl = document.getElementById("gate-error");
export const gateSubmitBtn = document.getElementById("gate-submit-btn");

// Auth Controls
export const lockPageBtn = document.getElementById("lock-page-btn");
export const lockPageMobileBtn = document.getElementById("lock-page-mobile-btn");
export const tabLoginBtn = document.getElementById("tab-login");
export const tabRegisterBtn = document.getElementById("tab-register");
export const authTitleEl = document.getElementById("auth-title");
export const authSubtitleEl = document.getElementById("auth-subtitle");
export const authForm = document.getElementById("auth-form");
export const authUsernameInput = document.getElementById("auth-username");
export const authDisplayNameGroup = document.getElementById("auth-display-name-group");
export const authDisplayNameInput = document.getElementById("auth-display-name");
export const authPasswordInput = document.getElementById("auth-password");
export const toggleAuthPwBtn = document.getElementById("toggle-auth-pw");
export const authRememberInput = document.getElementById("auth-remember");
export const authErrorEl = document.getElementById("auth-error");
export const authSubmitBtn = document.getElementById("auth-submit-btn");
export const authSwitchHintEl = document.getElementById("auth-switch-hint");

// App Workspace Controls
export const conversationEl = document.getElementById("conversation");
export const pinnedPollEl = document.getElementById("pinned-poll");
export const headerRoomEl = document.getElementById("header-room");
export const headerRoomAvatarEl = document.getElementById("header-room-avatar");
export const headerRoomMembersEl = document.getElementById("header-room-members");
export const openProfileBtn = document.getElementById("open-profile-btn");
export const sidebarUserAvatarEl = document.getElementById("sidebar-user-avatar");
export const sidebarOnlineDotEl = document.getElementById("sidebar-online-dot");
export const sidebarStatusLabelEl = document.getElementById("sidebar-status-label");
export const sidebarUserNameEl = document.getElementById("sidebar-user-name");
export const sidebarUserHandleEl = document.getElementById("sidebar-user-handle");

export const statusPillEl = document.getElementById("connection-status");
export const statusTextEl = document.getElementById("connection-status-text");
export const headerOnlineDotEl = document.getElementById("header-online-dot");

// Header Search & Right Info Panel Controls
export const toggleChatSearchBtn = document.getElementById("toggle-chat-search-btn");
export const inChatSearchBarEl = document.getElementById("in-chat-search-bar");
export const inChatSearchInputEl = document.getElementById("in-chat-search-input");
export const inChatSearchCountEl = document.getElementById("in-chat-search-count");
export const closeChatSearchBtn = document.getElementById("close-chat-search-btn");

export const toggleInfoBtn = document.getElementById("toggle-info-btn");
export const rightInfoPanelEl = document.getElementById("right-info-panel");
export const closeInfoPanelBtn = document.getElementById("close-info-panel-btn");
export const infoRoomEmblemEl = document.getElementById("info-room-emblem");
export const infoRoomNameEl = document.getElementById("info-room-name");
export const infoRoomMetaEl = document.getElementById("info-room-meta");
export const infoRoomBadgeWrapEl = document.getElementById("info-room-badge-wrap");
export const infoRoomBadgeEl = document.getElementById("info-room-badge");
export const infoSearchBtn = document.getElementById("info-search-btn");
export const infoPollBtn = document.getElementById("info-poll-btn");
export const infoMediaCountEl = document.getElementById("info-media-count");
export const infoMediaListEl = document.getElementById("info-media-list");
export const infoMediaCardBtn = document.getElementById("info-media-card-btn");
export const infoMediaListBtn = document.getElementById("info-media-list-btn");
export const userListEl = document.getElementById("users");
export const userCountEl = document.getElementById("user-count");

export const messageForm = document.getElementById("form");
export const inputElement = document.getElementById("data");
export const charCounterEl = document.getElementById("char-counter");
export const typingIndicatorEl = document.getElementById("typing-indicator");
export const jumpLatestBtn = document.getElementById("jump-latest-btn");
export const sendBtn = document.getElementById("send");
export const crtRoomBtn = document.getElementById("crt-room-btn");

// Attachment Dropdown & Image Input
export const attachBtn = document.getElementById("attach-btn");
export const attachMenuEl = document.getElementById("attach-menu");
export const menuSendImageBtn = document.getElementById("menu-send-image");
export const menuCreatePollBtn = document.getElementById("menu-create-poll");
export const imageFileInput = document.getElementById("image-file-input");

// Active Reply Bar
export const replyBarEl = document.getElementById("reply-bar");
export const replyBarAuthorEl = document.getElementById("reply-bar-author");
export const replyBarPreviewEl = document.getElementById("reply-bar-preview");
export const cancelReplyBtn = document.getElementById("cancel-reply-btn");

// Sidebar Controls
export const sidebarEl = document.getElementById("sidebar");
export const menuToggleBtn = document.getElementById("menu-toggle");
export const sidebarBackdrop = document.getElementById("sidebar-backdrop");
export const quickNewRoomBtn = document.getElementById("quick-new-room-btn");
export const sidebarSearchInput = document.getElementById("sidebar-search");
export const clearSidebarSearchBtn = document.getElementById(
  "clear-sidebar-search-btn",
);
export const unreadFilterBadgeEl = document.getElementById(
  "unread-filter-badge",
);
export const roomFilterPillBtns = [
  ...document.querySelectorAll("#room-filter-pills .filter-pill"),
];
export const roomListEl = document.getElementById("rooms");
export const roomsEmptyEl = document.getElementById("rooms-empty");
export const roomModal = document.getElementById("room-modal");
export const closeRoomModalBtn = document.getElementById("close-room-modal");
export const cancelRoomBtn = document.getElementById("cancel-room-btn");
export const tabNewDmBtn = document.getElementById("tab-new-dm");
export const tabNewGroupBtn = document.getElementById("tab-new-group");
export const dmForm = document.getElementById("dm-form");
export const dmTargetInput = document.getElementById("dm-target-input");
export const dmUsersListEl = document.getElementById("dm-users-list");
export const dmErrorEl = document.getElementById("dm-error");
export const cancelDmBtn = document.getElementById("cancel-dm-btn");
export const startDmBtn = document.getElementById("start-dm-btn");
export const roomForm = document.getElementById("room-form");
export const roomNameInput = document.getElementById("room-name");
export const roomErrorEl = document.getElementById("room-error");
export const manageAliasesBtn = document.getElementById("manage-aliases-btn");
export const aliasCountEl = document.getElementById("alias-count");

// Banners & Toasts
export const bannerEl = document.getElementById("connection-banner");
export const bannerTextEl = document.getElementById("connection-banner-text");
export const reconnectBtn = document.getElementById("reconnect-btn");
export const toastEl = document.getElementById("action-toast");
export const toastTextEl = document.getElementById("action-toast-text");
export const dismissToastBtn = document.getElementById("dismiss-toast-btn");

// Modal 1: Custom Alias
export const aliasModal = document.getElementById("alias-modal");
export const closeAliasModalBtn = document.getElementById("close-alias-modal");
export const aliasOwnerHandleEl = document.getElementById("alias-owner-handle");
export const aliasTargetCardEl = document.getElementById("alias-target-card");
export const aliasTargetAvatarEl = document.getElementById("alias-target-avatar");
export const aliasTargetUsernameEl = document.getElementById("alias-target-username");
export const aliasTargetDisplayEl = document.getElementById("alias-target-display");
export const aliasSelectGroupEl = document.getElementById("alias-select-group");
export const aliasTargetInput = document.getElementById("alias-target-input");
export const aliasForm = document.getElementById("alias-form");
export const aliasInput = document.getElementById("alias-input");
export const aliasPreviewAvatarEl = document.getElementById("alias-preview-avatar");
export const aliasPreviewNameEl = document.getElementById("alias-preview-name");
export const aliasPreviewHandleEl = document.getElementById("alias-preview-handle");
export const aliasErrorEl = document.getElementById("alias-error");
export const savedAliasesCountEl = document.getElementById("saved-aliases-count");
export const savedAliasesListEl = document.getElementById("saved-aliases-list");
export const resetAliasBtn = document.getElementById("reset-alias-btn");
export const saveAliasBtn = document.getElementById("save-alias-btn");

// Modal 2: Profile & Photo
export const profileModal = document.getElementById("profile-modal");
export const closeProfileModalBtn = document.getElementById("close-profile-modal");
export const profileAvatarPreviewEl = document.getElementById("profile-avatar-preview");
export const profileAvatarCamBtn = document.getElementById("profile-avatar-cam-btn");
export const uploadAvatarBtn = document.getElementById("upload-avatar-btn");
export const removeAvatarBtn = document.getElementById("remove-avatar-btn");
export const avatarFileInput = document.getElementById("avatar-file-input");
export const avatarSwatchBtns = [...document.querySelectorAll(".avatar-swatch")];
export const profileForm = document.getElementById("profile-form");
export const profileUsernameInput = document.getElementById("profile-username");
export const profileDisplayNameInput = document.getElementById("profile-display-name");
export const profileNewPasswordInput = document.getElementById("profile-new-password");
export const toggleProfilePwBtn = document.getElementById("toggle-profile-pw");
export const profileErrorEl = document.getElementById("profile-error");
export const logoutBtn = document.getElementById("logout-btn");
export const cancelProfileBtn = document.getElementById("cancel-profile-btn");
export const saveProfileBtn = document.getElementById("save-profile-btn");

// Modal 3: Image Upload & Compression Preview
export const imageModal = document.getElementById("image-modal");
export const closeImageModalBtn = document.getElementById("close-image-modal");
export const imagePreviewImg = document.getElementById("image-preview-img");
export const imageCompressionBannerEl = document.getElementById("image-compression-banner");
export const imageOrigMetaEl = document.getElementById("image-orig-meta");
export const imageCompMetaEl = document.getElementById("image-comp-meta");
export const imageSendForm = document.getElementById("image-send-form");
export const imageCaptionInput = document.getElementById("image-caption-input");
export const imageUploadErrorEl = document.getElementById("image-upload-error");
export const changeImageBtn = document.getElementById("change-image-btn");
export const cancelImageBtn = document.getElementById("cancel-image-btn");
export const confirmSendImageBtn = document.getElementById("confirm-send-image-btn");

// Modal 4: Create Poll
export const pollModal = document.getElementById("poll-section");
export const closePollModalBtn = document.getElementById("close-poll-modal");
export const pollForm = document.getElementById("poll-form");
export const pollQuestionInput = document.getElementById("poll-question");
export const pollOptionsListEl = document.getElementById("poll-options-list");
export const pollOptionCountEl = document.getElementById("poll-option-count");
export const pollAllowMultipleInput = document.getElementById("poll-allow-multiple");
export const pollErrorEl = document.getElementById("poll-error");
export const cancelPollBtn = document.getElementById("cancel-poll-btn");

// Modal 5: Image Lightbox
export const lightboxModal = document.getElementById("lightbox-modal");
export const closeLightboxBtn = document.getElementById("close-lightbox-modal");
export const lightboxImg = document.getElementById("lightbox-img");
export const lightboxCaptionEl = document.getElementById("lightbox-caption");

// Message Template
export const messageTemplateEl = document.getElementById("message");
