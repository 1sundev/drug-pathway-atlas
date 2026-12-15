/* =========================================================================
 * 底部免责声明条：手机上默认收起为一行，点「展开 / 收起」切换
 * 结构依赖：.disclaimer-bar > .disclaimer-text + .disclaimer-toggle
 * 折叠纯靠 CSS（-webkit-line-clamp），JS 只负责切 .is-open 与按钮文案
 * ========================================================================= */

(function () {
  "use strict";

  var buttons = document.querySelectorAll(".disclaimer-toggle");

  Array.prototype.forEach.call(buttons, function (btn) {
    btn.addEventListener("click", function () {
      var bar = btn.closest(".disclaimer-bar");
      if (!bar) return;

      var open = bar.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "收起" : "展开";
    });
  });
})();
