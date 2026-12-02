(function (global) {
  "use strict";

  function getHomeUrl(isAuthenticated) {
    return isAuthenticated ? "./E-CommerceHomePage.html" : "./Home.html";
  }

  function syncHomeRouting() {
    const isAuth = Boolean(global.T1ShopSession?.isAuthenticated());
    const targetHome = getHomeUrl(isAuth);
    const path = (global.location.pathname || "").toLowerCase();

    // Điều hướng đúng trang chủ tương ứng trạng thái đăng nhập
    if (path.endsWith("/home.html") && isAuth) {
      global.location.replace("./E-CommerceHomePage.html" + global.location.search + global.location.hash);
      return true;
    }
    if (path.endsWith("/e-commercehomepage.html") && !isAuth) {
      global.location.replace("./Home.html" + global.location.search + global.location.hash);
      return true;
    }

    // Đồng bộ toàn bộ liên kết về trang chủ trên toàn website
    global.document.querySelectorAll("a[href]").forEach((link) => {
      const raw = (link.getAttribute("href") || "").trim();
      const base = raw.split("#")[0].split("?")[0];
      if (
        raw === "#home" ||
        base === "./Home.html" ||
        base === "Home.html" ||
        base === "./E-CommerceHomePage.html" ||
        base === "E-CommerceHomePage.html"
      ) {
        const suffix = raw === "#home" ? "" : raw.slice(base.length);
        link.setAttribute("href", targetHome + suffix);
      }
    });

    // Đồng bộ hiển thị icon đầu người theo trạng thái đăng nhập
    const dropdown = global.document.getElementById("userAccountDropdown");
    if (dropdown) {
      dropdown.style.display = isAuth ? "" : "none";
    }
    global.document.querySelectorAll(".account-link").forEach((el) => {
      el.style.display = isAuth ? "" : "none";
    });

    return false;
  }

  function init() {
    if (syncHomeRouting()) return;

    global.addEventListener("t1shop:session-changed", syncHomeRouting);

    global.addEventListener(
      "t1shop:session-expired",
      () => {
        global.T1ShopSession.clear();
        if (!global.location.pathname.toLowerCase().endsWith("login.html")) {
          global.location.assign("./Login.html?expired=1");
        }
      },
      { once: true }
    );

    global.document.querySelectorAll('[href="#logout"], [data-action="logout"], a').forEach((link) => {
      const label = (link.textContent || "").trim().toLowerCase();
      if (link.matches('[href="#logout"], [data-action="logout"]') || label === "logout" || label === "đăng xuất") {
        link.addEventListener("click", async (event) => {
          event.preventDefault();
          try {
            await global.T1ShopAuthApi.logout();
          } catch (_) {}
          global.T1ShopSession.clear();
          global.location.assign("./Home.html?logged_out=1");
        });
      }
    });

    if (!global.T1ShopSession.isAuthenticated()) return;
    global.T1ShopCartApi.get()
      .then((cart) => {
        const count = Number(cart.total_items) || 0;
        global.document.querySelectorAll(".cart-link, [aria-label='Giỏ hàng'], [aria-label='Cart']").forEach((link) => {
          let badge = link.querySelector(".cart-badge");
          if (count && !badge) {
            badge = global.document.createElement("span");
            badge.className = "cart-badge";
            link.appendChild(badge);
          }
          if (badge) {
            badge.textContent = String(count);
            badge.hidden = count === 0;
            badge.style.display = count > 0 ? "inline-flex" : "none";
          }
        });
      })
      .catch(() => {});
  }

  if (global.document.readyState === "loading") {
    global.document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})(window);
