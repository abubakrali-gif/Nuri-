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

  // Listings whose commercial terms aren't published yet show the prime-market
  // convention rather than a fabricated figure.
  function formatPrice(p) {
    if (p.price == null) return "Price on application";
    const amount = currencyFmt.format(p.price);
    return p.listingType === "rent" ? `${amount} / ${p.period || "month"}` : amount;
  }

  // "Kyuna, Nairobi · Villa" when we know the type, "Kyuna, Nairobi" when we don't.
  function formatLocation(p) {
    const parts = [`${p.neighborhood}, Nairobi`];
    if (p.category) parts.push(p.category);
    return parts.join(" &middot; ");
  }

  // Any of bed / bath / size may be unknown; only render the ones we have so
  // the row never reads "null bed".
  function metaItems(p) {
    const items = [];
    if (p.bedrooms != null) items.push(`${p.bedrooms} bed`);
    if (p.bathrooms != null) items.push(`${p.bathrooms} bath`);
    if (p.size != null) items.push(`${p.size} m&sup2;`);
    return items;
  }

  function cardTemplate(p) {
    const article = document.createElement("article");
    article.className = "property-card";
    article.setAttribute("data-reveal", "");

    const meta = metaItems(p);

    article.innerHTML = `
      <button type="button" class="property-card__cta" aria-haspopup="dialog" data-id="${p.id}">
        <div class="property-card__media media-placeholder ${p.placeholder}">
          ${p.tag ? `<span class="property-card__tag">${p.tag}</span>` : ""}
        </div>
        <div class="property-card__body">
          <p class="property-card__price">${formatPrice(p)}</p>
          <h3 class="property-card__title">${p.title}</h3>
          <p class="property-card__location">${formatLocation(p)}</p>
          ${
            meta.length
              ? `<div class="property-card__meta">${meta
                  .map((m) => `<span>${m}</span>`)
                  .join("")}</div>`
              : ""
          }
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
    document.getElementById("dialog-location").textContent = p.address || `${p.neighborhood}, Nairobi`;

    // Hide any spec we don't have a published figure for.
    const specs = [
      ["dialog-bedrooms", p.bedrooms != null ? `${p.bedrooms} bed` : null],
      ["dialog-bathrooms", p.bathrooms != null ? `${p.bathrooms} bath` : null],
      ["dialog-size", p.size != null ? `${p.size} m²` : null],
    ];
    specs.forEach(([id, text]) => {
      const el = document.getElementById(id);
      el.textContent = text || "";
      el.hidden = !text;
    });

    document.getElementById("dialog-description").textContent = p.description || "";

    const featuresEl = document.getElementById("dialog-features");
    featuresEl.innerHTML = "";
    (p.features || []).forEach((f) => {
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

        // A filter is only worth showing if the current listings actually
        // carry that field — otherwise every option is a dead end. They come
        // back on their own once the data includes prices, types or bed counts.
        const hasValues = (field) => properties.some((p) => p[field] != null);
        [
          ["listingType", "listingType"],
          ["bedrooms", "bedrooms"],
        ].forEach(([control, field]) => {
          if (hasValues(field)) return;
          const select = filterForm.querySelector(`[name="${control}"]`);
          if (select && select.closest("label")) select.closest("label").hidden = true;
        });

        // With nothing left to filter on, the whole bar is noise.
        const visible = [...filterForm.querySelectorAll("label")].filter((l) => !l.hidden);
        filterForm.hidden = visible.length <= 1;
      }

      renderGrid(properties);
    })
    .catch(() => {
      grid.innerHTML =
        '<p class="filters-empty">Listings are temporarily unavailable. Please check back shortly or <a href="contact.html">contact us</a> directly.</p>';
    });
})();
