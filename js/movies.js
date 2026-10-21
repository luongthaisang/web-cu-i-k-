"use strict";
const movieDetailsDialog = document.querySelector("[data-movie-dialog]");
const movieDialogCloseButton = movieDetailsDialog?.querySelector("[data-movie-dialog-close]");
const movieDialogPoster = movieDetailsDialog?.querySelector("[data-dialog-poster]");
const movieDialogStatus = movieDetailsDialog?.querySelector("[data-dialog-status]");
const movieDialogTitle = movieDetailsDialog?.querySelector("[data-dialog-title]");
const movieDialogDescription = movieDetailsDialog?.querySelector("[data-dialog-description]");
const movieDialogGenre = movieDetailsDialog?.querySelector("[data-dialog-genre]");
const movieDialogDuration = movieDetailsDialog?.querySelector("[data-dialog-duration]");
let movieDialogOpener = null;

if (movieDialogPoster) {
  attachFilmImageFallback(movieDialogPoster);
  movieDialogPoster.src = FILM_IMAGE_PLACEHOLDER;
}

function openMovieDetailsDialog(filmId, opener = document.activeElement) {
  const film = films.find((item) => item.id === filmId);
  if (!film || !movieDetailsDialog || movieDetailsDialog.open) return;

  movieDialogOpener = opener instanceof HTMLElement ? opener : null;
  movieDialogStatus.textContent = film.status === "đang chiếu" ? "Đang chiếu" : "Sắp chiếu";
  movieDialogTitle.textContent = film.title;
  movieDialogDescription.textContent = film.synopsis;
  movieDialogGenre.textContent = film.genre;
  movieDialogDuration.textContent = `${film.durationMinutes} phút`;
  movieDialogPoster.alt = `Ảnh phim ${film.title}`;
  movieDialogPoster.hidden = false;
  delete movieDialogPoster.dataset.placeholderApplied;
  attachFilmImageFallback(movieDialogPoster, film.placeholderImage);
  movieDialogPoster.src = film.image || film.placeholderImage || FILM_IMAGE_PLACEHOLDER;

  const watchLink = movieDetailsDialog.querySelector('[data-dialog-action="watch"]');
  const bookingLink = movieDetailsDialog.querySelector('[data-dialog-action="booking"]');
  watchLink.href = `xem-phim.html?phim=${encodeURIComponent(film.id)}`;
  bookingLink.href = `dat-ve.html?phim=${encodeURIComponent(film.id)}`;

  movieDetailsDialog.showModal();
  window.cinemaEffects?.openDialog(movieDetailsDialog);
  document.body.classList.add("has-movie-dialog-open");
  movieDialogCloseButton.focus({ preventScroll: true });
}

function closeMovieDetailsDialog() {
  if (!movieDetailsDialog?.open) return;
  if (window.cinemaEffects?.closeDialog(movieDetailsDialog, () => movieDetailsDialog.close())) return;
  movieDetailsDialog.close();
}

if (movieDetailsDialog) {
  movieDialogCloseButton.addEventListener("click", closeMovieDetailsDialog);
  movieDetailsDialog.addEventListener("click", (event) => {
    if (event.target === movieDetailsDialog) closeMovieDetailsDialog();
  });
  movieDetailsDialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeMovieDetailsDialog();
  });
  movieDetailsDialog.addEventListener("close", () => {
    document.body.classList.remove("has-movie-dialog-open");
    if (movieDialogOpener?.isConnected) movieDialogOpener.focus({ preventScroll: true });
    movieDialogOpener = null;
  });
  movieDetailsDialog.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const focusableElements = [...movieDetailsDialog.querySelectorAll(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )];
    if (focusableElements.length === 0) {
      event.preventDefault();
      movieDetailsDialog.focus();
      return;
    }

    const firstFocusable = focusableElements[0];
    const lastFocusable = focusableElements[focusableElements.length - 1];
    if (event.shiftKey && document.activeElement === firstFocusable) {
      event.preventDefault();
      lastFocusable.focus();
    } else if (!event.shiftKey && document.activeElement === lastFocusable) {
      event.preventDefault();
      firstFocusable.focus();
    }
  });
}

