(function (global) {
  "use strict";
  const configured = document.querySelector('meta[name="t1shop-api-base"]')?.content;
  global.T1ShopConfig = Object.freeze({
    apiBase: (configured || global.T1SHOP_API_BASE || "http://127.0.0.1:8000/api").replace(/\/$/, "")
  });
})(window);



