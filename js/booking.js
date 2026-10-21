"use strict";
const bookingSection = document.querySelector("#dat-ve");
const bookingFlow = bookingSection?.querySelector("[data-booking-flow]");
const bookingFilmSelect = bookingSection?.querySelector('[data-booking-select="film"]');
const bookingCinemaSelect = bookingSection?.querySelector('[data-booking-select="cinema"]');
const bookingDateSelect = bookingSection?.querySelector('[data-booking-select="date"]');
const bookingShowtimeSelect = bookingSection?.querySelector('[data-booking-select="showtime"]');
const bookingSelects = [bookingFilmSelect, bookingCinemaSelect, bookingDateSelect, bookingShowtimeSelect];
const bookingProgressButtons = bookingSection
  ? [...bookingSection.querySelectorAll("[data-booking-go-step]")]
  : [];
const bookingStepPanels = bookingSection
  ? [...bookingSection.querySelectorAll("[data-booking-step-panel]")]
  : [];
const bookingBackButton = bookingSection?.querySelector("[data-booking-back]");
const bookingNextButton = bookingSection?.querySelector("[data-booking-next]");
const bookingStatus = bookingSection?.querySelector("[data-booking-status]");
const bookingPriceList = bookingSection?.querySelector("[data-booking-prices]");
const seatMapHost = bookingSection?.querySelector("[data-seat-map]");
const bookingTotalOutput = bookingSection?.querySelector("[data-booking-total]");
const bookingConfirmButton = bookingSection?.querySelector("[data-booking-confirm]");
const bookingConfirmCloseButton = bookingSection?.querySelector("[data-booking-confirm-close]");
const bookingConfirmation = bookingSection?.querySelector("[data-booking-confirmation]");
const bookingTicketCode = bookingSection?.querySelector("[data-booking-ticket-code]");
const bookingState = {
  filmId: "",
  cinemaId: "",
  date: "",
  showtimeId: "",
  selectedSeatIds: [],
  sampleTicket: null,
};
const sampleTicketStorageKey = "galaxyCinemaSampleTickets";
const sessionTicketFallbackKey = "galaxyCinemaSampleTicketsFallback";
const bookingQuery = new URLSearchParams(window.location.search);
let hasInvalidBookingLink = false;
if (bookingQuery.has("phim")) {
  const requestedFilmId = bookingQuery.get("phim");
  if (films.some((film) => film.id === requestedFilmId)) {
    bookingState.filmId = requestedFilmId;
  } else {
    hasInvalidBookingLink = true;
  }
}
if (
  !bookingState.filmId &&
  ["rap", "ngay", "suat"].some((parameter) => bookingQuery.has(parameter))
) {
  hasInvalidBookingLink = true;
}

let currentBookingStep = 0;
let highestUnlockedBookingStep = 0;

const regularSeatPrice = ticketPrices.find((price) => price.seatType === "Ghế thường")?.priceVnd ?? 0;
const vipSeatPrice = ticketPrices.find((price) => price.seatType === "Ghế VIP")?.priceVnd ?? 0;
const doubleSeatPrice = ticketPrices.find((price) => price.seatType === "Ghế đôi")?.priceVnd ?? 0;
const bookingSeatRows = [
  { row: "A", count: 8, seatType: "Ghế thường", priceVnd: regularSeatPrice },
  { row: "B", count: 8, seatType: "Ghế thường", priceVnd: regularSeatPrice },
  { row: "C", count: 8, seatType: "Ghế thường", priceVnd: regularSeatPrice },
  { row: "D", count: 8, seatType: "Ghế VIP", priceVnd: vipSeatPrice },
  { row: "E", count: 8, seatType: "Ghế VIP", priceVnd: vipSeatPrice },
  { row: "F", count: 4, seatType: "Ghế đôi", priceVnd: doubleSeatPrice },
];
const bookingSeatData = bookingSeatRows.flatMap(({ row, count, seatType, priceVnd }) =>
  Array.from({ length: count }, (_, seatIndex) => {
    const id = `${row}${seatIndex + 1}`;
    return {
      id,
      row,
      seatType,
      priceVnd,
    };
  }),
);
const sessionSampleTickets = [];

function hashBookingValue(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 2246822507);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 3266489909);
  hash ^= hash >>> 16;
  return hash >>> 0;
}

