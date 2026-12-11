// Locations map + property pages. Data lives in data/properties.json.
(function () {
  "use strict";
  var map = document.getElementById("map");
  var detail = document.getElementById("prop");

  function load() { return fetch("data/properties.json").then(function (r) { return r.json(); }); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  function specs(p) {
    var s = [];
    if (p.bedrooms != null) s.push(["Bedrooms", String(p.bedrooms)]);
    if (p.bathrooms != null) s.push(["Bathrooms", String(p.bathrooms)]);
    if (p.siteArea) s.push(["Site area", p.siteArea]);
    if (p.plan) s.push(["Status", p.plan]);
    return s;
  }
  function tag(p) { return [p.area, p.plan, p.siteArea].filter(Boolean).join(" · "); }

  if (map) {
    load().then(function (props) {
      var dlg = document.getElementById("card");
      var list = document.getElementById("map-list");
      props.forEach(function (p) {
        var pin = el("button", "pin");
        pin.type = "button";
        pin.style.left = p.map.x + "%"; pin.style.top = p.map.y + "%";
        pin.setAttribute("aria-label", p.name + ", " + p.area);
        pin.appendChild(el("span", "pin-tip", p.name));
        pin.addEventListener("click", function () {
          dlg.querySelector(".card-thumb").style.backgroundImage = p.photo ? 'url("' + p.photo + '")' : "";
          dlg.querySelector(".card-tag").textContent = tag(p);
          dlg.querySelector("h2").textContent = p.name;
          dlg.querySelector(".card-desc").textContent = p.description;
          dlg.querySelector(".btn").href = "property.html?p=" + encodeURIComponent(p.id);
          dlg.showModal();
        });
        map.appendChild(pin);

        var li = el("li"); var a = el("a"); a.href = "property.html?p=" + encodeURIComponent(p.id);
        a.appendChild(el("strong", "", p.name)); a.appendChild(el("span", "", p.area));
        li.appendChild(a); list.appendChild(li);
      });
      dlg.querySelector(".card-close").addEventListener("click", function () { dlg.close(); });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    });
  }

  if (detail) {
    var id = new URLSearchParams(location.search).get("p");
    load().then(function (props) {
      var p = props.filter(function (x) { return x.id === id; })[0];
      if (!p) { detail.querySelector("h1").textContent = "Property not found"; return; }
      document.title = p.name + " | Nuri Developments";
      var hero = document.getElementById("prop-hero");
      if (p.photo) {
        hero.classList.add("has-photo");
        document.querySelector(".nav").classList.add("is-solid");
        hero.style.backgroundImage = "linear-gradient(0deg, rgba(43,38,32,.78), rgba(43,38,32,.12)), url(\"" + p.photo + "\")";
      }
      document.getElementById("prop-tag").textContent = p.area;
      document.getElementById("prop-name").textContent = p.name;
      document.getElementById("prop-desc").textContent = p.description;
      var dl = document.getElementById("prop-stats");
      specs(p).forEach(function (s) {
        var wrap = el("div", "stat"); wrap.appendChild(el("dd", "", s[1])); wrap.appendChild(el("dt", "", s[0])); dl.appendChild(wrap);
      });
    });
  }
})();
