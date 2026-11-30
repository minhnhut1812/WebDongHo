/**
 * dashboard.js - Component Quản Lý Bảng Điều Khiển Tổng Quan & KPI
 */

(function () {
  let dashboardRevenueChart = null;

  function renderDashboard() {
    const stats = AdminDB.getStats();

    // Cập nhật 4 thẻ KPI
    const kpiRevenue = document.getElementById("kpi-revenue");
    const kpiOrders = document.getElementById("kpi-orders");
    const kpiProducts = document.getElementById("kpi-products");
    const kpiUsers = document.getElementById("kpi-users");

    if (kpiRevenue) kpiRevenue.textContent = AdminDB.formatVND(stats.totalRevenue);
    if (kpiOrders) kpiOrders.textContent = stats.totalOrders + " đơn";
    if (kpiProducts) kpiProducts.textContent = stats.totalProducts + " mẫu (" + stats.totalStock + " chiếc)";
    if (kpiUsers) kpiUsers.textContent = stats.totalCustomers + " khách / " + stats.totalStaff + " NV";

    // Cập nhật bảng đơn hàng gần nhất
    const recentOrdersTbody = document.getElementById("dashboard-recent-orders");
    if (recentOrdersTbody) {
      const recentOrders = AdminDB.getInvoices().slice(0, 5);
      if (recentOrders.length === 0) {
        recentOrdersTbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4">Chưa có hóa đơn nào</td></tr>`;
      } else {
        recentOrdersTbody.innerHTML = recentOrders.map(inv => {
          return `
            <tr>
              <td><strong class="text-warning">${inv.id}</strong></td>
              <td>
                <div class="fw-bold">${inv.customerName}</div>
                <small class="text-muted">${inv.customerPhone}</small>
              </td>
              <td>${inv.orderDate}</td>
              <td><span class="text-warning fw-bold">${AdminDB.formatVND(inv.total)}</span></td>
              <td>${window.AdminApp ? window.AdminApp.getOrderStatusBadge(inv.orderStatus, inv.orderStatusText) : inv.orderStatusText}</td>
              <td>
                <button class="btn-action-icon" title="Xem chi tiết" onclick="window.AdminOrders.viewInvoiceDetail('${inv.id}')">
                  <i class="fa fa-eye"></i>
                </button>
              </td>
            </tr>
          `;
        }).join("");
      }
    }

    // Cập nhật cảnh báo tồn kho thấp (Sắp xếp tăng dần theo số lượng và chỉ lấy Top 10 ít nhất)
    const lowStockContainer = document.getElementById("dashboard-low-stock-list");
    if (lowStockContainer) {
      const allLowStock = AdminDB.getProducts()
        .filter(p => Number(p.stock) <= 4)
        .sort((a, b) => Number(a.stock) - Number(b.stock));

      const topLowStock = allLowStock.slice(0, 10);

      if (topLowStock.length === 0) {
        lowStockContainer.innerHTML = `<div class="p-3 text-center text-success"><i class="fa fa-check-circle me-1"></i> Tất cả sản phẩm đều đủ tồn kho!</div>`;
      } else {
        const itemsHtml = topLowStock.map((p, idx) => {
          const isOutOfStock = Number(p.stock) <= 0;
          return `
            <div class="d-flex align-items-center justify-content-between p-2 mb-2 rounded" style="background: rgba(255,255,255,0.03); border: 1px solid var(--admin-border-color);">
              <div class="d-flex align-items-center gap-2" style="min-width: 0;">
                <span class="text-muted fw-bold" style="font-size: 0.75rem; width: 18px;">#${idx + 1}</span>
                <img src="${p.image || '../../img/dh1.png'}" class="product-thumb" alt="${p.name}" style="width:32px; height:32px; object-fit:cover; border-radius:4px;" onerror="this.onerror=null;this.src='../../img/dh1.png';">
                <div style="min-width: 0;">
                  <div class="fw-bold text-white text-truncate" style="max-width: 170px;" title="${p.name}">${p.name}</div>
                  <small class="text-muted">${p.sku || p.id}</small>
                </div>
              </div>
              <div class="text-end ms-2">
                <span class="badge ${isOutOfStock ? 'bg-danger' : 'bg-warning text-dark'}">
                  ${isOutOfStock ? 'Hết hàng' : 'Còn: ' + p.stock}
                </span>
              </div>
            </div>
          `;
        }).join("");

        const footerNote = allLowStock.length > 10 ? `
          <div class="text-center pt-2 mt-2 border-top border-secondary">
            <small class="text-muted">Top 10 tồn ít nhất (còn ${allLowStock.length - 10} mẫu khác). <a href="#products" class="text-warning text-decoration-none fw-bold">Xem tất cả kho &rarr;</a></small>
          </div>
        ` : '';

        lowStockContainer.innerHTML = itemsHtml + footerNote;
      }
    }

    setupChartPeriodButtons();
    initDashboardRevenueChart();
  }

  // Chế độ xem biểu đồ hiện tại: "day" (ngày), "month" (tháng), "year" (năm)
  let currentChartPeriod = "day";

  function parseInvoiceDate(dateStr) {
    if (!dateStr) return new Date();
    if (dateStr instanceof Date) return dateStr;
    const str = String(dateStr).trim();

    // Định dạng kiểu "HH:mm:ss DD/MM/YYYY" hoặc "DD/MM/YYYY"
    const dmy = str.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (dmy) {
      return new Date(parseInt(dmy[3], 10), parseInt(dmy[2], 10) - 1, parseInt(dmy[1], 10));
    }

    // Định dạng kiểu ISO "YYYY-MM-DD"
    const ymd = str.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (ymd) {
      return new Date(parseInt(ymd[1], 10), parseInt(ymd[2], 10) - 1, parseInt(ymd[3], 10));
    }

    const d = new Date(str);
    return isNaN(d.getTime()) ? new Date() : d;
  }

  function aggregateRevenueData(invoices, period) {
    // Chỉ tính các đơn hợp lệ (bỏ qua đơn đã hủy)
    const validInvoices = (invoices || []).filter(inv => {
      const s = String(inv.orderStatus || "").toLowerCase();
      return s !== "cancelled" && s !== "canceled";
    });

    if (period === "day") {
      // 1. THEO NGÀY: Gom nhóm các đơn theo từng ngày thực tế
      const dayMap = {};
      validInvoices.forEach(inv => {
        const d = parseInvoiceDate(inv.orderDate);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        const key = `${y}-${m}-${day}`;
        const label = `${day}/${m}`;

        if (!dayMap[key]) {
          dayMap[key] = { label, total: 0, orders: 0 };
        }
        dayMap[key].total += Number(inv.total) || 0;
        dayMap[key].orders += 1;
      });

      const sortedKeys = Object.keys(dayMap).sort();

      // Nếu chưa có đơn nào, tạo baseline 7 ngày gần nhất hiển thị 0 VNĐ
      if (sortedKeys.length === 0) {
        const now = new Date();
        const labels = [];
        const data = [];
        const counts = [];
        for (let i = 6; i >= 0; i--) {
          const past = new Date(now);
          past.setDate(now.getDate() - i);
          const day = String(past.getDate()).padStart(2, "0");
          const m = String(past.getMonth() + 1).padStart(2, "0");
          labels.push(`${day}/${m}`);
          data.push(0);
          counts.push(0);
        }
        return { labels, data, counts, totalRevenue: 0, totalOrders: 0, avgPerOrder: 0 };
      }

      const labels = sortedKeys.map(k => dayMap[k].label);
      const data = sortedKeys.map(k => dayMap[k].total);
      const counts = sortedKeys.map(k => dayMap[k].orders);
      const totalRevenue = data.reduce((a, b) => a + b, 0);
      const totalOrders = counts.reduce((a, b) => a + b, 0);
      const avgPerOrder = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

      return { labels, data, counts, totalRevenue, totalOrders, avgPerOrder };
    }

    if (period === "month") {
      // 2. THEO THÁNG: Thống kê 12 tháng của năm hiện tại
      const currentYear = new Date().getFullYear();
      const monthData = Array(12).fill(0);
      const monthCounts = Array(12).fill(0);

      validInvoices.forEach(inv => {
        const d = parseInvoiceDate(inv.orderDate);
        const m = d.getMonth(); // 0..11
        monthData[m] += Number(inv.total) || 0;
        monthCounts[m] += 1;
      });

      const labels = [
        "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
        "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"
      ];

      const totalRevenue = monthData.reduce((a, b) => a + b, 0);
      const totalOrders = monthCounts.reduce((a, b) => a + b, 0);
      const avgPerOrder = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

      return { labels, data: monthData, counts: monthCounts, totalRevenue, totalOrders, avgPerOrder };
    }

    if (period === "year") {
      // 3. THEO NĂM: Gom nhóm theo từng năm
      const yearMap = {};
      validInvoices.forEach(inv => {
        const d = parseInvoiceDate(inv.orderDate);
        const y = d.getFullYear();
        if (!yearMap[y]) {
          yearMap[y] = { total: 0, orders: 0 };
        }
        yearMap[y].total += Number(inv.total) || 0;
        yearMap[y].orders += 1;
      });

      let sortedYears = Object.keys(yearMap).sort();
      if (sortedYears.length === 0) {
        sortedYears = [String(new Date().getFullYear())];
        yearMap[sortedYears[0]] = { total: 0, orders: 0 };
      }

      const labels = sortedYears.map(y => `Năm ${y}`);
      const data = sortedYears.map(y => yearMap[y].total);
      const counts = sortedYears.map(y => yearMap[y].orders);
      const totalRevenue = data.reduce((a, b) => a + b, 0);
      const totalOrders = counts.reduce((a, b) => a + b, 0);
      const avgPerOrder = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

      return { labels, data, counts, totalRevenue, totalOrders, avgPerOrder };
    }
  }

  function setupChartPeriodButtons() {
    const container = document.getElementById("dashboard-chart-period-btns");
    if (!container || container.getAttribute("data-initialized") === "true") return;
    container.setAttribute("data-initialized", "true");

    container.querySelectorAll("button").forEach(btn => {
      btn.addEventListener("click", function () {
        const period = this.getAttribute("data-period");
        if (!period || period === currentChartPeriod) return;

        container.querySelectorAll("button").forEach(b => b.classList.remove("active"));
        this.classList.add("active");

        currentChartPeriod = period;
        initDashboardRevenueChart();
      });
    });
  }

  function initDashboardRevenueChart() {
    const canvas = document.getElementById("chart-dashboard-revenue");
    if (!canvas || typeof Chart === "undefined") return;

    if (dashboardRevenueChart) {
      dashboardRevenueChart.destroy();
      dashboardRevenueChart = null;
    }

    const invoices = AdminDB.getInvoices();
    const agg = aggregateRevenueData(invoices, currentChartPeriod);

    // Cập nhật 3 thông số tóm tắt thực tế phía trên biểu đồ
    const elRevenue = document.getElementById("dashboard-chart-period-revenue");
    const elOrders = document.getElementById("dashboard-chart-period-orders");
    const elAvg = document.getElementById("dashboard-chart-period-avg");

    if (elRevenue) elRevenue.textContent = AdminDB.formatVND(agg.totalRevenue);
    if (elOrders) elOrders.textContent = agg.totalOrders + " đơn";
    if (elAvg) elAvg.textContent = AdminDB.formatVND(agg.avgPerOrder);

    const ctx = canvas.getContext("2d");

    // Tạo gradient màu vàng ánh kim đồng bộ thương hiệu NghiepWatch
    const gradient = ctx.createLinearGradient(0, 0, 0, 260);
    gradient.addColorStop(0, "rgba(198, 161, 91, 0.4)");
    gradient.addColorStop(1, "rgba(198, 161, 91, 0.02)");

    const isBar = currentChartPeriod === "year" || currentChartPeriod === "month";

    dashboardRevenueChart = new Chart(ctx, {
      type: isBar ? "bar" : "line",
      data: {
        labels: agg.labels,
        datasets: [{
          label: "Doanh thu thực tế (VNĐ)",
          data: agg.data,
          borderColor: "#c6a15b",
          backgroundColor: isBar ? "rgba(198, 161, 91, 0.7)" : gradient,
          borderRadius: isBar ? 6 : 0,
          borderWidth: 2,
          pointBackgroundColor: "#c6a15b",
          pointBorderColor: "#fff",
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: !isBar,
          tension: 0.3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: "#1f2128",
            titleColor: "#c6a15b",
            bodyColor: "#fff",
            borderColor: "rgba(198, 161, 91, 0.4)",
            borderWidth: 1,
            padding: 10,
            callbacks: {
              label: function (context) {
                const val = context.parsed.y || 0;
                const idx = context.dataIndex;
                const orderCount = (agg.counts && agg.counts[idx]) ? agg.counts[idx] : 0;
                return ` Doanh thu: ${AdminDB.formatVND(val)} (${orderCount} đơn)`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { color: "rgba(255, 255, 255, 0.04)" },
            ticks: { color: "#9ca3af", font: { size: 11 } }
          },
          y: {
            beginAtZero: true,
            grid: { color: "rgba(255, 255, 255, 0.04)" },
            ticks: {
              color: "#9ca3af",
              font: { size: 11 },
              callback: function (val) {
                if (val >= 1000000000) return (val / 1000000000).toFixed(1) + " tỷ";
                if (val >= 1000000) return (val / 1000000).toFixed(1) + " tr";
                if (val >= 1000) return (val / 1000).toFixed(0) + " k";
                return val;
              }
            }
          }
        }
      }
    });
  }

  window.AdminDashboard = {
    render: renderDashboard,
    initChart: initDashboardRevenueChart,
    setPeriod: function (period) {
      if (["day", "month", "year"].includes(period)) {
        currentChartPeriod = period;
        initDashboardRevenueChart();
      }
    }
  };
})();
