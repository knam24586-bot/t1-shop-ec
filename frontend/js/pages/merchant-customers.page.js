/**
 * Controller cho trang CustomerManage.html (Quản Lý Khách Hàng & CRM)
 * Read-Only: tổng hợp thống kê từ GET /api/vendor/orders & GET /api/vouchers nếu có; không sửa đổi backend.
 */
(function (global) {
  "use strict";

  const MS = global.T1MerchantSuite;
  if (!MS) return;

  const FALLBACK_CUSTOMERS = [
    {
      code: "#KH-1029",
      initials: "NH",
      name: "Nguyễn Quốc Huy",
      phone: "0912 345 678",
      location: "TP. Hồ Chí Minh",
      email: "huy.nguyen@gmail.com",
      tier: "Kim Cương",
      tier_pill: "ms-pill--dark",
      points: "8.450 điểm thưởng",
      total_spent: 38650000,
      order_count: 18,
      last_order: "#ORD-8921",
      last_time: "14 phút trước",
      channel: "TikTok Shop",
      segment: "VIP"
    },
    {
      code: "#KH-1028",
      initials: "TA",
      name: "Trần Thị Minh Anh",
      phone: "0988 776 554",
      location: "Hà Nội",
      email: "minhanh.tran@outlook.com",
      tier: "Hạng Vàng",
      tier_pill: "ms-pill--amber",
      points: "3.200 điểm thưởng",
      total_spent: 18250000,
      order_count: 8,
      last_order: "#ORD-8920",
      last_time: "47 phút trước",
      channel: "Shopee Mall",
      segment: "VIP"
    },
    {
      code: "#KH-1027",
      initials: "LD",
      name: "Lê Văn Dũng",
      phone: "0903 112 233",
      location: "Đà Nẵng",
      email: "dung.le@danangtech.vn",
      tier: "Hạng Bạc",
      tier_pill: "ms-pill--gray",
      points: "1.450 điểm thưởng",
      total_spent: 7890000,
      order_count: 3,
      last_order: "#ORD-8919",
      last_time: "1 giờ trước",
      channel: "Website Store",
      segment: "NEW"
    },
    {
      code: "#KH-1026",
      initials: "PH",
      name: "Phạm Minh Hoàng",
      phone: "0971 889 900",
      location: "TP. Hồ Chí Minh",
      email: "hoangpm@corp.vn",
      tier: "Kim Cương",
      tier_pill: "ms-pill--dark",
      points: "12.100 điểm thưởng",
      total_spent: 54300000,
      order_count: 26,
      last_order: "#ORD-8870",
      last_time: "3 ngày trước",
      channel: "Tại Showroom",
      segment: "VIP"
    },
    {
      code: "#KH-1025",
      initials: "HH",
      name: "Hoàng Đức Huy",
      phone: "0934 567 890",
      location: "Cần Thơ",
      email: "duchuy.h@gmail.com",
      tier: "Hạng Đồng",
      tier_pill: "ms-pill--gray",
      points: "350 điểm thưởng",
      total_spent: 1850000,
      order_count: 1,
      last_order: "#ORD-8842",
      last_time: "5 ngày trước",
      channel: "Shopee Mall",
      segment: "CARE"
    }
  ];

  function aggregateBackendCustomers(orders) {
    const byCustomer = {};
    orders.forEach(function (o) {
      const cid = o.customer_id || 0;
      if (!byCustomer[cid]) {
        byCustomer[cid] = {
          code: "#KH-" + String(cid).padStart(4, "0"),
          initials: "K" + String(cid % 10),
          name: "Khách hàng #" + cid,
          phone: "Bảo mật theo tài khoản",
          location: o.shipping_address || "Việt Nam",
          email: "customer" + cid + "@t1shop.local",
          total_spent: 0,
          order_count: 0,
          last_order: o.order_code || ("#ORD-" + o.id),
          last_time: MS.formatShortDate(o.created_at),
          channel: "Website Store"
        };
      }
      if (String(o.status).toUpperCase() !== "CANCELLED") {
        byCustomer[cid].total_spent += Number(o.total_price || 0);
      }
      byCustomer[cid].order_count += 1;
    });

    return Object.values(byCustomer).map(function (c) {
      let tier = "Hạng Đồng";
      let tierPill = "ms-pill--gray";
      let segment = "NEW";
      if (c.total_spent >= 20000000 || c.order_count >= 10) {
        tier = "Kim Cương";
        tierPill = "ms-pill--dark";
        segment = "VIP";
      } else if (c.total_spent >= 8000000 || c.order_count >= 5) {
        tier = "Hạng Vàng";
        tierPill = "ms-pill--amber";
        segment = "VIP";
      } else if (c.total_spent >= 3000000) {
        tier = "Hạng Bạc";
        segment = "NEW";
      } else if (c.order_count === 1) {
        segment = "CARE";
      }
      c.tier = tier;
      c.tier_pill = tierPill;
      c.points = Math.round(c.total_spent / 5000).toLocaleString("vi-VN") + " điểm thưởng";
      c.segment = segment;
      return c;
    });
  }

  function openCustomerModal(customer) {
    const modal = document.getElementById("customerDetailModal");
    const titleEl = document.getElementById("custModalTitle");
    const bodyEl = document.getElementById("custModalBody");
    if (!modal || !bodyEl) return;

    if (titleEl) titleEl.textContent = "Hồ sơ " + customer.name + " (" + customer.code + ")";
    bodyEl.innerHTML =
      '<div style="display:grid;gap:12px;font-size:13.5px;">' +
      '<div style="display:flex;align-items:center;gap:12px;padding:12px;background:#f8fafc;border-radius:10px;">' +
      '<span class="avatar-initials">' + MS.escapeHtml(customer.initials) + "</span>" +
      '<div><strong>' + MS.escapeHtml(customer.name) + '</strong> <span class="ms-pill ' + customer.tier_pill + '">' + MS.escapeHtml(customer.tier) + '</span><div class="cell-sub">' + MS.escapeHtml(customer.email) + "</div></div>" +
      "</div>" +
      "<div><strong>Số điện thoại:</strong> " + MS.escapeHtml(customer.phone) + "</div>" +
      "<div><strong>Khu vực:</strong> " + MS.escapeHtml(customer.location) + "</div>" +
      "<div><strong>Kênh mua sắm chính:</strong> " + MS.escapeHtml(customer.channel) + "</div>" +
      '<div style="display:flex;justify-content:space-between;padding-top:10px;border-top:1px solid #e5e7eb;">' +
      "<span>Tổng chi tiêu (" + customer.order_count + " đơn):</span>" +
      '<strong style="color:var(--ms-red);font-size:15px;">' + MS.escapeHtml(MS.formatVnd(customer.total_spent)) + "</strong>" +
      "</div>" +
      '<div class="cell-sub">Đơn hàng gần nhất: ' + MS.escapeHtml(customer.last_order) + " • " + MS.escapeHtml(customer.last_time) + "</div>" +
      "</div>";

    modal.classList.add("is-open");
  }

  async function init() {
    MS.renderSidebar("customers");
    const dataset = await MS.loadMerchantDataset();

    const customers = dataset.hasLiveOrders
      ? aggregateBackendCustomers(dataset.orders)
      : FALLBACK_CUSTOMERS;

    const state = {
      segment: "ALL",
      search: "",
      tier: "ALL",
      channel: "ALL",
      page: 1,
      pageSize: 10
    };

    const setText = function (id, val) {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };

    setText("tabCustAll", customers.length);
    setText("tabCustNew", customers.filter(function (c) { return c.segment === "NEW"; }).length);
    setText("tabCustVip", customers.filter(function (c) { return c.segment === "VIP"; }).length);
    setText("tabCustCare", customers.filter(function (c) { return c.segment === "CARE"; }).length);

    if (dataset.hasLiveOrders) {
      const totalSpent = customers.reduce(function (s, c) { return s + c.total_spent; }, 0);
      const avgClv = customers.length ? totalSpent / customers.length : 0;
      const vipCount = customers.filter(function (c) { return c.segment === "VIP"; }).length;
      setText("kpiCustTotal", String(customers.length));
      setText("kpiCustVip", String(vipCount));
      setText("kpiCustClv", MS.formatVnd(avgClv));
      setText("rfmTotalText", String(customers.length));
    }

    // Hiển thị danh sách voucher công khai từ GET /api/vouchers
    const voucherInfo = document.getElementById("vipVoucherInfo");
    if (voucherInfo && dataset.vouchers.length > 0) {
      const codes = dataset.vouchers.slice(0, 3).map(function (v) { return v.code; }).join(", ");
      voucherInfo.textContent = "Đang có " + dataset.vouchers.length + " mã ưu đãi hoạt động từ Backend (" + codes + ") sẵn sàng cho chiến dịch VIP.";
    }

    // Top 3 chi tiêu cao nhất
    const topSpendersEl = document.getElementById("topSpendersList");
    if (topSpendersEl) {
      const sortedTop = customers.slice().sort(function (a, b) { return b.total_spent - a.total_spent; }).slice(0, 3);
      topSpendersEl.innerHTML = sortedTop.map(function (c, i) {
        const cls = i === 0 ? "avatar-initials avatar-initials--dark" : "avatar-initials";
        return (
          '<div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #eef2f6;">' +
          '<span class="' + cls + '">' + MS.escapeHtml(c.initials) + "</span>" +
          '<div style="flex:1;min-width:0;"><div class="cell-title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + MS.escapeHtml(c.name) + '</div><div class="cell-sub">' + c.order_count + " đơn • " + MS.escapeHtml(c.channel) + "</div></div>" +
          '<strong style="font-size:12.5px;color:var(--ms-red);white-space:nowrap;">' + (c.total_spent / 1000000).toFixed(2) + " tr</strong>" +
          "</div>"
        );
      }).join("");
    }

    function getFilteredCustomers() {
      return customers.filter(function (c) {
        if (state.segment !== "ALL" && c.segment !== state.segment) return false;
        if (state.tier !== "ALL" && c.tier !== state.tier) return false;
        if (state.channel !== "ALL" && c.channel !== state.channel) return false;
        if (state.search) {
          const q = state.search.toLowerCase();
          const hit = [c.code, c.name, c.phone, c.email, c.location].some(function (f) {
            return String(f || "").toLowerCase().includes(q);
          });
          if (!hit) return false;
        }
        return true;
      });
    }

    function updateSelectedCount() {
      const cnt = document.querySelectorAll(".cust-row-cb:checked").length;
      setText("selectedCustText", "Chọn tất cả (" + cnt + " mục đã tick)");
    }

    function renderTable() {
      const tbody = document.getElementById("customersTableBody");
      const infoEl = document.getElementById("custPaginationInfo");
      const pagesEl = document.getElementById("custPageButtons");
      if (!tbody) return;

      const filtered = getFilteredCustomers();
      const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
      if (state.page > totalPages) state.page = totalPages;

      const startIdx = (state.page - 1) * state.pageSize;
      const slice = filtered.slice(startIdx, startIdx + state.pageSize);

      if (infoEl) {
        infoEl.textContent = filtered.length
          ? "Hiển thị " + (startIdx + 1) + " - " + (startIdx + slice.length) + " trong " + filtered.length + " hồ sơ khách hàng"
          : "Không có khách hàng phù hợp";
      }

      if (!slice.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="ms-empty">Không tìm thấy khách hàng nào khớp bộ lọc.</td></tr>';
      } else {
        tbody.innerHTML = slice.map(function (c, idx) {
          return (
            '<tr class="is-clickable" data-cust-idx="' + (startIdx + idx) + '">' +
            '<td onclick="event.stopPropagation();"><input type="checkbox" class="cust-row-cb" aria-label="Chọn ' + MS.escapeHtml(c.name) + '"></td>' +
            '<td><div class="cell-product"><span class="avatar-initials">' + MS.escapeHtml(c.initials) + '</span><div><div class="cell-title">' + MS.escapeHtml(c.name) + ' <span class="sku-tag">' + MS.escapeHtml(c.code) + '</span></div><div class="cell-sub">' + MS.escapeHtml(c.phone + " • " + c.location) + '</div><div class="cell-sub">' + MS.escapeHtml(c.email) + "</div></div></div></td>" +
            '<td><span class="ms-pill ' + c.tier_pill + '">' + MS.escapeHtml(c.tier) + '</span><div class="cell-sub" style="margin-top:4px;">' + MS.escapeHtml(c.points) + "</div></td>" +
            '<td><strong style="color:' + (c.total_spent >= 10000000 ? "#b91c1c" : "#111827") + ';">' + MS.escapeHtml(MS.formatVnd(c.total_spent)) + '</strong><div class="cell-sub">' + c.order_count + " đơn hoàn tất</div></td>" +
            "<td><strong>" + MS.escapeHtml(c.last_order) + '</strong><div class="cell-sub" style="color:#15803d;">' + MS.escapeHtml(c.last_time) + "</div></td>" +
            '<td><span class="ms-pill ms-pill--gray">' + MS.escapeHtml(c.channel) + "</span></td>" +
            "</tr>"
          );
        }).join("");

        tbody.querySelectorAll("tr[data-cust-idx]").forEach(function (tr) {
          tr.addEventListener("click", function () {
            const cust = filtered[Number(tr.getAttribute("data-cust-idx"))];
            if (cust) openCustomerModal(cust);
          });
        });

        tbody.querySelectorAll(".cust-row-cb").forEach(function (cb) {
          cb.addEventListener("change", updateSelectedCount);
        });
      }

      updateSelectedCount();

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

    document.querySelectorAll("#custSegmentTabs [data-seg]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("#custSegmentTabs [data-seg]").forEach(function (b) { b.classList.remove("is-active"); });
        btn.classList.add("is-active");
        state.segment = btn.getAttribute("data-seg");
        state.page = 1;
        renderTable();
      });
    });

    const searchInput = document.getElementById("custSearchInput");
    searchInput?.addEventListener("input", function () {
      state.search = searchInput.value.trim();
      state.page = 1;
      renderTable();
    });

    document.getElementById("custTierSelect")?.addEventListener("change", function (e) {
      state.tier = e.target.value;
      state.page = 1;
      renderTable();
    });

    document.getElementById("custChannelSelect")?.addEventListener("change", function (e) {
      state.channel = e.target.value;
      state.page = 1;
      renderTable();
    });

    document.getElementById("btnResetCustFilters")?.addEventListener("click", function () {
      state.segment = "ALL";
      state.search = "";
      state.tier = "ALL";
      state.channel = "ALL";
      state.page = 1;
      if (searchInput) searchInput.value = "";
      document.getElementById("custTierSelect").value = "ALL";
      document.getElementById("custChannelSelect").value = "ALL";
      document.querySelectorAll("#custSegmentTabs [data-seg]").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-seg") === "ALL");
      });
      renderTable();
    });

    const selectAllCb = document.getElementById("selectAllCustomers");
    selectAllCb?.addEventListener("change", function () {
      document.querySelectorAll(".cust-row-cb").forEach(function (cb) { cb.checked = selectAllCb.checked; });
      updateSelectedCount();
    });

    document.getElementById("btnExportCustomersCsv")?.addEventListener("click", function () {
      const rows = getFilteredCustomers();
      MS.exportCsv(
        "t1shop-customers.csv",
        ["MaKH", "HoTen", "SDT", "KhuVuc", "Email", "Hang", "TongChiTieuVND", "SoDon", "KenhMua"],
        rows.map(function (c) { return [c.code, c.name, c.phone, c.location, c.email, c.tier, c.total_spent, c.order_count, c.channel]; })
      );
    });

    document.getElementById("btnCustExportSelected")?.addEventListener("click", function () {
      document.getElementById("btnExportCustomersCsv")?.click();
    });

    ["btnCampaignNotice", "btnAddCustomerNotice", "btnCustTagNotice", "btnCustVoucherNotice", "btnRfmNotice"].forEach(function (id) {
      document.getElementById(id)?.addEventListener("click", function (e) {
        MS.showReadOnlyNotice(e.currentTarget.textContent.trim());
      });
    });

    document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.getElementById("customerDetailModal")?.classList.remove("is-open");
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
