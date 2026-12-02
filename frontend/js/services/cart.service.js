(function (global) { "use strict"; global.T1ShopCart = Object.freeze({ get: () => global.T1ShopCartApi.get(), add: (variantId, quantity) => global.T1ShopCartApi.add({ variant_id: variantId, quantity: quantity || 1 }), update: (id, quantity) => global.T1ShopCartApi.update(id, { quantity }), remove: (id) => global.T1ShopCartApi.remove(id) }); })(window);



