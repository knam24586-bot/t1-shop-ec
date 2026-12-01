/* Backward-compatible link cleanup for the existing static pages. */
(function () {
  "use strict";
  function getHomePage() {
    try {
      return localStorage.getItem("t1shop-access-token") ? "./E-CommerceHomePage.html" : "./Home.html";
    } catch (_) {
      return "./Home.html";
    }
  }
  const routes = {
    "#home": getHomePage(),
    "#shop": "./Shop.html",
    "#wishlist": "./WishList.html",
    "#cart": "./Cart.html",
    "#checkout": "./Checkout.html",
    "#buy-now": "./Checkout.html",
    "#account": "./Account.html",
    "#myAccount": "./Account.html",
    "#login": "./Login.html",
    "#signup": "./SignUp.html",
    "#about": "./About.html",
    "#contact": "./contact.html",
  };
  function repairLinks() {
    document.querySelectorAll("a[href]").forEach((link) => {
      const href = link.getAttribute("href");
      if (routes[href]) link.setAttribute("href", routes[href]);
    });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", repairLinks, { once: true });
  else repairLinks();
})();
