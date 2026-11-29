(function () {
  "use strict";
  const tracks = [
    document.querySelector("#flashSaleTrack .products-carousel-track"),
    document.getElementById("bestSellingGrid"),
    document.getElementById("exploreProductsGrid")
  ].filter(Boolean);
  const fallbackImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='240'%3E%3Crect width='100%25' height='100%25' fill='%23f5f5f5'/%3E%3Cpath d='M110 150h100l-15-50h-70z' fill='none' stroke='%23999' stroke-width='6'/%3E%3C/svg%3E";
  const esc = window.T1ShopFormat.escapeHtml;
  function card(product) {
    const variant = (product.variants || []).find((item) => Number(item.stock) > 0) || null;
    const price = Number(product.price) || 0;
    const href = `./ProductDetails.html?id=${encodeURIComponent(product.id)}`;
    return `<article class="product-card" data-id="${Number(product.id)}" data-variant-id="${variant ? Number(variant.id) : ""}"><div class="product-card__thumb"><div class="product-card__actions"><a class="product-action-btn" href="${href}" aria-label="Xem chi tiết">↗</a></div><a href="${href}"><img src="${esc(product.image_url || fallbackImage)}" alt="${esc(product.name)}" loading="lazy"></a><button class="product-card__add-cart" data-action="add-cart" type="button" ${variant ? "" : "disabled"}>Thêm vào giỏ</button></div><div class="product-card__details"><h3 class="product-card__name"><a href="${href}">${esc(product.name)}</a></h3><div class="product-card__pricing"><span class="product-card__price">${window.T1ShopFormat.money(price)}</span></div><p>${variant ? `Còn ${Number(variant.stock)} sản phẩm` : "Tạm hết hàng"}</p></div></article>`;
  }
  async function load() {
    tracks.forEach((track) => { track.innerHTML = '<p role="status">Đang tải sản phẩm…</p>'; });
    try {
      const products = await window.T1ShopProductsApi.list();
      if (!Array.isArray(products)) throw new Error("Dữ liệu sản phẩm từ máy chủ không hợp lệ.");
      tracks.forEach((track) => { track.innerHTML = products.length ? products.map(card).join("") : '<p>Chưa có sản phẩm để hiển thị.</p>'; });
      document.getElementById("bestSellingSection")?.classList.remove("is-empty", "is-loading");
      document.querySelectorAll(".empty-state").forEach((state) => { state.hidden = products.length > 0; });
    } catch (error) {
      tracks.forEach((track) => { track.innerHTML = `<p role="alert">${esc(error.message)} <a href="./Shop.html">Mở cửa hàng</a></p>`; });
    }
  }
  document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-action='add-cart']");
    if (!button) return;
    event.preventDefault();
    const cardNode = button.closest("[data-variant-id]");
    const variantId = Number(cardNode?.dataset.variantId);
    if (!window.T1ShopSession.isAuthenticated()) { sessionStorage.setItem("t1shop-return-url", location.href); location.assign("./Login.html?auth=required"); return; }
    if (!variantId) { window.T1ShopToast.show("Sản phẩm này hiện chưa có biến thể bán được.", "error"); return; }
    button.disabled = true;
    try { await window.T1ShopCart.add(variantId, 1); window.T1ShopToast.show("Đã thêm sản phẩm vào giỏ hàng.", "success"); window.T1Shop.updateCartBadges(); }
    catch (error) { window.T1ShopToast.show(error.message, "error"); }
    finally { button.disabled = false; }
  });
  load();
})();
