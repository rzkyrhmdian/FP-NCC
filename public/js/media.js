import {
  attachBtn,
  attachMenuEl,
  cancelImageBtn,
  changeImageBtn,
  closeImageModalBtn,
  confirmSendImageBtn,
  imageCaptionInput,
  imageCompMetaEl,
  imageCompressionBannerEl,
  imageFileInput,
  imageModal,
  imageOrigMetaEl,
  imagePreviewImg,
  imageSendForm,
  imageUploadErrorEl,
  menuCreatePollBtn,
  menuSendImageBtn,
} from "./dom.js";
import { closeModal, openModal } from "./modals.js";
import { openCreatePollModal } from "./polls.js";
import {
  AVATAR_SIZE_PX,
  MAX_CHAT_IMAGE_DIM,
  MAX_COMPRESSED_CHAT_BYTES,
  MAX_RAW_AVATAR_BYTES,
  MAX_RAW_CHAT_IMAGE_BYTES,
  actions,
  state,
} from "./state.js";
import {
  apiJson,
  clearInlineError,
  formatBytes,
  showInlineError,
  showToast,
} from "./utils.js";

export function openAttachMenu() {
  attachMenuEl.hidden = false;
  attachBtn.setAttribute("aria-expanded", "true");
  menuSendImageBtn.focus();
}

export function closeAttachMenu(restoreFocus = false) {
  if (attachMenuEl.hidden) return;
  attachMenuEl.hidden = true;
  attachBtn.setAttribute("aria-expanded", "false");
  if (restoreFocus) {
    attachBtn.focus();
  }
}

export function loadImageFromFile(file) {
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

export function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export async function compressChatImage(file) {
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

export async function compressAvatarFile(file) {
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

export function clearPendingImage() {
  if (state.pendingImageUpload?.previewUrl) {
    URL.revokeObjectURL(state.pendingImageUpload.previewUrl);
  }
  state.pendingImageUpload = null;
  imagePreviewImg.src = "";
}

export function closeImageSendModal() {
  closeModal(imageModal);
  clearPendingImage();
  clearInlineError(imageUploadErrorEl);
}

export function initMedia() {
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

  imageFileInput.addEventListener("change", async () => {
    const file = imageFileInput.files?.[0];
    if (!file) return;
    clearInlineError(imageUploadErrorEl);

    try {
      const result = await compressChatImage(file);
      clearPendingImage();
      const previewUrl = URL.createObjectURL(result.blob);
      state.pendingImageUpload = { ...result, previewUrl };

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
          `Ukuran melebihi batas. Gambar dikompresi otomatis (hemat ${savedPct}%) agar cepat dimuat di room #${state.currentRoom}.`;
      } else {
        imageCompressionBannerEl.textContent =
          `Ukuran gambar sudah memenuhi batas maksimal (<= 1280px dan <= 500 KB) untuk room #${state.currentRoom}.`;
      }

      imageCaptionInput.value = "";
      openModal(imageModal, imageCaptionInput, attachBtn);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal memproses gambar.");
    }
  });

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
    if (
      !state.pendingImageUpload ||
      !state.socket ||
      state.socket.readyState !== WebSocket.OPEN
    ) {
      return;
    }
    clearInlineError(imageUploadErrorEl);
    confirmSendImageBtn.disabled = true;

    try {
      const fd = new FormData();
      const ext = state.pendingImageUpload.mimeType.includes("png")
        ? "png"
        : state.pendingImageUpload.mimeType.includes("jpeg")
          ? "jpg"
          : "webp";
      fd.append("file", state.pendingImageUpload.blob, `image.${ext}`);
      fd.append("width", String(state.pendingImageUpload.width));
      fd.append("height", String(state.pendingImageUpload.height));
      fd.append(
        "originalSizeBytes",
        String(state.pendingImageUpload.originalSizeBytes),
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
        room: state.currentRoom,
        ...(state.activeReply ? { replyToId: state.activeReply.id } : {}),
      };
      actions.clearReplyBar?.();
      state.socket.send(JSON.stringify(payload));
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
}
