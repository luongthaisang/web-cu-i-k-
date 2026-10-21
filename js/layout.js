"use strict";

const currentPage = document.body.dataset.page;
const headerHost = document.querySelector("[data-site-header]");
const footerHost = document.querySelector("[data-site-footer]");

if (headerHost) {
  headerHost.innerHTML = `
    <header id="header" class="site-header">
      <div class="site-header-inner">
        <a class="brand-mark" href="index.html" aria-label="Galaxy Cinema, Trang chủ" hidden>
          <img class="brand-logo" src="assets/logo-chu.jpg" alt="Galaxy Cinema" hidden>
        </a>
        <button class="menu-toggle" type="button" aria-label="Mở menu điều hướng" aria-expanded="false" aria-controls="primary-navigation" data-menu-toggle>
          <span class="menu-toggle-icon" aria-hidden="true"><span></span><span></span><span></span></span>
        </button>
        <button class="mobile-search-toggle" type="button" aria-label="Mở tìm kiếm" aria-expanded="false" aria-controls="nav-search-form" data-search-toggle>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.8" cy="10.8" r="6.3"></circle><path d="m15.5 15.5 4.2 4.2"></path></svg>
        </button>
        <form id="nav-search-form" class="nav-search-form" role="search" action="phim.html">
          <label class="visually-hidden" for="nav-movie-search">Tìm kiếm phim</label>
          <svg class="nav-search-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.8" cy="10.8" r="6.3"></circle><path d="m15.5 15.5 4.2 4.2"></path></svg>
          <input id="nav-movie-search" data-movie-search-input type="search" aria-label="Tìm kiếm phim" name="tim" placeholder="Tìm kiếm phim" autocomplete="off" enterkeyhint="search">
          <button class="nav-search-clear" type="button" aria-label="Xóa nội dung tìm kiếm" data-search-clear hidden>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"></path></svg>
          </button>
        </form>
        <nav id="primary-navigation" class="primary-nav" aria-label="Điều hướng chính">
          <div class="primary-links">
            <a href="index.html" data-page-link="home">Trang chủ</a>
            <a href="phim.html" data-page-link="movies">Phim</a>
            <a href="xem-phim.html" data-page-link="watch">Xem phim</a>
            <a href="rap-suat-chieu.html" data-page-link="cinemas">Rạp &amp; suất chiếu</a>
            <a href="ve-cua-toi.html" data-page-link="tickets">Vé của tôi</a>
          </div>
          <div class="nav-actions">
            <a class="booking-link" href="dat-ve.html" data-page-link="booking">Đặt vé</a>
          </div>
        </nav>
      </div>
    </header>`;

  headerHost.querySelectorAll("[data-page-link]").forEach((link) => {
    if (link.dataset.pageLink === currentPage) {
      link.setAttribute("aria-current", "page");
    }
  });

  const menuToggle = headerHost.querySelector("[data-menu-toggle]");
  const primaryNavigation = headerHost.querySelector("#primary-navigation");
  const mobileNavigation = window.matchMedia("(max-width: 880px)");
  const compactSearch = window.matchMedia("(max-width: 600px)");
  const navSearchForm = headerHost.querySelector("#nav-search-form");
  const navSearchInput = headerHost.querySelector("#nav-movie-search");
  const navSearchClear = headerHost.querySelector("[data-search-clear]");
  const searchToggle = headerHost.querySelector("[data-search-toggle]");

  function updateSearchClearButton() {
    navSearchClear.hidden = navSearchInput.value.length === 0;
  }

  function setSharedMovieSearch(query, { immediate = false } = {}) {
    const value = String(query ?? "");
    document.querySelectorAll("[data-movie-search-input]").forEach((input) => {
      if (input.value !== value) input.value = value;
    });
    const moviePageSearch = document.querySelector("#movie-search");
    if (moviePageSearch && moviePageSearch.value !== value) moviePageSearch.value = value;
    updateSearchClearButton();
    document.dispatchEvent(new CustomEvent("cinema:movie-search", {
      detail: { value, immediate },
    }));
  }

  window.cinemaMovieSearch = {
    setQuery: setSharedMovieSearch,
    focus() {
      if (compactSearch.matches && !headerHost.querySelector(".site-header").classList.contains("header-search-open")) {
        setSearchOpen(true);
      }
      navSearchInput.focus({ preventScroll: true });
    },
  };

  function setSearchOpen(isOpen, focusInput = false) {
    if (!compactSearch.matches) return;
    if (isOpen) setMenuOpen(false);
    headerHost.querySelector(".site-header").classList.toggle("header-search-open", isOpen);
    searchToggle.setAttribute("aria-expanded", String(isOpen));
    searchToggle.setAttribute("aria-label", isOpen ? "Đóng tìm kiếm" : "Mở tìm kiếm");
    navSearchForm.setAttribute("aria-hidden", String(!isOpen));
    if (focusInput && isOpen) requestAnimationFrame(() => navSearchInput.focus({ preventScroll: true }));
  }

  navSearchInput.addEventListener("input", () => {
    setSharedMovieSearch(navSearchInput.value);
  });

  navSearchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = navSearchInput.value.trim();
    if (currentPage === "movies") {
      setSharedMovieSearch(query, { immediate: true });
    } else if (query) {
      window.location.href = `phim.html?tim=${encodeURIComponent(query)}`;
    }
  });

  navSearchClear.addEventListener("click", () => {
    setSharedMovieSearch("", { immediate: true });
    navSearchInput.focus({ preventScroll: true });
  });

  searchToggle.addEventListener("click", () => {
    const isOpen = searchToggle.getAttribute("aria-expanded") === "true";
    setSearchOpen(!isOpen, !isOpen);
  });

  function setMenuOpen(isOpen, restoreFocus = false) {
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng",
    );
    primaryNavigation.classList.toggle("is-open", isOpen);
    if (restoreFocus) menuToggle.focus({ preventScroll: true });
  }

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") !== "true";
    if (isOpen) setSearchOpen(false);
    setMenuOpen(isOpen);
  });

  primaryNavigation.addEventListener("click", (event) => {
    if (event.target.closest("a[href]") && mobileNavigation.matches) {
      setMenuOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    const searchFieldFocused = event.target === navSearchInput || event.target?.matches?.("#movie-search");
    if (event.key === "Escape" && searchFieldFocused) {
      event.preventDefault();
      event.stopPropagation();
      setSharedMovieSearch("", { immediate: true });
      event.target.blur();
      setSearchOpen(false);
      return;
    }

    if (event.key === "Escape" && compactSearch.matches && headerHost.querySelector(".site-header").classList.contains("header-search-open")) {
      event.preventDefault();
      setSearchOpen(false);
      searchToggle.focus({ preventScroll: true });
      return;
    }

    if (
      event.key === "/" &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !event.target?.matches?.("input, textarea, select, [contenteditable='true']")
    ) {
      event.preventDefault();
      if (compactSearch.matches) setSearchOpen(true);
      navSearchInput.focus({ preventScroll: true });
      return;
    }

    if (
      event.key === "Escape" &&
      mobileNavigation.matches &&
      menuToggle.getAttribute("aria-expanded") === "true"
    ) {
      setMenuOpen(false, true);
    }
  });

  mobileNavigation.addEventListener("change", (event) => {
    if (!event.matches) setMenuOpen(false);
  });

  compactSearch.addEventListener("change", (event) => {
    if (!event.matches) {
      headerHost.querySelector(".site-header").classList.remove("header-search-open");
      searchToggle.setAttribute("aria-expanded", "false");
      searchToggle.setAttribute("aria-label", "Mở tìm kiếm");
      navSearchForm.setAttribute("aria-hidden", "false");
    } else {
      navSearchForm.setAttribute("aria-hidden", "true");
    }
  });

  navSearchForm.setAttribute("aria-hidden", String(compactSearch.matches));
  updateSearchClearButton();

  const brandLogo = headerHost.querySelector(".brand-logo");
  const brandMark = brandLogo.closest(".brand-mark");
  const showLoadedLogo = () => {
    if (brandLogo.naturalWidth > 0) {
      brandLogo.hidden = false;
      brandMark.hidden = false;
    } else {
      brandMark.hidden = true;
    }
  };
  if (brandLogo.complete) {
    showLoadedLogo();
  } else {
    brandLogo.addEventListener("load", showLoadedLogo, { once: true });
    brandLogo.addEventListener("error", showLoadedLogo, { once: true });
  }
}

