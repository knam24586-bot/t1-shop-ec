/* Normalize images returned by FastAPI and provide one safe broken-image fallback. */
(function (global) {
  "use strict";

  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><rect width="640" height="480" fill="#f4f4f5"/><g fill="none" stroke="#a1a1aa" stroke-width="12"><rect x="170" y="105" width="300" height="270" rx="18"/><circle cx="265" cy="205" r="28"/><path d="m190 340 90-90 60 60 45-45 75 75"/></g><text x="320" y="425" text-anchor="middle" fill="#71717a" font-family="Arial,sans-serif" font-size="24">Image unavailable</text></svg>';
  const FALLBACK = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "0.0.0.0"]);

  function apiOrigin() {
    try {
      return new URL(global.T1ShopConfig?.apiBase || "http://127.0.0.1:8001/api", global.location.href).origin;
    } catch (_) {
      return global.location.origin;
    }
  }

  function resolve(source) {
    const raw = String(source ?? "").trim();
    if (!raw) return FALLBACK;
    if (/^[a-z]:[\\/]/i.test(raw)) return FALLBACK;
    if (/^(data:image\/|blob:)/i.test(raw)) return raw;

    try {
      if (/^https?:\/\//i.test(raw)) {
        const parsed = new URL(raw);
        if (LOCAL_HOSTS.has(parsed.hostname.toLowerCase())) {
          if (parsed.pathname.startsWith("/uploads/")) {
            return new URL(parsed.pathname + parsed.search + parsed.hash, apiOrigin()).href;
          }
          if (parsed.pathname.startsWith("/frontend/")) {
            return new URL(parsed.pathname + parsed.search + parsed.hash, global.location.origin).href;
          }
        }
        return parsed.href;
      }

      if (raw.startsWith("//")) return new URL(raw, global.location.href).href;
      if (raw.startsWith("uploads/")) {
        return new URL("/" + raw, apiOrigin()).href;
      }
      if (raw.startsWith("/uploads/")) return new URL(raw, apiOrigin()).href;
      if (raw.startsWith("frontend/")) return new URL("/" + raw, global.location.origin).href;
      if (raw.startsWith("/frontend/")) return new URL(raw, global.location.origin).href;
      return new URL(raw, global.document.baseURI).href;
    } catch (_) {
      return FALLBACK;
    }
  }

  function bind(img, source) {
    if (!img || img.tagName?.toLowerCase() !== "img") return;
    const current = img.getAttribute("src") || "";
    if (img.dataset.t1ImageFallback === "true" && current === FALLBACK) return;

    const explicit = source ?? img.getAttribute("data-image-url");
    const raw = explicit || (current && current !== img.dataset.t1ResolvedSrc
      ? current
      : img.dataset.t1OriginalSrc || current);
    const resolved = resolve(raw);
    img.dataset.t1OriginalSrc = raw || "";
    img.dataset.t1ResolvedSrc = resolved;
    img.dataset.t1ImageFallback = "false";
    img.decoding = "async";
    img.onerror = function () {
      if (this.dataset.t1ImageFallback === "true") return;
      this.dataset.t1ImageFallback = "true";
      this.dataset.t1ResolvedSrc = FALLBACK;
      this.setAttribute("src", FALLBACK);
    };

    if (current !== resolved) img.setAttribute("src", resolved);
  }

  function bindAll(root) {
    const scope = root || global.document;
    if (scope.matches?.("img")) bind(scope);
    scope.querySelectorAll?.("img").forEach((img) => bind(img));
  }

  global.T1ShopImage = Object.freeze({ fallback: FALLBACK, resolve, bind, bindAll });
  bindAll(global.document);

  if (global.MutationObserver && global.document.documentElement) {
    const observer = new MutationObserver((records) => {
      records.forEach((record) => {
        if (record.type === "attributes" && record.target.matches?.("img")) {
          bind(record.target);
          return;
        }
        record.addedNodes.forEach((node) => bindAll(node));
      });
    });
    observer.observe(global.document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src"],
    });
  }
})(window);
