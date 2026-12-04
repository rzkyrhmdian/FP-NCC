import {
  aliasModal,
  closeInfoPanelBtn,
  closeLightboxBtn,
  imageModal,
  lightboxModal,
  menuToggleBtn,
  pollModal,
  profileModal,
  rightInfoPanelEl,
  roomModal,
  sidebarBackdrop,
  sidebarEl,
  sidebarSearchInput,
  toggleInfoBtn,
} from "./dom.js";
import { state } from "./state.js";

export function getOpenModal() {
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

export function getFocusableElements(container) {
  return [...container.querySelectorAll(
    'button:not([disabled]):not([hidden]), input:not([disabled]):not([hidden]), [tabindex]:not([tabindex="-1"])',
  )].filter((el) => el.offsetParent !== null);
}

export function trapFocusInModal(modalEl, event) {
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

export function openModal(modalEl, focusEl, openerEl = document.activeElement) {
  state.modalOpenerEl = openerEl instanceof HTMLElement ? openerEl : null;
  modalEl.hidden = false;
  focusEl?.focus();
}

export function closeModal(modalEl) {
  if (modalEl.hidden) return;
  modalEl.hidden = true;
  if (state.modalOpenerEl && state.modalOpenerEl.isConnected) {
    state.modalOpenerEl.focus();
  }
  state.modalOpenerEl = null;
}

export function syncDrawerBackdrop() {
  const leftOpen = sidebarEl.classList.contains("open");
  const rightOpen = rightInfoPanelEl.classList.contains("open");
  sidebarBackdrop.hidden = !(leftOpen || rightOpen);
}

export function syncRightPanelAria() {
  const isWide = globalThis.innerWidth >= 1280;
  const isExpanded = isWide
    ? state.isRightPanelDesktopOpen &&
      !rightInfoPanelEl.classList.contains("collapsed")
    : rightInfoPanelEl.classList.contains("open");
  toggleInfoBtn.setAttribute("aria-expanded", String(isExpanded));
}

export function openSidebar() {
  rightInfoPanelEl.classList.remove("open");
  sidebarEl.classList.add("open");
  syncDrawerBackdrop();
  menuToggleBtn.setAttribute("aria-expanded", "true");
  syncRightPanelAria();
  sidebarSearchInput.focus();
}

export function closeSidebar(restoreFocus = false) {
  if (!sidebarEl.classList.contains("open")) return;
  sidebarEl.classList.remove("open");
  syncDrawerBackdrop();
  menuToggleBtn.setAttribute("aria-expanded", "false");
  if (restoreFocus) {
    menuToggleBtn.focus();
  }
}

export function openRightInfoPanel() {
  if (globalThis.innerWidth >= 1280) {
    state.isRightPanelDesktopOpen = true;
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

export function closeRightInfoPanel(restoreFocus = false) {
  if (globalThis.innerWidth >= 1280) {
    state.isRightPanelDesktopOpen = false;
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

export function closeAllDrawers(restoreFocus = false) {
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

export function initModals() {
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
      rightInfoPanelEl.classList.toggle(
        "collapsed",
        !state.isRightPanelDesktopOpen,
      );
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

  closeLightboxBtn.addEventListener("click", () => closeModal(lightboxModal));
  lightboxModal.addEventListener("click", (e) => {
    if (e.target === lightboxModal) closeModal(lightboxModal);
  });
}
