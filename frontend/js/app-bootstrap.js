/* Loads the shared browser modules before legacy page controllers. */
(function () { "use strict";
  const scripts = ["config/app.config.js", "services/session.service.js", "api/http-client.js", "api/auth.api.js", "api/products.api.js", "api/cart.api.js", "api/orders.api.js", "api/wishlist.api.js", "services/cart.service.js", "utils/format.js", "utils/validation.js", "utils/dom.js", "components/toast.js", "components/loading.js", "components/header.js"];
  const base = new URL("./", document.currentScript.src);
  scripts.forEach((path) => document.write('<script src="' + new URL(path, base).href + '"><\/script>'));
  document.write('<script src="' + new URL("auth-compat.js", base).href + '"><\/script>');
})();