function readSampleTicketStorage(storageName) {
  try {
    const savedValue = window[storageName].getItem(sampleTicketStorageKey);
    const savedTickets = savedValue ? JSON.parse(savedValue) : [];
    return Array.isArray(savedTickets)
      ? savedTickets.filter((ticket) => (
        ticket && typeof ticket.showtimeId === "string" && Array.isArray(ticket.seats)
      ))
      : [];
  } catch {
    return null;
  }
}

function getStoredSampleTickets() {
  const localTickets = readSampleTicketStorage("localStorage");
  const sessionTickets = readSampleTicketStorage("sessionStorage");
  let sessionFallbackIsAuthoritative = false;
  try {
    sessionFallbackIsAuthoritative = window.sessionStorage.getItem(sessionTicketFallbackKey) === "true";
  } catch {
  }
  if (sessionFallbackIsAuthoritative && sessionTickets !== null) return sessionTickets;
  return localTickets ?? sessionTickets ?? [];
}

function getAllSampleTickets() {
  const uniqueTickets = new Map();
  [...getStoredSampleTickets(), ...sessionSampleTickets].forEach((ticket) => {
    if (typeof ticket.code === "string") uniqueTickets.set(ticket.code, ticket);
  });
  return [...uniqueTickets.values()];
}

function reconcileSessionSampleTickets() {
  if (readSampleTicketStorage("localStorage") === null && readSampleTicketStorage("sessionStorage") === null) return;
  const storedCodes = new Set(getStoredSampleTickets().map((ticket) => ticket.code));
  const retainedTickets = sessionSampleTickets.filter((ticket) => storedCodes.has(ticket.code));
  sessionSampleTickets.splice(0, sessionSampleTickets.length, ...retainedTickets);
}

function getUnavailableBookingSeatIds(showtimeId) {
  const unavailableIds = new Set();
  if (!showtimeId) return unavailableIds;

  const tickets = getAllSampleTickets();
  tickets.forEach((ticket) => {
    if (ticket.showtimeId !== showtimeId) return;
    ticket.seats.forEach((seatId) => {
      if (typeof seatId === "string") unavailableIds.add(seatId);
    });
  });

  const candidates = bookingSeatData
    .map((seat) => ({
      id: seat.id,
      hash: hashBookingValue(`${showtimeId}|${seat.id}`),
    }))
    .sort((first, second) => first.hash - second.hash);
  const reservedCount = Math.min(
    candidates.length,
    Math.round(bookingSeatData.length * 0.16),
  );
  candidates.slice(0, reservedCount).forEach((seat) => unavailableIds.add(seat.id));
  return unavailableIds;
}

function formatBookingMoney(amount) {
  return `${new Intl.NumberFormat("vi-VN").format(amount)} đồng`;
}

function getSelectedBookingSeats() {
  return bookingSeatData.filter((seat) => bookingState.selectedSeatIds.includes(seat.id));
}

function getSelectedBookingTotal() {
  return getSelectedBookingSeats().reduce((total, seat) => total + seat.priceVnd, 0);
}

function setBookingSeatButtonState(button, seat, unavailableSeatIds) {
  const isUnavailable = unavailableSeatIds.has(seat.id);
  const isSelected = !isUnavailable && bookingState.selectedSeatIds.includes(seat.id);
  const stateText = isUnavailable ? "không khả dụng" : isSelected ? "đã chọn" : "trống";
  button.classList.toggle("is-selected", isSelected);
  button.classList.toggle("is-unavailable", isUnavailable);
  button.classList.toggle("is-double-seat", seat.seatType === "Ghế đôi");
  button.disabled = isUnavailable;
  button.setAttribute("aria-pressed", String(isSelected));
  button.setAttribute(
    "aria-label",
    isUnavailable
      ? `Ghế ${seat.id}, ${seat.seatType.toLowerCase()}, không khả dụng.`
      : `Ghế ${seat.id}, ${seat.seatType}, ${formatBookingMoney(seat.priceVnd)} giá minh họa, ${stateText}.`,
  );
  button.querySelector(".seat-state-symbol").textContent = isUnavailable
    ? "×"
    : isSelected ? "✓" : "○";
}

