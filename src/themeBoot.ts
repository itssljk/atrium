export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export const THEME_BOOT_SCRIPT = `
(function () {
  try {
    var root = document.documentElement;
    root.setAttribute("data-theme", "dark");

    var savedLowMotion = false;
    try {
      var savedPerf = window.localStorage.getItem("atrium-settings-perf") || window.localStorage.getItem("slate-settings-perf");
      savedLowMotion = savedPerf === "true";
    } catch (e) {}
    var systemLowMotion = window.matchMedia && window.matchMedia(${JSON.stringify(REDUCED_MOTION_QUERY)}).matches;
    root.setAttribute("data-perf", savedLowMotion || systemLowMotion ? "true" : "false");

    var savedGlow = true;
    try {
      var storedGlow = window.localStorage.getItem("atrium-settings-glow") || window.localStorage.getItem("slate-settings-glow");
      savedGlow = storedGlow !== "false";
    } catch (e) {}
    root.setAttribute("data-glow", savedGlow ? "true" : "false");

    var accent = "sage";
    try {
      var storedAccent = window.localStorage.getItem("atrium-accent") || window.localStorage.getItem("slate-accent") || "";
      if (storedAccent) accent = storedAccent === "slate" ? "sage" : storedAccent;
    } catch (e) {}
    root.setAttribute("data-accent", accent);

    try {
      var custom = window.localStorage.getItem("atrium-custom-accent") || window.localStorage.getItem("slate-custom-accent");
      var auto = window.localStorage.getItem("atrium-auto-accent-color") || window.localStorage.getItem("slate-auto-accent-color");
      if (accent === "custom" && custom) {
        root.style.setProperty("--custom-accent", custom);
      }
      if (accent === "auto" && auto) {
        root.style.setProperty("--auto-accent", auto);
      }
    } catch (e) {}
  } catch (e) {}
})();
`;
