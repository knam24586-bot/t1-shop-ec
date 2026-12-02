(function (global) {
  "use strict";
  const session = global.T1ShopSession, api = global.T1ShopAuthApi;

  // Tự động khóa phiên khi tải lại trang (F5 / Reload)
  function lockOnReload() {
    const navEntry = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    const isReload = navEntry ? navEntry.type === "reload" : (global.performance && global.performance.navigation && global.performance.navigation.type === 1);
    const isLoginPage = /login\.html$/i.test(global.location.pathname);

    if (isReload && !isLoginPage && session && typeof session.clear === "function") {
      session.clear();
      sessionStorage.setItem("t1shop-return-url", global.location.href);
      global.location.replace("./Login.html?locked=1");
    }
  }

  lockOnReload();

  const fetchApi = (path, options) => fetch(global.T1ShopConfig.apiBase + path, Object.assign({}, options || {}, { headers: Object.assign({}, options?.headers || {}, session.getAccessToken() ? { Authorization: "Bearer " + session.getAccessToken() } : {}) }));
  async function requireAuth() { if (!session.isAuthenticated()) { sessionStorage.setItem("t1shop-return-url", location.href); location.assign("./Login.html?auth=required"); return null; } try { return { user: await api.me() }; } catch (_) { session.clear(); location.assign("./Login.html?expired=1"); return null; } }
  async function logout() { try { await api.logout(); } finally { session.clear(); } }
  global.T1ShopAuth = Object.freeze({ apiBase: global.T1ShopConfig.apiBase, getAccessToken: session.getAccessToken, getUser: session.getUser, saveSession: session.save, fetch: fetchApi, logout, requireAuth });
  global.T1Shop = Object.freeze({
    pages: {
      get home() { return session.isAuthenticated() ? "./E-CommerceHomePage.html" : "./Home.html"; },
      shop: "./Shop.html",
      cart: "./Cart.html",
      checkout: "./Checkout.html",
      login: "./Login.html",
      account: "./Account.html"
    },
    isLoggedIn: session.isAuthenticated, getLoggedInUser: session.getUser,
    requireLogin: (callback) => { if (session.isAuthenticated()) { if (typeof callback === "function") callback(); return true; } sessionStorage.setItem("t1shop-return-url", location.href); location.assign("./Login.html?auth=required"); return false; },
    updateCartBadges: () => global.T1ShopCartApi.get().then((cart) => { const count = Number(cart.total_items) || 0; document.querySelectorAll(".cart-link, [aria-label='Giỏ hàng'], [aria-label='Cart']").forEach((link) => { let badge = link.querySelector(".cart-badge"); if (count && !badge) { badge = document.createElement("span"); badge.className = "cart-badge"; link.appendChild(badge); } if (badge) { badge.textContent = String(count); badge.hidden = count === 0; badge.style.display = count > 0 ? "inline-flex" : "none"; } }); }).catch(() => {})
  });
})(window);