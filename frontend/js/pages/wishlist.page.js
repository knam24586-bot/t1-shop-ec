(function () {
  "use strict";
  const grid = document.getElementById("wishlistGrid");
  if (!grid) return;
  const count = document.getElementById("wishlistCount");
  const empty = document.getElementById("wishlistEmptyState");
  const esc = window.T1ShopFormat.escapeHtml;
  async function load() {
    if (!window.T1ShopSession.isAuthenticated()) { sessionStorage.setItem("t1shop-return-url", location.href); location.replace("./Login.html?auth=required"); return; }
    grid.innerHTML = "<p>Đang tải danh sách yêu thích…</p>";
    try {
      const items = await window.T1ShopWishlistApi.list();
      if (!Array.isArray(items)) throw new Error("Dữ liệu danh sách yêu thích không hợp lệ.");
      if (count) count.textContent = String(items.length);
      if (empty) empty.classList.toggle("is-visible", items.length === 0);
      grid.innerHTML = items.map((item) => { const product = item.product || {}; return `<article class="wishlist-card" data-product-id="${Number(item.product_id)}"><div class="wishlist-card__thumb"><button class="wishlist-icon-btn" type="button" data-remove="${Number(item.product_id)}" aria-label="Xóa khỏi danh sách yêu thích">×</button><a href="./ProductDetails.html?id=${Number(item.product_id)}"><img src="${esc(product.image_url || "")}" alt="${esc(product.name || item.product_name || "Sản phẩm")}" loading="lazy"></a><button class="wishlist-add-cart-btn" type="button" data-add-cart="${Number(item.product_id)}">Thêm vào giỏ</button></div><div class="wishlist-card__info"><h3 class="wishlist-card__name">${esc(product.name || item.product_name || "Sản phẩm")}</h3><div class="wishlist-card__price-row"><span class="wishlist-card__price">${window.T1ShopFormat.money(product.price ?? item.product_price)}</span></div></div></article>`; }).join("");
      grid.querySelectorAll("[data-remove]").forEach((button) => button.addEventListener("click", async () => { try { await window.T1ShopWishlistApi.remove(button.dataset.remove); await load(); } catch (error) { window.T1ShopToast.show(error.message, "error"); } }));
      grid.querySelectorAll("[data-add-cart]").forEach((button) => button.addEventListener("click", async () => { try { const product = await window.T1ShopProductsApi.get(button.dataset.addCart); const variant = (product.variants || []).find((item) => Number(item.stock) > 0); if (!variant) throw new Error("Sản phẩm hiện đã hết hàng."); await window.T1ShopCart.add(variant.id, 1); window.T1ShopToast.show("Đã thêm sản phẩm vào giỏ hàng.", "success"); window.T1Shop.updateCartBadges(); } catch (error) { window.T1ShopToast.show(error.message, "error"); } }));
    } catch (error) { grid.innerHTML = `<p role="alert">${esc(error.message)}</p><button id="wishlistRetry" type="button">Thử lại</button>`; grid.querySelector("#wishlistRetry").addEventListener("click", load); }
  }
  load();
})();