if (footerHost) {
  const footerNavigationGroups = [
    {
      id: "pages",
      label: "Trang",
      links: [
        { label: "Trang chủ", href: "index.html", page: "home" },
        { label: "Phim", href: "phim.html", page: "movies" },
        { label: "Xem phim", href: "xem-phim.html", page: "watch" },
        { label: "Rạp &amp; suất chiếu", href: "rap-suat-chieu.html", page: "cinemas" },
        { label: "Đặt vé", href: "dat-ve.html", page: "booking" },
        { label: "Vé của tôi", href: "ve-cua-toi.html", page: "tickets" }
      ]
    },
    {
      id: "movies",
      label: "Phim",
      links: [
        { label: "Phim nổi bật", href: "index.html#banner" },
        { label: "Phim đang chiếu", href: "index.html#phim-dang-chieu" },
        { label: "Phim sắp chiếu", href: "index.html#phim-sap-chieu" },
        { label: "Tất cả phim", href: "phim.html", page: "movies" }
      ]
    },
    {
      id: "watch-booking",
      label: "Xem &amp; đặt vé",
      links: [
        { label: "Xem phim trực tuyến", href: "xem-phim.html", page: "watch" },
        { label: "Đặt vé", href: "dat-ve.html", page: "booking" }
      ]
    }
  ];
  const footerGroupsMarkup = footerNavigationGroups.map((group) => `
    <nav class="footer-group" aria-label="${group.label}" aria-labelledby="footer-${group.id}-heading">
      <h2 id="footer-${group.id}-heading">${group.label.toUpperCase()}</h2>
      <ul>
        ${group.links.map((link) => `
          <li><a href="${link.href}"${link.page ? ` data-page-link="${link.page}"` : ""}>${link.label}</a></li>
        `).join("")}
      </ul>
    </nav>`).join("");

  footerHost.innerHTML = `
    <footer id="footer" class="site-footer" aria-label="Chân trang">
      <div class="site-footer-inner" data-reveal>
        <div class="footer-top-grid">
          ${footerGroupsMarkup}
          <div class="footer-brand-column">
            <a class="footer-logo-frame footer-top-logo" href="index.html" aria-label="Galaxy Cinema, Trang chủ">
              <img src="assets/logo-chu.jpg" alt="Galaxy Cinema" width="2192" height="1160" loading="lazy" decoding="async">
            </a>
            <nav class="footer-socials" aria-label="Mạng xã hội">
              <ul>
                <li><a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M13.7 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.5 1.6-1.5H17V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.5v3.2h2.8V21z"></path></svg>
                </a></li>
                <li><a href="https://www.youtube.com/" target="_blank" rel="noopener noreferrer" aria-label="YouTube">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="footer-youtube-frame" d="M21.4 7a2.8 2.8 0 0 0-2-2C17.7 4.5 12 4.5 12 4.5s-5.7 0-7.4.5a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2.2 12a29 29 0 0 0 .4 5 2.8 2.8 0 0 0 2 2c1.7.5 7.4.5 7.4.5s5.7 0 7.4-.5a2.8 2.8 0 0 0 2-2 29 29 0 0 0 .4-5 29 29 0 0 0-.4-5z"></path><path class="footer-social-play" d="m10 15.5 5-3.5-5-3.5z"></path></svg>
                </a></li>
                <li><a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3.5" y="3.5" width="17" height="17" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle class="footer-social-dot" cx="17.7" cy="6.7" r="1"></circle></svg>
                </a></li>
              </ul>
            </nav>
          </div>
        </div>

        <div class="footer-company-row">
          <div class="footer-company-details">
            <h2>CÔNG TY CỔ PHẦN PHIM THIÊN NGÂN</h2>
            <p>MST: 0101595681</p>
            <p>3/9 Võ Văn Tân, Phường Xuân Hòa, Thành phố Hồ Chí Minh, Việt Nam</p>
            <p class="footer-contact-line">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.6 2.8h3.1l1.5 4.1-2 1.7a15.2 15.2 0 0 0 6.2 6.2l1.7-2 4.1 1.5v3.1a2 2 0 0 1-2.2 2A17.7 17.7 0 0 1 4.6 5a2 2 0 0 1 2-2.2Z"></path></svg>
              <span>028.39.333.303 - 19002224 (9:00 - 22:00)</span>
            </p>
            <p class="footer-contact-line">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="m4 7 8 6 8-6"></path></svg>
              <span>hotro@galaxystudio.vn</span>
            </p>
          </div>
        </div>
        <p class="footer-disclaimer">Website mô phỏng phục vụ học tập, không phải trang chính thức của Galaxy Cinema. Lịch chiếu, giá vé và dữ liệu đều là minh họa.</p>
      </div>
    </footer>`;

  footerHost.querySelectorAll("[data-page-link]").forEach((link) => {
    if (link.dataset.pageLink === currentPage) {
      link.setAttribute("aria-current", "page");
    }
  });

  footerHost.querySelectorAll(".footer-logo-frame img").forEach((footerLogo) => {
    const hideBrokenLogo = () => {
      footerLogo.closest(".footer-logo-frame").hidden = footerLogo.naturalWidth === 0;
    };
    if (footerLogo.complete) {
      hideBrokenLogo();
    } else {
      footerLogo.addEventListener("load", hideBrokenLogo, { once: true });
      footerLogo.addEventListener("error", hideBrokenLogo, { once: true });
    }
  });
}

