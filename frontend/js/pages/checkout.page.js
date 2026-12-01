(function () {
  "use strict";

  const BILLING_STORAGE_KEY = "t1shop-checkout-billing";
  const FALLBACK_IMAGE = "../assets/images/products/Frame 611.png";

  const I18N = {
    en: {
      bcAccount: "Account",
      bcMyAccount: "My Account",
      bcProduct: "Product",
      bcViewCart: "View Cart",
      bcCheckOut: "CheckOut",
      title: "Billing Details",
      labelFirstName: "First Name",
      labelCompany: "Company Name",
      labelStreet: "Street Address",
      labelApartment: "Apartment, floor, etc. (optional)",
      labelCity: "Town/City",
      labelPhone: "Phone Number",
      labelEmail: "Email Address",
      labelSaveInfo: "Save this information for faster check-out next time",
      payBank: "Bank",
      payCod: "Cash on delivery",
      couponPlaceholder: "Coupon Code",
      btnApplyCoupon: "Apply Coupon",
      btnPlaceOrder: "Place Order",
      subtotal: "Subtotal:",
      discount: "Discount:",
      shipping: "Shipping:",
      shippingFree: "Free",
      total: "Total:",
      loading: "Loading order summary…",
      emptyCart: "Your cart is empty. Add products before checking out.",
      returnShop: "Return To Shop",
      placing: "Placing order…",
      couponEmpty: "Please enter a coupon code.",
      couponInvalid: "Invalid or expired coupon code.",
      searchPlaceholder: "What are you looking for?",
      nav: ["Home", "Contact", "About", "Sign Up"],
      announce: 'Summer Sale For All Swim Suits And Free Express Delivery – OFF 50%! <a href="./Shop.html">ShopNow</a>'
    },
    vi: {
      bcAccount: "Tài khoản",
      bcMyAccount: "Hồ sơ của tôi",
      bcProduct: "Sản phẩm",
      bcViewCart: "Giỏ hàng",
      bcCheckOut: "Thanh toán",
      title: "Thông Tin Thanh Toán",
      labelFirstName: "Họ và tên",
      labelCompany: "Tên công ty",
      labelStreet: "Địa chỉ đường / số nhà",
      labelApartment: "Căn hộ, tầng, tòa nhà (không bắt buộc)",
      labelCity: "Tỉnh / Thành phố",
      labelPhone: "Số điện thoại",
      labelEmail: "Địa chỉ Email",
      labelSaveInfo: "Lưu thông tin này để thanh toán nhanh hơn cho lần sau",
      payBank: "Chuyển khoản ngân hàng",
      payCod: "Thanh toán khi nhận hàng (COD)",
      couponPlaceholder: "Mã giảm giá",
      btnApplyCoupon: "Áp dụng mã",
      btnPlaceOrder: "Đặt hàng",
      subtotal: "Tạm tính:",
      discount: "Giảm giá:",
      shipping: "Vận chuyển:",
      shippingFree: "Miễn phí",
      total: "Tổng cộng:",
      loading: "Đang tải đơn hàng…",
      emptyCart: "Giỏ hàng đang trống. Hãy chọn sản phẩm trước khi thanh toán.",
      returnShop: "Quay lại cửa hàng",
      placing: "Đang tạo đơn…",
      couponEmpty: "Vui lòng nhập mã giảm giá.",
      couponInvalid: "Mã giảm giá không hợp lệ hoặc đã hết hạn.",
      searchPlaceholder: "Bạn đang tìm kiếm gì?",
      nav: ["Trang Chủ", "Liên Hệ", "Giới Thiệu", "Đăng Ký"],
      announce: 'Siêu Sale Mùa Hè &amp; Miễn Phí Giao Hàng Siêu Tốc – GIẢM 50%! <a href="./Shop.html">Mua Ngay</a>'
    }
  };

  let currentLang = "en";
  let cart = null;
  let productImagesById = {};
  let appliedDiscount = 0;
  let appliedCouponCode = "";

  function t(key) {
    return (I18N[currentLang] && I18N[currentLang][key]) || I18N.en[key] || key;
  }

  function applyLanguage(lang) {
    currentLang = lang === "vi" ? "vi" : "en";
    const isVi = currentLang === "vi";

    const currentLangLabel = document.getElementById("currentLangLabel");
    if (currentLangLabel) currentLangLabel.textContent = isVi ? "Tiếng Việt" : "English";

    document.querySelectorAll(".language-item").forEach((item) => {
      item.classList.toggle("language-item--active", item.getAttribute("data-lang") === currentLang);
    });

    const announceP = document.querySelector(".announcement__inner p");
    if (announceP) announceP.innerHTML = t("announce");

    const navLinks = document.querySelectorAll(".navigation .navigation__link");
    t("nav").forEach((label, idx) => {
      if (navLinks[idx]) navLinks[idx].textContent = label;
    });

    const searchInput = document.querySelector(".search input");
    if (searchInput) searchInput.placeholder = t("searchPlaceholder");

    const titleEl = document.getElementById("checkoutTitle");
    if (titleEl) titleEl.textContent = t("title");

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key && I18N[currentLang][key]) {
        el.textContent = I18N[currentLang][key];
      }
    });

    const couponInput = document.getElementById("checkoutCouponInput");
    if (couponInput) couponInput.placeholder = t("couponPlaceholder");

    document.documentElement.lang = currentLang;
    try {
      localStorage.setItem("t1shop_lang", currentLang);
      localStorage.setItem("t1_selected_lang", currentLang);
    } catch (_) {}

    if (cart) renderSummary();
  }

  function initHeaderAndFooter() {
    const menuButton = document.querySelector(".menu-toggle");
    const navigation = document.querySelector(".navigation");
    if (menuButton && navigation) {
      menuButton.addEventListener("click", () => {
        const isOpen = navigation.classList.toggle("navigation--open");
        menuButton.setAttribute("aria-expanded", String(isOpen));
      });
    }

    const langBtn = document.getElementById("languageBtn");
    const langDropdown = document.getElementById("languageDropdown");
    const langOptions = document.querySelectorAll(".language-item");
    if (langBtn && langDropdown) {
      langBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = langDropdown.classList.toggle("language-dropdown--open");
        langBtn.setAttribute("aria-expanded", String(isOpen));
      });
      langOptions.forEach((opt) => {
        opt.addEventListener("click", (e) => {
          e.stopPropagation();
          applyLanguage(opt.getAttribute("data-lang") || "en");
          langDropdown.classList.remove("language-dropdown--open");
          langBtn.setAttribute("aria-expanded", "false");
        });
      });
      document.addEventListener("click", (e) => {
        if (!langBtn.contains(e.target) && !langDropdown.contains(e.target)) {
          langDropdown.classList.remove("language-dropdown--open");
          langBtn.setAttribute("aria-expanded", "false");
        }
      });
    }

    const userAvatarBtn = document.getElementById("userAvatarBtn");
    const accountPopupMenu = document.getElementById("accountPopupMenu");
    if (userAvatarBtn && accountPopupMenu) {
      function toggleAccountPopup(show) {
        const isOpen = typeof show === "boolean" ? show : !accountPopupMenu.classList.contains("account-popup-menu--open");
        accountPopupMenu.classList.toggle("account-popup-menu--open", isOpen);
        userAvatarBtn.setAttribute("aria-expanded", String(isOpen));
        userAvatarBtn.classList.toggle("user-avatar-btn--active", isOpen);
      }
      userAvatarBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        e.preventDefault();
        toggleAccountPopup();
      });
      document.addEventListener("click", (e) => {
        if (!userAvatarBtn.contains(e.target) && !accountPopupMenu.contains(e.target)) {
          toggleAccountPopup(false);
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") toggleAccountPopup(false);
      });
    }

    const subForm = document.querySelector(".subscribe-form");
    if (subForm) {
      subForm.addEventListener("submit", (e) => {
        e.preventDefault();
        window.T1ShopToast?.show(currentLang === "vi" ? "Cảm ơn bạn đã đăng ký!" : "Thank you for subscribing!", "success");
        subForm.reset();
      });
    }

    let savedLang = "en";
    try {
      savedLang = localStorage.getItem("t1shop_lang") || localStorage.getItem("t1_selected_lang") || "en";
    } catch (_) {}
    applyLanguage(savedLang);
  }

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
    } catch (_) {}
  }

  function resolveThumb(productId) {
    const raw = productImagesById[Number(productId)] || FALLBACK_IMAGE;
    if (window.T1ShopImage && typeof window.T1ShopImage.resolve === "function") {
      return window.T1ShopImage.resolve(raw);
    }
    return raw;
  }

  function showError(text) {
    const message = document.getElementById("checkoutMessage");
    if (!message) return;
    message.hidden = false;
    message.className = "checkout-message checkout-error";
    message.textContent = text;
  }

  function clearError() {
    const message = document.getElementById("checkoutMessage");
    if (!message) return;
    message.hidden = true;
    message.textContent = "";
  }

  function renderSummary() {
    const summary = document.getElementById("checkoutItems");
    const button = document.getElementById("placeOrder");
    if (!summary) return;

    const money = window.T1ShopFormat.money;
    const esc = window.T1ShopFormat.escapeHtml;

    if (!cart || !cart.items?.length) {
      summary.innerHTML = `
        <div class="checkout-empty-box">
          <p>${esc(t("emptyCart"))}</p>
          <a class="checkout-btn-red" href="./Shop.html">${esc(t("returnShop"))}</a>
        </div>
      `;
      if (button) button.disabled = true;
      return;
    }

    const subtotal = Number(cart.total_amount) || 0;
    const finalTotal = Math.max(0, subtotal - appliedDiscount);

    const itemsHtml = cart.items.map((item) => {
      const name = item.product_name || "Sản phẩm";
      const qty = Number(item.quantity) || 1;
      const thumb = resolveThumb(item.product_id);
      return `
        <div class="checkout-item-row">
          <div class="checkout-item-info">
            <div class="checkout-item-thumb">
              <img src="${esc(thumb)}" alt="${esc(name)}" onerror="this.src='${FALLBACK_IMAGE}'">
            </div>
            <span class="checkout-item-name">
              ${esc(name)}${qty > 1 ? `<span class="checkout-item-qty">×${qty}</span>` : ""}
            </span>
          </div>
          <span class="checkout-item-price">${esc(money(item.line_total))}</span>
        </div>
      `;
    }).join("");

    const discountHtml = appliedDiscount > 0
      ? `
        <div class="summary-row summary-row--discount">
          <span>${esc(t("discount"))} (${esc(appliedCouponCode)})</span>
          <span>-${esc(money(appliedDiscount))}</span>
        </div>
      `
      : "";

    summary.innerHTML = `
      <div class="checkout-items-list">${itemsHtml}</div>
      <div class="checkout-totals">
        <div class="summary-row">
          <span>${esc(t("subtotal"))}</span>
          <span>${esc(money(subtotal))}</span>
        </div>
        ${discountHtml}
        <div class="summary-row">
          <span>${esc(t("shipping"))}</span>
          <span>${esc(t("shippingFree"))}</span>
        </div>
        <div class="summary-row summary-row--total">
          <span>${esc(t("total"))}</span>
          <span>${esc(money(finalTotal))}</span>
        </div>
      </div>
    `;
  }

  function restoreSavedBilling() {
    try {
      const saved = JSON.parse(localStorage.getItem(BILLING_STORAGE_KEY) || "null");
      if (!saved) return;
      const map = {
        fullName: saved.fullName,
        companyName: saved.companyName,
        streetAddress: saved.streetAddress,
        apartment: saved.apartment,
        townCity: saved.townCity,
        phone: saved.phone,
        email: saved.email
      };
      Object.entries(map).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (el && !el.value && val) el.value = val;
      });
    } catch (_) {}
  }

  function persistBillingIfChecked() {
    const saveCheck = document.getElementById("saveBillingInfo");
    try {
      if (saveCheck && saveCheck.checked) {
        localStorage.setItem(
          BILLING_STORAGE_KEY,
          JSON.stringify({
            fullName: document.getElementById("fullName")?.value.trim() || "",
            companyName: document.getElementById("companyName")?.value.trim() || "",
            streetAddress: document.getElementById("streetAddress")?.value.trim() || "",
            apartment: document.getElementById("apartment")?.value.trim() || "",
            townCity: document.getElementById("townCity")?.value.trim() || "",
            phone: document.getElementById("phone")?.value.trim() || "",
            email: document.getElementById("email")?.value.trim() || ""
          })
        );
      } else {
        localStorage.removeItem(BILLING_STORAGE_KEY);
      }
    } catch (_) {}
  }

  async function init() {
    initHeaderAndFooter();

    const form = document.getElementById("checkoutForm");
    if (!form) return;

    if (!window.T1ShopSession.isAuthenticated()) {
      sessionStorage.setItem("t1shop-return-url", location.href);
      location.replace("./Login.html?auth=required");
      return;
    }

    const summary = document.getElementById("checkoutItems");
    if (summary) summary.innerHTML = `<p class="checkout-loading-text">${window.T1ShopFormat.escapeHtml(t("loading"))}</p>`;

    try {
      const [user, currentCart] = await Promise.all([
        window.T1ShopAuthApi.me(),
        window.T1ShopCartApi.get(),
        loadProductImages()
      ]);
      cart = currentCart;

      const fullNameEl = document.getElementById("fullName");
      const phoneEl = document.getElementById("phone");
      const emailEl = document.getElementById("email");
      if (fullNameEl) fullNameEl.value = user.full_name || "";
      if (phoneEl) phoneEl.value = user.phone || "";
      if (emailEl) emailEl.value = user.email || "";

      restoreSavedBilling();
      renderSummary();
    } catch (error) {
      showError(error.message);
      const button = document.getElementById("placeOrder");
      if (button) button.disabled = true;
    }

    // Kiểm tra mã giảm giá (read-only GET /api/vouchers/check)
    const couponForm = document.getElementById("checkoutCouponForm");
    const couponInput = document.getElementById("checkoutCouponInput");
    const couponFeedback = document.getElementById("checkoutCouponFeedback");
    couponForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!cart?.items?.length) return;
      const code = (couponInput?.value || "").trim().toUpperCase();
      if (!code) {
        appliedDiscount = 0;
        appliedCouponCode = "";
        if (couponFeedback) {
          couponFeedback.className = "checkout-coupon-feedback checkout-coupon-feedback--err";
          couponFeedback.textContent = t("couponEmpty");
        }
        renderSummary();
        return;
      }

      try {
        const subtotal = Number(cart.total_amount) || 0;
        const res = await window.T1ShopHttp.request(
          `/vouchers/check?code=${encodeURIComponent(code)}&order_amount=${encodeURIComponent(subtotal)}`
        );
        appliedDiscount = Number(res.discount_amount || 0);
        appliedCouponCode = code;
        renderSummary();
        if (couponFeedback) {
          couponFeedback.className = "checkout-coupon-feedback checkout-coupon-feedback--ok";
          couponFeedback.textContent = currentLang === "vi"
            ? `Áp dụng mã ${code} thành công (-${window.T1ShopFormat.money(appliedDiscount)}).`
            : `Coupon ${code} applied (-${window.T1ShopFormat.money(appliedDiscount)}).`;
        }
      } catch (err) {
        appliedDiscount = 0;
        appliedCouponCode = "";
        renderSummary();
        if (couponFeedback) {
          couponFeedback.className = "checkout-coupon-feedback checkout-coupon-feedback--err";
          couponFeedback.textContent = err.message || t("couponInvalid");
        }
      }
    });

    // Đặt hàng qua API /orders/cod hiện có (không thay đổi backend)
    const button = document.getElementById("placeOrder");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearError();
      if (!form.reportValidity() || !cart?.items?.length) return;

      const street = document.getElementById("streetAddress")?.value.trim() || "";
      const apt = document.getElementById("apartment")?.value.trim() || "";
      const city = document.getElementById("townCity")?.value.trim() || "";
      const company = document.getElementById("companyName")?.value.trim() || "";
      const fullAddress = [street, apt, city].filter(Boolean).join(", ").slice(0, 255);

      const selectedMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value || "COD";
      const noteParts = [];
      if (company) noteParts.push(`Company: ${company}`);
      if (selectedMethod === "BANK") noteParts.push("Payment preference: Bank Transfer");

      persistBillingIfChecked();
      window.T1ShopLoading.set(button, true, t("placing"));

      try {
        const payload = {
          shipping_address: fullAddress,
          recipient_name: document.getElementById("fullName").value.trim(),
          recipient_phone: document.getElementById("phone").value.trim()
        };
        if (appliedCouponCode) payload.voucher_code = appliedCouponCode;
        if (noteParts.length) payload.note = noteParts.join(" | ");

        const result = await window.T1ShopOrdersApi.placeCod(payload);
        const order = result.order || result;
        if (!order.order_code) {
          throw new Error("Máy chủ chưa trả mã đơn hàng; vui lòng kiểm tra danh sách đơn trước khi thử lại.");
        }
        location.assign(`./OrderSuccess.html?order=${encodeURIComponent(order.order_code)}`);
      } catch (error) {
        showError(error.message);
        window.T1ShopLoading.set(button, false);
      }
    });
  }

  init();
})();
