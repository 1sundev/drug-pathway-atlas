/* theme-toggle.js — 简约 / 温馨 双主题切换
   存储：localStorage["site-theme"] = "warm" | "minimal"
   默认：简约（不写任何 class）
   放 body 末尾，defer 加载 */
(function () {
  var KEY = "site-theme";
  var root = document.documentElement;

  function isWarm() { return root.classList.contains("warm"); }

  function sync(btn) {
    if (!btn) btn = document.getElementById("theme-toggle");
    if (!btn) return;
    var warm = isWarm();
    btn.setAttribute("aria-pressed", String(warm));
    var label = btn.querySelector(".tt-label");
    if (label) label.textContent = warm ? "简约模式" : "温馨模式";
    btn.setAttribute("title", warm ? "切换到简约模式" : "切换到温馨模式");
  }

  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.getElementById("theme-toggle");
    sync(btn);
    if (!btn) return;

    btn.addEventListener("click", function () {
      root.classList.toggle("warm");
      try {
        localStorage.setItem(KEY, isWarm() ? "warm" : "minimal");
      } catch (e) {}
      sync(btn);
      document.dispatchEvent(new CustomEvent("site-theme-change", { detail: { warm: isWarm() } }));
    });
  });
})();
