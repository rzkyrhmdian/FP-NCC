import {
  cancelPollBtn,
  closePollModalBtn,
  pinnedPollEl,
  pollAllowMultipleInput,
  pollErrorEl,
  pollForm,
  pollModal,
  pollOptionCountEl,
  pollOptionsListEl,
  pollQuestionInput,
} from "./dom.js";
import { closeModal, openModal } from "./modals.js";
import { MAX_POLL_OPTIONS, state } from "./state.js";
import {
  clearInlineError,
  resolveDisplayNameRaw,
  showInlineError,
} from "./utils.js";

export function clearPoll() {
  state.activePollId = null;
  state.isPollCollapsed = false;
  state.currentRoomPoll = null;
  pinnedPollEl.replaceChildren();
  pinnedPollEl.hidden = true;
}

export function collectPollOptionsFromInputs() {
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

export function updatePollOptionCounter() {
  const options = collectPollOptionsFromInputs();
  pollOptionCountEl.textContent = `${options.length}/${MAX_POLL_OPTIONS}`;
}

export function syncPollRowButtons() {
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

export function createPollOptionRow(initialValue = "") {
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

export function resetCreatePollForm() {
  pollForm.reset();
  pollAllowMultipleInput.checked = false;
  pollOptionsListEl.replaceChildren(
    createPollOptionRow(""),
    createPollOptionRow(""),
  );
  updatePollOptionCounter();
  syncPollRowButtons();
}

export function openCreatePollModal(opener) {
  clearInlineError(pollErrorEl);
  resetCreatePollForm();
  openModal(pollModal, pollQuestionInput, opener);
}

export function closeCreatePollModal() {
  closeModal(pollModal);
  clearInlineError(pollErrorEl);
}

export function getUserVoteOptions(poll) {
  const chosen = new Set();
  if (!poll || !poll.votes || !state.currentUser) return chosen;
  for (const [option, voters] of Object.entries(poll.votes)) {
    if (Array.isArray(voters) && voters.includes(state.currentUser.username)) {
      chosen.add(option);
    }
  }
  return chosen;
}

export function renderInlinePollCard(container, poll) {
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
        !state.socket ||
        state.socket.readyState !== WebSocket.OPEN
      ) {
        return;
      }
      state.socket.send(
        JSON.stringify({
          event: "vote",
          option,
          room: state.currentRoom,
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

  if (
    !isClosed &&
    state.currentUser &&
    poll.createdBy === state.currentUser.username
  ) {
    const footer = document.createElement("div");
    footer.className = "inline-poll-footer";
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "inline-poll-close-btn";
    closeBtn.textContent = "Tutup Polling";
    closeBtn.onclick = () => {
      if (!state.socket || state.socket.readyState !== WebSocket.OPEN) return;
      state.socket.send(
        JSON.stringify({
          event: "close-poll",
          room: state.currentRoom,
          pollId: poll.id,
        }),
      );
    };
    footer.appendChild(closeBtn);
    card.appendChild(footer);
  }

  container.appendChild(card);
}

export function renderPoll(poll) {
  state.currentRoomPoll = poll;
  if (poll.id !== state.activePollId) {
    state.activePollId = poll.id;
    state.isPollCollapsed = globalThis.innerWidth < 640;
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
  meta.textContent = `Oleh ${
    resolveDisplayNameRaw(poll.createdBy)
  } | ${modeLabel} | ${totalVotes} suara`;

  titleGroup.appendChild(questionRow);
  titleGroup.appendChild(meta);

  const actions = document.createElement("div");
  actions.className = "poll-header-actions";

  if (
    !isClosed &&
    state.currentUser &&
    poll.createdBy === state.currentUser.username
  ) {
    const closePollBtn = document.createElement("button");
    closePollBtn.type = "button";
    closePollBtn.className = "poll-close-btn";
    closePollBtn.textContent = "Tutup Polling";
    closePollBtn.onclick = () => {
      if (!state.socket || state.socket.readyState !== WebSocket.OPEN) return;
      state.socket.send(
        JSON.stringify({ event: "close-poll", room: state.currentRoom }),
      );
    };
    actions.appendChild(closePollBtn);
  }

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "poll-toggle-btn";
  toggleBtn.setAttribute("aria-expanded", String(!state.isPollCollapsed));
  toggleBtn.textContent = state.isPollCollapsed ? "Tampilkan" : "Sembunyikan";
  toggleBtn.onclick = () => {
    state.isPollCollapsed = !state.isPollCollapsed;
    renderPoll(poll);
  };
  actions.appendChild(toggleBtn);

  header.appendChild(titleGroup);
  header.appendChild(actions);
  box.appendChild(header);

  if (!state.isPollCollapsed) {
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
          !state.socket ||
          state.socket.readyState !== WebSocket.OPEN
        ) {
          return;
        }
        state.socket.send(
          JSON.stringify({
            event: "vote",
            option,
            room: state.currentRoom,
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

export function initPolls() {
  pollQuestionInput.addEventListener("input", () => clearInlineError(pollErrorEl));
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
      showInlineError(pollErrorEl, "Isi minimal 2 opsi pilihan yang unik.");
      const firstEmpty = [
        ...pollOptionsListEl.querySelectorAll(".poll-editor-input"),
      ].find((inp) => !inp.value.trim());
      (firstEmpty || pollOptionsListEl.querySelector(".poll-editor-input"))
        ?.focus();
      return;
    }
    if (options.length > MAX_POLL_OPTIONS) {
      showInlineError(
        pollErrorEl,
        `Maksimal ${MAX_POLL_OPTIONS} opsi per polling.`,
      );
      return;
    }

    if (state.socket && state.socket.readyState === WebSocket.OPEN) {
      state.socket.send(
        JSON.stringify({
          event: "create-poll",
          question,
          options,
          allowMultiple,
          room: state.currentRoom,
        }),
      );
      resetCreatePollForm();
      closeCreatePollModal();
    }
  };
}
