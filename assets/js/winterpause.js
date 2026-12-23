/* =========================================================
   WINTERPAUSE – Hinweisfenster auf der BSS-Seite
   ---------------------------------------------------------
   An/Aus und Enddatum: WINTERPAUSE in standorte.js
   Öffnet sich bei jedem Aufruf der BSS-Seite automatisch.
   Beim allerersten Besuch erst nach dem Cookie-Fenster.
========================================================= */

(() => {
  "use strict";

  const box = document.querySelector("[data-winterpause]");

  if (!box || !window.STANDORTE?.winterpause || typeof box.showModal !== "function") {
    return;
  }

  /* Schnee: läuft nur, solange das Fenster offen ist.
     Bei „Bewegung reduzieren“ stehen die Flocken still. */
  function snow() {
    const canvas = box.querySelector("[data-winter-snow]");
    const ctx = canvas?.getContext("2d");

    if (!ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const flakes = Array.from({ length: 55 }, () => {
      const near = Math.random();

      return {
        x: Math.random(),
        y: Math.random(),
        r: 0.8 + near * 2.4,
        speed: 14 + near * 30,
        sway: 4 + Math.random() * 12,
        phase: Math.random() * 6.28,
        alpha: 0.25 + near * 0.5
      };
    });
    let before = performance.now();

    function draw(now) {
      if (!box.open) return;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const passed = Math.min((now - before) / 1000, 0.05);

      before = now;

      if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
      }

      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#fff";

      flakes.forEach((flake) => {
        if (!still) {
          flake.y += (flake.speed * passed) / h;

          if (flake.y > 1.02) {
            flake.y = -0.02;
            flake.x = Math.random();
          }
        }

        const x = flake.x * w + Math.sin(now / 1400 + flake.phase) * (still ? 0 : flake.sway);

        ctx.globalAlpha = flake.alpha;
        ctx.beginPath();
        ctx.arc(x, flake.y * h, flake.r, 0, 6.283);
        ctx.fill();
      });

      if (!still) requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);
  }

  function open() {
    box.showModal();
    snow();
    document.documentElement.classList.add("has-winterpause");
  }

  box.addEventListener("close", () => {
    document.documentElement.classList.remove("has-winterpause");
  });

  /* Sanft schließen: erst ausblenden (CSS .is-closing), dann zu */
  function softClose() {
    if (!box.open || box.classList.contains("is-closing")) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      box.close();
      return;
    }

    box.classList.add("is-closing");
    setTimeout(() => {
      box.close();
      box.classList.remove("is-closing");
    }, 380);
  }

  box.querySelector("[data-winterpause-close]").addEventListener("click", softClose);

  /* Esc-Taste */
  box.addEventListener("cancel", (event) => {
    event.preventDefault();
    softClose();
  });

  /* Klick neben das Fenster schließt es */
  box.addEventListener("click", (event) => {
    if (event.target === box) softClose();
  });

  /* Cookie-Auswahl schon getroffen (consent.js speichert sie)? */
  function consentDone() {
    try {
      return localStorage.getItem("bss-consent-v1") !== null;
    } catch (error) {
      return false;
    }
  }

  function openWhenFree() {
    let free = 0;

    const check = () => {
      free = document.querySelector(".consent-panel.is-open") ? 0 : free + 1;

      if (!box.open && free >= (consentDone() ? 1 : 8)) {
        open();
        return;
      }

      if (!box.open) setTimeout(check, 200);
    };

    check();
  }

  /* pageshow kommt auch beim Zurück-Blättern im Browser */
  window.addEventListener("pageshow", openWhenFree);
})();
