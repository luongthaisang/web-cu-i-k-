"use strict";

const cinemaPage = document.querySelector(".cinemas-section");
const cinemaListHost = cinemaPage?.querySelector("[data-cinema-list]");
const cityFilterHost = cinemaPage?.querySelector("[data-city-filters]");
const scheduleDateHost = cinemaPage?.querySelector("[data-schedule-dates]");
const scheduleFilmFilter = cinemaPage?.querySelector("[data-schedule-film-filter]");
const scheduleListHost = cinemaPage?.querySelector("[data-schedule-list]");
const scheduleEmptyState = cinemaPage?.querySelector("[data-schedule-empty]");
const cinemaLinkStatus = cinemaPage?.querySelector("[data-cinema-link-status]");
const scheduleCityLabel = cinemaPage?.querySelector("[data-schedule-city]");
const scheduleCinemaLabel = cinemaPage?.querySelector("[data-schedule-cinema]");
const cinemaQuery = new URLSearchParams(window.location.search);
const requestedCinemaFilmId = cinemaQuery.get("phim") || "";
const cinemaPageState = {
  city: "all",
  cinemaId: "",
  date: screeningDates.find((date) => isFutureCinemaDate(date)) || screeningDates[0],
  filmId: "",
};

function isFutureCinemaShowtime(date, time) {
  if (date !== localScheduleToday) return true;
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes > currentLocalMinutes;
}

function isFutureCinemaDate(date) {
  return cinemaScheduleShowtimes.some((screening) => (
    screening.date === date && screening.times.some((showtime) => isFutureCinemaShowtime(date, showtime.time))
  ));
}

function getCinemaScreenings(cinemaId, date, filmId = "") {
  return cinemaScheduleShowtimes.filter((screening) => (
    screening.cinemaId === cinemaId && screening.date === date && (!filmId || screening.filmId === filmId)
  ));
}

function hasFutureCinemaScreenings(cinemaId, date, filmId = "") {
  return getCinemaScreenings(cinemaId, date, filmId).some((screening) => (
    screening.times.some((showtime) => isFutureCinemaShowtime(date, showtime.time))
  ));
}

function getVisibleCinemas() {
  return cinemas.filter((cinema) => cinemaPageState.city === "all" || cinema.city === cinemaPageState.city);
}

function getCinemaScheduleFilms(cinemaId, date) {
  return getCinemaScreenings(cinemaId, date)
    .map((screening) => films.find((film) => film.id === screening.filmId))
    .filter(Boolean);
}

function formatCinemaDate(date) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function getCinemaBookingUrl(filmId, cinemaId, date, showtimeId = "") {
  const query = new URLSearchParams({ phim: filmId, rap: cinemaId, ngay: date });
  if (showtimeId) query.set("suat", showtimeId);
  return `dat-ve.html?${query.toString()}`;
}