function createBookingSeatMap() {
  if (!seatMapHost) return;

  const fragment = document.createDocumentFragment();
  const unavailableSeatIds = getUnavailableBookingSeatIds(bookingState.showtimeId);
  bookingSeatRows.forEach(({ row: rowName, seatType }) => {
    const row = document.createElement("div");
    row.className = "seat-map-row";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", `Hàng ghế ${rowName}, ${seatType}`);

    const rowLabel = document.createElement("span");
    rowLabel.className = "seat-row-label";
    rowLabel.setAttribute("aria-hidden", "true");
    rowLabel.textContent = rowName;
    row.append(rowLabel);

    bookingSeatData
      .filter((seat) => seat.row === rowName)
      .forEach((seat) => {
        const button = document.createElement("button");
        button.className = "seat-button";
        button.type = "button";
        button.dataset.seatId = seat.id;

        const number = document.createElement("span");
        number.className = "seat-number";
        number.textContent = seat.id.slice(1);

        const symbol = document.createElement("span");
        symbol.className = "seat-state-symbol";
        symbol.setAttribute("aria-hidden", "true");

        button.append(number, symbol);
        setBookingSeatButtonState(button, seat, unavailableSeatIds);
        row.append(button);
      });

    fragment.append(row);
  });
  seatMapHost.replaceChildren(fragment);
}

function formatBookingDate(dateValue) {
  if (!dateValue) return "";
  const date = new Date(`${dateValue}T00:00:00`);
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function setBookingOptions(select, placeholder, options, selectedValue) {
  if (!select) return;

  const placeholderOption = document.createElement("option");
  placeholderOption.value = "";
  placeholderOption.textContent = placeholder;
  const optionElements = options.map(({ value, label }) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    return option;
  });
  select.replaceChildren(placeholderOption, ...optionElements);
  select.value = options.some((option) => option.value === selectedValue) ? selectedValue : "";
}

function renderBookingChoiceCards() {
  const choiceSelects = [
    ["cinema", bookingCinemaSelect],
    ["date", bookingDateSelect],
    ["showtime", bookingShowtimeSelect],
  ];

  choiceSelects.forEach(([choiceType, select]) => {
    const host = bookingSection?.querySelector(`[data-booking-choice-grid="${choiceType}"]`);
    if (!host || !select) return;

    const cards = [...select.options]
      .filter((option) => option.value)
      .map((option) => {
        const button = document.createElement("button");
        button.className = "booking-choice-card";
        button.type = "button";
        button.dataset.bookingChoice = choiceType;
        button.dataset.bookingChoiceValue = option.value;
        button.textContent = option.label;
        button.disabled = select.disabled;
        button.setAttribute("aria-pressed", String(select.value === option.value));
        return button;
      });

    host.replaceChildren(...cards);
  });
}

function getBookingCinemaOptions() {
  const availableCinemaIds = new Set(
    filmShowtimes
      .filter((screening) => screening.filmId === bookingState.filmId)
      .map((screening) => screening.cinemaId),
  );
  return cinemas
    .filter((cinema) => availableCinemaIds.has(cinema.id))
    .map((cinema) => ({ value: cinema.id, label: `${cinema.name} · ${cinema.city}` }));
}

function getBookingDateOptions() {
  const availableDates = [...new Set(
    filmShowtimes
      .filter((screening) => (
        screening.filmId === bookingState.filmId &&
        screening.cinemaId === bookingState.cinemaId
      ))
      .map((screening) => screening.date),
  )].sort();
  return availableDates.map((date) => ({ value: date, label: formatBookingDate(date) }));
}

function getSelectedBookingScreening() {
  return filmShowtimes.find((entry) => (
    entry.filmId === bookingState.filmId &&
    entry.cinemaId === bookingState.cinemaId &&
    entry.date === bookingState.date
  ));
}

function getBookingShowtimeOptions() {
  return (getSelectedBookingScreening()?.times ?? [])
    .map(({ id, time }) => ({ value: id, label: time }));
}

function getSelectedBookingShowtime() {
  return getSelectedBookingScreening()?.times.find((showtime) => (
    showtime.id === bookingState.showtimeId
  )) ?? null;
}

