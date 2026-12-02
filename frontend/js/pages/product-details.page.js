(function () {
  "use strict";

  const auth = window.T1ShopAuth;
  const productId = Number(new URLSearchParams(window.location.search).get("id"));
  const title = document.getElementById("productHeading");
  const price = document.querySelector(".product-price");
  const description = document.querySelector(".product-desc");
  const stockLabel = document.querySelector(".stock-status");
  const image = document.getElementById("mainProductImg");
  const buyButton = document.getElementById("btnBuyNow");
  const wishlistButton = document.getElementById("btnDetailsWishlist");
  const quantityLabel = document.getElementById("qtyValue");
  const money = (amount) => new Intl.NumberFormat("vi-VN", {style:"currency",currency:"VND"}).format(Number(amount)||0);
  let product = null;
  let variant = null;

  if (buyButton && !productId) {
    buyButton.disabled = true;
    buyButton.title = "Mở sản phẩm từ trang cửa hàng để chọn đúng sản phẩm cần mua.";
    if (title) title.textContent = "Chưa chọn sản phẩm";
    document.title = "Chi tiết sản phẩm - T1 Shop";
    const breadcrumb = document.querySelector(".bc-product-name");
    if (breadcrumb) breadcrumb.textContent = "Sản phẩm";
    if (price) price.textContent = "";
    if (description) description.textContent = "Hãy quay lại cửa hàng và chọn sản phẩm để xem thông tin.";
    if (stockLabel) stockLabel.textContent = "";
    if (image) image.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='240'%3E%3Crect width='100%25' height='100%25' fill='%23f5f5f5'/%3E%3C/svg%3E";
  }
  if (wishlistButton && !productId) wishlistButton.disabled = true;
  if (!productId) document.querySelectorAll(".product-option-row").forEach((row) => { row.hidden = true; });

  async function loadProduct() {
    if (!productId || !auth) return;
    try {
      const data = await window.T1ShopProductsApi.get(productId);
      product = data;
      const available = (data.variants || []).filter((item) => Number(item.stock) > 0);
      variant = available[0] || null;
      if (title) title.textContent = data.name;
      document.title = `${data.name} - T1 Shop`;
      const breadcrumb = document.querySelector(".bc-product-name");
      if (breadcrumb) breadcrumb.textContent = data.name;
      if (price) price.textContent = money(data.price);
      if (description) description.textContent = data.description || "Sản phẩm chính hãng từ T1 Shop.";
      if (stockLabel) stockLabel.textContent = variant ? `Còn ${variant.stock} sản phẩm` : "Hết hàng";
      if (image) image.src = data.image_url || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='240'%3E%3Crect width='100%25' height='100%25' fill='%23f5f5f5'/%3E%3C/svg%3E";
      const rating = document.querySelector(".product-meta-row .review-count");
      if (rating) rating.textContent = `Đánh giá ${Number(data.rating) || 0}/5`;
      document.querySelectorAll(".product-meta-row .product-stars svg").forEach((star, index) => star.classList.toggle("star-empty", index >= Math.round(Number(data.rating) || 0)));
      const imageUrls = (data.images || []).map((item) => item.url).filter(Boolean);
      document.querySelectorAll(".gallery-thumbs img").forEach((thumb, index) => {
        const imageUrl = imageUrls[index] || imageUrls[0] || data.image_url || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='240'%3E%3Crect width='100%25' height='100%25' fill='%23f5f5f5'/%3E%3C/svg%3E";
        thumb.src = imageUrl;
        thumb.alt = data.name;
        thumb.closest("[data-full-img]")?.setAttribute("data-full-img", imageUrl);
      });
      renderVariantOptions(available);
      if (buyButton) buyButton.disabled = !variant;
      if (wishlistButton && window.T1ShopSession.isAuthenticated()) {
        try { const saved = await window.T1ShopWishlistApi.list(); wishlistButton.classList.toggle("is-active", saved.some((item) => Number(item.product_id) === productId)); } catch (_) {}
      }
    } catch (error) {
      if (stockLabel) stockLabel.textContent = error.message;
      if (buyButton) buyButton.disabled = true;
    }
  }

  function renderVariantOptions(available) {
    const colorRow = document.querySelector(".colour-options")?.closest(".product-option-row");
    const sizeRow = document.querySelector(".size-options")?.closest(".product-option-row");
    const colors = [...new Set(available.map((item) => item.color).filter(Boolean))];
    const sizes = [...new Set(available.map((item) => item.size).filter(Boolean))];
    if (colorRow) {
      colorRow.hidden = !colors.length;
      colorRow.querySelector(".colour-options").innerHTML = colors.map((color, index) => `<button class="colour-btn${index === 0 ? " is-active" : ""}" type="button" role="radio" aria-checked="${index === 0}" aria-label="${window.T1ShopFormat.escapeHtml(color)}" data-color="${window.T1ShopFormat.escapeHtml(color)}"></button>`).join("");
    }
    if (sizeRow) {
      sizeRow.hidden = !sizes.length;
      sizeRow.querySelector(".size-options").innerHTML = sizes.map((size, index) => `<button class="size-btn${index === 0 ? " is-active" : ""}" type="button" role="radio" aria-checked="${index === 0}" data-size="${window.T1ShopFormat.escapeHtml(size)}">${window.T1ShopFormat.escapeHtml(size)}</button>`).join("");
    }
    const updateVariant = () => {
      const color = colorRow?.querySelector("[data-color].is-active")?.dataset.color;
      const size = sizeRow?.querySelector("[data-size].is-active")?.dataset.size;
      variant = available.find((item) => (!color || item.color === color) && (!size || item.size === size)) || null;
      if (stockLabel) stockLabel.textContent = variant ? `Còn ${variant.stock} sản phẩm` : "Tổ hợp này hiện đã hết hàng";
      if (buyButton) buyButton.disabled = !variant;
    };
    [colorRow, sizeRow].filter(Boolean).forEach((row) => row.addEventListener("click", (event) => {
      const button = event.target.closest("[data-color], [data-size]");
      if (!button) return;
      row.querySelectorAll("[data-color], [data-size]").forEach((item) => { const active = item === button; item.classList.toggle("is-active", active); item.setAttribute("aria-checked", String(active)); });
      updateVariant();
    }));
  }

  window.addCurrentDetailsProductToCart = async function (quantity) {
    if (!product || !variant) return;
    if (!auth.getAccessToken()) {
      sessionStorage.setItem("t1shop-return-url", window.location.href);
      window.location.assign("./Login.html?auth=required");
      return;
    }
    try {
      await window.T1ShopCart.add(variant.id, Math.max(1, Number(quantity) || 1));
      window.location.assign("./Cart.html");
    } catch(error) {
      window.alert(error.message || "Không kết nối được với giỏ hàng.");
    }
  };

  if (buyButton) buyButton.addEventListener("click", () => {
    const quantity = Number(document.getElementById("qtyValue")?.textContent) || 1;
    window.addCurrentDetailsProductToCart(quantity);
  });
  if (wishlistButton) wishlistButton.addEventListener("click", async () => {
    if (!window.T1ShopSession.isAuthenticated()) { sessionStorage.setItem("t1shop-return-url", location.href); location.assign("./Login.html?auth=required"); return; }
    try {
      const saved = wishlistButton.classList.contains("is-active");
      if (saved) await window.T1ShopWishlistApi.remove(productId); else await window.T1ShopWishlistApi.add(productId);
      wishlistButton.classList.toggle("is-active", !saved);
      window.T1ShopToast.show(saved ? "Đã xóa khỏi danh sách yêu thích." : "Đã thêm vào danh sách yêu thích.", "success");
    } catch (error) { window.T1ShopToast.show(error.message, "error"); }
  });

  const relatedGrid = document.querySelector(".related-product-grid");
  if (relatedGrid) {
    window.T1ShopProductsApi.list().then((products) => {
      const related = (Array.isArray(products) ? products : []).filter((item) => Number(item.id) !== productId).slice(0, 4);
      relatedGrid.innerHTML = related.length ? related.map((item) => `<article class="product-card"><a href="./ProductDetails.html?id=${encodeURIComponent(item.id)}"><img src="${window.T1ShopFormat.escapeHtml(item.image_url || "")}" alt="${window.T1ShopFormat.escapeHtml(item.name)}" loading="lazy"><h3 class="product-card__name">${window.T1ShopFormat.escapeHtml(item.name)}</h3></a><span>${window.T1ShopFormat.money(item.price)}</span></article>`).join("") : "<p>Chưa có sản phẩm liên quan.</p>";
    }).catch(() => { relatedGrid.innerHTML = '<p>Không tải được sản phẩm liên quan. <a href="./Shop.html">Mở cửa hàng</a></p>'; });
  }

  loadProduct();
})();



