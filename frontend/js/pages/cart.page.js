(function () {
  "use strict";

  function initHeaderAndFooter() {
    var menuButton = document.querySelector(".menu-toggle");
    var navigation = document.querySelector(".navigation");
    if (menuButton && navigation) {
      menuButton.addEventListener("click", function () {
        var isOpen = navigation.classList.toggle("navigation--open");
        menuButton.setAttribute("aria-expanded", String(isOpen));
      });
    }

    var langBtn = document.getElementById("languageBtn");
    var langDropdown = document.getElementById("languageDropdown");
    var langOptions = document.querySelectorAll(".language-item");
    var currentLangLabel = document.getElementById("currentLangLabel");

    function applyLanguage(lang) {
      var isVi = lang === "vi";
      if (currentLangLabel) currentLangLabel.textContent = isVi ? "Tiếng Việt" : "English";
      langOptions.forEach(function (item) {
        item.classList.toggle("language-item--active", item.getAttribute("data-lang") === lang);
      });
      var navLinks = document.querySelectorAll(".navigation .navigation__link");
      if (navLinks.length >= 4) {
        navLinks[0].textContent = isVi ? "Trang Chủ" : "Home";
        navLinks[1].textContent = isVi ? "Liên Hệ" : "Contact";
        navLinks[2].textContent = isVi ? "Giới Thiệu" : "About";
        navLinks[3].textContent = isVi ? "Đăng Ký" : "Sign Up";
      }
      var searchInput = document.querySelector(".search input");
      if (searchInput) searchInput.placeholder = isVi ? "Bạn đang tìm kiếm gì?" : "What are you looking for?";
      var bcHome = document.getElementById("cartBcHome");
      var bcCur = document.getElementById("cartBcCurrent");
      if (bcHome) bcHome.textContent = isVi ? "Trang chủ" : "Home";
      if (bcCur) bcCur.textContent = isVi ? "Giỏ hàng" : "Cart";
      document.documentElement.lang = lang;
      try { localStorage.setItem("t1shop_lang", lang); } catch (_) {}
      window.dispatchEvent(new CustomEvent("t1shop:lang-changed", { detail: { lang: lang } }));
    }

    if (langBtn && langDropdown) {
      langBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var isOpen = langDropdown.classList.toggle("language-dropdown--open");
        langBtn.setAttribute("aria-expanded", String(isOpen));
      });
      langOptions.forEach(function (item) {
        item.addEventListener("click", function (e) {
          e.stopPropagation();
          applyLanguage(item.getAttribute("data-lang") || "en");
          langDropdown.classList.remove("language-dropdown--open");
          langBtn.setAttribute("aria-expanded", "false");
        });
      });
      document.addEventListener("click", function (e) {
        if (!langBtn.contains(e.target) && !langDropdown.contains(e.target)) {
          langDropdown.classList.remove("language-dropdown--open");
          langBtn.setAttribute("aria-expanded", "false");
        }
      });
      try {
        applyLanguage(localStorage.getItem("t1shop_lang") || "en");
      } catch (_) {}
    }

    var userAvatarBtn = document.getElementById("userAvatarBtn");
    var accountPopupMenu = document.getElementById("accountPopupMenu");
    if (userAvatarBtn && accountPopupMenu) {
      function toggleAccountPopup(show) {
        var isOpen = typeof show === "boolean" ? show : !accountPopupMenu.classList.contains("account-popup-menu--open");
        accountPopupMenu.classList.toggle("account-popup-menu--open", isOpen);
        userAvatarBtn.setAttribute("aria-expanded", String(isOpen));
        userAvatarBtn.classList.toggle("user-avatar-btn--active", isOpen);
      }
      userAvatarBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        e.preventDefault();
        toggleAccountPopup();
      });
      document.addEventListener("click", function (e) {
        if (!userAvatarBtn.contains(e.target) && !accountPopupMenu.contains(e.target)) toggleAccountPopup(false);
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") toggleAccountPopup(false);
      });
    }

    var subForm = document.querySelector(".subscribe-form");
    if (subForm) {
      subForm.addEventListener("submit", function (e) {
        e.preventDefault();
        window.T1ShopToast?.show("Cảm ơn bạn đã đăng ký!", "success");
        subForm.reset();
      });
    }
  }

  initHeaderAndFooter();

  const root = document.getElementById("cartContent");
  if (!root) return;

  const money = window.T1ShopFormat.money;
  const esc = window.T1ShopFormat.escapeHtml;
  const FALLBACK_IMAGE = "../assets/images/products/Frame 611.png";

  let productImagesById = {};
  let lastCart = null;
  let appliedDiscount = 0;
  let appliedCouponCode = "";

  async function loadProductImages() {
    try {
      if (!window.T1ShopProductsApi) return;
      const products = await window.T1ShopProductsApi.list();
      if (Array.isArray(products)) {
        products.forEach((p) => {
          const url = p.image_url || (Array.isArray(p.images) && p.images[0] ? p.images[0].url : "");
          if (p.id && url) productImagesById[Number(p.id)] = url;
        });
      }
    } catch (_) {
      // Bỏ qua nếu không tải được danh sách ảnh
    }
  }

  function resolveThumb(productId) {
    const raw = productImagesById[Number(productId)] || FALLBACK_IMAGE;
    if (window.T1ShopImage && typeof window.T1ShopImage.resolve === "function") {
      return window.T1ShopImage.resolve(raw);
    }
    return raw;
  }

  function formatQuantity(qty) {
    const n = Math.max(1, Number(qty) || 1);
    return n < 10 ? "0" + n : String(n);
  }

  async function load() {
    if (!window.T1ShopSession.isAuthenticated()) {
      sessionStorage.setItem("t1shop-return-url", location.href);
      location.replace("./Login.html?auth=required");
      return;
    }

    root.innerHTML = '<p class="cart-message" aria-live="polite">Đang tải giỏ hàng…</p>';
    try {
      const [cart] = await Promise.all([window.T1ShopCart.get(), loadProductImages()]);
      lastCart = cart;
      render(cart);
      window.T1Shop?.updateCartBadges();
    } catch (error) {
      root.innerHTML = `
        <div class="cart-message cart-error">
          <p>${esc(error.message)}</p>
          <button class="cart-btn-red" id="cartRetry" type="button">Thử lại</button>
        </div>
      `;
      root.querySelector("#cartRetry")?.addEventListener("click", load);
    }
  }

  function render(cart) {
    lastCart = cart;
    const isVi = document.documentElement.lang === "vi";

    if (!cart || !cart.items?.length) {
      appliedDiscount = 0;
      appliedCouponCode = "";
      root.innerHTML = `
        <div class="empty-cart">
          <h2>${isVi ? "Giỏ hàng đang trống" : "Your cart is empty"}</h2>
          <p>${isVi ? "Hãy chọn sản phẩm yêu thích để bắt đầu mua sắm." : "Add products before proceeding to checkout."}</p>
          <a class="cart-btn-red" href="./Shop.html">${isVi ? "Quay lại cửa hàng" : "Return To Shop"}</a>
        </div>
      `;
      return;
    }

    const subtotal = Number(cart.total_amount) || 0;
    const finalTotal = Math.max(0, subtotal - appliedDiscount);

    const rowsHtml = cart.items.map((item) => {
      const itemId = Number(item.id);
      const productId = Number(item.product_id || 0);
      const name = item.product_name || "Sản phẩm";
      const thumb = resolveThumb(productId);
      const detailHref = productId ? `./ProductDetails.html?id=${encodeURIComponent(productId)}` : "./Shop.html";
      const variantMeta = [item.color, item.size, item.sku].filter(Boolean).join(" • ");

      return `
        <article class="cart-row" data-cart-row="${itemId}">
          <div class="cart-cell--product">
            <div class="cart-thumb-wrap">
              <img src="${esc(thumb)}" alt="${esc(name)}" onerror="this.src='${FALLBACK_IMAGE}'">
              <button class="cart-remove-badge" type="button" data-remove="${itemId}" aria-label="Xóa ${esc(name)}" title="Xóa sản phẩm">&times;</button>
            </div>
            <div class="cart-product-meta">
              <a class="cart-product-title" href="${detailHref}">${esc(name)}</a>
              ${variantMeta ? `<span class="cart-product-sku">${esc(variantMeta)}</span>` : ""}
            </div>
          </div>

          <div class="cart-cell--price">
            <span class="cart-mobile-label">${isVi ? "Đơn giá:" : "Price:"}</span>
            <span>${esc(money(item.price))}</span>
          </div>

          <div class="cart-cell--qty">
            <input
              class="cart-qty-input"
              type="number"
              min="1"
              max="${Math.max(1, Number(item.stock) || 99)}"
              value="${Number(item.quantity)}"
              data-quantity="${itemId}"
              data-initial="${Number(item.quantity)}"
              aria-label="${isVi ? "Số lượng" : "Quantity"} ${esc(name)}"
              title="${formatQuantity(item.quantity)}"
            >
          </div>

          <div class="cart-cell--subtotal">
            <span class="cart-mobile-label">${isVi ? "Tạm tính:" : "Subtotal:"}</span>
            <span>${esc(money(item.line_total))}</span>
          </div>
        </article>
      `;
    }).join("");

    const discountRowHtml = appliedDiscount > 0
      ? `
        <div class="cart-summary-row">
          <span>${isVi ? "Giảm giá" : "Discount"} (${esc(appliedCouponCode)}):</span>
          <span style="color:#15803d;">-${esc(money(appliedDiscount))}</span>
        </div>
      `
      : "";

    root.innerHTML = `
      <section class="cart-rows" aria-label="${isVi ? "Danh sách sản phẩm trong giỏ" : "Shopping cart items"}">
        <div class="cart-row cart-row--head" aria-hidden="true">
          <div>${isVi ? "Sản phẩm" : "Product"}</div>
          <div>${isVi ? "Đơn giá" : "Price"}</div>
          <div>${isVi ? "Số lượng" : "Quantity"}</div>
          <div>${isVi ? "Thành tiền" : "Subtotal"}</div>
        </div>
        ${rowsHtml}
      </section>

      <div class="cart-actions-row">
        <a class="cart-btn-outline" href="./Shop.html">${isVi ? "Quay lại cửa hàng" : "Return To Shop"}</a>
        <button class="cart-btn-outline" id="btnUpdateCart" type="button">${isVi ? "Cập nhật giỏ hàng" : "Update Cart"}</button>
      </div>

      <section class="cart-bottom-grid">
        <div class="cart-coupon-wrap">
          <form class="cart-coupon-form" id="cartCouponForm">
            <input
              class="cart-coupon-input"
              id="cartCouponInput"
              type="text"
              placeholder="${isVi ? "Mã giảm giá" : "Coupon Code"}"
              value="${esc(appliedCouponCode)}"
              aria-label="Coupon Code"
            >
            <button class="cart-btn-red" type="submit">${isVi ? "Áp dụng mã" : "Apply Coupon"}</button>
          </form>
          <p class="cart-coupon-feedback" id="cartCouponFeedback" role="status"></p>
        </div>

        <aside class="cart-summary-box" aria-label="${isVi ? "Tổng giỏ hàng" : "Cart Total"}">
          <h2 class="cart-summary-box__title">${isVi ? "Tổng giỏ hàng" : "Cart Total"}</h2>
          <div class="cart-summary-row">
            <span>${isVi ? "Tạm tính:" : "Subtotal:"}</span>
            <span>${esc(money(subtotal))}</span>
          </div>
          ${discountRowHtml}
          <div class="cart-summary-row">
            <span>${isVi ? "Vận chuyển:" : "Shipping:"}</span>
            <span>${isVi ? "Miễn phí" : "Free"}</span>
          </div>
          <div class="cart-summary-row cart-summary-row--total">
            <span>${isVi ? "Tổng cộng:" : "Total:"}</span>
            <span>${esc(money(finalTotal))}</span>
          </div>
          <div class="cart-summary-cta">
            <a class="cart-btn-red" href="./Checkout.html">${isVi ? "Tiến hành thanh toán" : "Proceed to checkout"}</a>
          </div>
        </aside>
      </section>
    `;

    // Cập nhật số lượng trực tiếp khi đổi input
    root.querySelectorAll("[data-quantity]").forEach((input) => {
      input.addEventListener("change", async () => {
        const qty = Math.max(1, Number(input.value) || 1);
        input.value = String(qty);
        try {
          const result = await window.T1ShopCart.update(input.dataset.quantity, qty);
          render(result.cart || result);
          window.T1Shop?.updateCartBadges();
          window.T1ShopToast?.show(isVi ? "Đã cập nhật số lượng." : "Quantity updated.", "success");
        } catch (error) {
          window.T1ShopToast?.show(error.message, "error");
          await load();
        }
      });
    });

    // Xóa sản phẩm bằng dấu X đỏ trên ảnh
    root.querySelectorAll("[data-remove]").forEach((button) => {
      button.addEventListener("click", async () => {
        try {
          const result = await window.T1ShopCart.remove(button.dataset.remove);
          render(result.cart || result);
          window.T1Shop?.updateCartBadges();
          window.T1ShopToast?.show(isVi ? "Đã xóa sản phẩm khỏi giỏ." : "Item removed from cart.", "success");
        } catch (error) {
          window.T1ShopToast?.show(error.message, "error");
        }
      });
    });

    // Nút Update Cart (đồng bộ lại giỏ hàng từ backend)
    root.querySelector("#btnUpdateCart")?.addEventListener("click", async () => {
      await load();
      window.T1ShopToast?.show(isVi ? "Đã đồng bộ lại giỏ hàng." : "Cart refreshed.", "success");
    });

    // Áp dụng mã giảm giá (gọi GET /api/vouchers/check chỉ đọc kiểm tra)
    const couponForm = root.querySelector("#cartCouponForm");
    const couponInput = root.querySelector("#cartCouponInput");
    const couponFeedback = root.querySelector("#cartCouponFeedback");
    couponForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = (couponInput?.value || "").trim().toUpperCase();
      if (!code) {
        appliedDiscount = 0;
        appliedCouponCode = "";
        if (couponFeedback) {
          couponFeedback.className = "cart-coupon-feedback cart-coupon-feedback--err";
          couponFeedback.textContent = isVi ? "Vui lòng nhập mã giảm giá." : "Please enter a coupon code.";
        }
        return;
      }

      try {
        const res = await window.T1ShopHttp.request(
          `/vouchers/check?code=${encodeURIComponent(code)}&order_amount=${encodeURIComponent(subtotal)}`
        );
        appliedDiscount = Number(res.discount_amount || 0);
        appliedCouponCode = code;
        render(lastCart);
        const fb = root.querySelector("#cartCouponFeedback");
        if (fb) {
          fb.className = "cart-coupon-feedback cart-coupon-feedback--ok";
          fb.textContent = isVi
            ? `Áp dụng mã ${code} thành công (-${money(appliedDiscount)}).`
            : `Coupon ${code} applied (-${money(appliedDiscount)}).`;
        }
      } catch (err) {
        appliedDiscount = 0;
        appliedCouponCode = "";
        if (couponFeedback) {
          couponFeedback.className = "cart-coupon-feedback cart-coupon-feedback--err";
          couponFeedback.textContent = err.message || (isVi ? "Mã giảm giá không hợp lệ hoặc đã hết hạn." : "Invalid or expired coupon code.");
        }
      }
    });
  }

  window.addEventListener("t1shop:lang-changed", () => {
    if (lastCart) render(lastCart);
  });

  load();
})();
