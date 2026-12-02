(function (global) { "use strict"; global.T1ShopOrdersApi = Object.freeze({ placeCod: (payload) => global.T1ShopHttp.request("/orders/cod", { method: "POST", body: JSON.stringify(payload) }), list: () => global.T1ShopHttp.request("/orders/customer"), get: (code) => global.T1ShopHttp.request("/orders/my/" + encodeURIComponent(code)) }); })(window);



