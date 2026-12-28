/* The felt scenery and small interactions share one scroll frame. The page defaults
   to complete, still illustrations when motion is reduced or this file is missing. */
(function () {
  var root = document.documentElement;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  root.classList.add("motion");          // the CSS for hidden-until-seen only applies with this class
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var all = function (sel, from) { return Array.prototype.slice.call((from || document).querySelectorAll(sel)); };

  // ---------------------------------------------------------------- 1. depth on scroll
  // Each piece moves a little against the page as it crosses the screen. depth = how many pixels
  // it travels from the middle of the screen to the edge; tilt = how far it leans on the way.
  var layers = [];
  function layer(sel, depth, tilt) {
    all(sel).forEach(function (el) {
      el.classList.add("plx");
      if (tilt) el.style.setProperty("--tilt", tilt + "deg");
      layers.push({ el: el, detail: el.querySelector(".maple, .boxes"), depth: depth, y: 0, top: 0, h: 0 });
    });
  }
  layer(".shots figure:nth-child(1)", 26, -1.4);
  layer(".shots figure:nth-child(2)", -20, 1.4);
  layer(".drop", 18, 0);
  layer(".pair-pal:first-child", 16, 0);
  layer(".pair-pal:last-child", -10, 0);

  var floorArt = document.querySelector(".floor-art"), floorTop, floorBottom;
  var vh = window.innerHeight;
  var scenes = all(".landscape").map(function (art) { return { art: art, task: art.parentNode }; });
  var route = document.getElementById("flight-route"), distance = route && route.getTotalLength();
  var ink = document.querySelector("#flight-ink use"), letter = document.querySelector(".flight .letter");
  if (ink && distance) ink.style.strokeDasharray = distance;
  function ease(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  }
  // The plane and the growing dashed line share the same curve, including the heart loop.
  function fly(progress) {
    var at = distance * progress, point = route.getPointAtLength(at);
    var a = route.getPointAtLength(at - 8), b = route.getPointAtLength(at + 8);
    var angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    ink.style.strokeDashoffset = distance - at;
    letter.setAttribute("transform", "translate(" + point.x + " " + point.y + ") rotate(" + (angle + 30) + ")");
  }
  function scenery(scene, sy) {
    var y = scene.top - sy, pass = ease((vh - y) / (vh + scene.height));
    if (pass === scene.pass) return;
    scene.pass = pass;
    if (scene.task.id === "partner") {
      var flight = ease((vh * .94 - y) / (vh * .78));
      if (distance && ink && letter && flight !== scene.flight) fly(flight);
      scene.flight = flight;
      return;
    }
    scene.art.style.setProperty("--pass", pass.toFixed(3));
    if (scene.task.id === "meet") {
      var open = ease((vh * .91 - y) / (vh * .6));
      scene.task.style.setProperty("--open", open.toFixed(3));
      scene.task.style.setProperty("--spread", (1 + scene.growth * open).toFixed(3));
    } else if (scene.task.id === "hearts-task") {
      // The moon clears the ridge on entry. The star follows the bottom edge of
      // the prize so its sweep stays in view even when the crystal opens.
      var moon = ease((vh * .91 - y) / (vh * .58));
      var star = ease((vh * 1.04 - y - scene.height) / (vh * .9));
      scene.art.style.setProperty("--moon", moon.toFixed(3));
      scene.art.style.setProperty("--star", star.toFixed(3));
    } else if (scene.task.id === "worlds" || scene.task.id === "get") {
      var duration = scene.task.id === "worlds" ? .85 : .33;
      scene.task.style.setProperty("--arrival", ease((vh - y) / (vh * duration)).toFixed(3));
    }
  }

  function measure() {
    vh = window.innerHeight;
    var sy = window.pageYOffset;
    if (floorArt) {
      var floor = floorArt.getBoundingClientRect();
      floorTop = floor.top + sy; floorBottom = floor.bottom + sy;
    }
    scenes.forEach(function (scene) {
      var r = scene.task.getBoundingClientRect();
      scene.top = r.top + sy; scene.height = r.height; scene.pass = null;
      if (scene.task.id === "meet") scene.growth = scene.art.offsetWidth / scene.task.closest(".sheet").offsetWidth - 1;
    });
    layers.forEach(function (it) {
      var r = it.el.getBoundingClientRect();
      it.top = r.top + sy - it.y; it.h = r.height;
    });
  }
  function update() {
    waiting = false;
    var sy = window.pageYOffset;
    scenes.forEach(function (scene) { scenery(scene, sy); });
    layers.forEach(function (it) {
      var p = (it.top + it.h / 2 - sy - vh / 2) / vh;          // -0.5 at the top edge, 0.5 at the bottom
      if (p < -1.1 || p > 1.1) return;
      it.y = -p * it.depth * 2;
      it.el.style.setProperty("--py", it.y.toFixed(1) + "px");
      it.el.style.setProperty("--p", p.toFixed(3));
      if (it.detail) it.detail.style.setProperty("--land", ease((.53 - p) / .55).toFixed(3));
    });
    if (floorArt && floorTop < vh + sy && floorBottom > sy) {
      // The picture only ever slides DOWN behind the footer's hill, never up: sliding up would
      // lift its bottom edge into view and leave a hard line above the hill.
      floorArt.style.backgroundPositionY = "calc(100% + " + Math.min((vh + sy - floorTop) * 0.08, 60).toFixed(1) + "px)";
    }
  }
  var waiting = false;
  function ask() { if (!waiting) { waiting = true; requestAnimationFrame(update); } }
  window.addEventListener("scroll", ask, { passive: true });
  window.addEventListener("resize", function () { measure(); ask(); });
  window.addEventListener("load", function () { measure(); ask(); });
  if ("ResizeObserver" in window) new ResizeObserver(function () { measure(); ask(); }).observe(document.body);
  measure(); update();

  // ---------------------------------------------------------------- 2. rise into place
  var rise = all(".task-say > *, .task-show > *, .hero .cta");
  if ("IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        seen.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    rise.forEach(function (el) {
      // Anything already on screen when the page opens is simply there; only what is below rises.
      if (el.getBoundingClientRect().top < vh * 0.95) return;
      var n = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty("--d", Math.min(n, 4) * 70 + "ms");
      el.classList.add("rise");
      seen.observe(el);
    });
  }

  // ---------------------------------------------------------------- 3. a burst when a box is ticked
  var BITS = [[-30, -22, "leaf"], [-12, -36, "heart"], [10, -38, "leaf"], [30, -24, "gold"], [38, 2, "leaf"], [-38, 0, "gold"], [-22, 26, "leaf"], [24, 26, "heart"]];
  function burst(box) {
    var r = box.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    var holder = document.createElement("span");
    holder.className = "tick-burst"; holder.setAttribute("aria-hidden", "true");
    BITS.forEach(function (b, n) {
      var bit = document.createElement("i");
      bit.className = b[2];
      bit.style.setProperty("--x", b[0] + "px"); bit.style.setProperty("--y", b[1] + "px");
      bit.style.setProperty("--r", (n % 2 ? 1 : -1) * (40 + n * 17) + "deg");
      holder.appendChild(bit);
    });
    box.appendChild(holder);
    setTimeout(function () { holder.remove(); }, 800);
  }
  if ("MutationObserver" in window) {
    var ready = false;
    setTimeout(function () { ready = true; }, 600);               // not for boxes ticked as the page opens
    var watch = new MutationObserver(function (changes) {
      if (!ready) return;
      changes.forEach(function (c) { if (c.target.getAttribute("aria-pressed") === "true") burst(c.target); });
    });
    all(".box").forEach(function (b) { watch.observe(b, { attributes: true, attributeFilter: ["aria-pressed"] }); });
  }

  // ---------------------------------------------------------------- 4. cards lean toward the pointer
  if (finePointer) {
    all(".shelf .world, .shot").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--lx", x.toFixed(3)); card.style.setProperty("--ly", y.toFixed(3));
      });
      card.addEventListener("pointerleave", function () { card.style.setProperty("--lx", 0); card.style.setProperty("--ly", 0); });
    });
  }
})();
