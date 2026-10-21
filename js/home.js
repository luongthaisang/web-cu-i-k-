"use strict";

function createHomeFilmCard(film) {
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

  const detailsLink = document.createElement("a");
  detailsLink.className = "movie-details-button";
  detailsLink.href = `phim.html?chitiet=${encodeURIComponent(film.id)}`;
  detailsLink.textContent = "Xem chi tiết";
  detailsLink.setAttribute("aria-label", `Xem chi tiết: ${film.title}`);

  const bookingLink = document.createElement("a");
  bookingLink.className = "movie-booking-button";
  bookingLink.href = `dat-ve.html?phim=${encodeURIComponent(film.id)}`;
  bookingLink.textContent = "Đặt vé";
  bookingLink.setAttribute("aria-label", `Đặt vé cho phim ${film.title}`);

  content.append(status, title, genre, duration, detailsLink, bookingLink);
  card.append(posterFrame, content);
  return card;
}

const homeShowingGrid = document.querySelector('[data-home-grid="đang chiếu"]');
const homeUpcomingGrid = document.querySelector('[data-home-grid="sắp chiếu"]');

if (homeShowingGrid) {
  homeShowingGrid.replaceChildren(
    ...films.filter((film) => film.status === "đang chiếu").slice(0, 4).map(createHomeFilmCard),
  );
}
if (homeUpcomingGrid) {
  homeUpcomingGrid.replaceChildren(
    ...films.filter((film) => film.status === "sắp chiếu").slice(0, 4).map(createHomeFilmCard),
  );
}

const bannerFilms = films
  .filter((film) => film.status === "đang chiếu")
  .slice(0, 4);
const bannerCarousel = document.querySelector("[data-banner-carousel]");