function applyBookingQueryParameters() {
  if (bookingQuery.has("rap")) {
    const requestedCinemaId = bookingQuery.get("rap");
    if (getBookingCinemaOptions().some((option) => option.value === requestedCinemaId)) {
      bookingState.cinemaId = requestedCinemaId;
    } else {
      hasInvalidBookingLink = true;
    }
  }
  if (bookingQuery.has("ngay")) {
    const requestedDate = bookingQuery.get("ngay");
    if (getBookingDateOptions().some((option) => option.value === requestedDate)) {
      bookingState.date = requestedDate;
    } else {
      hasInvalidBookingLink = true;
    }
  }
  if (bookingQuery.has("suat")) {
    const requestedShowtimeId = bookingQuery.get("suat");
    if (getBookingShowtimeOptions().some((option) => option.value === requestedShowtimeId)) {
      bookingState.showtimeId = requestedShowtimeId;
    } else {
      hasInvalidBookingLink = true;
    }
  }
  currentBookingStep = !bookingState.filmId ? 0
    : !bookingState.cinemaId ? 1
      : !bookingState.date ? 2
        : !bookingState.showtimeId ? 3 : 4;
  highestUnlockedBookingStep = currentBookingStep;
}

function renderBookingFlow(animateStepChange = false) {
  if (!bookingSection || !bookingFilmSelect) return;

  const availableFilms = films.map((film) => ({ value: film.id, label: film.title }));
  setBookingOptions(bookingFilmSelect, "Chọn phim", availableFilms, bookingState.filmId);

  let availabilityNotice = "";
  const cinemaOptions = getBookingCinemaOptions();
  if (bookingState.filmId && cinemaOptions.length === 0) {
    availabilityNotice = "Hiện chưa có suất chiếu phù hợp cho phim này. Vui lòng chọn phim khác.";
  }
  if (!cinemaOptions.some((option) => option.value === bookingState.cinemaId)) {
    bookingState.cinemaId = "";
    bookingState.date = "";
    bookingState.showtimeId = "";
  }
  setBookingOptions(bookingCinemaSelect, "Chọn rạp", cinemaOptions, bookingState.cinemaId);

  const dateOptions = getBookingDateOptions();
  const requestedDate = bookingState.date;
  if (bookingState.cinemaId && dateOptions.length === 0) {
    availabilityNotice = "Rạp này hiện chưa có suất chiếu trong 7 ngày tới. Vui lòng chọn rạp khác.";
  }
  if (requestedDate && dateOptions.length > 0 && !dateOptions.some((option) => option.value === requestedDate)) {
    availabilityNotice = "Ngày này hiện không còn suất chiếu phù hợp. Vui lòng chọn ngày khác.";
  }
  if (!dateOptions.some((option) => option.value === bookingState.date)) {
    if (bookingState.date) {
      availabilityNotice = "Ngày đã qua hoặc không còn suất chiếu. Vui lòng chọn ngày khác.";
      bookingState.selectedSeatIds = [];
      bookingState.sampleTicket = null;
    }
    bookingState.date = "";
    bookingState.showtimeId = "";
  }
  setBookingOptions(bookingDateSelect, "Chọn ngày chiếu", dateOptions, bookingState.date);

  const showtimeOptions = getBookingShowtimeOptions();
  if (bookingState.date && showtimeOptions.length === 0) {
    availabilityNotice = "Ngày này hiện không còn suất chiếu phù hợp. Vui lòng chọn ngày khác.";
  }
  if (!showtimeOptions.some((option) => option.value === bookingState.showtimeId)) {
    if (bookingState.showtimeId) {
      availabilityNotice = "Suất chiếu đã qua hoặc không còn phù hợp. Vui lòng chọn suất khác.";
      bookingState.selectedSeatIds = [];
      bookingState.sampleTicket = null;
    }
    bookingState.showtimeId = "";
  }
  setBookingOptions(bookingShowtimeSelect, "Chọn suất chiếu", showtimeOptions, bookingState.showtimeId);
  const selectedShowtime = getSelectedBookingShowtime();
  const unavailableSeatIds = getUnavailableBookingSeatIds(bookingState.showtimeId);
  if (!bookingState.sampleTicket) {
    const availableSelectedSeatIds = bookingState.selectedSeatIds.filter(
      (seatId) => !unavailableSeatIds.has(seatId),
    );
    if (availableSelectedSeatIds.length !== bookingState.selectedSeatIds.length) {
      bookingState.selectedSeatIds = availableSelectedSeatIds;
      availabilityNotice = "Một hoặc nhiều ghế vừa được đặt ở suất này. Vui lòng chọn lại ghế.";
    }
  }
  const highestValidStep = !bookingState.filmId ? 0
    : !bookingState.cinemaId ? 1
      : !bookingState.date ? 2
        : !bookingState.showtimeId ? 3
          : bookingState.selectedSeatIds.length > 0 ? 5 : 4;
  if (currentBookingStep > highestValidStep) currentBookingStep = highestValidStep;
  highestUnlockedBookingStep = Math.min(highestUnlockedBookingStep, highestValidStep);

  bookingCinemaSelect.disabled = !bookingState.filmId;
  bookingDateSelect.disabled = !bookingState.filmId || !bookingState.cinemaId;
  bookingShowtimeSelect.disabled = !bookingState.filmId || !bookingState.cinemaId || !bookingState.date;
  renderBookingChoiceCards();

  const previousVisiblePanel = bookingStepPanels.find(
    (panel) => !panel.hidden && !panel.classList.contains("is-step-leaving"),
  );
  const nextVisiblePanel = bookingStepPanels[currentBookingStep];
  const stepTransitionStarted = Boolean(
    animateStepChange && previousVisiblePanel && previousVisiblePanel !== nextVisiblePanel &&
    window.cinemaEffects?.transitionBookingStep(previousVisiblePanel, nextVisiblePanel),
  );
  if (stepTransitionStarted) {
    bookingStepPanels.forEach((panel) => {
      if (panel !== previousVisiblePanel && panel !== nextVisiblePanel) panel.hidden = true;
    });
  } else {
    bookingStepPanels.forEach((panel, index) => {
      panel.hidden = index !== currentBookingStep;
    });
  }
  bookingProgressButtons.forEach((button, index) => {
    button.disabled = index > highestUnlockedBookingStep || (
      index === 5 && bookingState.selectedSeatIds.length === 0
    );
    if (index === currentBookingStep) {
      button.setAttribute("aria-current", "step");
    } else {
      button.removeAttribute("aria-current");
    }
  });

  const selectedValues = [
    bookingState.filmId,
    bookingState.cinemaId,
    bookingState.date,
    bookingState.showtimeId,
    bookingState.selectedSeatIds.length > 0,
    Boolean(bookingState.sampleTicket || bookingState.selectedSeatIds.length > 0),
  ];
  bookingBackButton.disabled = currentBookingStep === 0;
  bookingNextButton.hidden = currentBookingStep >= 5;
  bookingNextButton.disabled = !selectedValues[currentBookingStep];
  bookingNextButton.textContent = currentBookingStep === 4 ? "Xem tóm tắt" : "Tiếp tục";

  const selectedFilm = films.find((film) => film.id === bookingState.filmId);
  const selectedCinema = cinemas.find((cinema) => cinema.id === bookingState.cinemaId);
  const selectedSeats = getSelectedBookingSeats();
  const selectedTotal = getSelectedBookingTotal();
  const itineraryIsComplete = Boolean(
    selectedFilm && selectedCinema && bookingState.date && selectedShowtime,
  );
  const isComplete = itineraryIsComplete && selectedSeats.length > 0;
  bookingConfirmButton.disabled = !isComplete || Boolean(bookingState.sampleTicket);
  bookingConfirmation.hidden = !bookingState.sampleTicket;
  bookingTicketCode.textContent = bookingState.sampleTicket?.code ?? "";

  bookingSection.querySelector("[data-booking-summary-film]").textContent =
    selectedFilm?.title ?? "Chưa chọn";
  bookingSection.querySelector("[data-booking-summary-cinema]").textContent =
    selectedCinema?.name ?? "Chưa chọn";
  bookingSection.querySelector("[data-booking-summary-date]").textContent =
    bookingState.date ? formatBookingDate(bookingState.date) : "Chưa chọn";
  bookingSection.querySelector("[data-booking-summary-showtime]").textContent =
    selectedShowtime?.time ?? "Chưa chọn";
  bookingSection.querySelector("[data-booking-summary-seats]").textContent = selectedSeats.length
    ? selectedSeats
      .map((seat) => seat.seatType === "Ghế đôi" ? `${seat.id} (Ghế đôi)` : seat.id)
      .join(", ")
    : "Chưa chọn";
  bookingSection.querySelector("[data-booking-summary-total]").textContent =
    formatBookingMoney(selectedTotal);

  bookingTotalOutput.textContent = formatBookingMoney(selectedTotal);
  bookingSeatData.forEach((seat) => {
    const button = seatMapHost.querySelector(`[data-seat-id="${seat.id}"]`);
    if (button) setBookingSeatButtonState(button, seat, unavailableSeatIds);
  });

  const statusMessages = [
    selectedFilm ? `Đã chọn phim ${selectedFilm.title}.` : "Chọn phim để bắt đầu.",
    selectedCinema ? `Đã chọn ${selectedCinema.name}.` : "Chọn rạp để xem các ngày có suất chiếu.",
    bookingState.date ? `Đã chọn ngày ${formatBookingDate(bookingState.date)}.` : "Chọn ngày chiếu.",
    selectedShowtime ? `Đã chọn suất ${selectedShowtime.time}.` : "Chọn suất chiếu.",
    selectedSeats.length
      ? `Đang chọn ${selectedSeats.length} ghế, tổng ${formatBookingMoney(selectedTotal)} giá minh họa.`
      : "Chọn ít nhất một ghế trống để xem tổng tiền.",
    "Kiểm tra tóm tắt rồi chọn Tạo vé.",
  ];
  bookingStatus.hidden = Boolean(bookingState.sampleTicket);
  bookingStatus.textContent = hasInvalidBookingLink
    ? "Một số thông tin trên đường dẫn không hợp lệ hoặc không khớp. Hãy chọn tiếp các bước còn thiếu."
    : availabilityNotice || statusMessages[currentBookingStep];
}

