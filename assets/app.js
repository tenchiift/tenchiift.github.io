(function () {
  var STORAGE_KEY = "tenchiift-theme";
  var root = document.documentElement;

  function getPreferredTheme() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") {
        return saved;
      }
    } catch (e) {
      // Ignore storage errors in restricted webviews.
    }
    return "dark";
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    var buttons = document.querySelectorAll("[data-theme-toggle]");
    buttons.forEach(function (btn) {
      var label = btn.querySelector("[data-theme-label]");
      var next = theme === "dark" ? "Light" : "Dark";
      btn.setAttribute("aria-label", "Switch to " + next.toLowerCase() + " theme");
      btn.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
      if (label) {
        label.textContent = next;
      }
    });
  }

  applyTheme(getPreferredTheme());

  document.addEventListener("click", function (event) {
    var toggle = event.target.closest("[data-theme-toggle]");
    if (toggle) {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {
        // Ignore storage errors.
      }
      return;
    }

    var copyBtn = event.target.closest("[data-copy-url]");
    if (copyBtn) {
      var url = copyBtn.getAttribute("data-copy-url") || "https://tenchiift.github.io/";
      var original = copyBtn.getAttribute("data-original-label") || copyBtn.textContent;
      copyBtn.setAttribute("data-original-label", original);

      function showCopied(text) {
        copyBtn.textContent = text;
        window.clearTimeout(copyBtn._copyTimer);
        copyBtn._copyTimer = window.setTimeout(function () {
          copyBtn.textContent = original;
        }, 1800);
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(
          function () {
            showCopied("Copied");
          },
          function () {
            fallbackCopy(url, showCopied);
          }
        );
      } else {
        fallbackCopy(url, showCopied);
      }
    }
  });

  function fallbackCopy(text, done) {
    try {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.left = "-9999px";
      document.body.appendChild(area);
      area.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(area);
      done(ok ? "Copied" : "Copy failed");
    } catch (e) {
      done("Copy failed");
    }
  }

  // Catalog search & category filter (index.html)
  var searchInput = document.getElementById("pkg-search");
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
  var cards = Array.prototype.slice.call(document.querySelectorAll("[data-package-card]"));
  var statusEl = document.getElementById("catalog-status");
  var emptyState = document.getElementById("catalog-empty");
  var resetBtn = document.getElementById("reset-filters");
  var activeFilter = "all";

  function updateCatalog() {
    if (!cards.length) {
      return;
    }
    var query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    var visible = 0;

    cards.forEach(function (card) {
      var category = card.getAttribute("data-category") || "";
      var haystack = (card.getAttribute("data-search") || "").toLowerCase();
      var matchesCategory = activeFilter === "all" || category === activeFilter;
      var matchesQuery = !query || haystack.indexOf(query) !== -1;
      var show = matchesCategory && matchesQuery;
      card.hidden = !show;
      if (show) {
        visible += 1;
      }
    });

    if (statusEl) {
      var label = visible === 1 ? "package" : "packages";
      statusEl.textContent = "Showing " + visible + " of " + cards.length + " " + label;
    }
    if (emptyState) {
      emptyState.hidden = visible !== 0;
    }
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeFilter = btn.getAttribute("data-filter") || "all";
      filterButtons.forEach(function (other) {
        other.setAttribute("aria-pressed", other === btn ? "true" : "false");
      });
      updateCatalog();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", updateCatalog);
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      activeFilter = "all";
      if (searchInput) {
        searchInput.value = "";
      }
      filterButtons.forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-filter") === "all" ? "true" : "false");
      });
      updateCatalog();
      if (searchInput) {
        searchInput.focus();
      }
    });
  }

  updateCatalog();

  // Screenshot carousel controls (works for any number of screenshots)
  var carousels = Array.prototype.slice.call(document.querySelectorAll("[data-shot-carousel]"));
  carousels.forEach(function (wrap) {
    var track = wrap.querySelector(".screenshot-strip");
    var prevBtn = wrap.querySelector("[data-carousel-prev]");
    var nextBtn = wrap.querySelector("[data-carousel-next]");
    var countEl = wrap.querySelector("[data-shot-count]");
    if (!track) {
      return;
    }

    var total = track.querySelectorAll(".shot-btn").length;
    if (countEl) {
      countEl.textContent = total + (total === 1 ? " image" : " images");
    }

    function updateArrows() {
      var maxScroll = track.scrollWidth - track.clientWidth - 2;
      if (prevBtn) {
        prevBtn.disabled = track.scrollLeft <= 2;
      }
      if (nextBtn) {
        nextBtn.disabled = track.scrollLeft >= maxScroll;
      }
    }

    function scrollByCard(dir) {
      var first = track.querySelector(".shot-btn");
      var step = first ? first.getBoundingClientRect().width + 14 : Math.round(track.clientWidth * 0.5);
      track.scrollBy({ left: dir * step, behavior: "smooth" });
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        scrollByCard(-1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        scrollByCard(1);
      });
    }

    track.addEventListener("scroll", updateArrows, { passive: true });
    window.addEventListener("resize", updateArrows);
    updateArrows();
  });

  // Screenshot lightbox (depiction pages)
  var lightbox = document.getElementById("lightbox");
  var shotButtons = Array.prototype.slice.call(document.querySelectorAll("[data-lightbox-src]"));
  if (lightbox && shotButtons.length) {
    var lbImg = document.getElementById("lightbox-img");
    var lbCaption = document.getElementById("lightbox-caption");
    var lbClose = document.getElementById("lightbox-close");
    var lbPrev = document.getElementById("lightbox-prev");
    var lbNext = document.getElementById("lightbox-next");
    var currentIndex = 0;
    var lastTrigger = null;

    function renderShot(index) {
      currentIndex = (index + shotButtons.length) % shotButtons.length;
      var btn = shotButtons[currentIndex];
      lbImg.src = btn.getAttribute("data-lightbox-src");
      lbImg.alt = btn.getAttribute("data-lightbox-alt") || "";
      if (lbCaption) {
        lbCaption.textContent = (currentIndex + 1) + " / " + shotButtons.length + " : " + lbImg.alt;
      }
    }

    function openLightbox(index, trigger) {
      lastTrigger = trigger || null;
      renderShot(index);
      lightbox.hidden = false;
      document.body.style.overflow = "hidden";
      if (lbClose) {
        lbClose.focus();
      }
    }

    function closeLightbox() {
      lightbox.hidden = true;
      document.body.style.overflow = "";
      if (lastTrigger) {
        lastTrigger.focus();
      }
    }

    shotButtons.forEach(function (btn, idx) {
      btn.addEventListener("click", function () {
        openLightbox(idx, btn);
      });
    });

    if (lbClose) {
      lbClose.addEventListener("click", closeLightbox);
    }
    if (lbPrev) {
      lbPrev.addEventListener("click", function () {
        renderShot(currentIndex - 1);
      });
    }
    if (lbNext) {
      lbNext.addEventListener("click", function () {
        renderShot(currentIndex + 1);
      });
    }

    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox) {
        closeLightbox();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (lightbox.hidden) {
        return;
      }
      if (event.key === "Escape") {
        closeLightbox();
      } else if (event.key === "ArrowLeft") {
        renderShot(currentIndex - 1);
      } else if (event.key === "ArrowRight") {
        renderShot(currentIndex + 1);
      }
    });
  }
})();
