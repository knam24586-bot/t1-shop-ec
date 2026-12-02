(function (global) { "use strict"; global.T1ShopCartApi = Object.freeze({ get: () => global.T1ShopHttp.request("/cart"), add: (data) => global.T1ShopHttp.request("/cart/items", { method: "POST", body: JSON.stringify(data) }), update: (id, data) => global.T1ShopHttp.request("/cart/items/" + encodeURIComponent(id), { method: "PUT", body: JSON.stringify(data) }), remove: (id) => global.T1ShopHttp.request("/cart/items/" + encodeURIComponent(id), { method: "DELETE" }) }); })(window);



