"use strict";

const ticketList = document.querySelector("[data-ticket-list]");
const ticketEmptyState = document.querySelector("[data-ticket-empty]");
const ticketStatus = document.querySelector("[data-tickets-status]");
const ticketHeading = document.querySelector("#tickets-heading");
const ticketDeleteDialog = document.querySelector("[data-ticket-delete-dialog]");
const ticketDeleteCode = document.querySelector("[data-ticket-delete-code]");
const ticketDeleteConfirm = document.querySelector("[data-ticket-delete-confirm]");
const ticketDeleteCancel = document.querySelector("[data-ticket-delete-cancel]");
const ticketStorageKey = "galaxyCinemaSampleTickets";
const sessionTicketFallbackKey = "galaxyCinemaSampleTicketsFallback";
let sampleTickets = [];
let pendingTicket = null;
let deleteTrigger = null;

function isValidSampleTicket(ticket) {
  return Boolean(
    ticket &&
    typeof ticket.code === "string" && /^GC-DEMO-[A-Z0-9]{6}$/.test(ticket.code) &&
    typeof ticket.showtimeId === "string" && ticket.showtimeId.length > 0 &&
    typeof ticket.filmTitle === "string" && ticket.filmTitle.length > 0 &&
    typeof ticket.cinemaName === "string" && ticket.cinemaName.length > 0 &&
    typeof ticket.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(ticket.date) &&
    typeof ticket.showtime === "string" && /^\d{2}:\d{2}$/.test(ticket.showtime) &&
    Array.isArray(ticket.seats) && ticket.seats.length > 0 &&
    ticket.seats.every((seat) => typeof seat === "string" && /^([A-E][1-8]|F[1-4])$/.test(seat)) &&
    Number.isFinite(ticket.totalVnd) && ticket.totalVnd >= 0
  );
}

function formatTicketDate(value) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatTicketMoney(value) {
  return `${new Intl.NumberFormat("vi-VN").format(value)} đồng`;
}

function createTicketField(label, value, className = "") {
  const item = document.createElement("div");
  if (className) item.className = className;
  const term = document.createElement("dt");
  term.textContent = label;
  const description = document.createElement("dd");
  description.textContent = value;
  item.append(term, description);
  return item;
}

function createTicketCard(ticket) {
  const card = document.createElement("article");
  card.className = "ticket-card";
  card.dataset.reveal = "";

  const header = document.createElement("header");
  header.className = "ticket-card-header";
  const codeLabel = document.createElement("p");
  codeLabel.className = "ticket-code-label";
  codeLabel.textContent = "Mã vé";
  const code = document.createElement("strong");
  code.className = "ticket-code";
  code.textContent = ticket.code;
  const sampleLabel = document.createElement("p");
  sampleLabel.className = "ticket-sample-label";
  sampleLabel.textContent = "VÉ MẪU, không phải vé thật, không giữ chỗ tại rạp";
  header.append(codeLabel, code, sampleLabel);

  const details = document.createElement("dl");
  details.className = "ticket-details";
  const seatDetails = new Map(
    (Array.isArray(ticket.seatDetails) ? ticket.seatDetails : [])
      .filter((seat) => seat && typeof seat.id === "string" && typeof seat.seatType === "string")
      .map((seat) => [seat.id, seat.seatType]),
  );
  const seatText = ticket.seats
    .map((seat) => seatDetails.get(seat) === "Ghế đôi" ? `${seat} (Ghế đôi)` : seat)
    .join(", ");
  details.append(
    createTicketField("Phim", ticket.filmTitle),
    createTicketField("Rạp", ticket.cinemaName),
    createTicketField("Ngày", formatTicketDate(ticket.date)),
    createTicketField("Suất", ticket.showtime),
    createTicketField("Ghế", seatText),
    createTicketField("Tổng tiền", formatTicketMoney(ticket.totalVnd), "ticket-total-field"),
  );

  const actions = document.createElement("div");
  actions.className = "ticket-card-actions";
  const deleteButton = document.createElement("button");
  deleteButton.className = "ticket-delete-trigger";
  deleteButton.type = "button";
  deleteButton.textContent = "Xóa vé";
  deleteButton.setAttribute("aria-label", `Xóa vé ${ticket.code}`);
  deleteButton.addEventListener("click", () => openDeleteDialog(ticket, deleteButton));
  actions.append(deleteButton);

  card.append(header, details, actions);
  return card;
}