function focusCurrentBookingControl() {
  const select = bookingSelects[currentBookingStep];
  const choiceType = [null, "cinema", "date", "showtime"][currentBookingStep];
  const choiceTarget = choiceType
    ? bookingSection?.querySelector(`[data-booking-choice-grid="${choiceType}"] button:not(:disabled)`)
    : null;
  const focusTarget = choiceTarget ?? (select && !select.hidden ? select : currentBookingStep === 4
    ? seatMapHost?.querySelector(".seat-button:not(:disabled)")
    : currentBookingStep === 5 ? bookingConfirmButton : null);
  focusTarget?.focus({ preventScroll: true });
}

function writeSampleTicketStorage(storageName, tickets) {
  try {
    window[storageName].setItem(sampleTicketStorageKey, JSON.stringify(tickets));
    return true;
  } catch {
    return false;
  }
}

function persistSampleTicket(ticket) {
  const tickets = getAllSampleTickets().filter((savedTicket) => savedTicket.code !== ticket.code);
  const updatedTickets = [...tickets, ticket];
  sessionSampleTickets.push(ticket);
  const localSaved = writeSampleTicketStorage("localStorage", updatedTickets);
  const sessionSaved = writeSampleTicketStorage("sessionStorage", updatedTickets);
  try {
    if (localSaved) window.sessionStorage.removeItem(sessionTicketFallbackKey);
    else if (sessionSaved) window.sessionStorage.setItem(sessionTicketFallbackKey, "true");
  } catch {
  }
}

