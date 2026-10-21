"use strict";

(() => {
  const body = document.body;
  if (!body?.classList.contains("has-cinema-effects")) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const effectsAreActive = (group = "global") => (
    body.classList.contains("has-cinema-effects") &&
    !body.classList.contains(`fx-off-${group}`) &&
    !reducedMotion.matches
  );

  const scrollProgress = document.createElement("div");
  scrollProgress.className = "page-scroll-progress";
  scrollProgress.dataset.scrollProgress = "";
  scrollProgress.setAttribute("aria-hidden", "true");
  body.prepend(scrollProgress);

  let scrollFrame = 0;
  function updateScrollEffects() {
    scrollFrame = 0;
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;
    scrollProgress.style.setProperty("--scroll-progress", String(Math.max(0, Math.min(1, progress))));

    const header = document.querySelector(".site-header");
    if (header && effectsAreActive("global")) header.classList.toggle("is-scrolled", window.scrollY > 18);
    else header?.classList.remove("is-scrolled");
  }

  window.addEventListener("scroll", () => {
    if (scrollFrame === 0) scrollFrame = window.requestAnimationFrame(updateScrollEffects);
  }, { passive: true });
  window.addEventListener("resize", updateScrollEffects, { passive: true });
  updateScrollEffects();

  let revealObserver = null;
  if ("IntersectionObserver" in window && effectsAreActive("global")) {
    revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -7% 0px", threshold: 0.08 });
  }

  function revealOnce(element, delay = 0, group = "global") {
    if (!(element instanceof HTMLElement) || element.classList.contains("cinema-reveal-item")) return;
    element.classList.add("cinema-reveal-item");
    element.dataset.cinemaRevealGroup = group;
    element.style.setProperty("--reveal-delay", `${delay}ms`);
    if (!effectsAreActive(group) || !revealObserver) {
      element.classList.add("is-visible");
      return;
    }
    revealObserver.observe(element);
  }

  function applyGridCards(grid) {
    if (!(grid instanceof HTMLElement)) return;
    [...grid.children].forEach((card, index) => {
      if (card.classList.contains("movie-card")) revealOnce(card, Math.min(index * 70, 350), "movies");
    });
    bindTiltToGrid(grid);
  }

  function bindTiltToGrid(grid) {
    if (!finePointer.matches || !effectsAreActive("movies") || grid.dataset.tiltBound === "true") return;
    grid.dataset.tiltBound = "true";
    let activeCard = null;
    let pendingPointer = null;
    let frame = 0;

    function clearCard(card) {
      if (!card) return;
      card.style.removeProperty("--tilt-x");
      card.style.removeProperty("--tilt-y");
      card.classList.remove("is-tilting");
      if (activeCard === card) activeCard = null;
    }

    grid.addEventListener("pointermove", (event) => {
      if (!effectsAreActive("movies") || event.pointerType !== "mouse") return;
      const card = event.target.closest(".movie-card");
      if (!card || !grid.contains(card)) return;
      pendingPointer = { card, x: event.clientX, y: event.clientY };
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (!pendingPointer || !effectsAreActive("movies")) return;
        const { card: target, x, y } = pendingPointer;
        pendingPointer = null;
        if (activeCard && activeCard !== target) clearCard(activeCard);
        const bounds = target.getBoundingClientRect();
        const horizontal = (x - bounds.left) / Math.max(bounds.width, 1) - 0.5;
        const vertical = (y - bounds.top) / Math.max(bounds.height, 1) - 0.5;
        target.style.setProperty("--tilt-x", `${(-vertical * 4).toFixed(2)}deg`);
        target.style.setProperty("--tilt-y", `${(horizontal * 4).toFixed(2)}deg`);
        target.classList.add("is-tilting");
        activeCard = target;
      });
    }, { passive: true });

    grid.addEventListener("pointerout", (event) => {
      const card = event.target.closest(".movie-card");
      if (card && !card.contains(event.relatedTarget)) clearCard(card);
    });
    grid.addEventListener("pointerleave", () => clearCard(activeCard));
    grid.addEventListener("pointercancel", () => clearCard(activeCard));
  }

  function clearAllTilts() {
    document.querySelectorAll(".movie-card.is-tilting").forEach((card) => {
      card.style.removeProperty("--tilt-x");
      card.style.removeProperty("--tilt-y");
      card.classList.remove("is-tilting");
    });
  }

  function restartAnimation(element, className, removeAfter = 0, group = "global") {
    if (!effectsAreActive(group) || !element) return;
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
    if (removeAfter > 0) {
      window.setTimeout(() => element.classList.remove(className), removeAfter);
    }
  }

  const bannerObservers = new WeakSet();
  function observeBannerSlide(slide) {
    if (!(slide instanceof HTMLElement) || bannerObservers.has(slide) || !effectsAreActive("home")) return;
    bannerObservers.add(slide);
    const animateSlide = () => {
      if (!slide.classList.contains("is-active")) return;
      restartAnimation(slide, "is-changing", 720, "home");
      const poster = slide.querySelector(".banner-poster");
      if (poster) restartAnimation(poster, "is-ken-burns", 0, "home");
    };

    const observer = new MutationObserver(animateSlide);
    observer.observe(slide, {
      attributes: true,
      attributeFilter: ["src"],
      characterData: true,
      childList: true,
      subtree: true,
    });
    animateSlide();
  }

  const exitTimers = new WeakMap();
  function finishStepExit(panel) {
    const timer = exitTimers.get(panel);
    if (timer) window.clearTimeout(timer);
    exitTimers.delete(panel);
    panel.hidden = true;
    panel.inert = false;
    panel.removeAttribute("aria-hidden");
    panel.classList.remove("is-step-leaving");
  }

  function transitionBookingStep(previousPanel, nextPanel) {
    if (!effectsAreActive("booking") || !previousPanel || !nextPanel || previousPanel === nextPanel) return false;

    document.querySelectorAll("[data-booking-step-panel].is-step-leaving").forEach(finishStepExit);
    document.querySelectorAll("[data-booking-step-panel].is-step-entering").forEach((panel) => {
      panel.classList.remove("is-step-entering");
    });

    nextPanel.hidden = false;
    nextPanel.inert = false;
    nextPanel.removeAttribute("aria-hidden");
    nextPanel.classList.add("is-step-entering");

    previousPanel.hidden = false;
    previousPanel.inert = true;
    previousPanel.setAttribute("aria-hidden", "true");
    previousPanel.classList.add("is-step-leaving");

    const finish = () => finishStepExit(previousPanel);
    previousPanel.addEventListener("animationend", (event) => {
      if (event.target === previousPanel && event.animationName === "cinema-step-out") finish();
    }, { once: true });
    exitTimers.set(previousPanel, window.setTimeout(finish, 230));
    window.setTimeout(() => nextPanel.classList.remove("is-step-entering"), 380);
    return true;
  }

  const dialogTimers = new WeakMap();
  function openDialog(dialog) {
    if (!effectsAreActive("movies") || !dialog) return;
    const timer = dialogTimers.get(dialog);
    if (timer) window.clearTimeout(timer);
    dialog.classList.remove("is-closing");
    restartAnimation(dialog, "is-opening", 380, "movies");
  }

  function closeDialog(dialog, closeNow) {
    if (!effectsAreActive("movies") || !dialog?.open) return false;
    if (dialog.classList.contains("is-closing")) return true;
    dialog.classList.remove("is-opening");
    dialog.classList.add("is-closing");

    let hasClosed = false;
    const finish = () => {
      if (hasClosed) return;
      hasClosed = true;
      dialog.classList.remove("is-closing", "is-opening");
      dialogTimers.delete(dialog);
      closeNow();
    };
    dialog.addEventListener("animationend", (event) => {
      if (event.target.matches(".movie-dialog-panel") && event.animationName === "cinema-dialog-exit") finish();
    }, { once: true });
    dialogTimers.set(dialog, window.setTimeout(finish, 230));
    return true;
  }

  const gridUpdateTimers = new WeakMap();
  function updateGrid(grid, cards) {
    if (!(grid instanceof HTMLElement) || !Array.isArray(cards)) return;
    const pendingTimer = gridUpdateTimers.get(grid);
    if (pendingTimer) window.clearTimeout(pendingTimer);
    grid.querySelectorAll(".cinema-grid-exiting").forEach((card) => card.classList.remove("cinema-grid-exiting"));

    if (!effectsAreActive("movies") || grid.children.length === 0) {
      grid.replaceChildren(...cards);
      applyGridCards(grid);
      return;
    }

    [...grid.children].forEach((card) => card.classList.add("cinema-grid-exiting"));
    gridUpdateTimers.set(grid, window.setTimeout(() => {
      grid.replaceChildren(...cards);
      applyGridCards(grid);
      gridUpdateTimers.delete(grid);
    }, 190));
  }

  const moneyFrames = new WeakMap();
  const moneyValues = new WeakMap();
  function readMoney(text) {
    const match = text.match(/\d[\d.,]*/);
    if (!match) return null;
    return Number(match[0].replace(/\D/g, ""));
  }

  function tickMoney(element) {
    if (!(element instanceof HTMLElement) || moneyFrames.has(element)) return;
    const text = element.textContent.trim();
    const nextValue = readMoney(text);
    if (nextValue === null) return;
    const previousValue = moneyValues.get(element);
    moneyValues.set(element, nextValue);
    if (previousValue === undefined || previousValue === nextValue || !effectsAreActive("booking")) return;

    const numberMatch = text.match(/\d[\d.,]*/);
    const suffix = numberMatch ? text.slice(numberMatch.index + numberMatch[0].length) : "";
    const formatter = new Intl.NumberFormat("vi-VN");
    const liveRegion = element.closest("[aria-live]");
    const previousLiveValue = liveRegion?.getAttribute("aria-live");
    liveRegion?.setAttribute("aria-live", "off");
    element.classList.add("is-counting");
    const startTime = performance.now();
    const duration = 420;

    const frameState = { id: 0 };
    moneyFrames.set(element, frameState);
    const animate = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - (1 - progress) ** 3;
      const amount = Math.round(previousValue + (nextValue - previousValue) * eased);
      element.textContent = `${formatter.format(amount)}${suffix}`;
      if (progress < 1 && effectsAreActive("booking")) {
        frameState.id = window.requestAnimationFrame(animate);
        return;
      }

      element.textContent = text;
      element.classList.remove("is-counting");
      moneyFrames.delete(element);
      moneyValues.set(element, nextValue);
      if (liveRegion && previousLiveValue) liveRegion.setAttribute("aria-live", previousLiveValue);
      else liveRegion?.removeAttribute("aria-live");
    };
    frameState.id = window.requestAnimationFrame(animate);
    window.setTimeout(() => element.classList.remove("is-counting"), 260);
  }

  function addSeatEntrance(seat) {
    if (!(seat instanceof HTMLElement) || seat.classList.contains("cinema-seat-enter")) return;
    if (!effectsAreActive("booking")) return;
    const seatId = seat.dataset.seatId ?? "A1";
    const rowOrder = Math.max(0, seatId.charCodeAt(0) - 65);
    const columnOrder = Math.max(0, Number(seatId.slice(1)) - 1);
    seat.style.setProperty("--seat-delay", `${Math.min(rowOrder * 52 + columnOrder * 6, 270)}ms`);
    seat.classList.add("cinema-seat-enter");
    window.setTimeout(() => seat.classList.remove("cinema-seat-enter"), 760);
  }

  function animateConfetti(ticket) {
    if (!effectsAreActive("booking") || ticket.dataset.confettiShown === "true") return;
    ticket.dataset.confettiShown = "true";
    const positions = ["8%", "18%", "32%", "68%", "82%", "92%", "25%", "75%"];
    const colors = ["#27c5e8", "#ffd43b", "#f58220", "#8ce3f1"];
    const fragment = document.createDocumentFragment();
    positions.forEach((position, index) => {
      const piece = document.createElement("span");
      piece.className = "cinema-confetti";
      piece.setAttribute("aria-hidden", "true");
      piece.style.setProperty("--confetti-x", position);
      piece.style.setProperty("--confetti-color", colors[index % colors.length]);
      piece.style.setProperty("--confetti-delay", `${index * 22}ms`);
      fragment.append(piece);
    });
    ticket.append(fragment);
    window.setTimeout(() => {
      ticket.querySelectorAll(".cinema-confetti").forEach((piece) => piece.remove());
      ticket.classList.remove("is-ticket-entering");
    }, 900);
  }

  function markAddedNode(node) {
    if (!(node instanceof HTMLElement)) return;
    if (node.matches("[data-reveal]")) revealOnce(node);
    node.querySelectorAll("[data-reveal]").forEach((element) => revealOnce(element));

    if (node.matches(".movie-grid")) applyGridCards(node);
    node.querySelectorAll(".movie-grid").forEach(applyGridCards);
    const parentGrid = node.matches(".movie-card") ? node.parentElement?.closest(".movie-grid") : null;
    if (parentGrid) applyGridCards(parentGrid);

    if (node.matches(".banner-slide")) observeBannerSlide(node);
    node.querySelectorAll(".banner-slide").forEach(observeBannerSlide);
    node.querySelectorAll(".seat-button").forEach(addSeatEntrance);
    if (node.matches(".seat-button")) addSeatEntrance(node);
  }

  document.querySelectorAll("[data-reveal]").forEach((element) => revealOnce(element));
  document.querySelectorAll(".movie-grid").forEach(applyGridCards);
  document.querySelectorAll(".banner-slide").forEach(observeBannerSlide);
  document.querySelectorAll("[data-seat-map] .seat-button").forEach(addSeatEntrance);

  const documentObserver = new MutationObserver((records) => {
    records.forEach((record) => record.addedNodes.forEach(markAddedNode));
  });
  documentObserver.observe(body, { childList: true, subtree: true });

  const seatMap = document.querySelector("[data-seat-map]");
  const seatStateObserver = new MutationObserver((records) => {
    records.forEach((record) => {
      if (record.type !== "attributes" || record.attributeName !== "aria-pressed") return;
      const seat = record.target;
      if (record.oldValue !== "true" && seat.getAttribute("aria-pressed") === "true") {
      restartAnimation(seat, "is-selected-pop", 340, "booking");
      }
    });
  });
  seatMap?.querySelectorAll(".seat-button").forEach((seat) => {
    seatStateObserver.observe(seat, { attributes: true, attributeOldValue: true, attributeFilter: ["aria-pressed"] });
  });
  if (seatMap) {
    const seatObserver = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return;
        if (node.matches(".seat-button")) addSeatEntrance(node);
        node.querySelectorAll(".seat-button").forEach(addSeatEntrance);
        node.querySelectorAll(".seat-button").forEach((seat) => {
          seatStateObserver.observe(seat, { attributes: true, attributeOldValue: true, attributeFilter: ["aria-pressed"] });
        });
      }));
    });
    seatObserver.observe(seatMap, { childList: true, subtree: true });
  }

  const bookingProgress = document.querySelector("[data-booking-progress]");
  function updateBookingProgress() {
    if (!bookingProgress) return;
    const buttons = [...bookingProgress.querySelectorAll("[data-booking-go-step]")];
    const current = buttons.findIndex((button) => button.getAttribute("aria-current") === "step");
    const progress = buttons.length > 1 && current > 0 ? current / (buttons.length - 1) : 0;
    bookingProgress.style.setProperty("--booking-progress-fill", String(progress));
  }
  updateBookingProgress();
  if (bookingProgress) {
    const progressObserver = new MutationObserver(updateBookingProgress);
    progressObserver.observe(bookingProgress, { attributes: true, subtree: true, attributeFilter: ["aria-current"] });
  }

  const moneyObserver = new MutationObserver((records) => {
    records.forEach((record) => {
      const element = record.target instanceof HTMLElement
        ? record.target
        : record.target.parentElement;
      const moneyElement = element?.closest("[data-booking-total], [data-booking-summary-total]");
      if (moneyElement) tickMoney(moneyElement);
    });
  });
  document.querySelectorAll("[data-booking-total], [data-booking-summary-total]").forEach((element) => {
    moneyValues.set(element, readMoney(element.textContent));
    moneyObserver.observe(element, { childList: true, characterData: true, subtree: true });
  });

  const bookingConfirmation = document.querySelector("[data-booking-confirmation]");
  if (bookingConfirmation) {
    const confirmationObserver = new MutationObserver(() => {
      if (bookingConfirmation.hidden) {
        delete bookingConfirmation.dataset.confettiShown;
        bookingConfirmation.querySelectorAll(".cinema-confetti").forEach((piece) => piece.remove());
        bookingConfirmation.classList.remove("is-ticket-entering");
        return;
      }
      restartAnimation(bookingConfirmation, "is-ticket-entering", 900, "booking");
      animateConfetti(bookingConfirmation);
    });
    confirmationObserver.observe(bookingConfirmation, { attributes: true, attributeFilter: ["hidden"] });
  }

  window.cinemaEffects = {
    updateGrid,
    openDialog,
    closeDialog,
    transitionBookingStep,
  };

  body.classList.add("cinema-effects-ready");

  function handleReducedMotionChange(event) {
    if (!event.matches) return;
    revealObserver?.disconnect();
    document.querySelectorAll(".cinema-reveal-item").forEach((element) => element.classList.add("is-visible"));
    clearAllTilts();
  }
  reducedMotion.addEventListener?.("change", handleReducedMotionChange);
})();