if (bannerCarousel && bannerFilms.length > 0) {
  const bannerSlideHost = bannerCarousel.querySelector("[data-banner-slide]");
  const bannerDotsHost = bannerCarousel.querySelector("[data-banner-dots]");
  if (bannerSlideHost && bannerDotsHost) {
    const BANNER_TRANSITION_MS = 560;
    const BANNER_AUTOPLAY_MS = 6000;
    const BANNER_SWIPE_DISTANCE_RATIO = 0.2;
    const BANNER_SWIPE_VELOCITY_PX_PER_MS = 0.55;
    const BANNER_DRAG_CANCEL_DISTANCE = 8;
    const reducedMotionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const focusableTabIndex = new WeakMap();

    let currentBannerIndex = 0;
    let trackIndex = 1;
    let autoplayTimer = null;
    let transitionFallbackTimer = null;
    let pointerIsOverBanner = false;
    let focusIsInBanner = false;
    let isMoving = false;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartTime = 0;
    let dragStartTranslate = 0;
    let dragPointerId = null;
    let dragExceededClickThreshold = false;
    let suppressClickUntil = 0;
    let focusActionAfterMove = "";

    function bannerTransitionDuration() {
      const cssDuration = getComputedStyle(bannerCarousel).getPropertyValue("--banner-slide-duration").trim();
      const duration = Number.parseFloat(cssDuration);
      if (!Number.isFinite(duration)) return BANNER_TRANSITION_MS;
      return cssDuration.endsWith("ms") ? duration : duration * 1000;
    }

    function createBannerSlide(film, index) {
      const slide = document.createElement("article");
      slide.className = "banner-slide";
      slide.setAttribute("role", "group");
      slide.setAttribute("aria-roledescription", "slide");
      slide.setAttribute("aria-label", `${index + 1} / ${bannerFilms.length}`);
      slide.setAttribute("aria-hidden", "true");
      slide.inert = true;
      slide.dataset.filmId = film.id;

      const copy = document.createElement("div");
      copy.className = "banner-copy";

      const eyebrow = document.createElement("p");
      eyebrow.className = "banner-eyebrow";
      eyebrow.textContent = "Phim nổi bật";

      const title = document.createElement("h1");
      title.className = "banner-title";
      title.textContent = film.title;

      const description = document.createElement("p");
      description.className = "banner-description";
      description.textContent = film.synopsis;

      const actions = document.createElement("div");
      actions.className = "banner-actions";

      const detailsButton = document.createElement("button");
      detailsButton.className = "banner-action banner-action-details";
      detailsButton.type = "button";
      detailsButton.dataset.bannerAction = "details";
      detailsButton.dataset.filmId = film.id;
      detailsButton.textContent = "Chi tiết/Trailer";
      detailsButton.setAttribute("aria-label", `Chi tiết hoặc trailer: ${film.title}`);

      const bookingButton = document.createElement("button");
      bookingButton.className = "banner-action banner-action-booking";
      bookingButton.type = "button";
      bookingButton.dataset.bannerAction = "booking";
      bookingButton.dataset.filmId = film.id;
      bookingButton.textContent = "Đặt vé";
      bookingButton.setAttribute("aria-label", `Đặt vé cho phim ${film.title}`);

      actions.append(detailsButton, bookingButton);
      copy.append(eyebrow, title, description, actions);

      const art = document.createElement("div");
      art.className = "banner-art";
      art.setAttribute("aria-hidden", "true");

      const posterFrame = document.createElement("div");
      posterFrame.className = "banner-poster-frame";

      const poster = document.createElement("img");
      poster.className = "banner-poster";
      poster.alt = `Ảnh minh họa cho phim ${film.title}`;
      poster.draggable = false;
      poster.decoding = "async";
      attachFilmImageFallback(poster, film.placeholderImage);
      poster.src = film.image || film.placeholderImage || FILM_IMAGE_PLACEHOLDER;

      posterFrame.append(poster);
      art.append(posterFrame);
      slide.append(copy, art);
      return slide;
    }

    const realSlides = bannerFilms.map(createBannerSlide);
    const track = document.createElement("div");
    track.className = "banner-track";
    track.setAttribute("aria-live", "off");

    function makeClone(slide, side) {
      const clone = slide.cloneNode(true);
      clone.dataset.bannerClone = side;
      clone.setAttribute("aria-hidden", "true");
      clone.inert = true;
      clone.querySelectorAll("a, button, input, select, textarea, [tabindex]").forEach((item) => {
        item.setAttribute("tabindex", "-1");
      });
      clone.querySelectorAll(".banner-poster").forEach(attachFilmImageFallback);
      return clone;
    }

    track.append(makeClone(realSlides[realSlides.length - 1], "leading"));
    realSlides.forEach((slide) => track.append(slide));
    track.append(makeClone(realSlides[0], "trailing"));
    bannerSlideHost.replaceChildren(track);

    const bannerDots = bannerFilms.map((film, index) => {
      const dot = document.createElement("button");
      dot.className = "banner-dot";
      dot.type = "button";
      dot.dataset.bannerIndex = String(index);
      dot.setAttribute("aria-label", `Hiển thị phim ${index + 1} trên ${bannerFilms.length}: ${film.title}`);
      dot.setAttribute("aria-pressed", "false");
      bannerDotsHost.append(dot);
      return dot;
    });

    function setSlideInert(slide, isInert) {
      slide.inert = isInert;
      const focusableItems = slide.querySelectorAll("a[href], button, input, select, textarea, [tabindex]");
      focusableItems.forEach((item) => {
        if (isInert) {
          if (!focusableTabIndex.has(item)) focusableTabIndex.set(item, item.getAttribute("tabindex"));
          item.setAttribute("tabindex", "-1");
        } else if (focusableTabIndex.has(item)) {
          const previousTabIndex = focusableTabIndex.get(item);
          if (previousTabIndex === null) item.removeAttribute("tabindex");
          else item.setAttribute("tabindex", previousTabIndex);
          focusableTabIndex.delete(item);
        }
      });
    }

    function setAccessibleSlide(activeIndex) {
      realSlides.forEach((slide, index) => {
        const isActive = index === activeIndex;
        slide.setAttribute("aria-hidden", String(!isActive));
        slide.classList.toggle("is-active", isActive);
        setSlideInert(slide, !isActive);
        if (!isActive) slide.querySelector(".banner-poster")?.classList.remove("is-ken-burns");
      });
    }

    function setActiveDot(index) {
      bannerDots.forEach((dot, dotIndex) => {
        dot.setAttribute("aria-pressed", String(dotIndex === index));
      });
    }

    function setTrackPosition(index, offset = 0) {
      trackIndex = index;
      track.style.transform = `translate3d(calc(${-index * 100}% + ${offset}px), 0, 0)`;
    }

    function animateSettledSlide(index) {
      if (!document.body.classList.contains("has-cinema-effects") || document.body.classList.contains("fx-off-home")) return;
      const slide = realSlides[index];
      slide.classList.remove("is-changing");
      const poster = slide.querySelector(".banner-poster");
      poster.classList.remove("is-ken-burns");
      requestAnimationFrame(() => {
        slide.classList.add("is-changing");
        if (!reducedMotionPreference.matches) poster.classList.add("is-ken-burns");
      });
    }

    function stopBannerAutoplay() {
      if (autoplayTimer !== null) {
        window.clearInterval(autoplayTimer);
        autoplayTimer = null;
      }
    }

    function startBannerAutoplay() {
      if (
        autoplayTimer !== null ||
        !document.body.classList.contains("has-cinema-effects") ||
        document.body.classList.contains("fx-off-home") ||
        reducedMotionPreference.matches ||
        pointerIsOverBanner ||
        focusIsInBanner ||
        document.hidden ||
        isMoving ||
        isDragging ||
        bannerFilms.length < 2
      ) return;

      autoplayTimer = window.setInterval(() => {
        moveByOne(1);
      }, BANNER_AUTOPLAY_MS);
    }

    function rememberFocusedAction() {
      const activeElement = document.activeElement;
      focusActionAfterMove = "";
      if (realSlides[currentBannerIndex].contains(activeElement)) {
        focusActionAfterMove = activeElement.dataset?.bannerAction || "";
      }
    }

    function restoreFocusedAction() {
      if (!focusActionAfterMove) return;
      realSlides[currentBannerIndex]
        .querySelector(`[data-banner-action="${focusActionAfterMove}"]`)
        ?.focus({ preventScroll: true });
      focusActionAfterMove = "";
    }

    function finishMovement() {
      if (!isMoving) return;
      if (transitionFallbackTimer !== null) {
        window.clearTimeout(transitionFallbackTimer);
        transitionFallbackTimer = null;
      }

      const reachedClone = trackIndex === 0 || trackIndex === bannerFilms.length + 1;
      if (reachedClone) {
        track.style.transition = "none";
        setTrackPosition(currentBannerIndex + 1);
        void track.offsetWidth;
        requestAnimationFrame(() => {
          track.style.transition = "";
        });
      } else {
        trackIndex = currentBannerIndex + 1;
      }

      isMoving = false;
      track.classList.remove("is-moving");
      setAccessibleSlide(currentBannerIndex);
      restoreFocusedAction();
      animateSettledSlide(currentBannerIndex);
      startBannerAutoplay();
    }

    function beginMovement(targetIndex, targetTrackIndex) {
      if (isMoving || isDragging) return;
      stopBannerAutoplay();
      rememberFocusedAction();
      isMoving = true;
      currentBannerIndex = (targetIndex + bannerFilms.length) % bannerFilms.length;
      setActiveDot(currentBannerIndex);
      setAccessibleSlide(-1);
      track.classList.add("is-moving");

      track.style.transition = reducedMotionPreference.matches ? "none" : "";
      void track.offsetWidth;
      setTrackPosition(targetTrackIndex);

      if (reducedMotionPreference.matches) {
        finishMovement();
      } else {
        transitionFallbackTimer = window.setTimeout(finishMovement, bannerTransitionDuration() + 120);
      }
    }

    function moveByOne(direction) {
      if (isMoving || isDragging) return;
      const nextIndex = (currentBannerIndex + direction + bannerFilms.length) % bannerFilms.length;
      beginMovement(nextIndex, trackIndex + direction);
    }

    function moveToIndex(index) {
      if (isMoving || isDragging || !Number.isInteger(index)) return;
      const nextIndex = (index + bannerFilms.length) % bannerFilms.length;
      if (nextIndex === currentBannerIndex) return;
      beginMovement(nextIndex, nextIndex + 1);
    }

    function finishDragWithoutChangingSlide() {
      if (!isDragging) return;
      isDragging = false;
      dragPointerId = null;
      bannerCarousel.classList.remove("is-dragging");
      track.classList.add("is-moving");
      track.style.transition = reducedMotionPreference.matches ? "none" : "transform 240ms cubic-bezier(.22,.61,.36,1)";
      setActiveDot(currentBannerIndex);
      setTrackPosition(trackIndex);
      isMoving = !reducedMotionPreference.matches;
      if (reducedMotionPreference.matches) {
        track.classList.remove("is-moving");
        startBannerAutoplay();
        return;
      }
      transitionFallbackTimer = window.setTimeout(finishMovement, 300);
    }

    function endPointerDrag(event, canceled = false) {
      if (!isDragging || (dragPointerId !== null && event.pointerId !== dragPointerId)) return;
      const deltaX = event.clientX - dragStartX;
      const width = Math.max(1, bannerSlideHost.clientWidth);
      const elapsed = Math.max(1, performance.now() - dragStartTime);
      const movedEnough = dragExceededClickThreshold || Math.abs(deltaX) > BANNER_DRAG_CANCEL_DISTANCE;
      const distanceSwipe = Math.abs(deltaX) >= width * BANNER_SWIPE_DISTANCE_RATIO;
      const fastSwipe = movedEnough && Math.abs(deltaX) / elapsed >= BANNER_SWIPE_VELOCITY_PX_PER_MS;
      const shouldChangeSlide = !canceled && (distanceSwipe || fastSwipe);
      const direction = deltaX < 0 ? 1 : -1;
      track.style.transform = `translate3d(${dragStartTranslate + deltaX}px, 0, 0)`;

      if (movedEnough) {
        suppressClickUntil = performance.now() + 120;
        window.setTimeout(() => {
          if (performance.now() >= suppressClickUntil) suppressClickUntil = 0;
        }, 130);
      }

      if (!shouldChangeSlide) {
        finishDragWithoutChangingSlide();
        return;
      }

      isDragging = false;
      dragPointerId = null;
      bannerCarousel.classList.remove("is-dragging");
      const nextIndex = (currentBannerIndex + direction + bannerFilms.length) % bannerFilms.length;
      beginMovement(nextIndex, trackIndex + direction);
    }

    bannerDotsHost.replaceChildren(...bannerDots);
    setAccessibleSlide(0);
    setActiveDot(0);
    track.style.transition = "none";
    setTrackPosition(trackIndex);
    void track.offsetWidth;
    track.style.transition = "";
    animateSettledSlide(0);

    track.addEventListener("transitionend", (event) => {
      if (event.target === track && event.propertyName === "transform") finishMovement();
    });

    bannerCarousel.addEventListener("click", (event) => {
      if (event.detail > 0 && performance.now() < suppressClickUntil) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (isMoving || isDragging) return;
      const button = event.target.closest("button");
      if (!button) return;

      if (button.dataset.bannerControl === "previous") {
        moveByOne(-1);
      } else if (button.dataset.bannerControl === "next") {
        moveByOne(1);
      } else if (button.dataset.bannerIndex !== undefined) {
        moveToIndex(Number(button.dataset.bannerIndex));
      } else if (button.dataset.bannerAction === "details") {
        window.location.href = "phim.html?chitiet=" + encodeURIComponent(button.dataset.filmId);
      } else if (button.dataset.bannerAction === "booking") {
        window.location.href = "dat-ve.html?phim=" + encodeURIComponent(button.dataset.filmId);
      }
    }, true);

    bannerCarousel.addEventListener("pointerdown", (event) => {
      if (isMoving || isDragging || (event.pointerType === "mouse" && event.button !== 0)) return;
      if (event.target.closest("button, a, input, select, textarea, .banner-controls")) return;

      isDragging = true;
      dragExceededClickThreshold = false;
      dragPointerId = event.pointerId;
      dragStartX = event.clientX;
      dragStartTime = performance.now();
      dragStartTranslate = -trackIndex * bannerSlideHost.clientWidth;
      stopBannerAutoplay();
      focusActionAfterMove = "";
      const activeElement = document.activeElement;
      if (realSlides[currentBannerIndex].contains(activeElement)) {
        focusActionAfterMove = activeElement.dataset?.bannerAction || "";
      }
      track.style.transition = "none";
      track.style.transform = `translate3d(${dragStartTranslate}px, 0, 0)`;
      bannerCarousel.setPointerCapture?.(event.pointerId);
    });

    bannerCarousel.addEventListener("pointermove", (event) => {
      if (!isDragging || (dragPointerId !== null && event.pointerId !== dragPointerId)) return;
      const deltaX = event.clientX - dragStartX;
      if (Math.abs(deltaX) > BANNER_DRAG_CANCEL_DISTANCE) {
        dragExceededClickThreshold = true;
        bannerCarousel.classList.add("is-dragging");
        event.preventDefault();
      }
      track.style.transform = `translate3d(${dragStartTranslate + deltaX}px, 0, 0)`;

      const previewDirection = Math.abs(deltaX) >= bannerSlideHost.clientWidth * BANNER_SWIPE_DISTANCE_RATIO
        ? (deltaX < 0 ? 1 : -1)
        : 0;
      setActiveDot((currentBannerIndex + previewDirection + bannerFilms.length) % bannerFilms.length);
    });

    bannerCarousel.addEventListener("pointerup", (event) => endPointerDrag(event));
    bannerCarousel.addEventListener("pointercancel", (event) => endPointerDrag(event, true));

    bannerCarousel.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.target.matches("input, textarea, select, [contenteditable='true']")) return;
      event.preventDefault();
      moveByOne(event.key === "ArrowRight" ? 1 : -1);
    });

    bannerCarousel.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      pointerIsOverBanner = true;
      stopBannerAutoplay();
    });

    bannerCarousel.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "touch") return;
      pointerIsOverBanner = false;
      startBannerAutoplay();
    });

    bannerCarousel.addEventListener("focusin", () => {
      focusIsInBanner = true;
      stopBannerAutoplay();
    });

    bannerCarousel.addEventListener("focusout", (event) => {
      if (!bannerCarousel.contains(event.relatedTarget)) {
        focusIsInBanner = false;
        startBannerAutoplay();
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopBannerAutoplay();
      else startBannerAutoplay();
    });

    window.addEventListener("resize", () => {
      if (isDragging || isMoving) {
        if (transitionFallbackTimer !== null) {
          window.clearTimeout(transitionFallbackTimer);
          transitionFallbackTimer = null;
        }
        isDragging = false;
        isMoving = false;
        dragPointerId = null;
        bannerCarousel.classList.remove("is-dragging");
        track.classList.remove("is-moving");
        track.style.transition = "none";
        setTrackPosition(currentBannerIndex + 1);
        void track.offsetWidth;
        track.style.transition = "";
        setAccessibleSlide(currentBannerIndex);
        setActiveDot(currentBannerIndex);
        restoreFocusedAction();
        animateSettledSlide(currentBannerIndex);
        startBannerAutoplay();
      }
    });

    reducedMotionPreference.addEventListener("change", (event) => {
      if (event.matches) {
        stopBannerAutoplay();
        if (isMoving || isDragging) {
          if (transitionFallbackTimer !== null) {
            window.clearTimeout(transitionFallbackTimer);
            transitionFallbackTimer = null;
          }
          isDragging = false;
          isMoving = false;
          dragPointerId = null;
          bannerCarousel.classList.remove("is-dragging");
          track.classList.remove("is-moving");
          track.style.transition = "none";
          setTrackPosition(currentBannerIndex + 1);
          setAccessibleSlide(currentBannerIndex);
          restoreFocusedAction();
          animateSettledSlide(currentBannerIndex);
        }
      } else {
        track.style.transition = "";
        startBannerAutoplay();
      }
    });

    startBannerAutoplay();
  }
}

