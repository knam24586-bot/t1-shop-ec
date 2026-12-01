/**
 * Controller cho trang Ordermanage.html (Quản Lý Đơn Hàng)
 * Lấy dữ liệu Read-Only từ GET /api/vendor/orders (hoặc dữ liệu minh họa nếu chưa đăng nhập Seller).
 */
(function (global) {
  "use strict";

  const MS = global.T1MerchantSuite;
  if (!MS) return;

  const FALLBACK_ORDERS = [
    {
      order_code: "#ORD-9821",
      created_label: "24/10/2024 • 14:32",
      channel: "TikTok Shop",
      customer: "Nguyễn Văn A",
      phone: "0912 345 678",
      address: "Quận 1, TP. Hồ Chí Minh",
      product: "Tai nghe Sony WH-1000XM5",
      variant: "Màu Đen • SL: 1",
      note: "+ Tặng bao da bảo vệ cao cấp",
      image: "../assets/images/products/Frame 610.png",
      total: 7890000,
      price_note: "Đã gồm VAT & Phí ship",
      payment_badge: "Đã thanh toán",
      payment_type: "PAID",
      payment_detail: "VNPay QR (Đã đối soát)",
      carrier: "GrabExpress",
      tracking: "GRB-981244 • Giao hỏa tốc 2H",
      status: "PENDING",
      status_label: "Chờ xác nhận"
    },
    {
      order_code: "#ORD-9820",
      created_label: "24/10/2024 • 13:10",
      channel: "Shopee Mall",
      customer: "Trần Thị Mai",
      phone: "0988 776 554",
      address: "Ba Đình, Hà Nội",
      product: "Bàn phím cơ Keychron K8 Pro",
      variant: "Gateron Brown • SL: 1",
      note: "+ 1 sản phẩm kèm khác",
      image: "../assets/images/products/Frame 612.png",
      total: 2450000,
      price_note: "Freeship Extra",
      payment_badge: "Chờ thu COD",
      payment_type: "COD",
      payment_detail: "Thanh toán khi nhận hàng",
      carrier: "Giao Hàng Nhanh (GHN)",
      tracking: "GHN-881903 • Đã in phiếu đóng gói",
      status: "CONFIRMED",
      status_label: "Chờ lấy hàng"
    },
    {
      order_code: "#ORD-9818",
      created_label: "23/10/2024 • 20:15",
      channel: "Website Store",
      customer: "Lê Hoàng Quân",
      phone: "0903 112 233",
      address: "Hải Châu, Đà Nẵng",
      product: "Chuột Logitech MX Master 3S",
      variant: "Xám Pale Gray • SL: 1",
      note: "Bảo hành 24 tháng chính hãng",
      image: "../assets/images/products/Frame 611.png",
      total: 2190000,
      price_note: "Thẻ Visa Techcombank",
      payment_badge: "Đã thanh toán",
      payment_type: "PAID",
      payment_detail: "Cổng OnePay Quốc Tế",
      carrier: "Viettel Post",
      tracking: "VTP-449182 • Đang luân chuyển trạm Đà Nẵng",
      status: "SHIPPED",
      status_label: "Đang vận chuyển"
    },
    {
      order_code: "#ORD-9815",
      created_label: "22/10/2024 • 09:40",
      channel: "Bán tại quầy Store",
      customer: "Phạm Minh",
      phone: "0971 889 900",
      address: "Quận 7, TP. Hồ Chí Minh",
      product: 'Màn hình Dell UltraSharp 27" 4K',
      variant: "U2723QE IPS Black • SL: 1",
      note: "Kèm cáp Type-C 90W",
      image: "../assets/images/products/Frame 613.png",
      total: 14650000,
      price_note: "Chuyển khoản POS",
      payment_badge: "Đã tất toán",
      payment_type: "PAID",
      payment_detail: "Thanh toán tại quầy",
      carrier: "Khách tự nhận",
      tracking: "Nhận trực tiếp Showroom • Đã ký biên bản giao",
      status: "DELIVERED",
      status_label: "Đã giao thành công"
    },
    {
      order_code: "#ORD-9812",
      created_label: "21/10/2024 • 17:02",
      channel: "TikTok Shop",
      customer: "Hoàng Đức Huy",
      phone: "0934 567 890",
      address: "Ninh Kiều, Cần Thơ",
      product: "Loa Bluetooth JBL Flip 6",
      variant: "Squad Camo • SL: 1",
      note: "Lý do: Khách đổi ý không muốn nhận",
      image: "../assets/images/products/Frame 694.png",
      total: 2890000,
      price_note: "Hủy trước khi đóng gói",
      payment_badge: "Đã hoàn tiền",
      payment_type: "REFUNDED",
      payment_detail: "Hoàn lại ví TikTok Shop",
      carrier: "Giao Hàng Nhanh (GHN)",
      tracking: "Đã thu hồi vận đơn",
      status: "CANCELLED",
      status_label: "Đã hủy đơn"
    }
  ];

  const STATUS_META = {
    PENDING: { label: "Chờ xác nhận", pill: "ms-pill--red" },
    CONFIRMED: { label: "Chờ lấy hàng", pill: "ms-pill--amber" },
    PROCESSING: { label: "Chờ lấy hàng", pill: "ms-pill--amber" },
    SHIPPED: { label: "Đang vận chuyển", pill: "ms-pill--blue" },
    DELIVERED: { label: "Đã giao thành công", pill: "ms-pill--green" },
    CANCELLED: { label: "Đã hủy đơn", pill: "ms-pill--red" }
  };

  function mapBackendOrder(o) {
    const rawStatus = String(o.status || "PENDING").toUpperCase();
    const meta = STATUS_META[rawStatus] || { label: rawStatus, pill: "ms-pill--gray" };
    const firstItem = Array.isArray(o.items) && o.items[0] ? o.items[0] : {};
    const extraCount = Array.isArray(o.items) && o.items.length > 1 ? " (+ " + (o.items.length - 1) + " sản phẩm khác)" : "";

    return {
      order_code: o.order_code || ("#ORD-" + o.id),
      created_label: MS.formatShortDate(o.created_at),
      channel: "Website Store",
      customer: "Khách hàng #" + (o.customer_id || "—"),
      phone: "Theo tài khoản",
      address: o.shipping_address || "Chưa cập nhật địa chỉ",
      product: (firstItem.product_name || "Đơn hàng T1 Shop") + extraCount,
      variant: (firstItem.color || firstItem.size || "Mặc định") + " • SL: " + (firstItem.quantity || 1),
      note: firstItem.sku ? "SKU: " + firstItem.sku : "Đơn đồng bộ từ MySQL",
      image: "../assets/images/products/Frame 611.png",
      total: Number(o.total_price || 0),
      price_note: "Theo đơn hệ thống",
      payment_badge: rawStatus === "DELIVERED" ? "Đã tất toán" : (rawStatus === "CANCELLED" ? "Đã hủy/hoàn" : "Chờ đối soát"),
      payment_type: rawStatus === "CANCELLED" ? "REFUNDED" : (rawStatus === "DELIVERED" ? "PAID" : "COD"),
      payment_detail: "Đồng bộ backend",
      carrier: "Giao Hàng Nhanh (GHN)",
      tracking: "Mã đơn: " + (o.order_code || o.id),
      status: rawStatus === "PROCESSING" ? "CONFIRMED" : rawStatus,
      status_label: meta.label,
      raw: o
    };
  }

  function openOrderModal(order) {
    const modal = document.getElementById("orderDetailModal");
    const titleEl = document.getElementById("orderModalTitle");
    const bodyEl = document.getElementById("orderModalBody");
    if (!modal || !bodyEl) return;

    if (titleEl) titleEl.textContent = "Chi tiết đơn hàng " + order.order_code;

    const itemsHtml = order.raw && Array.isArray(order.raw.items) && order.raw.items.length
      ? order.raw.items.map(function (it) {
          return (
            '<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eef2f6;">' +
            '<div><strong>' + MS.escapeHtml(it.product_name || ("Sản phẩm #" + it.product_id)) + '</strong><div class="cell-sub">SKU: ' + MS.escapeHtml(it.sku || "—") + " • SL: " + it.quantity + "</div></div>" +
            "<strong>" + MS.escapeHtml(MS.formatVnd(it.line_total || it.unit_price)) + "</strong>" +
            "</div>"
          );
        }).join("")
      : '<div style="padding:8px 0;"><strong>' + MS.escapeHtml(order.product) + '</strong><div class="cell-sub">' + MS.escapeHtml(order.variant) + "</div></div>";

    const historyHtml = order.raw && Array.isArray(order.raw.history) && order.raw.history.length
      ? '<div style="margin-top:14px;"><strong style="font-size:13px;">Lịch sử trạng thái:</strong><ul style="margin:6px 0 0;padding-left:18px;font-size:12.5px;color:#4b5563;">' +
        order.raw.history.map(function (h) {
          return "<li>" + MS.escapeHtml(h.previous_status + " → " + h.new_status) + (h.reason ? " (" + MS.escapeHtml(h.reason) + ")" : "") + "</li>";
        }).join("") +
        "</ul></div>"
      : "";

    bodyEl.innerHTML =
      '<div style="display:grid;gap:12px;font-size:13.5px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:#f8fafc;border-radius:10px;">' +
      '<span>Trạng thái: <strong>' + MS.escapeHtml(order.status_label) + '</strong></span>' +
      '<span class="ms-pill ms-pill--gray">' + MS.escapeHtml(order.created_label) + "</span>" +
      "</div>" +
      '<div><strong>Khách hàng:</strong> ' + MS.escapeHtml(order.customer) + " • " + MS.escapeHtml(order.phone) + "<br><span class=\"cell-sub\">Địa chỉ: " + MS.escapeHtml(order.address) + "</span></div>" +
      '<div style="border-top:1px solid #e5e7eb;padding-top:10px;"><strong>Sản phẩm trong đơn</strong>' + itemsHtml + "</div>" +
      '<div style="display:flex;justify-content:space-between;font-size:15px;padding-top:6px;"><strong>Tổng thanh toán</strong><strong style="color:var(--ms-red);">' + MS.escapeHtml(MS.formatVnd(order.total)) + "</strong></div>" +
      '<div class="cell-sub">Vận chuyển: ' + MS.escapeHtml(order.carrier + " — " + order.tracking) + "</div>" +
      historyHtml +
      "</div>";

    modal.classList.add("is-open");
  }

  async function init() {
    MS.renderSidebar("orders");
    const dataset = await MS.loadMerchantDataset();

    const allOrders = dataset.hasLiveOrders
      ? dataset.orders.map(mapBackendOrder)
      : FALLBACK_ORDERS;

    // Đọc status trên URL nếu chuyển từ trang Tổng Quan sang (?status=PENDING)
    const params = new URLSearchParams(global.location.search);
    const state = {
      status: (params.get("status") || "ALL").toUpperCase(),
      search: "",
      channel: "ALL",
      carrier: "ALL",
      payment: "ALL",
      page: 1,
      pageSize: 10
    };

    // Cập nhật số lượng trên tabs & KPIs
    const countBy = function (st) {
      return allOrders.filter(function (o) { return o.status === st; }).length;
    };
    const setText = function (id, val) {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };

    setText("tabCountAll", allOrders.length);
    setText("tabCountPending", countBy("PENDING"));
    setText("tabCountConfirmed", countBy("CONFIRMED"));
    setText("tabCountShipped", countBy("SHIPPED"));
    setText("tabCountDelivered", countBy("DELIVERED"));
    setText("tabCountCancelled", countBy("CANCELLED"));

    const navOrderBadge = document.getElementById("navOrderBadge");
    if (navOrderBadge) navOrderBadge.textContent = String(countBy("PENDING") || allOrders.length);

    if (dataset.hasLiveOrders) {
      const totalSales = allOrders.reduce(function (sum, o) { return o.status === "CANCELLED" ? sum : sum + o.total; }, 0);
      const codSales = allOrders.filter(function (o) { return o.payment_type === "COD"; }).reduce(function (s, o) { return s + o.total; }, 0);
      const completed = countBy("DELIVERED");
      const rate = allOrders.length ? ((completed / allOrders.length) * 100).toFixed(1) + "%" : "0%";
      setText("kpiOrdRevenue", MS.formatVnd(totalSales));
      setText("kpiOrdUrgent", countBy("PENDING") + " đơn");
      setText("kpiOrdCompletion", rate);
      setText("kpiOrdCod", MS.formatVnd(codSales));
    }

    function getFilteredOrders() {
      return allOrders.filter(function (o) {
        if (state.status !== "ALL" && o.status !== state.status) return false;
        if (state.channel !== "ALL" && o.channel !== state.channel) return false;
        if (state.carrier !== "ALL" && o.carrier !== state.carrier) return false;
        if (state.payment !== "ALL" && o.payment_type !== state.payment) return false;
        if (state.search) {
          const q = state.search.toLowerCase();
          const hit = [o.order_code, o.customer, o.phone, o.product, o.address].some(function (f) {
            return String(f || "").toLowerCase().includes(q);
          });
          if (!hit) return false;
        }
        return true;
      });
    }

    function renderTable() {
      const tbody = document.getElementById("ordersTableBody");
      const infoEl = document.getElementById("ordersPaginationInfo");
      const pagesEl = document.getElementById("ordersPageButtons");
      if (!tbody) return;

      const filtered = getFilteredOrders();
      const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
      if (state.page > totalPages) state.page = totalPages;

      const startIdx = (state.page - 1) * state.pageSize;
      const slice = filtered.slice(startIdx, startIdx + state.pageSize);

      if (infoEl) {
        infoEl.textContent = filtered.length
          ? "Hiển thị " + (startIdx + 1) + " - " + (startIdx + slice.length) + " trong tổng số " + filtered.length + " đơn hàng"
          : "Không có đơn hàng phù hợp";
      }

      if (!slice.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="ms-empty">Không tìm thấy đơn hàng nào khớp bộ lọc hiện tại.</td></tr>';
      } else {
        tbody.innerHTML = slice.map(function (o, idx) {
          const sMeta = STATUS_META[o.status] || { label: o.status_label, pill: "ms-pill--gray" };
          const payPill = o.payment_type === "PAID" ? "ms-pill--green" : (o.payment_type === "REFUNDED" ? "ms-pill--red" : "ms-pill--gray");
          return (
            '<tr class="is-clickable" data-order-idx="' + (startIdx + idx) + '">' +
            '<td onclick="event.stopPropagation();"><input type="checkbox" class="order-row-cb" aria-label="Chọn đơn ' + MS.escapeHtml(o.order_code) + '"></td>' +
            '<td><strong style="color:var(--ms-red);">' + MS.escapeHtml(o.order_code) + '</strong><div class="cell-sub">' + MS.escapeHtml(o.created_label) + '</div><div class="cell-sub">● ' + MS.escapeHtml(o.channel) + "</div></td>" +
            "<td><strong>" + MS.escapeHtml(o.customer) + '</strong><div class="cell-sub">' + MS.escapeHtml(o.phone) + '</div><div class="cell-sub">' + MS.escapeHtml(o.address) + "</div></td>" +
            '<td><div class="cell-product"><img class="cell-thumb" src="' + MS.escapeHtml(MS.resolveProductImage(o.image)) + '" alt=""><div><div class="cell-title">' + MS.escapeHtml(o.product) + '</div><div class="cell-sub">' + MS.escapeHtml(o.variant) + '</div><div class="cell-sub" style="color:#15803d;">' + MS.escapeHtml(o.note) + "</div></div></div></td>" +
            "<td><strong>" + MS.escapeHtml(MS.formatVnd(o.total)) + '</strong><div class="cell-sub">' + MS.escapeHtml(o.price_note) + "</div></td>" +
            '<td><span class="ms-pill ' + payPill + '">' + MS.escapeHtml(o.payment_badge) + '</span><div class="cell-sub" style="margin-top:4px;">' + MS.escapeHtml(o.payment_detail) + "</div></td>" +
            "<td><strong>" + MS.escapeHtml(o.carrier) + '</strong><div class="cell-sub">' + MS.escapeHtml(o.tracking) + "</div></td>" +
            '<td><span class="ms-pill ' + sMeta.pill + '">' + MS.escapeHtml(sMeta.label) + "</span></td>" +
            "</tr>"
          );
        }).join("");

        tbody.querySelectorAll("tr[data-order-idx]").forEach(function (tr) {
          tr.addEventListener("click", function () {
            const ord = filtered[Number(tr.getAttribute("data-order-idx"))];
            if (ord) openOrderModal(ord);
          });
        });
      }

      if (pagesEl) {
        let html = '<button class="ms-page-btn" type="button" data-page="' + (state.page - 1) + '"' + (state.page <= 1 ? " disabled" : "") + ">&lt;</button>";
        for (let p = 1; p <= totalPages; p++) {
          html += '<button class="ms-page-btn' + (p === state.page ? " is-active" : "") + '" type="button" data-page="' + p + '">' + p + "</button>";
        }
        html += '<button class="ms-page-btn" type="button" data-page="' + (state.page + 1) + '"' + (state.page >= totalPages ? " disabled" : "") + ">&gt;</button>";
        pagesEl.innerHTML = html;
        pagesEl.querySelectorAll("[data-page]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            const next = Number(btn.getAttribute("data-page"));
            if (next >= 1 && next <= totalPages) {
              state.page = next;
              renderTable();
            }
          });
        });
      }
    }

    // Đồng bộ active tab ban đầu
    document.querySelectorAll("#orderStatusTabs [data-status]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-status") === state.status);
      btn.addEventListener("click", function () {
        document.querySelectorAll("#orderStatusTabs [data-status]").forEach(function (b) { b.classList.remove("is-active"); });
        btn.classList.add("is-active");
        state.status = btn.getAttribute("data-status");
        state.page = 1;
        renderTable();
      });
    });

    const searchInput = document.getElementById("orderSearchInput");
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        state.search = searchInput.value.trim();
        state.page = 1;
        renderTable();
      });
    }

    ["orderChannelSelect", "orderCarrierSelect", "orderPaymentSelect"].forEach(function (id) {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.addEventListener("change", function () {
        if (id === "orderChannelSelect") state.channel = sel.value;
        if (id === "orderCarrierSelect") state.carrier = sel.value;
        if (id === "orderPaymentSelect") state.payment = sel.value;
        state.page = 1;
        renderTable();
      });
    });

    const pageSizeEl = document.getElementById("orderPageSize");
    if (pageSizeEl) {
      pageSizeEl.addEventListener("change", function () {
        state.pageSize = Number(pageSizeEl.value) || 10;
        state.page = 1;
        renderTable();
      });
    }

    const resetBtn = document.getElementById("btnResetOrderFilters");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        state.status = "ALL";
        state.search = "";
        state.channel = "ALL";
        state.carrier = "ALL";
        state.payment = "ALL";
        state.page = 1;
        if (searchInput) searchInput.value = "";
        document.getElementById("orderChannelSelect").value = "ALL";
        document.getElementById("orderCarrierSelect").value = "ALL";
        document.getElementById("orderPaymentSelect").value = "ALL";
        document.querySelectorAll("#orderStatusTabs [data-status]").forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-status") === "ALL");
        });
        renderTable();
      });
    }

    const selectAllCb = document.getElementById("selectAllOrders");
    if (selectAllCb) {
      selectAllCb.addEventListener("change", function () {
        document.querySelectorAll(".order-row-cb").forEach(function (cb) { cb.checked = selectAllCb.checked; });
      });
    }

    document.getElementById("btnExportOrdersCsv")?.addEventListener("click", function () {
      const rows = getFilteredOrders();
      MS.exportCsv(
        "t1shop-orders.csv",
        ["MaDon", "NgayTao", "Kenh", "KhachHang", "SDT", "SanPham", "TongTienVND", "ThanhToan", "VanChuyen", "TrangThai"],
        rows.map(function (o) { return [o.order_code, o.created_label, o.channel, o.customer, o.phone, o.product, o.total, o.payment_badge, o.carrier, o.status_label]; })
      );
    });

    document.getElementById("btnPrintLabels")?.addEventListener("click", function () { global.print(); });
    document.getElementById("btnPosNotice")?.addEventListener("click", function () { MS.showReadOnlyNotice("Tạo đơn tại quầy"); });

    document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.getElementById("orderDetailModal")?.classList.remove("is-open");
      });
    });

    MS.wireHeaderControls(dataset, function (topQuery) {
      state.search = topQuery;
      if (searchInput) searchInput.value = topQuery;
      state.page = 1;
      renderTable();
    });

    renderTable();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})(window);