function renderSampleTickets() {
  ticketList.replaceChildren(...sampleTickets.map(createTicketCard));
  ticketEmptyState.hidden = sampleTickets.length > 0;
}

function readTicketStorage(storageName) {
  try {
    const storedValue = window[storageName].getItem(ticketStorageKey);
    if (!storedValue) return [];
    const parsedValue = JSON.parse(storedValue);
    return Array.isArray(parsedValue) ? parsedValue.filter(isValidSampleTicket) : [];
  } catch {
    return null;
  }
}

function getSampleTicketsFromStorage() {
  const localTickets = readTicketStorage("localStorage");
  const sessionTickets = readTicketStorage("sessionStorage");
  let sessionFallbackIsAuthoritative = false;
  try {
    sessionFallbackIsAuthoritative = window.sessionStorage.getItem(sessionTicketFallbackKey) === "true";
  } catch {
  }
  if (sessionFallbackIsAuthoritative && sessionTickets !== null) return sessionTickets;
  return localTickets ?? sessionTickets;
}

function readSampleTickets() {
  const storedTickets = getSampleTicketsFromStorage();
  if (storedTickets === null) {
    ticketStatus.textContent = "Trình duyệt đang chặn lưu trữ nên không thể đọc vé mẫu. Hãy bật lưu trữ trang web rồi tải lại.";
    ticketStatus.hidden = false;
    ticketStatus.classList.add("is-error");
    ticketEmptyState.hidden = true;
    return false;
  }

  sampleTickets = storedTickets
    .sort((first, second) => {
      const firstDate = Date.parse(first.createdAt ?? "") || 0;
      const secondDate = Date.parse(second.createdAt ?? "") || 0;
      return secondDate - firstDate;
    });
  return true;
}

function openDeleteDialog(ticket, trigger) {
  pendingTicket = ticket;
  deleteTrigger = trigger;
  ticketDeleteCode.textContent = ticket.code;
  ticketDeleteDialog.showModal();
}

function closeDeleteDialog() {
  if (ticketDeleteDialog.open) ticketDeleteDialog.close();
  pendingTicket = null;
  if (deleteTrigger?.isConnected) deleteTrigger.focus({ preventScroll: true });
  else ticketHeading.focus({ preventScroll: true });
}

function deletePendingTicket() {
  if (!pendingTicket) return;
  const updatedTickets = sampleTickets.filter((ticket) => ticket !== pendingTicket);
  let localSaved = false;
  let sessionSaved = false;
  try {
    window.localStorage.setItem(ticketStorageKey, JSON.stringify(updatedTickets));
    localSaved = true;
  } catch {
  }
  try {
    window.sessionStorage.setItem(ticketStorageKey, JSON.stringify(updatedTickets));
    sessionSaved = true;
  } catch {
  }
  try {
    if (localSaved) window.sessionStorage.removeItem(sessionTicketFallbackKey);
    else if (sessionSaved) window.sessionStorage.setItem(sessionTicketFallbackKey, "true");
  } catch {
  }
  if (!localSaved && !sessionSaved) {
    ticketStatus.textContent = "Không thể xóa vé vì trình duyệt đang chặn lưu trữ. Vé vẫn được giữ nguyên.";
    ticketStatus.hidden = false;
    ticketStatus.classList.add("is-error");
    ticketDeleteDialog.close();
    pendingTicket = null;
    deleteTrigger?.focus({ preventScroll: true });
    return;
  }

  sampleTickets = updatedTickets;
  ticketStatus.textContent = "Đã xóa vé mẫu. Ghế thuộc suất chiếu này đã được mở lại.";
  ticketStatus.hidden = false;
  ticketStatus.classList.remove("is-error");
  ticketDeleteDialog.close();
  pendingTicket = null;
  deleteTrigger = null;
  renderSampleTickets();
  ticketHeading.focus({ preventScroll: true });
}

ticketDeleteConfirm.addEventListener("click", deletePendingTicket);
ticketDeleteCancel.addEventListener("click", closeDeleteDialog);
ticketDeleteDialog.addEventListener("cancel", () => {
  pendingTicket = null;
});

if (readSampleTickets()) renderSampleTickets();
