(() => {
  "use strict";

  // iPadOS may request the desktop version of websites.
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    ((navigator.platform === "MacIntel" || /Macintosh/.test(navigator.userAgent)) &&
      (navigator.maxTouchPoints > 0 || matchMedia("(pointer: coarse)").matches));
  document.documentElement.classList.toggle("desktop", !ios);

  const fallback = document.getElementById("fallback");
  const tip = document.getElementById("tip");
  const manual = document.getElementById("manual");
  const toast = document.querySelector(".toast");
  const source = manual.defaultValue;
  const page = "https://fueryang0624.github.io/Attune/ios/";
  const openHelp = tip.textContent;
  let pending, dismiss;

  function showAddress(value, message) {
    manual.value = value;
    manual.setAttribute("aria-label", value === source ? "知音安装源地址" : "知音安装页链接");
    tip.textContent = message;
    fallback.hidden = false;
  }

  // Let Safari handle the link only on a real tap. It cannot confirm an installation.
  for (const link of document.querySelectorAll(".action")) {
    link.addEventListener("click", () => {
      clearTimeout(pending);
      fallback.hidden = true;
      pending = setTimeout(() => {
        if (!document.hidden) showAddress(source, openHelp);
      }, 1600);
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearTimeout(pending);
  });
  window.addEventListener("pagehide", () => clearTimeout(pending));

  for (const button of document.querySelectorAll("[data-copy]")) {
    button.addEventListener("click", async () => {
      clearTimeout(pending);
      clearTimeout(dismiss);
      toast.textContent = "";
      const isPage = button.dataset.copy === "page";
      const value = isPage ? page : source;
      try {
        await navigator.clipboard.writeText(value);
        fallback.hidden = true;
        toast.textContent = isPage ? "已复制安装页链接" : "已复制安装源地址";
        dismiss = setTimeout(() => { toast.textContent = ""; }, 2400);
      } catch {
        showAddress(value, isPage ? "请手动复制下面的安装页链接。" : "请手动复制下面的地址，粘贴到安装工具的「Sources → ＋」。");
        manual.focus();
        manual.select();
        manual.setSelectionRange(0, value.length);
        manual.scrollIntoView({ block: "center" });
      }
    });
  }
})();
