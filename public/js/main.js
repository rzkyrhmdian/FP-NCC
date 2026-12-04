import { bootApp, initAuth, setAuthMode } from "./auth.js";
import {
  attachMenuEl,
  imageModal,
  inChatSearchBarEl,
  pollModal,
  replyBarEl,
  rightInfoPanelEl,
  roomModal,
  sidebarEl,
} from "./dom.js";
import { closeAttachMenu, closeImageSendModal, initMedia } from "./media.js";
import {
  clearReplyBar,
  closeInChatSearch,
  initMessages,
  openInChatSearch,
  rerenderCurrentRoomMessages,
  updateTypingDisplay,
} from "./messages.js";
import {
  closeModal,
  closeRightInfoPanel,
  closeSidebar,
  getOpenModal,
  initModals,
  trapFocusInModal,
} from "./modals.js";
import {
  closeCreatePollModal,
  initPolls,
  openCreatePollModal,
  renderPoll,
} from "./polls.js";
import { initProfileAndAliases, openAliasModal } from "./profile.js";
import { closeCreateRoomModal, initSidebar } from "./sidebar.js";
import {
  disconnectSocketSilently,
  initSocket,
  switchToRoom,
} from "./socket.js";
import { actions } from "./state.js";
import { initUtils } from "./utils.js";

// Wire cross-module action hooks before initializing components
actions.closeAttachMenu = closeAttachMenu;
actions.clearReplyBar = clearReplyBar;
actions.switchToRoom = switchToRoom;
actions.openAliasModal = openAliasModal;
actions.openInChatSearch = openInChatSearch;
actions.openCreatePollModal = openCreatePollModal;
actions.rerenderCurrentRoomMessages = rerenderCurrentRoomMessages;
actions.renderPoll = renderPoll;
actions.updateTypingDisplay = updateTypingDisplay;
actions.disconnectSocketSilently = disconnectSocketSilently;
actions.setAuthMode = setAuthMode;
actions.bootApp = bootApp;

// Initialize all modules
initUtils();
initModals();
initAuth();
initSocket();
initSidebar();
initMessages();
initMedia();
initPolls();
initProfileAndAliases();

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
