// Contact form: client-side only (no backend wired up yet). Pre-fills the
// message when arriving from a property "Enquire" link, validates on
// submit, and shows an inline confirmation instead of posting anywhere.
(function () {
  "use strict";

  const form = document.getElementById("contact-form");
  const status = document.getElementById("form-status");
  if (!form) return;

  const params = new URLSearchParams(window.location.search);
  const property = params.get("property");
  if (property) {
    const messageField = form.querySelector("#message");
    if (messageField && !messageField.value) {
      messageField.value = `I'd like more information about "${property}".`;
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // No backend is connected yet — this is where a real submission
    // (fetch to an API, mailto service, etc.) would be wired in.
    status.hidden = false;
    status.textContent = "Thank you — we've received your message and will be in touch within one business day.";
    form.reset();
    status.focus();
  });
})();