const movieSearchInput = document.querySelector("#movie-search");
const movieGenreSelect = document.querySelector("#movie-genre");
const movieStatusSelect = document.querySelector("#movie-status");
const movieEmptyState = document.querySelector("[data-film-empty]");
const movieLinkStatus = document.querySelector("[data-movie-link-status]");
const clearMovieFiltersButton = document.querySelector("[data-clear-film-filters]");
const movieCategories = ["đang chiếu", "sắp chiếu"].map((status) => ({
  status,
  grid: document.querySelector(`[data-film-grid="${status}"]`),
  emptyState: document.querySelector(`[data-film-category-empty="${status}"]`),
}));

function normalizeMovieSearch(value) {
  return value
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

function createMovieCard(film) {
  const card = document.createElement("article");
  card.className = "movie-card";

  const posterFrame = document.createElement("div");
  posterFrame.className = "movie-card-poster-frame";

  const poster = document.createElement("img");
  poster.className = "movie-card-poster";
  poster.alt = `Ảnh phim ${film.title}`;
  poster.loading = "lazy";
  poster.decoding = "async";
  attachFilmImageFallback(poster, film.placeholderImage);
  poster.src = film.image || film.placeholderImage || FILM_IMAGE_PLACEHOLDER;
  posterFrame.append(poster);

  const content = document.createElement("div");
  content.className = "movie-card-content";

  const status = document.createElement("span");
  status.className = `movie-card-status ${film.status === "đang chiếu" ? "is-showing" : "is-upcoming"}`;
  status.textContent = film.status === "đang chiếu" ? "Đang chiếu" : "Sắp chiếu";

  const title = document.createElement("h3");
  title.className = "movie-card-title";
  title.textContent = film.title;

  const genre = document.createElement("p");
  genre.className = "movie-card-meta";
  genre.textContent = `Thể loại: ${film.genre}`;

  const duration = document.createElement("p");
  duration.className = "movie-card-meta";
  duration.textContent = `Thời lượng: ${film.durationMinutes} phút`;

  const detailsButton = document.createElement("button");
  detailsButton.className = "movie-details-button";
  detailsButton.type = "button";
  detailsButton.dataset.filmDetails = "true";
  detailsButton.dataset.filmId = film.id;
  detailsButton.setAttribute("aria-label", `Xem chi tiết: ${film.title}`);
  detailsButton.textContent = "Xem chi tiết";

  const bookingButton = document.createElement("button");
  bookingButton.className = "movie-booking-button";
  bookingButton.type = "button";
  bookingButton.dataset.filmBooking = "true";
  bookingButton.dataset.filmId = film.id;
  bookingButton.setAttribute("aria-label", `Đặt vé cho phim ${film.title}`);
  bookingButton.textContent = "Đặt vé";

  content.append(status, title, genre, duration, detailsButton, bookingButton);
  card.append(posterFrame, content);
  return card;
}

if (
  movieSearchInput &&
  movieGenreSelect &&
  movieStatusSelect &&
  movieEmptyState &&
  clearMovieFiltersButton &&
  movieCategories.every((category) => category.grid && category.emptyState)
) {
  const availableGenres = [...new Set(
    films.flatMap((film) => film.genre.split(",").map((genre) => genre.trim())),
  )].sort((first, second) => first.localeCompare(second, "vi"));

  availableGenres.forEach((genre) => {
    const option = document.createElement("option");
    option.value = genre;
    option.textContent = genre;
    movieGenreSelect.append(option);
  });

  function renderMovieCatalog() {
    if (movieLinkStatus) {
      movieLinkStatus.hidden = true;
      movieLinkStatus.textContent = "";
    }
    const searchTerm = normalizeMovieSearch(movieSearchInput.value.trim());
    const selectedGenre = movieGenreSelect.value;
    const selectedStatus = movieStatusSelect.value;
    const matchingFilms = films.filter((film) => {
      const titleMatches = normalizeMovieSearch(film.title).includes(searchTerm);
      const genreMatches = !selectedGenre || film.genre
        .split(",")
        .some((genre) => genre.trim() === selectedGenre);
      const statusMatches = !selectedStatus || film.status === selectedStatus;
      return titleMatches && genreMatches && statusMatches;
    });

    movieEmptyState.hidden = matchingFilms.length > 0;

    movieCategories.forEach((category) => {
      const categoryFilms = matchingFilms.filter((film) => film.status === category.status);
      const cards = categoryFilms.map(createMovieCard);
      if (window.cinemaEffects) {
        window.cinemaEffects.updateGrid(category.grid, cards);
      } else {
        category.grid.replaceChildren(...cards);
      }
      category.emptyState.hidden = matchingFilms.length === 0 || categoryFilms.length > 0;
    });
  }

  let movieSearchDebounce = 0;
  document.addEventListener("cinema:movie-search", (event) => {
    const query = String(event.detail?.value ?? "");
    if (movieSearchInput.value !== query) movieSearchInput.value = query;
    window.clearTimeout(movieSearchDebounce);
    if (event.detail?.immediate) {
      renderMovieCatalog();
    } else {
      movieSearchDebounce = window.setTimeout(renderMovieCatalog, 150);
    }
  });

  function renderMovieCatalogImmediately() {
    window.clearTimeout(movieSearchDebounce);
    renderMovieCatalog();
  }

  movieSearchInput.addEventListener("input", () => {
    if (window.cinemaMovieSearch) {
      window.cinemaMovieSearch.setQuery(movieSearchInput.value);
    } else {
      window.clearTimeout(movieSearchDebounce);
      movieSearchDebounce = window.setTimeout(renderMovieCatalog, 150);
    }
  });
  movieGenreSelect.addEventListener("change", renderMovieCatalogImmediately);
  movieStatusSelect.addEventListener("change", renderMovieCatalogImmediately);

  clearMovieFiltersButton.addEventListener("click", () => {
    movieGenreSelect.value = "";
    movieStatusSelect.value = "";
    if (window.cinemaMovieSearch) {
      window.cinemaMovieSearch.setQuery("", { immediate: true });
    } else {
      movieSearchInput.value = "";
      renderMovieCatalogImmediately();
    }
    movieSearchInput.focus();
  });

  movieCategories.forEach(({ grid }) => {
    grid.addEventListener("click", (event) => {
      const card = event.target.closest(".movie-card");
      if (!card) return;

      const bookingButton = event.target.closest("[data-film-booking]");
      if (bookingButton) {
        window.location.href = "dat-ve.html?phim=" + encodeURIComponent(bookingButton.dataset.filmId);
        return;
      }

      const detailsButton = event.target.closest("[data-film-details]")
        ?? card.querySelector("[data-film-details]");
      if (detailsButton) {
        openMovieDetailsDialog(detailsButton.dataset.filmId, detailsButton);
      }
    });
  });

  const movieSearchParams = new URLSearchParams(window.location.search);
  if (movieSearchParams.has("tim")) {
    const requestedTerm = movieSearchParams.get("tim") ?? "";
    if (window.cinemaMovieSearch) {
      window.cinemaMovieSearch.setQuery(requestedTerm, { immediate: true });
    } else {
      movieSearchInput.value = requestedTerm;
      renderMovieCatalog();
    }
  } else {
    renderMovieCatalog();
  }
}

const movieQuery = new URLSearchParams(window.location.search);
const requestedMovieId = movieQuery.get("chitiet");
const requestedMovie = films.find((film) => film.id === requestedMovieId);
if (requestedMovie) {
  openMovieDetailsDialog(requestedMovie.id, null);
} else if (movieQuery.has("chitiet") && movieLinkStatus) {
  movieLinkStatus.hidden = false;
  movieLinkStatus.textContent = "Không tìm thấy phim bạn vừa chọn. Bạn có thể chọn phim trong danh sách bên dưới.";
}