function createCinemaAmenityIcon(amenity) {
  const iconPaths = {
    "Ghế VIP": '<path d="M7 11V5a2 2 0 0 1 4 0v6M13 11V5a2 2 0 0 1 4 0v6M5 12h14l-1 6H6l-1-6ZM8 18v2m8-2v2"/>',
    "Phòng chiếu lớn": '<rect x="4" y="5" width="16" height="12" rx="2"/><path d="M8 21h8m-4-4v4M8 9h8m-8 4h5"/>',
    "Bãi giữ xe": '<path d="M6 20V4h7a5 5 0 0 1 0 10H6m0-5h7"/>',
    "Quầy bắp nước": '<path d="M5 8h14l-1 12H6L5 8Zm3 0 1-4h6l1 4M8 12h8m-7 4h6"/>',
  };
  const svg = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${iconPaths[amenity] || '<circle cx="12" cy="12" r="8"/>'}</g></svg>`;
  return svg;
}

function renderCinemaList() {
  if (!cinemaListHost) return;
  const visibleCinemas = getVisibleCinemas();
  if (!visibleCinemas.some((cinema) => cinema.id === cinemaPageState.cinemaId)) {
    cinemaPageState.cinemaId = visibleCinemas[0]?.id || "";
  }

  cinemaListHost.replaceChildren(...visibleCinemas.map((cinema) => {
    const card = document.createElement("article");
    card.className = "cinema-card";
    card.classList.toggle("is-selected", cinema.id === cinemaPageState.cinemaId);
    const selectButton = document.createElement("button");
    selectButton.type = "button";
    selectButton.className = "cinema-card-select";
    selectButton.dataset.cinemaSelect = cinema.id;
    selectButton.setAttribute("aria-pressed", String(cinema.id === cinemaPageState.cinemaId));
    selectButton.setAttribute("aria-label", `Xem lịch chiếu tại ${cinema.name}, ${cinema.city}`);
    const title = document.createElement("span");
    title.className = "cinema-card-name";
    title.textContent = cinema.name;
    const city = document.createElement("span");
    city.className = "cinema-card-city";
    city.textContent = cinema.city;
    selectButton.append(title, city);

    const details = document.createElement("dl");
    details.className = "cinema-card-details";
    const addressTerm = document.createElement("dt");
    addressTerm.textContent = "Địa chỉ mẫu";
    const addressValue = document.createElement("dd");
    addressValue.textContent = cinema.address;
    const roomsTerm = document.createElement("dt");
    roomsTerm.textContent = "Phòng chiếu";
    const roomsValue = document.createElement("dd");
    roomsValue.textContent = `${cinema.screeningRooms} phòng`;
    details.append(addressTerm, addressValue, roomsTerm, roomsValue);

    const amenityList = document.createElement("ul");
    amenityList.className = "cinema-amenities";
    amenityList.setAttribute("aria-label", `Tiện ích tại ${cinema.name}`);
    cinema.amenities.forEach((amenity) => {
      const item = document.createElement("li");
      item.innerHTML = createCinemaAmenityIcon(amenity);
      const label = document.createElement("span");
      label.textContent = amenity;
      item.append(label);
      amenityList.append(item);
    });
    card.append(selectButton, details, amenityList);
    return card;
  }));
}

function renderCinemaDateChoices() {
  if (!scheduleDateHost) return;
  const dates = screeningDates.map((date) => {
    const hasShows = hasFutureCinemaScreenings(cinemaPageState.cinemaId, date, cinemaPageState.filmId);
    const dateObject = formatCinemaDate(date);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "schedule-date-button";
    button.dataset.scheduleDate = date;
    button.disabled = !hasShows;
    button.setAttribute("aria-pressed", String(date === cinemaPageState.date && hasShows));
    button.setAttribute("aria-label", new Intl.DateTimeFormat("vi-VN", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(dateObject));
    const weekday = document.createElement("span");
    weekday.textContent = new Intl.DateTimeFormat("vi-VN", { weekday: "short" }).format(dateObject);
    const dayNumber = document.createElement("strong");
    dayNumber.textContent = String(dateObject.getDate());
    const month = document.createElement("span");
    month.textContent = new Intl.DateTimeFormat("vi-VN", { month: "short" }).format(dateObject);
    button.append(weekday, dayNumber, month);
    return button;
  });

  if (!dates.some((button) => button.dataset.scheduleDate === cinemaPageState.date && !button.disabled)) {
    cinemaPageState.date = dates.find((button) => !button.disabled)?.dataset.scheduleDate || "";
  }
  dates.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.scheduleDate === cinemaPageState.date && !button.disabled));
  });
  scheduleDateHost.replaceChildren(...dates);
}

function renderCinemaFilmOptions() {
  if (!scheduleFilmFilter) return;
  const currentFilmId = cinemaPageState.filmId;
  const availableFilms = getCinemaScheduleFilms(cinemaPageState.cinemaId, cinemaPageState.date);
  const filmOptions = [new Option("Tất cả phim", "")];
  availableFilms.forEach((film) => filmOptions.push(new Option(film.title, film.id)));
  if (currentFilmId && !availableFilms.some((film) => film.id === currentFilmId)) {
    cinemaPageState.filmId = "";
  }
  scheduleFilmFilter.replaceChildren(...filmOptions);
  scheduleFilmFilter.value = cinemaPageState.filmId;
}

function createCinemaShowtimeLink(film, cinemaId, date, showtime) {
  const future = isFutureCinemaShowtime(date, showtime.time);
  if (!future) {
    const unavailable = document.createElement("button");
    unavailable.type = "button";
    unavailable.className = "screening-time is-past";
    unavailable.disabled = true;
    unavailable.textContent = showtime.time;
    unavailable.setAttribute("aria-label", `${showtime.time}, suất chiếu đã qua`);
    return unavailable;
  }
  const link = document.createElement("a");
  link.className = "screening-time";
  link.href = getCinemaBookingUrl(film.id, cinemaId, date, showtime.id);
  link.textContent = showtime.time;
  link.setAttribute("aria-label", `Đặt vé ${film.title}, ${showtime.time}`);
  return link;
}

function renderCinemaSchedule() {
  if (!scheduleListHost || !scheduleEmptyState) return;
  if (cinemaPageState.filmId && !screeningDates.some((date) => (
    hasFutureCinemaScreenings(cinemaPageState.cinemaId, date, cinemaPageState.filmId)
  ))) {
    cinemaPageState.filmId = "";
  }
  const cinema = cinemas.find((item) => item.id === cinemaPageState.cinemaId);
  if (scheduleCityLabel) scheduleCityLabel.textContent = cinema?.city || "";
  if (scheduleCinemaLabel) scheduleCinemaLabel.textContent = cinema?.name || "Chọn một rạp để xem lịch chiếu";
  renderCinemaDateChoices();
  renderCinemaFilmOptions();

  const screenings = cinemaPageState.date
    ? getCinemaScreenings(cinemaPageState.cinemaId, cinemaPageState.date, cinemaPageState.filmId)
    : [];
  const rows = screenings.map((screening) => {
    const film = films.find((item) => item.id === screening.filmId);
    if (!film) return null;
    const row = document.createElement("article");
    row.className = "screening-film-row";
    const poster = document.createElement("img");
    poster.className = "screening-film-poster";
    poster.src = film.image;
    poster.alt = `Poster minh họa ${film.title}`;
    poster.loading = "lazy";
    poster.decoding = "async";
    attachFilmImageFallback(poster, film.placeholderImage);

    const info = document.createElement("div");
    info.className = "screening-film-info";
    const title = document.createElement("h3");
    title.textContent = film.title;
    const metadata = document.createElement("p");
    metadata.textContent = `${film.genre} · ${film.durationMinutes} phút`;
    info.append(title, metadata);

    const actions = document.createElement("div");
    actions.className = "screening-film-actions";
    const times = document.createElement("div");
    times.className = "screening-times";
    times.setAttribute("role", "group");
    times.setAttribute("aria-label", `Suất chiếu ${film.title}`);
    screening.times.forEach((showtime) => times.append(createCinemaShowtimeLink(
      film,
      cinemaPageState.cinemaId,
      cinemaPageState.date,
      showtime,
    )));

    const nextShowtime = screening.times.find((showtime) => (
      isFutureCinemaShowtime(screening.date, showtime.time)
    ));
    if (nextShowtime) {
      const bookLink = document.createElement("a");
      bookLink.className = "screening-book-link";
      bookLink.href = getCinemaBookingUrl(film.id, cinemaPageState.cinemaId, screening.date);
      bookLink.textContent = "Đặt vé";
      actions.append(times, bookLink);
    } else {
      actions.append(times);
    }
    row.append(poster, info, actions);
    return row;
  }).filter(Boolean);

  scheduleListHost.replaceChildren(...rows);
  scheduleEmptyState.hidden = rows.length > 0;
  scheduleListHost.hidden = rows.length === 0;
}

function renderCinemaPage() {
  renderCinemaList();
  renderCinemaSchedule();
}

function initializeCinemaPage() {
  if (!cinemaPage || !cinemas.length || !screeningDates.length) return;
  const requestedFilm = films.find((film) => film.id === requestedCinemaFilmId);
  if (requestedFilm) {
    cinemaPageState.filmId = requestedFilm.id;
    cinemaPageState.cinemaId = cinemas.find((cinema) => (
      hasFutureCinemaScreenings(cinema.id, cinemaPageState.date, requestedFilm.id)
    ))?.id || cinemas.find((cinema) => (
      cinemaScheduleShowtimes.some((screening) => screening.cinemaId === cinema.id && screening.filmId === requestedFilm.id)
    ))?.id || cinemas[0].id;
  } else {
    cinemaPageState.cinemaId = cinemas.find((cinema) => (
      hasFutureCinemaScreenings(cinema.id, cinemaPageState.date)
    ))?.id || cinemas[0].id;
    if (requestedCinemaFilmId) {
      cinemaLinkStatus.hidden = false;
      cinemaLinkStatus.textContent = "Không tìm thấy phim trong đường dẫn. Đang hiển thị lịch chiếu của rạp.";
    }
  }

  if (cityFilterHost) {
    cityFilterHost.addEventListener("click", (event) => {
      const button = event.target.closest("[data-city-filter]");
      if (!button) return;
      cinemaPageState.city = button.dataset.cityFilter;
      cityFilterHost.querySelectorAll("[data-city-filter]").forEach((filter) => {
        filter.setAttribute("aria-pressed", String(filter === button));
      });
      renderCinemaPage();
    });
  }

  cinemaListHost?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-cinema-select]");
    if (!button) return;
    cinemaPageState.cinemaId = button.dataset.cinemaSelect;
    renderCinemaPage();
    [...cinemaListHost.querySelectorAll("[data-cinema-select]")]
      .find((item) => item.dataset.cinemaSelect === cinemaPageState.cinemaId)
      ?.focus({ preventScroll: true });
  });

  scheduleDateHost?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-schedule-date]");
    if (!button || button.disabled) return;
    cinemaPageState.date = button.dataset.scheduleDate;
    renderCinemaSchedule();
    [...scheduleDateHost.querySelectorAll("[data-schedule-date]")]
      .find((item) => item.dataset.scheduleDate === cinemaPageState.date)
      ?.focus({ preventScroll: true });
  });

  scheduleFilmFilter?.addEventListener("change", () => {
    cinemaPageState.filmId = scheduleFilmFilter.value;
    renderCinemaSchedule();
  });

  renderCinemaPage();
}

initializeCinemaPage();
window.addEventListener("cinema-schedule-change", renderCinemaPage);
