// Contact form: no backend yet, so submitting opens the visitor's email app, pre-filled.
(function () {
  "use strict";
  var form = document.getElementById("contact-form");
  if (!form) return;
  var note = document.getElementById("form-note");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    var d = new FormData(form);
    var body = d.get("message") + "\n\n" + d.get("name") + "\n" + d.get("email");
    location.href = "mailto:" + form.dataset.to + "?subject=" + encodeURIComponent("Website enquiry from " + d.get("name")) + "&body=" + encodeURIComponent(body);
    note.textContent = "Opening your email app. If nothing happens, write to " + form.dataset.to + ".";
  });
})();
