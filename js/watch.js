"use strict";

const onlinePlayerSection = document.querySelector("#xem-phim");
const onlinePlayerTitle = document.querySelector("[data-online-player-title]");
const onlinePlayerDescription = document.querySelector("[data-online-player-description]");
const onlinePlayerScreen = document.querySelector("[data-online-player-screen]");
const watchFilmGrid = document.querySelector("[data-watch-film-grid]");
const watchLinkStatus = document.querySelector("[data-watch-link-status]");
const watchableFilms = [...films, ...watchPreviewFilms];

function isProjectLocalVideoPath(source) {
  if (typeof source !== "string" || source.trim() === "") return false;

  const normalizedPath = source.trim().replace(/\\/g, "/");
  return (
    !normalizedPath.startsWith("/") &&
    !/^[a-z][a-z\d+.-]*:/i.test(normalizedPath) &&
    !normalizedPath.split("/").includes("..")
  );
}

function stopOnlinePlayerVideo() {
  const currentVideo = onlinePlayerScreen?.querySelector("video");
  if (currentVideo && !currentVideo.paused) currentVideo.pause();
}

function renderOnlinePlayerPreview(film, note = "") {
  if (!onlinePlayerScreen) return;
  stopOnlinePlayerVideo();

  const placeholder = document.createElement("div");
  placeholder.className = "online-preview-placeholder";

  const playIcon = document.createElement("span");
  playIcon.className = "online-preview-play";
  playIcon.setAttribute("aria-hidden", "true");
  playIcon.textContent = "▶";

  const notice = document.createElement("p");
  notice.textContent = "Bản xem thử giao diện, không phát phim thật";

  const title = document.createElement("h3");
  title.textContent = film?.title ?? "Chọn phim để xem thử";
  placeholder.append(playIcon, notice, title);

  if (note) {
    const noteText = document.createElement("small");
    noteText.textContent = note;
    placeholder.append(noteText);
  }

  onlinePlayerScreen.replaceChildren(placeholder);
}

function renderOnlinePlayer(film) {
  if (!film || !onlinePlayerScreen) return;

  if (onlinePlayerTitle) onlinePlayerTitle.textContent = film.title;
  if (onlinePlayerDescription) onlinePlayerDescription.textContent = film.synopsis;

  if (!isProjectLocalVideoPath(film.videoSrc)) {
    renderOnlinePlayerPreview(film);
    return;
  }

  stopOnlinePlayerVideo();
  const video = document.createElement("video");
  video.className = "online-player-video";
  video.controls = true;
  video.preload = "metadata";
  video.playsInline = true;
  video.setAttribute("aria-label", `Trình phát video nội bộ: ${film.title}`);
  if (film.image) {
    video.poster = film.image;
    const posterProbe = new Image();
    posterProbe.addEventListener("error", () => {
      if (video.isConnected) video.poster = film.placeholderImage || FILM_IMAGE_PLACEHOLDER;
    }, { once: true });
    posterProbe.src = film.image;
  } else {
    video.poster = film.placeholderImage || FILM_IMAGE_PLACEHOLDER;
  }
  video.addEventListener("error", () => {
    if (video.isConnected) {
      renderOnlinePlayerPreview(film, "Tệp video nội bộ hiện không phát được.");
    }
  }, { once: true });

  onlinePlayerScreen.replaceChildren(video);
  video.src = film.videoSrc.trim().replace(/\\/g, "/");
}

function createWatchFilmCard(film, selectedFilmId) {
  const card = document.createElement("article");
  card.className = `movie-card watch-movie-card${film.id === selectedFilmId ? " is-selected" : ""}`;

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

  const previewButton = document.createElement("button");
  previewButton.className = "movie-details-button watch-preview-button";
  previewButton.type = "button";
  previewButton.dataset.watchFilmId = film.id;
  previewButton.setAttribute("aria-label", `Xem thử giao diện cho phim ${film.title}`);
  previewButton.setAttribute("aria-pressed", String(film.id === selectedFilmId));
  previewButton.textContent = "Xem thử";

  const bookingLink = films.some((bookableFilm) => bookableFilm.id === film.id)
    ? document.createElement("a")
    : null;
  if (bookingLink) {
    bookingLink.className = "movie-booking-button";
    bookingLink.href = `dat-ve.html?phim=${encodeURIComponent(film.id)}`;
    bookingLink.textContent = "Đặt vé";
    bookingLink.setAttribute("aria-label", `Đặt vé cho phim ${film.title}`);
  }

  content.append(status, title, genre, duration, previewButton);
  if (bookingLink) content.append(bookingLink);
  card.append(posterFrame, content);
  return card;
}

function renderWatchFilmGrid(selectedFilmId) {
  if (!watchFilmGrid) return;
  watchFilmGrid.replaceChildren(...watchableFilms.map((film) => createWatchFilmCard(film, selectedFilmId)));
}

function focusOnlinePlayer() {
  if (!onlinePlayerSection || !onlinePlayerTitle) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const effectsDisabled = !document.body.classList.contains("has-cinema-effects");
  onlinePlayerSection.scrollIntoView({
    behavior: reducedMotion || effectsDisabled ? "auto" : "smooth",
    block: "start",
  });
  onlinePlayerTitle.focus({ preventScroll: true });
}

function showFilmInOnlinePlayer(filmId, navigateToPlayer = false) {
  const film = watchableFilms.find((item) => item.id === filmId);
  if (!film) return;

  if (watchLinkStatus) {
    watchLinkStatus.hidden = true;
    watchLinkStatus.textContent = "";
  }
  renderOnlinePlayer(film);
  renderWatchFilmGrid(film.id);
  if (navigateToPlayer) focusOnlinePlayer();
}

if (onlinePlayerSection && onlinePlayerScreen && watchFilmGrid) {
  const watchQuery = new URLSearchParams(window.location.search);
  const requestedFilmId = watchQuery.get("phim");
  const requestedFilm = watchableFilms.find((film) => film.id === requestedFilmId);
  const initialFilm = requestedFilm ?? films[0] ?? null;
  if (watchQuery.has("phim") && !requestedFilm && watchLinkStatus) {
    watchLinkStatus.hidden = false;
    watchLinkStatus.textContent = "Không tìm thấy phim bạn vừa chọn. Đang hiển thị phim mẫu mặc định; bạn có thể chọn phim khác bên dưới.";
  }
  if (initialFilm) {
    renderOnlinePlayer(initialFilm);
    renderWatchFilmGrid(initialFilm.id);
  }

  watchFilmGrid.addEventListener("click", (event) => {
    const previewButton = event.target.closest("[data-watch-film-id]");
    if (previewButton) showFilmInOnlinePlayer(previewButton.dataset.watchFilmId, true);
  });
}
