import {
  authDisplayNameGroup,
  authDisplayNameInput,
  authErrorEl,
  authForm,
  authPasswordInput,
  authRememberInput,
  authSubmitBtn,
  authSubtitleEl,
  authSwitchHintEl,
  authTitleEl,
  authUsernameInput,
  gateErrorEl,
  gateForm,
  gatePasswordInput,
  gateSubmitBtn,
  lockPageBtn,
  lockPageMobileBtn,
  profileNewPasswordInput,
  tabLoginBtn,
  tabRegisterBtn,
  toggleAuthPwBtn,
  toggleGatePwBtn,
  toggleProfilePwBtn,
} from "./dom.js";
import { renderRoomMediaList } from "./messages.js";
import { connectSocket, disconnectSocketSilently } from "./socket.js";
import { state } from "./state.js";
import {
  apiJson,
  clearInlineError,
  setActiveTopView,
  showInlineError,
  updateHeaderUser,
  wirePasswordToggle,
} from "./utils.js";

export function setAuthMode(mode) {
  state.authMode = mode;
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

export function enterWorkspace(user) {
  state.currentUser = user;
  state.profilesMap.set(user.username, {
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

export async function bootApp() {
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
    state.currentUser = null;
    setActiveTopView("gate");
    gatePasswordInput.focus();
    return;
  }

  if (!res.data.authenticated || !res.data.user) {
    state.currentUser = null;
    setAuthMode("login");
    setActiveTopView("auth");
    authUsernameInput.focus();
    return;
  }

  enterWorkspace(res.data.user);
}

export async function handleLockPage() {
  disconnectSocketSilently();
  await apiJson("/api/gate/lock", { method: "POST" });
  state.currentUser = null;
  authForm.reset();
  setActiveTopView("gate");
  gatePasswordInput.focus();
}

export function initAuth() {
  wirePasswordToggle(toggleGatePwBtn, gatePasswordInput);
  wirePasswordToggle(toggleAuthPwBtn, authPasswordInput);
  wirePasswordToggle(toggleProfilePwBtn, profileNewPasswordInput);

  tabLoginBtn.addEventListener("click", () => setAuthMode("login"));
  tabRegisterBtn.addEventListener("click", () => setAuthMode("register"));

  gateForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearInlineError(gateErrorEl);
    const password = gatePasswordInput.value;
    if (!password) {
      showInlineError(
        gateErrorEl,
        "Masukkan kata sandi halaman terlebih dahulu.",
      );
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
    const endpoint = state.authMode === "register"
      ? "/api/auth/register"
      : "/api/auth/login";
    const res = await apiJson(endpoint, {
      method: "POST",
      body: JSON.stringify({
        username,
        password,
        displayName: state.authMode === "register" ? displayName : undefined,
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
}
