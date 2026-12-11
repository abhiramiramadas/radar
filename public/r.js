/* radar: tiny visit counter for abhi's sites.
   Open any site with ?me once and this browser is never counted on that site.
   ?notme undoes it. */
(function () {
  try {
    var s = document.currentScript;
    var site = (s && s.getAttribute("data-site")) || location.hostname;
    var api = (s && s.src ? new URL(s.src).origin : "") + "/api/hit";
    var q = new URLSearchParams(location.search);
    if (q.has("me")) { localStorage.setItem("radar_me", "1"); console.log("radar: this browser is now ignored"); }
    if (q.has("notme")) localStorage.removeItem("radar_me");
    if (localStorage.getItem("radar_me") || navigator.webdriver) return;
    if (/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname)) return;

    var vid = localStorage.getItem("radar_vid");
    if (!vid) {
      vid = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now());
      localStorage.setItem("radar_vid", vid);
    }
    var send = function (type) {
      var body = JSON.stringify({ site: site, vid: vid, type: type, path: location.pathname,
        ref: type === "view" ? document.referrer : "" });
      // text/plain keeps it a "simple" request, so no CORS preflight
      if (navigator.sendBeacon) navigator.sendBeacon(api, new Blob([body], { type: "text/plain" }));
      else fetch(api, { method: "POST", body: body, keepalive: true, headers: { "Content-Type": "text/plain" } });
    };
    // Count a visit only once a person actually does something: moves the mouse, scrolls,
    // taps or types. Uptime checkers and preview bots load the page and never do, so they
    // never show up (they were appearing as Ashburn, US, every few hours).
    var counted = false;
    var events = ["pointermove", "pointerdown", "scroll", "touchstart", "keydown", "wheel"];
    var human = function () {
      if (counted) return;
      counted = true;
      events.forEach(function (e) { removeEventListener(e, human, true); });
      send("view");
      setInterval(function () { if (document.visibilityState === "visible") send("beat"); }, 60000);
    };
    events.forEach(function (e) { addEventListener(e, human, { capture: true, passive: true }); });
  } catch (e) {}
})();
