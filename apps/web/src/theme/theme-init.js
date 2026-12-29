(function () {
  var root = document.documentElement;
  function apply(theme) {
    root.dataset.theme = theme.scheme;
    root.dataset.themeId = theme.id;
    root.style.colorScheme = theme.scheme;
    var tokens = theme.tokens || {};
    for (var name in tokens) root.style.setProperty("--armin-" + name, tokens[name]);
    var meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = tokens.bg || (theme.scheme === "dark" ? "#141414" : "#eceeed");
    document.head.appendChild(meta);
  }
  var light = { id: "armin-light", scheme: "light" };
  var dark = { id: "armin-dark", scheme: "dark" };
  try {
    var systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    var cached = JSON.parse(localStorage.getItem("armin-appearance") || "null");
    if (cached && cached.appearance && cached.light && cached.dark) {
      var mode = cached.appearance.mode;
      apply(mode === "dark" || (mode !== "light" && systemDark) ? cached.dark : cached.light);
      return;
    }
    var pref = localStorage.getItem("armin-theme-preference");
    var useDark =
      pref === "flexoki-dark" || (pref !== "flexoki-light" && pref !== "light" && systemDark);
    apply(useDark ? dark : light);
  } catch {
    apply(light);
  }
})();
