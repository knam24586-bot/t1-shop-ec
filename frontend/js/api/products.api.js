(function (global) { "use strict"; global.T1ShopProductsApi = Object.freeze({ list: (query) => global.T1ShopHttp.request("/products" + (query ? "?" + new URLSearchParams(query) : "")), get: (id) => global.T1ShopHttp.request("/products/" + encodeURIComponent(id)) }); })(window);