function createSampleTicketWithFreshAvailability() {
  refreshScheduleData();
  const selectedFilm = films.find((film) => film.id === bookingState.filmId);
  const selectedCinema = cinemas.find((cinema) => cinema.id === bookingState.cinemaId);
  const selectedShowtime = getSelectedBookingShowtime();
  const selectedSeats = getSelectedBookingSeats();
  if (
    !selectedFilm || !selectedCinema || !bookingState.date || !selectedShowtime ||
    selectedSeats.length === 0 || bookingState.sampleTicket
  ) {
    return;
  }
  const unavailableSeatIds = getUnavailableBookingSeatIds(selectedShowtime.id);
  const conflictingSeats = selectedSeats.filter((seat) => unavailableSeatIds.has(seat.id));
  if (conflictingSeats.length > 0) {
    const conflictingSeatIds = new Set(conflictingSeats.map((seat) => seat.id));
    bookingState.selectedSeatIds = bookingState.selectedSeatIds.filter(
      (seatId) => !conflictingSeatIds.has(seatId),
    );
    renderBookingFlow();
    bookingStatus.hidden = false;
    bookingStatus.textContent = "Một hoặc nhiều ghế vừa được đặt ở suất này. Vui lòng chọn lại ghế.";
    return;
  }

  const codeSuffix = Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, "0");
  const ticket = {
    code: `GC-DEMO-${codeSuffix}`,
    filmId: selectedFilm.id,
    filmTitle: selectedFilm.title,
    cinemaId: selectedCinema.id,
    cinemaName: selectedCinema.name,
    date: bookingState.date,
    showtimeId: selectedShowtime.id,
    showtime: selectedShowtime.time,
    seats: selectedSeats.map((seat) => seat.id),
    seatDetails: selectedSeats.map((seat) => ({
      id: seat.id,
      seatType: seat.seatType,
      priceVnd: seat.priceVnd,
    })),
    totalVnd: getSelectedBookingTotal(),
    illustrative: true,
    notice: "Không phải vé thật, không giữ chỗ tại rạp",
    createdAt: new Date().toISOString(),
  };

  bookingState.sampleTicket = ticket;
  persistSampleTicket(ticket);
  renderBookingFlow();
  bookingConfirmation.focus({ preventScroll: true });
}

