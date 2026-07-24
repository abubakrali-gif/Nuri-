// Loads data/properties.json, renders the grid, wires up client-side
// filters (location / listing type / bedrooms), and opens a <dialog> with
// full detail — no server, no separate detail page.
(function () {
  "use strict";

  const grid = document.getElementById("property-grid");
  const emptyState = document.getElementById("filters-empty");
  const dialog = document.getElementById("property-dialog");
  if (!grid || !dialog) return;

  const filterForm = document.getElementById("property-filters");
  const currencyFmt = new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  });

  let properties = [];

  function formatPrice(p) {
    const amount = currencyFmt.format(p.price);
    return p.listingType === "rent" ? `${amount} / ${p.period || "month"}` : amount;
  }

  function cardTemplate(p) {
    const article = document.createElement("article");
    article.className = "property-card";
    article.setAttribute("data-reveal", "");

    article.innerHTML = `
      <button type="button" class="property-card__cta" aria-haspopup="dialog" data-id="${p.id}">
        <div class="property-card__media media-placeholder ${p.placeholder}">
          ${p.tag ? `<span class="property-card__tag">${p.tag}</span>` : ""}
        </div>
        <div class="property-card__body">
          <p class="property-card__price">${formatPrice(p)}</p>
          <h3 class="property-card__title">${p.title}</h3>
          <p class="property-card__location">${p.neighborhood}, Nairobi &middot; ${p.category}</p>
          <div class="property-card__meta">
            <span>${p.bedrooms} bed</span>
            <span>${p.bathrooms} bath</span>
            <span>${p.size} m&sup2;</span>
          </div>
        </div>
      </button>
    `;
    return article;
  }

  function renderGrid(list) {
    grid.innerHTML = "";
    if (!list.length) {
      emptyState.hidden = false;
      return;
    }
    emptyState.hidden = true;
    const frag = document.createDocumentFragment();
    list.forEach((p) => frag.appendChild(cardTemplate(p)));
    grid.appendChild(frag);

    // Re-run reveal-on-scroll for the freshly inserted cards.
    if (window.__reobserveReveal) window.__reobserveReveal();
    else {
      grid.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("in-view"));
    }
  }

  function openDetail(id) {
    const p = properties.find((item) => item.id === id);
    if (!p) return;

    document.getElementById("dialog-media").className = `dialog-media media-placeholder ${p.placeholder}`;
    document.getElementById("dialog-price").textContent = formatPrice(p);
    document.getElementById("dialog-title").textContent = p.title;
    document.getElementById("dialog-location").textContent = `${p.neighborhood}, Nairobi`;
    document.getElementById("dialog-bedrooms").textContent = `${p.bedrooms} bed`;
    document.getElementById("dialog-bathrooms").textContent = `${p.bathrooms} bath`;
    document.getElementById("dialog-size").textContent = `${p.size} m²`;
    document.getElementById("dialog-description").textContent = p.description;

    const featuresEl = document.getElementById("dialog-features");
    featuresEl.innerHTML = "";
    p.features.forEach((f) => {
      const li = document.createElement("li");
      li.textContent = f;
      featuresEl.appendChild(li);
    });

    const enquireLink = document.getElementById("dialog-enquire");
    if (enquireLink) {
      enquireLink.href = `contact.html?property=${encodeURIComponent(p.title)}`;
    }

    dialog.showModal();
  }

  grid.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-id]");
    if (trigger) openDetail(trigger.getAttribute("data-id"));
  });

  const closeBtn = dialog.querySelector(".dialog-close");
  if (closeBtn) closeBtn.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    const rect = dialog.getBoundingClientRect();
    const inside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!inside) dialog.close();
  });

  function applyFilters() {
    const data = new FormData(filterForm);
    const location = data.get("location");
    const listingType = data.get("listingType");
    const bedrooms = data.get("bedrooms");

    const filtered = properties.filter((p) => {
      if (location && p.neighborhood !== location) return false;
      if (listingType && p.listingType !== listingType) return false;
      if (bedrooms && p.bedrooms < Number(bedrooms)) return false;
      return true;
    });

    renderGrid(filtered);
  }

  if (filterForm) {
    filterForm.addEventListener("change", applyFilters);
    filterForm.addEventListener("reset", () => window.setTimeout(applyFilters, 0));
  }

  fetch("data/properties.json")
    .then((res) => res.json())
    .then((data) => {
      properties = data;

      if (filterForm) {
        const locations = [...new Set(properties.map((p) => p.neighborhood))].sort();
        const locationSelect = filterForm.querySelector('[name="location"]');
        locations.forEach((loc) => {
          const opt = document.createElement("option");
          opt.value = loc;
          opt.textContent = loc;
          locationSelect.appendChild(opt);
        });
      }

      renderGrid(properties);
    })
    .catch(() => {
      grid.innerHTML =
        '<p class="filters-empty">Listings are temporarily unavailable. Please check back shortly or <a href="contact.html">contact us</a> directly.</p>';
    });
})();
