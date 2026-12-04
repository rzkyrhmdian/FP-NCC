import {
  aliasErrorEl,
  aliasForm,
  aliasInput,
  aliasModal,
  aliasOwnerHandleEl,
  aliasPreviewAvatarEl,
  aliasPreviewHandleEl,
  aliasPreviewNameEl,
  aliasSelectGroupEl,
  aliasTargetAvatarEl,
  aliasTargetCardEl,
  aliasTargetDisplayEl,
  aliasTargetInput,
  aliasTargetUsernameEl,
  authUsernameInput,
  avatarFileInput,
  avatarSwatchBtns,
  cancelProfileBtn,
  closeAliasModalBtn,
  closeProfileModalBtn,
  logoutBtn,
  manageAliasesBtn,
  openProfileBtn,
  profileAvatarCamBtn,
  profileAvatarPreviewEl,
  profileDisplayNameInput,
  profileErrorEl,
  profileForm,
  profileModal,
  profileNewPasswordInput,
  profileUsernameInput,
  removeAvatarBtn,
  resetAliasBtn,
  saveAliasBtn,
  saveProfileBtn,
  savedAliasesCountEl,
  savedAliasesListEl,
  toggleProfilePwBtn,
  uploadAvatarBtn,
} from "./dom.js";
import { compressAvatarFile } from "./media.js";
import {
  closeModal,
  closeRightInfoPanel,
  closeSidebar,
  openModal,
} from "./modals.js";
import { refreshAllDisplayedIdentities } from "./sidebar.js";
import { actions, state } from "./state.js";
import {
  apiJson,
  clearInlineError,
  getInitials,
  renderAvatar,
  setActiveTopView,
  setPasswordToggleState,
  showInlineError,
} from "./utils.js";

export function renderSavedAliasesList() {
  savedAliasesListEl.replaceChildren();
  const entries = Object.entries(state.currentUser?.aliases || {});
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

export function updateAliasPreview() {
  const target = state.selectedAliasTarget ||
    aliasTargetInput.value.trim().toLowerCase() ||
    "pengguna";
  const typed = aliasInput.value.trim();
  const prof = state.profilesMap.get(target);
  const previewName = typed || prof?.displayName || target;
  aliasPreviewNameEl.textContent = previewName;
  aliasPreviewHandleEl.textContent = `@${target}`;
  renderAvatar(aliasPreviewAvatarEl, target, previewName);
}

export function openAliasModal(
  targetUsername = "",
  opener = document.activeElement,
) {
  if (!state.currentUser) return;
  clearInlineError(aliasErrorEl);
  aliasOwnerHandleEl.textContent = `@${state.currentUser.username}`;
  state.selectedAliasTarget = targetUsername
    ? targetUsername.toLowerCase()
    : "";

  if (state.selectedAliasTarget) {
    aliasTargetCardEl.hidden = false;
    aliasSelectGroupEl.hidden = true;
    const prof = state.profilesMap.get(state.selectedAliasTarget);
    aliasTargetUsernameEl.textContent =
      `Username asli: @${state.selectedAliasTarget}`;
    aliasTargetDisplayEl.textContent = prof?.displayName
      ? `Nama tampilan bawaan: ${prof.displayName}`
      : "Pengguna chat";
    renderAvatar(aliasTargetAvatarEl, state.selectedAliasTarget);
    aliasInput.value =
      state.currentUser.aliases?.[state.selectedAliasTarget] || "";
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
    state.selectedAliasTarget ? aliasInput : aliasTargetInput,
    opener,
  );
}

export async function submitAliasUpdate(targetUsername, aliasValue) {
  if (!state.currentUser) return false;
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

  state.currentUser.aliases = res.data.aliases || {};
  renderSavedAliasesList();
  refreshAllDisplayedIdentities();
  return true;
}

export function selectAvatarSwatch(color) {
  state.selectedAvatarColor = color;
  for (const btn of avatarSwatchBtns) {
    const isMatch = btn.dataset.color === color;
    btn.setAttribute("aria-checked", String(isMatch));
    btn.textContent = isMatch && state.currentUser
      ? getInitials(state.currentUser.displayName)
      : "";
  }
  if (state.currentUser && !state.currentUser.avatarUrl) {
    profileAvatarPreviewEl.style.backgroundColor = color;
  }
}

export function openProfileModal(opener = document.activeElement) {
  if (!state.currentUser) return;
  clearInlineError(profileErrorEl);
  profileUsernameInput.value = `@${state.currentUser.username}`;
  profileDisplayNameInput.value = state.currentUser.displayName;
  profileNewPasswordInput.value = "";
  setPasswordToggleState(toggleProfilePwBtn, profileNewPasswordInput, false);
  renderAvatar(profileAvatarPreviewEl, state.currentUser.username);
  selectAvatarSwatch(state.currentUser.avatarColor || "#3730A3");
  removeAvatarBtn.disabled = !state.currentUser.avatarUrl;
  openModal(profileModal, profileDisplayNameInput, opener);
}

export function initProfileAndAliases() {
  aliasInput.addEventListener("input", () => {
    clearInlineError(aliasErrorEl);
    updateAliasPreview();
  });

  aliasTargetInput.addEventListener("input", () => {
    clearInlineError(aliasErrorEl);
    const candidate = aliasTargetInput.value.trim().toLowerCase();
    if (
      candidate &&
      state.currentUser?.aliases?.[candidate] &&
      !aliasInput.value
    ) {
      aliasInput.value = state.currentUser.aliases[candidate];
    }
    updateAliasPreview();
  });

  aliasForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const target = (state.selectedAliasTarget || aliasTargetInput.value)
      .trim()
      .toLowerCase();
    if (!target) {
      showInlineError(
        aliasErrorEl,
        "Masukkan username target terlebih dahulu.",
      );
      aliasTargetInput.focus();
      return;
    }
    if (target === state.currentUser?.username) {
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
    const target = (state.selectedAliasTarget || aliasTargetInput.value)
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

  for (const btn of avatarSwatchBtns) {
    btn.addEventListener("click", () => {
      if (btn.dataset.color) {
        selectAvatarSwatch(btn.dataset.color);
      }
    });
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
    if (!file || !state.currentUser) return;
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

      state.currentUser = res.data.user;
      renderAvatar(profileAvatarPreviewEl, state.currentUser.username);
      removeAvatarBtn.disabled = !state.currentUser.avatarUrl;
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
    if (!state.currentUser || !state.currentUser.avatarUrl) return;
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

    state.currentUser = res.data.user;
    renderAvatar(profileAvatarPreviewEl, state.currentUser.username);
    selectAvatarSwatch(state.currentUser.avatarColor);
    refreshAllDisplayedIdentities();
  });

  profileForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.currentUser) return;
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
        avatarColor: state.selectedAvatarColor,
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

    state.currentUser = res.data.user;
    refreshAllDisplayedIdentities();
    closeModal(profileModal);
  });

  logoutBtn.addEventListener("click", async () => {
    actions.disconnectSocketSilently?.();
    await apiJson("/api/auth/logout", { method: "POST" });
    state.currentUser = null;
    closeModal(profileModal);
    actions.setAuthMode?.("login");
    setActiveTopView("auth");
    authUsernameInput.focus();
  });
}