function createSampleTicket() {
  const createTicket = () => {
    if (bookingState.sampleTicket) return;
    createSampleTicketWithFreshAvailability();
  };
  const lockManager = window.navigator?.locks;
  if (lockManager?.request) {
    lockManager.request("galaxyCinemaSampleTickets", createTicket).catch(() => {
      if (!bookingState.sampleTicket) createTicket();
    });
    return;
  }
  createTicket();
}

if (bookingSection && bookingFlow && bookingFilmSelect && bookingBackButton && bookingNextButton) {
  if (bookingPriceList) {
    const currencyFormatter = new Intl.NumberFormat("vi-VN");
    const seatTypesInMap = new Set(bookingSeatData.map((seat) => seat.seatType));
    bookingPriceList.replaceChildren(...ticketPrices
      .filter((price) => seatTypesInMap.has(price.seatType))
      .map((price) => {
        const item = document.createElement("li");
        const seatType = document.createElement("span");
        seatType.className = "booking-price-seat-type";
        seatType.textContent = price.seatType;
        const amount = document.createElement("span");
        amount.className = "booking-price-amount";
        amount.textContent = `${currencyFormatter.format(price.priceVnd)} ${price.unit}`;
        item.append(seatType, amount);
        return item;
      }));
  }

  createBookingSeatMap();

  bookingFlow.addEventListener("submit", (event) => event.preventDefault());
  bookingFlow.addEventListener("click", (event) => {
    const choiceButton = event.target.closest("[data-booking-choice]");
    if (!choiceButton) return;

    const select = bookingSelects.find(
      (item) => item?.dataset.bookingSelect === choiceButton.dataset.bookingChoice,
    );
    if (!select || select.disabled) return;

    const nextValue = choiceButton.dataset.bookingChoiceValue;
    if (select.value !== nextValue) {
      select.value = nextValue;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }

    const choiceGrid = bookingSection.querySelector(
      `[data-booking-choice-grid="${choiceButton.dataset.bookingChoice}"]`,
    );
    const selectedButton = [...(choiceGrid?.querySelectorAll("[data-booking-choice-value]") ?? [])]
      .find((button) => button.dataset.bookingChoiceValue === nextValue);
    selectedButton?.focus({ preventScroll: true });
  });

  bookingFlow.addEventListener("change", (event) => {
    const select = event.target.closest("[data-booking-select]");
    if (!select) return;
    hasInvalidBookingLink = false;

    const { bookingSelect } = select.dataset;
    if (bookingSelect === "film" && bookingState.filmId !== select.value) {
      bookingState.filmId = select.value;
      bookingState.cinemaId = "";
      bookingState.date = "";
      bookingState.showtimeId = "";
      bookingState.selectedSeatIds = [];
      bookingState.sampleTicket = null;
      currentBookingStep = 0;
      highestUnlockedBookingStep = 0;
    } else if (bookingSelect === "cinema" && bookingState.cinemaId !== select.value) {
      bookingState.cinemaId = select.value;
      bookingState.date = "";
      bookingState.showtimeId = "";
      bookingState.selectedSeatIds = [];
      bookingState.sampleTicket = null;
      highestUnlockedBookingStep = Math.min(highestUnlockedBookingStep, 1);
    } else if (bookingSelect === "date" && bookingState.date !== select.value) {
      bookingState.date = select.value;
      bookingState.showtimeId = "";
      bookingState.selectedSeatIds = [];
      bookingState.sampleTicket = null;
      highestUnlockedBookingStep = Math.min(highestUnlockedBookingStep, 2);
    } else if (bookingSelect === "showtime") {
      bookingState.showtimeId = select.value;
      bookingState.selectedSeatIds = [];
      bookingState.sampleTicket = null;
      highestUnlockedBookingStep = Math.min(highestUnlockedBookingStep, 3);
    }
    renderBookingFlow();
  });

  seatMapHost.addEventListener("click", (event) => {
    const seatButton = event.target.closest("[data-seat-id]");
    if (!seatButton || seatButton.disabled) return;

    const seatId = seatButton.dataset.seatId;
    if (bookingState.selectedSeatIds.includes(seatId)) {
      bookingState.selectedSeatIds = bookingState.selectedSeatIds.filter((id) => id !== seatId);
    } else {
      bookingState.selectedSeatIds = [...bookingState.selectedSeatIds, seatId];
    }
    bookingState.sampleTicket = null;
    if (bookingState.selectedSeatIds.length === 0) {
      highestUnlockedBookingStep = Math.min(highestUnlockedBookingStep, 4);
    }
    renderBookingFlow();
  });

  bookingNextButton.addEventListener("click", () => {
    const hasSelection = [
      bookingState.filmId,
      bookingState.cinemaId,
      bookingState.date,
      bookingState.showtimeId,
      bookingState.selectedSeatIds.length > 0,
      Boolean(bookingState.selectedSeatIds.length > 0),
    ][currentBookingStep];
    if (!hasSelection || currentBookingStep >= 5) return;

    currentBookingStep += 1;
    highestUnlockedBookingStep = Math.max(highestUnlockedBookingStep, currentBookingStep);
    renderBookingFlow(true);
    focusCurrentBookingControl();
  });

  bookingBackButton.addEventListener("click", () => {
    if (currentBookingStep === 0) return;
    currentBookingStep -= 1;
    renderBookingFlow(true);
    focusCurrentBookingControl();
  });

  bookingProgressButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const requestedStep = Number(button.dataset.bookingGoStep);
      if (requestedStep > highestUnlockedBookingStep) return;
      currentBookingStep = requestedStep;
      renderBookingFlow(true);
      focusCurrentBookingControl();
    });
  });

  bookingConfirmButton.addEventListener("click", createSampleTicket);
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key === sampleTicketStorageKey) {
      reconcileSessionSampleTickets();
      renderBookingFlow();
    }
  });
  window.addEventListener("cinema-schedule-change", () => {
    if (!bookingState.sampleTicket) renderBookingFlow();
  });
  bookingConfirmCloseButton?.addEventListener("click", () => {
    bookingConfirmation.hidden = true;
    bookingBackButton.focus({ preventScroll: true });
  });

  window.addEventListener("pageshow", () => {
    refreshScheduleData();
    reconcileSessionSampleTickets();
    const storedTickets = getStoredSampleTickets();
    const hasReadableStorage = readSampleTicketStorage("localStorage") !== null ||
      readSampleTicketStorage("sessionStorage") !== null;
    const ticketStillExists = storedTickets.some((ticket) => (
      ticket && ticket.code === bookingState.sampleTicket?.code
    ));
    if (bookingState.sampleTicket && hasReadableStorage && !ticketStillExists) {
      bookingState.sampleTicket = null;
      bookingState.selectedSeatIds = [];
      currentBookingStep = 4;
      highestUnlockedBookingStep = Math.min(highestUnlockedBookingStep, 4);
    }
    renderBookingFlow();
  });

  applyBookingQueryParameters();
  renderBookingFlow();
}
