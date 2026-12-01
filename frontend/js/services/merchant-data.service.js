/**
 * T1 Shop Merchant Suite - Read-Only Data & UI Shell Controller
 * - CHỈ LẤY DỮ LIỆU (GET) từ các API backend có sẵn, KHÔNG gửi yêu cầu ghi/sửa đổi backend.
 * - Quản lý Sidebar, Topbar Profile/Notification, Status Banner, Format tiền tệ & Xuất CSV.
 */
(function (global) {
  "use strict";

  const NAV_ITEMS = [
    { key: "overview", label: "Tổng Quan", href: "./OverView.html", icon: "grid" },
    { key: "orders", label: "Đơn Hàng", href: "./Ordermanage.html", icon: "bag", badgeId: "navOrderBadge", badgeText: "12" },
    { key: "products", label: "Sản Phẩm", href: "./ProductManagement.html", icon: "box" },
    { key: "customers", label: "Khách Hàng & CRM", href: "./CustomerManage.html", icon: "users" },
    { key: "financial", label: "Báo Cáo Doanh Thu", href: "./Financial.html", icon: "chart" },
    { key: "settings", label: "Cài Đặt Cửa Hàng", href: "./Management.html", icon: "store" }
  ];

  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.27 6.96 8.73 5.05 8.73-5.05"/><path d="M12 22.08V12"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    chart: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
    store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/>'
  };

  function apiBase() {
    return (global.T1ShopConfig?.apiBase || "http://127.0.0.1:8001/api").replace(/\/$/, "");
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function formatVnd(amount) {
    const num = Math.round(Number(amount) || 0);
    return num.toLocaleString("vi-VN") + " ₫";
  }

  function formatShortDate(iso) {
    if (!iso) return "Hôm nay";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString("vi-VN") + " • " + d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  }

  function resolveProductImage(raw) {
    if (global.T1ShopImage && typeof global.T1ShopImage.resolve === "function") {
      return global.T1ShopImage.resolve(raw);
    }
    return raw || "../assets/images/products/Frame 611.png";
  }

  async function safeGet(path, withAuth) {
    const headers = {};
    if (withAuth) {
      const token = global.T1ShopSession?.getAccessToken();
      if (!token) return { ok: false, status: 401, data: null };
      headers.Authorization = "Bearer " + token;
    }

    try {
      const res = await fetch(apiBase() + path, { method: "GET", headers: headers });
      if (!res.ok) return { ok: false, status: res.status, data: null };
      const data = await res.json();
      return { ok: true, status: res.status, data: data };
    } catch (_) {
      return { ok: false, status: 0, data: null };
    }
  }

  /**
   * Lấy dữ liệu Read-Only tổng hợp từ các GET endpoint có sẵn trong backend.
   * Không bao giờ sửa đổi DB hay file backend.
   */
  async function loadMerchantDataset() {
    const [healthRes, productsRes, categoriesRes, vouchersRes, meRes] = await Promise.all([
      safeGet("/health", false),
      safeGet("/products", false),
      safeGet("/categories", false),
      safeGet("/vouchers", false),
      safeGet("/auth/me", true)
    ]);

    const user = meRes.ok ? meRes.data : (global.T1ShopSession?.getUser() || null);
    const role = String(user?.role || "").toUpperCase();
    const canManageStore = role === "ADMIN" || role === "VENDOR";

    let store = null;
    let inventory = [];
    let vendorOrders = [];
    let customerOrders = [];

    if (meRes.ok && canManageStore) {
      const [storeRes, invRes, vOrdersRes] = await Promise.all([
        user.store_id ? safeGet("/stores/me", true) : Promise.resolve({ ok: false }),
        safeGet("/inventory", true),
        user.store_id ? safeGet("/vendor/orders?page=1&limit=100", true) : Promise.resolve({ ok: false })
      ]);
      if (storeRes.ok) store = storeRes.data;
      if (invRes.ok && Array.isArray(invRes.data)) inventory = invRes.data;
      if (vOrdersRes.ok && Array.isArray(vOrdersRes.data?.items)) vendorOrders = vOrdersRes.data.items;
    } else if (meRes.ok) {
      const cOrdersRes = await safeGet("/orders/customer?page=1&limit=50", true);
      if (cOrdersRes.ok && Array.isArray(cOrdersRes.data?.items)) customerOrders = cOrdersRes.data.items;
    }

    const products = productsRes.ok && Array.isArray(productsRes.data) ? productsRes.data : [];
    const categories = categoriesRes.ok && Array.isArray(categoriesRes.data) ? categoriesRes.data : [];
    const vouchers = vouchersRes.ok && Array.isArray(vouchersRes.data) ? vouchersRes.data : [];

    return {
      backendOnline: healthRes.ok || productsRes.ok || categoriesRes.ok,
      authenticated: meRes.ok,
      canManageStore: canManageStore,
      user: user,
      store: store,
      products: products,
      categories: categories,
      vouchers: vouchers,
      inventory: inventory,
      orders: vendorOrders.length ? vendorOrders : customerOrders,
      hasLiveOrders: vendorOrders.length > 0
    };
  }

  function renderSidebar(activeKey) {
    const sidebar = document.getElementById("merchantSidebar");
    if (!sidebar) return;

    const linksHtml = NAV_ITEMS.map(function (item) {
      const activeCls = item.key === activeKey ? " is-active" : "";
      const badgeHtml = item.badgeText
        ? '<span class="merchant-nav__badge" id="' + item.badgeId + '">' + escapeHtml(item.badgeText) + "</span>"
        : "";
      return (
        '<a class="merchant-nav__link' + activeCls + '" href="' + item.href + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[item.icon] || ICONS.grid) + "</svg>" +
        "<span>" + escapeHtml(item.label) + "</span>" +
        badgeHtml +
        "</a>"
      );
    }).join("");

    sidebar.innerHTML =
      '<a class="merchant-brand" href="./OverView.html">' +
      '<span class="merchant-brand__logo">T1</span>' +
      '<span class="merchant-brand__text">' +
      '<strong class="merchant-brand__title">T1 Shop</strong>' +
      '<span class="merchant-brand__sub">Merchant Suite</span>' +
      "</span>" +
      "</a>" +
      '<nav class="merchant-nav" aria-label="Menu quản lý cửa hàng">' + linksHtml + "</nav>" +
      '<section class="merchant-sidebar__support" aria-label="Hỗ trợ 24/7">' +
      '<h3 class="merchant-support__title">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>' +
      "<span>Hỗ Trợ 24/7</span>" +
      "</h3>" +
      '<p class="merchant-support__desc">Cần giải đáp kỹ thuật hoặc hỗ trợ đơn vận?</p>' +
      '<a class="merchant-support__link" href="./contact.html">Liên hệ ngay →</a>' +
      "</section>" +
      '<div class="merchant-sidebar__meta"><span>Phiên bản 2.4.0</span><span title="Chế độ chỉ đọc">Read-Only API</span></div>';
  }

  function wireHeaderControls(dataset, onSearchInput) {
    // 1. Mobile sidebar toggle
    const menuBtn = document.getElementById("mobileSidebarToggle");
    const sidebar = document.getElementById("merchantSidebar");
    const backdrop = document.getElementById("sidebarBackdrop");
    if (menuBtn && sidebar) {
      const toggle = function (open) {
        const shouldOpen = typeof open === "boolean" ? open : !sidebar.classList.contains("is-open");
        sidebar.classList.toggle("is-open", shouldOpen);
        if (backdrop) backdrop.classList.toggle("is-open", shouldOpen);
      };
      menuBtn.addEventListener("click", function () { toggle(); });
      if (backdrop) backdrop.addEventListener("click", function () { toggle(false); });
    }

    // 2. Profile info from GET /auth/me & GET /stores/me
    const profileName = document.querySelector(".profile-info strong");
    const profileEmail = document.querySelector(".profile-info small");
    const storeStatusBadge = document.querySelector(".header-status span:last-child");

    if (dataset?.store?.name && profileName) {
      profileName.textContent = dataset.store.name;
    } else if (dataset?.user?.full_name && profileName) {
      profileName.textContent = dataset.user.full_name;
    }

    if (dataset?.store?.email && profileEmail) {
      profileEmail.textContent = dataset.store.email;
    } else if (dataset?.user?.email && profileEmail) {
      profileEmail.textContent = dataset.user.email + (dataset.user.role ? " (" + dataset.user.role + ")" : "");
    }

    if (dataset?.store?.status && storeStatusBadge) {
      const active = String(dataset.store.status).toLowerCase() === "active";
      storeStatusBadge.textContent = active ? "Cửa hàng đang mở bán" : "Cửa hàng: " + dataset.store.status;
    }

    // 3. Top search wiring
    const searchForm = document.querySelector(".header-search");
    const searchInput = searchForm?.querySelector('input[type="search"]');
    if (searchForm && searchInput) {
      searchForm.addEventListener("submit", function (e) {
        e.preventDefault();
        if (typeof onSearchInput === "function") onSearchInput(searchInput.value.trim());
      });
      searchInput.addEventListener("input", function () {
        if (typeof onSearchInput === "function") onSearchInput(searchInput.value.trim());
      });
    }

    // 4. Notification & Profile popovers
    const notifBtn = document.querySelector(".header-notification");
    const notifPopover = document.getElementById("headerNotifPopover");
    const profileBtn = document.querySelector(".header-profile");
    const profilePopover = document.getElementById("headerProfilePopover");

    if (notifBtn && notifPopover) {
      notifBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (profilePopover) profilePopover.classList.remove("is-open");
        notifPopover.classList.toggle("is-open");
      });
    }
    if (profileBtn && profilePopover) {
      profileBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (notifPopover) notifPopover.classList.remove("is-open");
        profilePopover.classList.toggle("is-open");
      });
    }
    document.addEventListener("click", function () {
      if (notifPopover) notifPopover.classList.remove("is-open");
      if (profilePopover) profilePopover.classList.remove("is-open");
    });

    // 5. Data source status banner
    const statusBar = document.getElementById("dataSourceBar");
    if (statusBar) {
      const msgEl = statusBar.querySelector(".data-source-msg");
      const linkEl = statusBar.querySelector(".data-source-link");
      if (dataset.backendOnline) {
        if (dataset.authenticated && dataset.canManageStore) {
          statusBar.classList.add("is-live");
          if (msgEl) {
            msgEl.textContent =
              "Đã kết nối Backend API (Chỉ đọc) • " +
              dataset.products.length + " sản phẩm, " +
              dataset.categories.length + " danh mục, " +
              dataset.orders.length + " đơn hàng từ MySQL.";
          }
          if (linkEl) linkEl.style.display = "none";
        } else if (dataset.products.length > 0) {
          statusBar.classList.add("is-live");
          if (msgEl) {
            msgEl.textContent =
              "Đang lấy dữ liệu công khai từ Backend (" +
              dataset.products.length + " sản phẩm, " +
              dataset.categories.length + " danh mục). Đăng nhập tài khoản Seller/Admin để xem đơn hàng thực của Store.";
          }
          if (linkEl) {
            linkEl.textContent = "Đăng nhập Seller →";
            linkEl.href = "./Login.html";
          }
        } else {
          if (msgEl) msgEl.textContent = "Backend đang chạy nhưng chưa có dữ liệu Store. Hiển thị dữ liệu minh họa theo thiết kế.";
        }
      } else {
        if (msgEl) msgEl.textContent = "Không kết nối được Backend (" + apiBase() + "). Đang hiển thị dữ liệu mẫu theo thiết kế Figma.";
      }
    }
  }

  function exportCsv(filename, headers, rows) {
    const csvLines = [headers.map(function (h) { return '"' + String(h).replace(/"/g, '""') + '"'; }).join(",")];
    rows.forEach(function (row) {
      csvLines.push(row.map(function (cell) { return '"' + String(cell ?? "").replace(/"/g, '""') + '"'; }).join(","));
    });
    const blob = new Blob(["\uFEFF" + csvLines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function showReadOnlyNotice(actionLabel) {
    if (global.T1ShopToast && typeof global.T1ShopToast.show === "function") {
      global.T1ShopToast.show(actionLabel + ": Chế độ chỉ đọc dữ liệu (không sửa đổi backend).", "info");
      return;
    }
    alert(actionLabel + "\n(Lưu ý: Trang quản lý đang chạy ở chế độ chỉ lấy dữ liệu, không ghi/sửa đổi backend.)");
  }

  global.T1MerchantSuite = Object.freeze({
    loadMerchantDataset: loadMerchantDataset,
    renderSidebar: renderSidebar,
    wireHeaderControls: wireHeaderControls,
    escapeHtml: escapeHtml,
    formatVnd: formatVnd,
    formatShortDate: formatShortDate,
    resolveProductImage: resolveProductImage,
    exportCsv: exportCsv,
    showReadOnlyNotice: showReadOnlyNotice
  });
})(window);
