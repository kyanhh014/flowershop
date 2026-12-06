"use strict";

const DEMO_PASSWORD = "hoaxinh123";
const SESSION_KEY = "hoaxinh-demo-phone";
const REMEMBERED_PHONE_KEY = "hoaxinh-demo-remembered-phone";
const REGISTERED_CUSTOMERS_KEY = "hoaxinh-demo-customers";
const ACCOUNT_OVERRIDES_KEY = "hoaxinh-demo-account-overrides";
const PASSWORD_OVERRIDES_KEY = "hoaxinh-demo-password-overrides";
const CUSTOMER_ADDRESSES_KEY_PREFIX = "hoaxinh-demo-addresses:";
const CUSTOMER_ORDERS_KEY = "hoaxinh-demo-orders";
const CUSTOMER_REVIEWS_KEY = "hoaxinh-demo-reviews";
const CUSTOMER_CONTACTS_KEY = "hoaxinh-demo-contacts";
const CART_KEY_PREFIX = "hoaxinh-demo-cart:";
const PROMOTIONS_STORAGE_KEY = "hoaxinh-demo-promotions";
const STOCK_OVERRIDES_KEY = "hoaxinh-demo-stock-overrides";
const DEMO_DATA_VERSION_KEY = "hoaxinh-demo-data-version";
const CURRENT_DEMO_DATA_VERSION = "2026-complete-demo-v4";
const CLEARED_DEMO_DATA_STATE = `${CURRENT_DEMO_DATA_VERSION}:cleared`;

function isProductDiscontinued(product) {
  return !product || product.status === "discontinued";
}
const roleHome = (role) => role.dashboard || role.features[0].file;
const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

function normalizeSavedRecipient(entry, defaults = {}) {
  if (typeof entry === "string") {
    return {
      name: defaults.name || "",
      phone: defaults.phone || "",
      address: entry,
    };
  }
  const normalized = {
    name: String(entry?.name || defaults.name || ""),
    phone: String(entry?.phone || defaults.phone || ""),
    address: String(entry?.address || ""),
  };
  if (Number.isFinite(entry?.lat) && Number.isFinite(entry?.lon)) {
    normalized.lat = Number(entry.lat);
    normalized.lon = Number(entry.lon);
  }
  return normalized;
}

const STORE_LOCATION = {
  name: "Cửa hàng Hoa Xinh — Khu II ĐH Cần Thơ, Đường 3/2, P. Xuân Khánh, Q. Ninh Kiều, TP. Cần Thơ",
  shortAddress: "Đường 3/2, P. Xuân Khánh, Q. Ninh Kiều, TP. Cần Thơ",
  lat: 10.0299,
  lon: 105.7706
};

const SHIPPING_FEE_CONFIG = {
  maxRadiusKm: 15,
  freeShipThreshold: 500000,
  tiers: [
    { maxKm: 3, fee: 15000, label: "Mức 1 (≤ 3 km)" },
    { maxKm: 7, fee: 25000, label: "Mức 2 (> 3 – 7 km)" },
    { maxKm: 15, fee: 40000, label: "Mức 3 (> 7 – 15 km)" }
  ]
};

const LOCAL_ADDRESS_GAZETTEER = [
  { keywords: ["xuan khanh", "3/2", "3 thang 2", "dai hoc can tho"], lat: 10.0312, lon: 105.7725 },
  { keywords: ["mau than", "an nghiep", "an phu"], lat: 10.0365, lon: 105.7762 },
  { keywords: ["hung loi", "30/4", "30 thang 4", "nguyen van linh"], lat: 10.0195, lon: 105.7662 },
  { keywords: ["an khanh", "nguyen van cu noi dai"], lat: 10.0295, lon: 105.7525 },
  { keywords: ["an hoa", "cach mang thang 8", "cmtt", "nguyen van cu"], lat: 10.0472, lon: 105.7685 },
  { keywords: ["tan an", "hoa binh", "bui huu nghia", "ben ninh kieu", "hai ba trung"], lat: 10.0342, lon: 105.7875 },
  { keywords: ["cai khe", "tran phu", "con khuong", "le loi"], lat: 10.0488, lon: 105.7868 },
  { keywords: ["an binh", "cho noi cai rang"], lat: 10.0055, lon: 105.7495 },
  { keywords: ["ninh kieu"], lat: 10.0335, lon: 105.7785 },
  { keywords: ["binh thuy", "le hong phong", "bui huu nghia binh thuy"], lat: 10.0685, lon: 105.7485 },
  { keywords: ["long hoa", "long tuyen"], lat: 10.0525, lon: 105.7215 },
  { keywords: ["tra noc"], lat: 10.0985, lon: 105.7125 },
  { keywords: ["cai rang", "le binh", "hung phu", "hung thanh", "nam can tho"], lat: 9.9985, lon: 105.7765 },
  { keywords: ["thuong thanh", "phu thu"], lat: 9.9825, lon: 105.8055 },
  { keywords: ["phong dien", "my khanh"], lat: 9.9965, lon: 105.6885 },
  { keywords: ["o mon", "chau van liem"], lat: 10.1185, lon: 105.6265 },
  { keywords: ["thoi lai"], lat: 10.0655, lon: 105.5585 },
  { keywords: ["thot not"], lat: 10.2715, lon: 105.5355 },
  { keywords: ["co do", "vinh thanh"], lat: 10.1655, lon: 105.4285 },
  { keywords: ["binh minh", "vinh long"], lat: 10.1555, lon: 105.8955 },
  { keywords: ["hau giang", "vi thanh", "nga bay"], lat: 9.7845, lon: 105.4705 },
  { keywords: ["ho chi minh", "tphcm", "tp.hcm", "sai gon", "quan 1", "nguyen hue"], lat: 10.7769, lon: 106.7009 },
  { keywords: ["ha noi", "hoan kiem", "cau giay"], lat: 21.0285, lon: 105.8542 },
  { keywords: ["da nang"], lat: 16.0544, lon: 108.2022 }
];

function stripVietnameseTones(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function haversineDistanceKm(origin, dest) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(dest.lat - origin.lat);
  const dLon = toRad(dest.lon - origin.lon);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(origin.lat)) * Math.cos(toRad(dest.lat)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function lookupLocalGazetteerCoords(address) {
  const plain = stripVietnameseTones(address);
  for (const item of LOCAL_ADDRESS_GAZETTEER) {
    if (item.keywords.some((kw) => plain.includes(kw))) {
      return { lat: item.lat, lon: item.lon, source: "Bản đồ khu vực" };
    }
  }
  return null;
}

async function resolveAddressCoordinates(address, knownCoords = null, signal = null) {
  if (Number.isFinite(knownCoords?.lat) && Number.isFinite(knownCoords?.lon)) {
    return { lat: Number(knownCoords.lat), lon: Number(knownCoords.lon), source: "Photon GPS" };
  }
  const cleaned = String(address || "").trim();
  const plain = stripVietnameseTones(cleaned);
  const mentionsProvince = /(can tho|ho chi minh|tphcm|sai gon|ha noi|da nang|vinh long|hau giang|soc trang|an giang|dong thap|kien giang|ca mau)/.test(plain);
  const strippedHouseNo = cleaned.replace(/^(số\s*)?\d+[A-Za-z0-9/-]*\s+(hẻm\s*\d+[A-Za-z0-9/-]*\s+)?/i, "").trim();
  const candidateQueries = [
    mentionsProvince ? cleaned : `${cleaned}, Cần Thơ`,
    strippedHouseNo && strippedHouseNo !== cleaned
      ? (mentionsProvince ? strippedHouseNo : `${strippedHouseNo}, Cần Thơ`)
      : ""
  ].filter(Boolean);

  for (const q of candidateQueries) {
    try {
      const url = new URL("https://photon.komoot.io/api/");
      url.searchParams.set("q", q);
      url.searchParams.set("lat", String(STORE_LOCATION.lat));
      url.searchParams.set("lon", String(STORE_LOCATION.lon));
      url.searchParams.set("limit", "3");
      url.searchParams.set("lang", "vi");
      const response = await fetch(url, { signal });
      if (response.ok) {
        const data = await response.json();
        const vnFeature = (data.features || []).find((f) => {
          const coords = f?.geometry?.coordinates;
          if (!Array.isArray(coords) || coords.length < 2) return false;
          const [lon, lat] = coords;
          return lat >= 8 && lat <= 24 && lon >= 102 && lon <= 110;
        });
        if (vnFeature) {
          const [lon, lat] = vnFeature.geometry.coordinates;
          return { lat: Number(lat), lon: Number(lon), source: "Photon Geocoding" };
        }
      }
    } catch (err) {
      if (err?.name === "AbortError") throw err;
    }
  }

  const localMatch = lookupLocalGazetteerCoords(cleaned);
  if (localMatch) return localMatch;
  // Mặc định nội ô Ninh Kiều (~2.5 km) nếu người dùng gõ địa chỉ hẻm tự do tại Cần Thơ chưa có trên OSM
  return { lat: 10.0362, lon: 105.7815, source: "Ước tính nội ô Cần Thơ" };
}

async function calculateRoadDistanceToAddress(address, knownCoords = null, signal = null) {
  const dest = await resolveAddressCoordinates(address, knownCoords, signal);
  try {
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${STORE_LOCATION.lon},${STORE_LOCATION.lat};${dest.lon},${dest.lat}?overview=false`;
    const response = await fetch(osrmUrl, { signal });
    if (response.ok) {
      const data = await response.json();
      const route = data?.routes?.[0];
      if (route && Number.isFinite(route.distance)) {
        const km = Math.max(0.2, Math.round((route.distance / 1000) * 10) / 10);
        const durationMin = Math.max(3, Math.ceil((route.duration || 0) / 60));
        return { distanceKm: km, durationMinutes: durationMin, coords: dest, routeSource: "OSRM Map Routing" };
      }
    }
  } catch (err) {
    if (err?.name === "AbortError") throw err;
  }
  const estimatedRoadKm = Math.max(0.3, Math.round(haversineDistanceKm(STORE_LOCATION, dest) * 1.28 * 10) / 10);
  const estimatedMin = Math.max(4, Math.ceil(estimatedRoadKm * 2.5));
  return { distanceKm: estimatedRoadKm, durationMinutes: estimatedMin, coords: dest, routeSource: dest.source || "Bản đồ đường bộ" };
}

function evaluateShippingByDistance(distanceKm, orderSubtotal) {
  const km = Math.max(0.2, Math.round(Number(distanceKm || 0) * 10) / 10);
  if (km > SHIPPING_FEE_CONFIG.maxRadiusKm) {
    return {
      allowed: false,
      outOfRange: true,
      isFreeShip: false,
      distanceKm: km,
      baseFee: 0,
      fee: 0,
      tierLabel: `Vượt bán kính ${SHIPPING_FEE_CONFIG.maxRadiusKm} km`
    };
  }
  const matchedTier = SHIPPING_FEE_CONFIG.tiers.find((t) => km <= t.maxKm) || SHIPPING_FEE_CONFIG.tiers[SHIPPING_FEE_CONFIG.tiers.length - 1];
  const isFreeShip = orderSubtotal >= SHIPPING_FEE_CONFIG.freeShipThreshold;
  return {
    allowed: true,
    outOfRange: false,
    isFreeShip,
    distanceKm: km,
    baseFee: matchedTier.fee,
    fee: isFreeShip ? 0 : matchedTier.fee,
    tierLabel: matchedTier.label
  };
}

const roles = {
  owner: {
    label: "Chủ cửa hàng",
    welcome: "Chào mừng bạn đến với không gian chủ cửa hàng Hoa Xinh.",
    dashboard: "pages/dashboard.html",
    features: [
      { id: "product-catalog", file: "pages/owner/owner-product-catalog.html", title: "Quản lý danh mục sản phẩm", description: "Tạo và cập nhật danh mục hoa, mẫu bó hoa và thông tin sản phẩm.", tasks: ["Danh sách danh mục", "Thông tin sản phẩm", "Trạng thái hiển thị"] },
      { id: "daily-flowers", file: "pages/owner/owner-daily-flowers.html", title: "Thêm hoa bán trong ngày", description: "Chọn hoa từ kho, cập nhật giá bán trong ngày và ghi chú khuyến mãi.", tasks: ["Tìm hoa trong kho", "Giá bán và số lượng", "Danh sách hoa đang bán"] },
      { id: "users", file: "pages/owner/owner-users.html", title: "Quản lý người dùng", description: "Tra cứu tài khoản khách hàng và nhân viên theo vai trò.", tasks: ["Thông tin tài khoản", "Vai trò người dùng", "Trạng thái tài khoản"] },
      { id: "stats", file: "pages/owner/owner-stats.html", title: "Báo cáo thống kê cửa hàng", description: "Theo dõi tổng quan doanh thu, đơn hàng và sản phẩm bán chạy.", tasks: ["Doanh thu", "Tình hình đơn hàng", "Sản phẩm nổi bật"] },
      { id: "promotions", file: "pages/owner/owner-promotions.html", title: "Quản lý chương trình khuyến mãi", description: "Tạo và theo dõi các chương trình ưu đãi của cửa hàng.", tasks: ["Tên và mã ưu đãi", "Thời gian áp dụng", "Trạng thái chương trình"] }
    ]
  },
  customer: {
    label: "Khách hàng",
    welcome: "Rất vui được gặp bạn tại Hoa Xinh.",
    features: [
      { id: "products", file: "pages/customer/customer-products.html", title: "Sản phẩm", description: "Tìm và xem các loại hoa đang được cửa hàng giới thiệu.", tasks: ["Tìm kiếm hoa", "Xem thông tin và giá", "Chọn sản phẩm"] },
      { id: "cart", file: "pages/customer/customer-cart.html", title: "Quản lý giỏ hàng", description: "Xem lại các sản phẩm đã chọn trước khi đặt hàng.", tasks: ["Danh sách sản phẩm", "Số lượng và tạm tính", "Cập nhật giỏ hàng"] },
      { id: "orders", file: "pages/customer/customer-orders.html", title: "Theo dõi đơn hàng", description: "Tra cứu trạng thái và thông tin các đơn hàng của bạn.", tasks: ["Mã đơn hàng", "Tình trạng xử lý", "Thông tin giao hàng"] },
      { id: "place-order", file: "pages/customer/customer-place-order.html", title: "Đặt hàng sản phẩm", description: "Nhập thông tin người nhận, địa chỉ và thời gian giao hoa.", tasks: ["Thông tin người nhận", "Thông tin giao hàng", "Phương thức thanh toán"] },
      { id: "reviews", file: "pages/customer/customer-reviews.html", title: "Đánh giá sản phẩm", description: "Gửi nhận xét về những sản phẩm bạn đã mua.", tasks: ["Chọn sản phẩm", "Nội dung đánh giá", "Lịch sử nhận xét"] },
      { id: "contact", file: "pages/customer/customer-contact.html", title: "Liên hệ cửa hàng", description: "Gửi câu hỏi hoặc yêu cầu hỗ trợ tới Hoa Xinh.", tasks: ["Chủ đề liên hệ", "Nội dung yêu cầu", "Thông tin phản hồi"] },
      { id: "register", file: "pages/customer/customer-register.html", title: "Đăng ký tài khoản", description: "Tạo tài khoản khách hàng để sử dụng các chức năng mua hoa.", tasks: ["Họ tên", "Số điện thoại", "Thông tin tài khoản"] }
    ]
  },
  sales: {
    label: "Nhân viên bán",
    welcome: "Chào mừng bạn trở lại với Hoa Xinh.",
    dashboard: "pages/dashboard.html",
    features: [
      { id: "new-orders", file: "pages/sales/sales-new-orders.html", title: "Xem đơn hàng mới", description: "Danh sách các đơn mới chờ nhân viên bán tiếp nhận.", tasks: ["Mã đơn hàng", "Thông tin khách đặt", "Sản phẩm và số lượng"] },
      { id: "confirm-orders", file: "pages/sales/sales-confirm-orders.html", title: "Xác nhận đơn hàng", description: "Kiểm tra thông tin và xác nhận đơn với khách hàng.", tasks: ["Thông tin người nhận", "Kiểm tra sản phẩm", "Kết quả xác nhận"] },
      { id: "order-status", file: "pages/sales/sales-order-status.html", title: "Cập nhật trạng thái đơn", description: "Cập nhật tiến độ xử lý để khách hàng theo dõi.", tasks: ["Trạng thái hiện tại", "Cập nhật tiến độ", "Ghi chú xử lý"] },
      { id: "invoices", file: "pages/sales/sales-invoices.html", title: "Lập hóa đơn", description: "Tạo và kiểm tra hóa đơn bán hàng cho khách.", tasks: ["Thông tin hóa đơn", "Chi tiết đơn hàng", "Trạng thái thanh toán"] },
      { id: "delivery", file: "pages/sales/sales-delivery.html", title: "Quản lý giao hàng", description: "Theo dõi đơn vị vận chuyển và lịch giao hoa.", tasks: ["Đơn chờ giao", "Đơn vị vận chuyển", "Trạng thái giao hàng"] }
    ]
  },
  support: {
    label: "Nhân viên CSKH",
    welcome: "Chào mừng bạn đến với bộ phận chăm sóc khách hàng.",
    dashboard: "pages/dashboard.html",
    features: [
      { id: "reply-contact", file: "pages/support/support-reply-contact.html", title: "Phản hồi liên hệ", description: "Xem và trả lời các câu hỏi, yêu cầu từ khách hàng.", tasks: ["Danh sách liên hệ", "Nội dung câu hỏi", "Nội dung phản hồi"] },
      { id: "reply-reviews", file: "pages/support/support-reply-reviews.html", title: "Phản hồi đánh giá", description: "Theo dõi đánh giá của khách và gửi lời cảm ơn.", tasks: ["Danh sách đánh giá", "Mức độ hài lòng", "Phản hồi nhận xét"] },
      { id: "find-orders", file: "pages/support/support-find-orders.html", title: "Tra cứu đơn hàng", description: "Tìm nhanh đơn theo mã hoặc số điện thoại người mua.", tasks: ["Mã hoặc số điện thoại", "Thông tin đơn hàng", "Lịch sử xử lý"] },
      { id: "find-users", file: "pages/support/support-find-users.html", title: "Tra cứu người dùng", description: "Xem thông tin cơ bản của tài khoản khách hàng.", tasks: ["Số điện thoại", "Thông tin tài khoản", "Lịch sử mua hoa"] }
    ]
  },
  warehouse: {
    label: "Nhân viên kho",
    welcome: "Chào mừng bạn đến với khu vực quản lý kho.",
    dashboard: "pages/dashboard.html",
    features: [
      { id: "stock-in", file: "pages/warehouse/warehouse-stock-in.html", title: "Ghi nhận nhập kho", description: "Tạo phiếu nhập hoa tươi và vật tư vào hệ thống.", tasks: ["Thông tin nguồn nhập", "Loại hoa và số lượng", "Xác nhận nhập kho"] },
      { id: "stock-loss", file: "pages/warehouse/warehouse-stock-loss.html", title: "Ghi nhận hao hụt", description: "Ghi nhận hoa dập, héo hoặc tồn kho không đạt chuẩn.", tasks: ["Loại hoa hao hụt", "Số lượng và lý do", "Xác nhận ghi giảm"] },
      { id: "stock-report", file: "pages/warehouse/warehouse-stock-report.html", title: "Báo cáo tồn kho", description: "Theo dõi số lượng tồn của từng loại hoa theo thời gian thực.", tasks: ["Số lượng tồn hiện tại", "Cảnh báo hoa sắp hết", "Lịch sử biến động"] },
      { id: "stock-in-report", file: "pages/warehouse/warehouse-stock-in-report.html", title: "Báo cáo nhập kho", description: "Tổng hợp các đợt nhập hoa theo ngày hoặc theo đợt.", tasks: ["Tổng số lượng nhập", "Tổng chi phí nhập", "Danh sách phiếu nhập"] },
      { id: "loss-report", file: "pages/warehouse/warehouse-loss-report.html", title: "Báo cáo hao hụt", description: "Thống kê tỉ lệ hoa hỏng và lý do hao hụt trong kỳ.", tasks: ["Tỉ lệ hao hụt", "Lý do phổ biến", "Chi tiết các đợt hao hụt"] }
    ]
  },
  delivery: {
    label: "Nhân viên giao hàng",
    welcome: "Chào mừng bạn đến với bộ phận giao hoa Hoa Xinh.",
    dashboard: "pages/dashboard.html",
    features: [
      { id: "assigned-orders", file: "pages/delivery/delivery-assigned-orders.html", title: "Đơn hàng chờ nhận giao", description: "Tiếp nhận các đơn giao tận nơi đã được xác nhận và bắt đầu đi giao.", tasks: ["Đơn chờ giao", "Địa chỉ & khung giờ nhận", "Nhận đơn bắt đầu giao"] },
      { id: "active-delivery", file: "pages/delivery/delivery-active-orders.html", title: "Cập nhật giao hàng & Thanh toán", description: "Xử lý các đơn đang giao, đối chiếu thu tiền mặt COD hoặc đơn MoMo và hoàn tất giao hàng.", tasks: ["Đơn đang giao", "Thu tiền mặt COD / Xác thực MoMo", "Hoàn tất giao hoặc báo sự cố"] },
      { id: "delivery-history", file: "pages/delivery/delivery-history.html", title: "Lịch sử giao & Đối soát COD", description: "Theo dõi các đơn đã giao thành công và tổng hợp tiền mặt COD thu hộ.", tasks: ["Thống kê giao hàng", "Tổng tiền COD đã thu", "Lịch sử đơn đã xử lý"] }
    ]
  }
};

let accounts = [];
let flowers = [];
let promotions = [];

function customerCartKey(phone) {
  return `${CART_KEY_PREFIX}${phone}`;
}

function getCustomerCart(phone) {
  if (!phone) return [];
  const raw = localStorage.getItem(customerCartKey(phone));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveCustomerCart(phone, cart) {
  if (!phone) return;
  localStorage.setItem(customerCartKey(phone), JSON.stringify(cart));
}

function updateCartCount(phone) {
  const badge = document.querySelector("#cart-count");
  if (!badge) return;
  const cart = getCustomerCart(phone);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  badge.textContent = String(count);
  badge.hidden = count === 0;
}

function storedArray(key, description) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch (e) {
    return [];
  }
}

const REVIEW_MIN_IMAGES = 2;
const REVIEW_CREATE_WINDOW_MS = 24 * 60 * 60 * 1000;
const REVIEW_EDIT_WINDOW_MS = 15 * 24 * 60 * 60 * 1000;

function isOrderCompleted(order) {
  return ["Hoàn thành", "Đã giao"].includes(order?.status);
}

function getOrderCompletedTimestamp(order) {
  const raw = order?.deliveredAt || order?.completedAt || order?.updatedAt || order?.createdAt || "";
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : Date.now();
}

function getOrderReviews(phone, orderId) {
  return storedArray(CUSTOMER_REVIEWS_KEY, "Saved demo reviews")
    .filter((review) => review.customerPhone === phone && review.orderId === orderId);
}

function hasOrderReviewSubmission(phone, orderId) {
  return getOrderReviews(phone, orderId).length > 0;
}

function evaluateOrderReviewEligibility(phone, order, nowMs = Date.now()) {
  if (!phone || !isOrderCompleted(order)) {
    return { state: "not_completed", canCreate: false, canEdit: false, label: "" };
  }
  const existingReviews = getOrderReviews(phone, order.id);
  if (existingReviews.length === 0) {
    const completedMs = getOrderCompletedTimestamp(order);
    const elapsedMs = Math.max(0, nowMs - completedMs);
    if (elapsedMs <= REVIEW_CREATE_WINDOW_MS) {
      return {
        state: "can_create",
        canCreate: true,
        canEdit: false,
        label: "Đánh giá"
      };
    }
    return {
      state: "expired_create",
      canCreate: false,
      canEdit: false,
      label: "Quá hạn đánh giá"
    };
  }

  const firstReviewMs = Date.parse(existingReviews[0]?.createdAt || "") || getOrderCompletedTimestamp(order);
  const elapsedEditMs = Math.max(0, nowMs - firstReviewMs);
  if (elapsedEditMs <= REVIEW_EDIT_WINDOW_MS) {
    return {
      state: "can_edit",
      canCreate: false,
      canEdit: true,
      label: "Sửa đánh giá"
    };
  }
  return {
    state: "expired_edit",
    canCreate: false,
    canEdit: false,
    label: "Đã đánh giá"
  };
}

function canReviewOrder(phone, order) {
  return evaluateOrderReviewEligibility(phone, order).canCreate;
}

function canEditOrderReviews(phone, order) {
  return evaluateOrderReviewEligibility(phone, order).canEdit;
}

function readFilesAsDataUrls(fileList) {
  return Promise.all([...fileList].map((file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Không đọc được ảnh."));
    reader.readAsDataURL(file);
  })));
}

function createStarPicker(name, selectedRating = 0) {
  const picker = makeElement("div", "review-star-picker");
  picker.setAttribute("role", "radiogroup");
  for (let rating = 1; rating <= 5; rating += 1) {
    const button = makeElement("button", `review-star-button${rating <= selectedRating ? " is-active" : ""}`, "★");
    button.type = "button";
    button.setAttribute("role", "radio");
    button.setAttribute("aria-label", `${rating} sao`);
    button.setAttribute("aria-checked", String(rating === selectedRating));
    button.addEventListener("mouseenter", () => {
      picker.querySelectorAll(".review-star-button").forEach((item, index) => {
        item.classList.toggle("is-hovered", index < rating);
      });
    });
    button.addEventListener("click", () => {
      picker.querySelectorAll(".review-star-button").forEach((item, index) => {
        const active = index < rating;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-checked", String(index + 1 === rating));
      });
      hidden.value = String(rating);
    });
    picker.append(button);
  }
  const hidden = document.createElement("input");
  hidden.type = "hidden";
  hidden.name = name;
  hidden.value = String(selectedRating || 0);
  picker.append(hidden);
  picker.addEventListener("mouseleave", () => {
    picker.querySelectorAll(".review-star-button").forEach((item) => item.classList.remove("is-hovered"));
  });
  return picker;
}

function resolveOrderPaymentStatus(order) {
  if (order.paymentStatus) return order.paymentStatus;
  if (["Hoàn thành", "Đã giao"].includes(order.status)) return "Đã thanh toán";
  if (String(order.payment || "").toLowerCase().includes("momo") || order.paymentMethod === "MOMO") {
    return order.status === "Đã hủy" ? "Chờ hoàn tiền MoMo" : "Đã thanh toán";
  }
  return "Chưa thanh toán";
}

function createDemoReviewSvg(bgHex, accentHex, symbol, caption) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" rx="18" fill="${bgHex}"/><circle cx="120" cy="102" r="56" fill="${accentHex}" opacity="0.22"/><text x="120" y="118" text-anchor="middle" font-size="56" fill="${accentHex}">${symbol}</text><text x="120" y="196" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="600" fill="#5e2435">${caption}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function wipeAllStoredDemoKeys() {
  [
    CUSTOMER_ORDERS_KEY,
    CUSTOMER_REVIEWS_KEY,
    CUSTOMER_CONTACTS_KEY,
    STOCK_OVERRIDES_KEY,
    PROMOTIONS_STORAGE_KEY,
    ACCOUNT_OVERRIDES_KEY,
    PASSWORD_OVERRIDES_KEY,
    REGISTERED_CUSTOMERS_KEY
  ].forEach((key) => localStorage.removeItem(key));
  Object.keys(localStorage).forEach((key) => {
    if (key.startsWith(CART_KEY_PREFIX) || key.startsWith(CUSTOMER_ADDRESSES_KEY_PREFIX)) {
      localStorage.removeItem(key);
    }
  });
}

function clearAllDemoData() {
  wipeAllStoredDemoKeys();
  localStorage.setItem(DEMO_DATA_VERSION_KEY, CLEARED_DEMO_DATA_STATE);
}

function resetToInitialDemoData() {
  wipeAllStoredDemoKeys();

  const now = Date.now();
  const hourMs = 60 * 60 * 1000;
  const dayMs = 24 * hourMs;
  const primaryPhone = "0901234562";
  const primaryName = "Lê Ngọc Minh Anh";
  const secondaryPhone = "0901234567";
  const secondaryName = "Trần Hoàng Nam";
  const shipperPhone = "0901234566";
  const shipperName = "Nguyễn Minh Khôi";

  // 1. Giỏ hàng mẫu của khách 0901234562: có đủ mặt hàng hợp lệ, vượt tồn kho hiện tại (Tulip hồng: 9 > tồn 5) và ngừng kinh doanh
  localStorage.setItem(STOCK_OVERRIDES_KEY, JSON.stringify({ "tulip-pink": 5 }));
  saveCustomerCart(primaryPhone, [
    { id: "rose-red", name: "Hoa hồng đỏ", price: 18000, unit: "cành", quantity: 6 },
    { id: "tulip-pink", name: "Tulip hồng", price: 58000, unit: "cành", quantity: 9 },
    { id: "peony-pastel", name: "Mẫu đơn kem hồng", price: 85000, unit: "cành", quantity: 2 },
    { id: "wrapping-paper", name: "Giấy gói hoa hồng phấn", price: 18000, unit: "tờ", quantity: 2 }
  ]);

  // 2. Giỏ hàng mẫu của khách 0901234567: hợp lệ sẵn sàng để kiểm thử nhanh Đặt hàng, Khuyến mãi & Thanh toán
  saveCustomerCart(secondaryPhone, [
    { id: "tulip-yellow", name: "Tulip vàng", price: 55000, unit: "cành", quantity: 4 },
    { id: "ribbon-satin", name: "Ruy băng satin", price: 22000, unit: "cuộn", quantity: 3 }
  ]);

  // 3. Sổ địa chỉ mẫu đủ 4 khoảng cách (≤3km, 3-7km, 7-15km, >15km)
  localStorage.setItem(
    `${CUSTOMER_ADDRESSES_KEY_PREFIX}${primaryPhone}`,
    JSON.stringify([
      {
        name: primaryName,
        phone: primaryPhone,
        address: "12 Đại lộ Hòa Bình, P. Tân An, Q. Ninh Kiều, TP. Cần Thơ",
        lat: 10.0342,
        lon: 105.7875
      },
      {
        name: primaryName,
        phone: primaryPhone,
        address: "18 Lê Hồng Phong, P. Trà An, Q. Bình Thủy, TP. Cần Thơ",
        lat: 10.0685,
        lon: 105.7485
      },
      {
        name: "Lê Minh Khang (Người thân)",
        phone: "0918223344",
        address: "88 Lê Bình, P. Lê Bình, Q. Cái Răng, TP. Cần Thơ",
        lat: 9.9825,
        lon: 105.8055
      },
      {
        name: "Cô Tư Ô Môn",
        phone: "0939556677",
        address: "Chợ Ô Môn, P. Châu Văn Liêm, Q. Ô Môn, TP. Cần Thơ",
        lat: 10.1185,
        lon: 105.6265
      }
    ])
  );
  localStorage.setItem(
    `${CUSTOMER_ADDRESSES_KEY_PREFIX}${secondaryPhone}`,
    JSON.stringify([
      {
        name: secondaryName,
        phone: secondaryPhone,
        address: "25 Đường 30/4, P. Hưng Lợi, Q. Ninh Kiều, TP. Cần Thơ",
        lat: 10.0195,
        lon: 105.7662
      },
      {
        name: secondaryName,
        phone: secondaryPhone,
        address: "45 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ",
        lat: 10.0472,
        lon: 105.7685
      }
    ])
  );

  // 4. Danh sách đơn hàng mẫu bao phủ đầy đủ luồng Bán hàng -> Vận chuyển -> Khách hàng đánh giá (24h / 15 ngày)
  const demoOrders = [
    {
      id: "HX-2601",
      customerPhone: primaryPhone,
      customerName: primaryName,
      phone: primaryPhone,
      fulfillment: "delivery",
      deliveryType: "standard",
      address: "12 Đại lộ Hòa Bình, P. Tân An, Q. Ninh Kiều, TP. Cần Thơ",
      deliveryTime: "08:00 - 12:00",
      distanceKm: 2.3,
      shippingTierLabel: "Mức 1 (≤ 3 km)",
      paymentMethod: "COD",
      payment: "Tiền mặt khi nhận hàng (COD)",
      paymentStatus: "Chưa thanh toán",
      note: "Giao giờ hành chính tại quầy lễ tân.",
      items: [
        { id: "carnation-white", name: "Cẩm chướng trắng", price: 16000, unit: "cành", quantity: 6 },
        { id: "baby-breath", name: "Baby trắng", price: 28000, unit: "bó nhỏ", quantity: 2 }
      ],
      subtotal: 152000,
      promotionCode: "HOAXINH10",
      promotionName: "Ưu đãi khách hàng thân thiết 10%",
      discountAmount: 15200,
      shippingFee: 15000,
      total: 151800,
      status: "Chờ xác nhận",
      createdAt: new Date(now - 25 * 60 * 1000).toISOString()
    },
    {
      id: "HX-2602",
      customerPhone: primaryPhone,
      customerName: primaryName,
      phone: primaryPhone,
      fulfillment: "pickup",
      deliveryType: "pickup",
      address: `Nhận trực tiếp tại ${STORE_LOCATION.shortAddress}`,
      deliveryTime: "12:00 - 17:00",
      distanceKm: 0,
      shippingTierLabel: "Nhận tại cửa hàng",
      paymentMethod: "COD",
      payment: "Tiền mặt khi nhận hàng (COD)",
      paymentStatus: "Chưa thanh toán",
      note: "Khách ghé cửa hàng lấy hoa lúc 14h.",
      items: [
        { id: "rose-red", name: "Hoa hồng đỏ", price: 18000, unit: "cành", quantity: 6 }
      ],
      subtotal: 108000,
      discountAmount: 0,
      shippingFee: 0,
      total: 108000,
      status: "Đã xác nhận",
      createdAt: new Date(now - 75 * 60 * 1000).toISOString()
    },
    {
      id: "HX-2603",
      customerPhone: primaryPhone,
      customerName: primaryName,
      phone: primaryPhone,
      fulfillment: "delivery",
      deliveryType: "standard",
      address: "88 Lê Bình, P. Lê Bình, Q. Cái Răng, TP. Cần Thơ",
      deliveryTime: "17:00 - 21:00",
      distanceKm: 8.4,
      shippingTierLabel: "Mức 3 (> 7 – 15 km)",
      paymentMethod: "MOMO",
      payment: "Thanh toán trực tuyến MoMo",
      paymentStatus: "Đã thanh toán",
      paidAt: new Date(now - 2 * hourMs).toISOString(),
      note: "Gọi trước 15 phút khi gần tới.",
      items: [
        { id: "tulip-yellow", name: "Tulip vàng", price: 55000, unit: "cành", quantity: 4 }
      ],
      subtotal: 220000,
      promotionCode: "GIAM25K",
      promotionName: "Giảm ngay 25.000đ đơn từ 200k",
      discountAmount: 25000,
      shippingFee: 40000,
      total: 235000,
      status: "Đã xác nhận",
      shipperPhone,
      shipperName,
      createdAt: new Date(now - 2 * hourMs).toISOString()
    },
    {
      id: "HX-2604",
      customerPhone: primaryPhone,
      customerName: primaryName,
      phone: primaryPhone,
      fulfillment: "delivery",
      deliveryType: "standard",
      address: "45 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ",
      deliveryTime: "12:00 - 17:00",
      distanceKm: 3.8,
      shippingTierLabel: "Mức 2 (> 3 – 7 km)",
      paymentMethod: "COD",
      payment: "Tiền mặt khi nhận hàng (COD)",
      paymentStatus: "Chưa thanh toán",
      note: "Đơn đang trên đường giao — shipper xác nhận giao xong khách sẽ được đánh giá ngay.",
      items: [
        { id: "rose-pink", name: "Hoa hồng phấn", price: 22000, unit: "cành", quantity: 5 },
        { id: "eucalyptus", name: "Lá khuynh diệp", price: 25000, unit: "cành", quantity: 2 }
      ],
      subtotal: 160000,
      discountAmount: 0,
      shippingFee: 25000,
      total: 185000,
      status: "Đang giao",
      shipperPhone,
      shipperName,
      createdAt: new Date(now - 95 * 60 * 1000).toISOString(),
      shippingStartedAt: new Date(now - 35 * 60 * 1000).toISOString()
    },
    {
      id: "HX-2605",
      customerPhone: secondaryPhone,
      customerName: secondaryName,
      phone: secondaryPhone,
      fulfillment: "delivery",
      deliveryType: "standard",
      address: "25 Đường 30/4, P. Hưng Lợi, Q. Ninh Kiều, TP. Cần Thơ",
      deliveryTime: "12:00 - 17:00",
      distanceKm: 1.9,
      shippingTierLabel: "Mức 1 (≤ 3 km)",
      paymentMethod: "COD",
      payment: "Tiền mặt khi nhận hàng (COD)",
      paymentStatus: "Chưa thanh toán",
      note: "Nhà mặt tiền gần ngã tư.",
      items: [
        { id: "sunflower", name: "Hướng dương", price: 35000, unit: "cành", quantity: 4 }
      ],
      subtotal: 140000,
      discountAmount: 0,
      shippingFee: 15000,
      total: 155000,
      status: "Đang giao",
      shipperPhone,
      shipperName,
      createdAt: new Date(now - 80 * 60 * 1000).toISOString(),
      shippingStartedAt: new Date(now - 20 * 60 * 1000).toISOString()
    },
    {
      id: "HX-2606",
      customerPhone: primaryPhone,
      customerName: primaryName,
      phone: primaryPhone,
      fulfillment: "delivery",
      deliveryType: "standard",
      address: "12 Đại lộ Hòa Bình, P. Tân An, Q. Ninh Kiều, TP. Cần Thơ",
      deliveryTime: "08:00 - 12:00",
      distanceKm: 2.3,
      shippingTierLabel: "Mức 1 (≤ 3 km)",
      paymentMethod: "MOMO",
      payment: "Thanh toán trực tuyến MoMo",
      paymentStatus: "Đã thanh toán",
      paidAt: new Date(now - 4 * hourMs).toISOString(),
      items: [
        { id: "rose-pink", name: "Hoa hồng phấn", price: 22000, unit: "cành", quantity: 4 },
        { id: "baby-breath", name: "Baby trắng", price: 28000, unit: "bó nhỏ", quantity: 2 }
      ],
      subtotal: 144000,
      discountAmount: 0,
      shippingFee: 15000,
      total: 159000,
      status: "Đã giao",
      shipperPhone,
      shipperName,
      createdAt: new Date(now - 4 * hourMs).toISOString(),
      deliveredAt: new Date(now - 3 * hourMs).toISOString()
    },
    {
      id: "HX-2607",
      customerPhone: primaryPhone,
      customerName: primaryName,
      phone: primaryPhone,
      fulfillment: "delivery",
      deliveryType: "standard",
      address: "18 Lê Hồng Phong, P. Trà An, Q. Bình Thủy, TP. Cần Thơ",
      deliveryTime: "12:00 - 17:00",
      distanceKm: 5.4,
      shippingTierLabel: "Mức 2 (> 3 – 7 km)",
      paymentMethod: "COD",
      payment: "Tiền mặt khi nhận hàng (COD)",
      paymentStatus: "Đã thanh toán",
      paidAt: new Date(now - 36 * hourMs).toISOString(),
      codCollectedBy: shipperName,
      items: [
        { id: "floral-foam", name: "Xốp cắm hoa", price: 15000, unit: "miếng", quantity: 4 },
        { id: "flower-twine", name: "Dây buộc hoa", price: 16000, unit: "cuộn", quantity: 2 }
      ],
      subtotal: 92000,
      discountAmount: 0,
      shippingFee: 25000,
      total: 117000,
      status: "Đã giao",
      shipperPhone,
      shipperName,
      createdAt: new Date(now - 38 * hourMs).toISOString(),
      deliveredAt: new Date(now - 36 * hourMs).toISOString()
    },
    {
      id: "HX-2608",
      customerPhone: primaryPhone,
      customerName: primaryName,
      phone: primaryPhone,
      fulfillment: "delivery",
      deliveryType: "standard",
      address: "12 Đại lộ Hòa Bình, P. Tân An, Q. Ninh Kiều, TP. Cần Thơ",
      deliveryTime: "08:00 - 12:00",
      distanceKm: 2.3,
      shippingTierLabel: "Mức 1 (≤ 3 km)",
      paymentMethod: "COD",
      payment: "Tiền mặt khi nhận hàng (COD)",
      paymentStatus: "Đã thanh toán",
      paidAt: new Date(now - 4 * dayMs).toISOString(),
      codCollectedBy: shipperName,
      items: [
        { id: "rose-red", name: "Hoa hồng đỏ", price: 18000, unit: "cành", quantity: 6 },
        { id: "basket-wicker", name: "Giỏ hoa mây", price: 45000, unit: "cái", quantity: 1 }
      ],
      subtotal: 153000,
      discountAmount: 0,
      shippingFee: 15000,
      total: 168000,
      status: "Đã giao",
      shipperPhone,
      shipperName,
      createdAt: new Date(now - 4 * dayMs - 2 * hourMs).toISOString(),
      deliveredAt: new Date(now - 4 * dayMs).toISOString()
    },
    {
      id: "HX-2609",
      customerPhone: primaryPhone,
      customerName: primaryName,
      phone: primaryPhone,
      fulfillment: "delivery",
      deliveryType: "standard",
      address: "18 Lê Hồng Phong, P. Trà An, Q. Bình Thủy, TP. Cần Thơ",
      deliveryTime: "17:00 - 21:00",
      distanceKm: 5.4,
      shippingTierLabel: "Mức 2 (> 3 – 7 km)",
      paymentMethod: "MOMO",
      payment: "Thanh toán trực tuyến MoMo",
      paymentStatus: "Đã thanh toán",
      paidAt: new Date(now - 20 * dayMs - 2 * hourMs).toISOString(),
      items: [
        { id: "sunflower", name: "Hướng dương", price: 35000, unit: "cành", quantity: 4 },
        { id: "card-floral", name: "Thiệp hoa tươi", price: 12000, unit: "cái", quantity: 2 }
      ],
      subtotal: 164000,
      discountAmount: 0,
      shippingFee: 25000,
      total: 189000,
      status: "Đã giao",
      shipperPhone,
      shipperName,
      createdAt: new Date(now - 20 * dayMs - 2 * hourMs).toISOString(),
      deliveredAt: new Date(now - 20 * dayMs).toISOString()
    },
    {
      id: "HX-2610",
      customerPhone: secondaryPhone,
      customerName: secondaryName,
      phone: secondaryPhone,
      fulfillment: "delivery",
      deliveryType: "standard",
      address: "45 Nguyễn Văn Cừ, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ",
      deliveryTime: "08:00 - 12:00",
      distanceKm: 3.8,
      shippingTierLabel: "Mức 2 (> 3 – 7 km)",
      paymentMethod: "MOMO",
      payment: "Thanh toán trực tuyến MoMo",
      paymentStatus: "Đã thanh toán",
      paidAt: new Date(now - 2 * dayMs - 2 * hourMs).toISOString(),
      items: [
        { id: "tulip-yellow", name: "Tulip vàng", price: 55000, unit: "cành", quantity: 3 },
        { id: "eucalyptus", name: "Lá khuynh diệp", price: 25000, unit: "cành", quantity: 2 },
        { id: "ribbon-satin", name: "Ruy băng satin", price: 22000, unit: "cuộn", quantity: 1 }
      ],
      subtotal: 237000,
      promotionCode: "GIAM25K",
      promotionName: "Giảm ngay 25.000đ đơn từ 200k",
      discountAmount: 25000,
      shippingFee: 25000,
      total: 237000,
      status: "Đã giao",
      shipperPhone,
      shipperName,
      createdAt: new Date(now - 2 * dayMs - 2 * hourMs).toISOString(),
      deliveredAt: new Date(now - 2 * dayMs).toISOString()
    }
  ];
  localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(demoOrders));

  // 5. Đánh giá mẫu có sẵn cho nhiều sản phẩm (kèm ảnh minh họa SVG & mốc thời gian <15 ngày / >15 ngày)
  const photoRose1 = createDemoReviewSvg("#fff0f3", "#b83253", "✿", "Hoa hồng đỏ tươi");
  const photoRose2 = createDemoReviewSvg("#fdf4ec", "#9c5a25", "▱", "Giỏ mây cắm hoa");
  const photoSun1 = createDemoReviewSvg("#fff9e6", "#d48806", "✿", "Hướng dương rực rỡ");
  const photoSun2 = createDemoReviewSvg("#fdf2f6", "#a13d63", "✉", "Thiệp chúc mừng");
  const photoTulip1 = createDemoReviewSvg("#fffbe8", "#c78d0a", "❀", "Tulip vàng nhập mới");
  const photoTulip2 = createDemoReviewSvg("#eef8f1", "#2f7a4f", "❧", "Phối lá khuynh diệp");

  const demoReviews = [
    {
      orderId: "HX-2608",
      productId: "rose-red",
      productName: "Hoa hồng đỏ",
      customerPhone: primaryPhone,
      customerName: primaryName,
      rating: 5,
      content: "Cành hồng đỏ rất tươi, cánh dày đều màu, cắm lên bình giữ tươi được gần cả tuần.",
      images: [photoRose1, photoRose2],
      createdAt: new Date(now - 4 * dayMs + 2 * hourMs).toISOString(),
      updatedAt: new Date(now - 4 * dayMs + 2 * hourMs).toISOString()
    },
    {
      orderId: "HX-2608",
      productId: "basket-wicker",
      productName: "Giỏ hoa mây",
      customerPhone: primaryPhone,
      customerName: primaryName,
      rating: 5,
      content: "Giỏ đan chắc tay, màu mây tự nhiên rất dễ phối với hoa hồng và baby trắng.",
      images: [photoRose1, photoRose2],
      createdAt: new Date(now - 4 * dayMs + 2 * hourMs).toISOString(),
      updatedAt: new Date(now - 4 * dayMs + 2 * hourMs).toISOString()
    },
    {
      orderId: "HX-2610",
      productId: "tulip-yellow",
      productName: "Tulip vàng",
      customerPhone: secondaryPhone,
      customerName: secondaryName,
      rating: 5,
      content: "Tulip vàng khép nụ chuẩn, giao đến nơi vẫn còn mát lạnh, đóng gói chống dập kỹ.",
      images: [photoTulip1, photoTulip2],
      createdAt: new Date(now - 2 * dayMs + hourMs).toISOString(),
      updatedAt: new Date(now - 2 * dayMs + hourMs).toISOString()
    },
    {
      orderId: "HX-2610",
      productId: "eucalyptus",
      productName: "Lá khuynh diệp",
      customerPhone: secondaryPhone,
      customerName: secondaryName,
      rating: 4,
      content: "Lá thơm dịu, màu xanh bạc bắt mắt khi cắm điểm cùng tulip vàng.",
      images: [photoTulip1, photoTulip2],
      createdAt: new Date(now - 2 * dayMs + hourMs).toISOString(),
      updatedAt: new Date(now - 2 * dayMs + hourMs).toISOString()
    },
    {
      orderId: "HX-2610",
      productId: "ribbon-satin",
      productName: "Ruy băng satin",
      customerPhone: secondaryPhone,
      customerName: secondaryName,
      rating: 5,
      content: "Bề mặt ruy băng bóng mịn, thắt nơ lên bó hoa nhìn sang hơn hẳn.",
      images: [photoTulip1, photoTulip2],
      createdAt: new Date(now - 2 * dayMs + hourMs).toISOString(),
      updatedAt: new Date(now - 2 * dayMs + hourMs).toISOString()
    },
    {
      orderId: "HX-2609",
      productId: "sunflower",
      productName: "Hướng dương",
      customerPhone: primaryPhone,
      customerName: primaryName,
      rating: 5,
      content: "Bông hướng dương to, thân cứng cáp, tặng lễ tốt nghiệp tại ĐH Cần Thơ rất hợp.",
      images: [photoSun1, photoSun2],
      createdAt: new Date(now - 20 * dayMs + 3 * hourMs).toISOString(),
      updatedAt: new Date(now - 20 * dayMs + 3 * hourMs).toISOString()
    },
    {
      orderId: "HX-2609",
      productId: "card-floral",
      productName: "Thiệp hoa tươi",
      customerPhone: primaryPhone,
      customerName: primaryName,
      rating: 4,
      content: "Giấy mỹ thuật dày dặn, shop hỗ trợ ghi lời chúc nét chữ rất dễ thương.",
      images: [photoSun1, photoSun2],
      createdAt: new Date(now - 20 * dayMs + 3 * hourMs).toISOString(),
      updatedAt: new Date(now - 20 * dayMs + 3 * hourMs).toISOString()
    }
  ];
  localStorage.setItem(CUSTOMER_REVIEWS_KEY, JSON.stringify(demoReviews));
  localStorage.setItem(DEMO_DATA_VERSION_KEY, CURRENT_DEMO_DATA_VERSION);
}

function seedDemoCustomerOrders() {
  const currentState = localStorage.getItem(DEMO_DATA_VERSION_KEY);
  if (currentState === CURRENT_DEMO_DATA_VERSION || currentState === CLEARED_DEMO_DATA_STATE) {
    return;
  }
  resetToInitialDemoData();
}

window.resetDemoData = function resetDemoData() {
  resetToInitialDemoData();
  console.log("[Hoa Xinh] Đã khôi phục bộ dữ liệu mẫu complete v4 ban đầu.");
  location.reload();
};

window.clearDemoData = function clearDemoData() {
  clearAllDemoData();
  console.log("[Hoa Xinh] Đã xóa sạch toàn bộ dữ liệu đơn hàng, đánh giá, giỏ hàng và địa chỉ đã lưu.");
  location.reload();
};

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined && text !== null) element.textContent = text;
  return element;
}

function showPageError(error) {
  console.error(error);
  const message = document.querySelector("#page-error") || document.querySelector("#login-error");
  if (message) {
    message.textContent = "Đã xảy ra lỗi khi tải dữ liệu. Hãy đảm bảo bạn chạy ứng dụng qua máy chủ tĩnh (HTTP server).";
    message.hidden = false;
  }
}

function createNavigationLink(label, href, icon, { current = false, cartCount = false } = {}) {
  const link = document.createElement("a");
  link.className = `nav-link${cartCount ? " nav-icon" : ""}`;
  link.href = href;
  if (current) link.setAttribute("aria-current", "page");
  if (cartCount) {
    link.setAttribute("aria-label", label);
    link.setAttribute("title", label);
  }
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const paths = {
    home: '<path d="m3 11 9-8 9 8v10h-6v-7H9v7H3z"/>',
    register: '<path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm9 10a9 9 0 0 0-18 0z"/><path d="M19 8v6m-3-3h6"/>',
    flowers: '<path d="M12 2c1.7 0 2.4 2.2 2.1 4.5 1.7-1.6 3.8-2.5 5-1.3s.3 3.3-1.3 5C20.1 9.9 22.3 10.6 22.3 12s-2.2 2.1-4.5 1.8c1.6 1.7 2.5 3.8 1.3 5s-3.3.3-5-1.3C14.4 19.8 13.7 22 12 22s-2.4-2.2-2.1-4.5c-1.7 1.6-3.8 2.5-5 1.3s-.3-3.3 1.3-5C3.9 14.1 1.7 13.4 1.7 12s2.2-2.1 4.5-1.8c-1.6-1.7-2.5-3.8-1.3-5s3.3-.3 5 1.3C9.6 4.2 10.3 2 12 2Z"/>',
    phone: '<path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.2 11 11 0 0 0 3.5.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1A11 11 0 0 0 9 7.5a1 1 0 0 1-.2 1z"/>',
    account: '<path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm9 10a9 9 0 0 0-18 0z"/>',
    search: '<circle cx="10.8" cy="10.8" r="7.3"/><path d="m16.2 16.2 5 5"/>',
    cart: '<path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'
  };
  svg.innerHTML = paths[icon] || paths.home;
  link.append(svg);
  if (!cartCount) {
    link.append(Object.assign(document.createElement("span"), { textContent: label }));
  }
  if (cartCount) {
    const badge = Object.assign(document.createElement("span"), {
      id: "cart-count",
      className: "cart-count",
      textContent: "0",
      hidden: true
    });
    link.append(badge);
  }
  return link;
}

function createNavigationSearch() {
  const form = document.createElement("form");
  form.className = "nav-search";
  form.setAttribute("role", "search");
  const input = document.createElement("input");
  input.type = "search";
  input.name = "q";
  input.placeholder = "Tìm sản phẩm...";
  input.setAttribute("aria-label", "Tìm kiếm sản phẩm");
  const button = document.createElement("button");
  button.className = "nav-link nav-icon nav-search-button";
  button.type = "submit";
  button.setAttribute("aria-label", "Tìm kiếm");
  button.title = "Tìm kiếm";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = '<circle cx="10.8" cy="10.8" r="7.3"/><path d="m16.2 16.2 5 5"/>';
  button.append(svg);
  const suggestions = makeElement("div", "nav-search-suggestions");
  suggestions.setAttribute("role", "listbox");
  suggestions.hidden = true;
  const drawSuggestions = () => {
    const query = input.value.trim().toLocaleLowerCase("vi");
    suggestions.replaceChildren();
    if (!query) {
      suggestions.hidden = true;
      return;
    }
    const matches = flowers
      .filter((product) => !isProductDiscontinued(product))
      .filter((product) => `${product.name} ${product.category} ${product.variety}`.toLocaleLowerCase("vi").includes(query))
      .slice(0, 6);
    if (!matches.length) {
      suggestions.append(makeElement("p", "nav-search-empty", "Không tìm thấy sản phẩm phù hợp."));
      suggestions.hidden = false;
      return;
    }
    matches.forEach((product) => {
      const suggestion = makeElement("button", "nav-search-suggestion");
      suggestion.type = "button";
      suggestion.setAttribute("role", "option");
      suggestion.append(
        makeElement("span", `nav-search-suggestion-art flower-art--${product.style}`, product.symbol),
        makeElement("span", "nav-search-suggestion-details", product.name)
      );
      suggestion.addEventListener("click", () => {
        const detailUrl = new URL("pages/customer/customer-product-detail.html", document.baseURI);
        detailUrl.searchParams.set("id", product.id);
        location.assign(detailUrl);
      });
      suggestions.append(suggestion);
    });
    suggestions.hidden = false;
  };
  input.addEventListener("input", () => {
    if (flowers.length) {
      drawSuggestions();
      return;
    }
    loadFlowers().then(drawSuggestions).catch(showPageError);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      input.value = "";
      suggestions.replaceChildren();
      suggestions.hidden = true;
      input.blur();
    }
  });
  document.addEventListener("click", (event) => {
    if (!form.contains(event.target)) suggestions.hidden = true;
  });
  if (document.body.dataset.page === "products") {
    input.value = new URLSearchParams(location.search).get("q") || "";
  }
  button.addEventListener("mousedown", (event) => {
    if (!input.value.trim()) {
      event.preventDefault();
      input.value = "";
      input.focus();
    }
  });
  form.append(input, button, suggestions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = input.value.trim();
    if (!query) {
      input.value = "";
      input.focus();
      return;
    }
    suggestions.hidden = true;
    const pageSearchInput = document.querySelector("#product-search");
    if (document.body.dataset.page === "products" && pageSearchInput) {
      pageSearchInput.value = query;
      pageSearchInput.dispatchEvent(new Event("input", { bubbles: true }));
      document.querySelector("#product-search-suggestions")?.setAttribute("hidden", "");
      const nextUrl = new URL(location.href);
      nextUrl.searchParams.set("q", query);
      history.replaceState(null, "", nextUrl);
      return;
    }
    const target = new URL("pages/customer/customer-products.html", document.baseURI);
    target.searchParams.set("q", query);
    location.assign(target);
  });
  return form;
}

function createAccountMenu(account) {
  const container = document.createElement("div");
  container.className = "account-menu";
  const trigger = document.createElement("button");
  trigger.className = "nav-link account-menu-trigger";
  trigger.type = "button";
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = '<path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm9 10a9 9 0 0 0-18 0z"/>';
  trigger.append(icon, Object.assign(document.createElement("span"), { textContent: "Tài khoản" }));
  trigger.setAttribute("aria-expanded", "false");
  const menu = Object.assign(document.createElement("div"), {
    className: "account-menu-panel",
    hidden: true
  });
  if (account) {
    menu.append(Object.assign(document.createElement("a"), {
      className: "account-menu-item",
      href: "pages/account/profile.html",
      textContent: "Cập nhật tài khoản"
    }));
    const signOut = Object.assign(document.createElement("button"), {
      className: "account-menu-item",
      type: "button",
      textContent: "Đăng xuất"
    });
    signOut.addEventListener("click", () => {
      sessionStorage.removeItem(SESSION_KEY);
      location.assign(new URL("index.html", document.baseURI));
    });
    menu.append(signOut);
  } else {
    menu.append(
      Object.assign(document.createElement("a"), {
        className: "account-menu-item",
        href: "index.html",
        textContent: "Đăng nhập"
      }),
      Object.assign(document.createElement("a"), {
        className: "account-menu-item",
        href: "pages/customer/customer-register.html",
        textContent: "Đăng ký"
      })
    );
  }
  trigger.addEventListener("click", () => {
    const expanded = trigger.getAttribute("aria-expanded") === "true";
    trigger.setAttribute("aria-expanded", String(!expanded));
    menu.hidden = expanded;
  });
  document.addEventListener("click", (event) => {
    if (!container.contains(event.target)) {
      trigger.setAttribute("aria-expanded", "false");
      menu.hidden = true;
    }
  });
  container.append(trigger, menu);
  return container;
}

function initializeNavigation() {
  let navInner = document.querySelector(".nav-inner");
  const header = document.querySelector(".site-header");
  if (!navInner) {
    if (!header) return;
    const nav = document.createElement("nav");
    nav.className = "main-nav";
    nav.setAttribute("aria-label", "Điều hướng chính");
    navInner = document.createElement("div");
    navInner.className = "nav-inner";
    nav.append(navInner);
    header.append(nav);
  }
  const nav = navInner.closest(".main-nav");
  if (header && nav && nav.parentElement === header) header.after(nav);
  const updateNavHeight = () => {
    document.documentElement.style.setProperty("--main-nav-height", `${nav.getBoundingClientRect().height}px`);
  };
  const currentPhone = sessionStorage.getItem(SESSION_KEY);
  const account = accounts.find((item) => item.phone === currentPhone);
  navInner.replaceChildren();

  const links = [
    createNavigationLink("Trang chủ", "home.html", "home", {
      current: document.body.dataset.page === "home"
    })
  ];

  if (!account || account.role === "customer") {
    links.push(
      createNavigationLink("Sản phẩm", "pages/customer/customer-products.html", "flowers", {
        current: document.body.dataset.page === "products"
      }),
      createNavigationLink("Liên hệ", "pages/customer/customer-contact.html", "phone", {
        current: document.body.dataset.feature === "contact"
      })
    );
  }

  if (account) {
    if (account.role === "customer") {
      links.push(
        createNavigationLink("Đơn hàng", "pages/customer/customer-orders.html", "cart", {
          current: document.body.dataset.feature === "orders"
        })
      );
    } else {
      links.push(
        createNavigationLink("Quản trị", roleHome(roles[account.role]), "account", {
          current: document.body.dataset.page === "workspace"
        })
      );
    }
  }
  links.push(createAccountMenu(account));

  const tools = document.createElement("div");
  tools.className = "nav-tools";
  tools.append(createNavigationSearch());

  if (!account || account.role === "customer") {
    tools.append(
      createNavigationLink("Giỏ hàng", account ? "pages/customer/customer-cart.html" : "index.html", "cart", {
        cartCount: true,
        current: document.body.dataset.feature === "cart"
      })
    );
  }

  navInner.append(...links, tools);
  updateNavHeight();
  window.addEventListener("resize", updateNavHeight, { passive: true });
  if (account && account.role === "customer") {
    updateCartCount(account.phone);
  }
}

async function loadAccounts() {
  const response = await fetch(new URL("data/accounts.json", document.baseURI), { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load data/accounts.json (${response.status})`);
  }
  const baseAccounts = await response.json();
  const registered = storedArray(REGISTERED_CUSTOMERS_KEY, "Saved demo customer accounts");
  let registeredAccountsChanged = false;
  registered.forEach((account) => {
    if (!account.accountId) {
      account.accountId = `cust-${account.phone}`;
      registeredAccountsChanged = true;
    }
  });
  if (registeredAccountsChanged) {
    localStorage.setItem(REGISTERED_CUSTOMERS_KEY, JSON.stringify(registered));
  }
  const overrides = JSON.parse(localStorage.getItem(ACCOUNT_OVERRIDES_KEY) || "{}");
  if (Object.prototype.hasOwnProperty.call(overrides, "undefined")) {
    delete overrides.undefined;
    localStorage.setItem(ACCOUNT_OVERRIDES_KEY, JSON.stringify(overrides));
  }
  accounts = [...baseAccounts, ...registered].map((account) => {
    const accountWithId = { ...account, accountId: account.accountId || `demo-${account.phone}` };
    const override = overrides[accountWithId.accountId];
    return override ? { ...accountWithId, ...override } : accountWithId;
  });
  return accounts;
}

async function loadFlowers() {
  const response = await fetch(new URL("data/flowers.json", document.baseURI), { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load data/flowers.json (${response.status})`);
  }
  const data = await response.json();
  let stockOverrides = {};
  try {
    stockOverrides = JSON.parse(localStorage.getItem(STOCK_OVERRIDES_KEY) || "{}") || {};
  } catch (e) {
    stockOverrides = {};
  }
  flowers = data.map((flower) => {
    const overrideStock = stockOverrides[flower.id];
    return Number.isInteger(overrideStock) && overrideStock >= 0
      ? { ...flower, stock: overrideStock }
      : flower;
  });
  return flowers;
}

function adjustFlowerStock(items, direction = -1) {
  let stockOverrides = {};
  try {
    stockOverrides = JSON.parse(localStorage.getItem(STOCK_OVERRIDES_KEY) || "{}") || {};
  } catch (e) {
    stockOverrides = {};
  }
  (items || []).forEach((item) => {
    const target = flowers.find((f) => f.id === item.id);
    const currentStock = target ? target.stock : Number(stockOverrides[item.id] ?? 50);
    const nextStock = Math.max(0, currentStock + direction * Number(item.quantity || 0));
    stockOverrides[item.id] = nextStock;
    if (target) target.stock = nextStock;
  });
  localStorage.setItem(STOCK_OVERRIDES_KEY, JSON.stringify(stockOverrides));
}

async function loadPromotions() {
  let saved = null;
  try {
    const raw = localStorage.getItem(PROMOTIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) saved = parsed;
    }
  } catch (e) {
    saved = null;
  }
  if (saved) {
    promotions = saved;
    return promotions;
  }
  const response = await fetch(new URL("data/promotions.json", document.baseURI), { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load data/promotions.json (${response.status})`);
  }
  const basePromos = await response.json();
  promotions = Array.isArray(basePromos) ? basePromos : [];
  localStorage.setItem(PROMOTIONS_STORAGE_KEY, JSON.stringify(promotions));
  return promotions;
}

function savePromotions(nextPromotions) {
  promotions = nextPromotions;
  localStorage.setItem(PROMOTIONS_STORAGE_KEY, JSON.stringify(promotions));
}

function evaluatePromotionForOrder(promo, checkoutItems, subtotal) {
  const isActive = promo.status === "active";
  if (!isActive) {
    return { eligible: false, discountAmount: 0, reason: "Chương trình đã kết thúc hoặc tạm ngưng" };
  }
  const minOrder = Number(promo.minOrderValue || 0);
  if (subtotal < minOrder) {
    return {
      eligible: false,
      discountAmount: 0,
      reason: `Cần mua thêm ${currency.format(minOrder - subtotal)} (đơn tối thiểu ${currency.format(minOrder)})`
    };
  }
  if (promo.applicableGroup && promo.applicableGroup !== "all") {
    const hasGroupItem = checkoutItems.some((item) => {
      const flower = flowers.find((entry) => entry.id === item.id);
      return (flower?.group || item.group) === promo.applicableGroup;
    });
    if (!hasGroupItem) {
      const groupName = promo.applicableGroup === "hoa" ? "Hoa tươi" : "Phụ kiện";
      return {
        eligible: false,
        discountAmount: 0,
        reason: `Yêu cầu đơn hàng có ít nhất 1 sản phẩm nhóm ${groupName}`
      };
    }
  }
  let discountAmount = 0;
  if (promo.discountType === "percent") {
    const rawDiscount = Math.round((subtotal * Number(promo.discountValue || 0)) / 100);
    const cap = Number(promo.maxDiscount || 0);
    discountAmount = cap > 0 ? Math.min(rawDiscount, cap) : rawDiscount;
  } else {
    discountAmount = Number(promo.discountValue || 0);
  }
  discountAmount = Math.min(discountAmount, subtotal);
  return {
    eligible: discountAmount > 0,
    discountAmount,
    reason: `Đủ điều kiện · Giảm ${currency.format(discountAmount)}`
  };
}

function generateOrderCode(existingOrders = []) {
  const existingIds = new Set(existingOrders.map((o) => o.id));
  let candidate = "";
  do {
    candidate = `HX-${Math.floor(10000 + Math.random() * 90000)}`;
  } while (existingIds.has(candidate));
  return candidate;
}

function createMomoPaymentRequest(orderDraft) {
  const partnerCode = "MOMOHOAXINH";
  const requestId = `REQ-${Date.now()}`;
  const orderInfo = `Thanh toan don hang #${orderDraft.id} tai Hoa Xinh`;
  const rawParams = `accessKey=HXDEMOKEY&amount=${orderDraft.total}&extraData=&ipnUrl=https://hoaxinh.demo/api/momo/webhook&orderId=${orderDraft.id}&orderInfo=${orderInfo}&partnerCode=${partnerCode}&redirectUrl=pages/customer/customer-orders.html&requestId=${requestId}&requestType=captureWallet`;
  let hash = 2166136261;
  for (let i = 0; i < rawParams.length; i += 1) {
    hash ^= rawParams.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const signature = `${(hash >>> 0).toString(16).padStart(8, "0")}${Math.abs(hash ^ 0x5bd1e995).toString(16).padStart(8, "0")}`;
  const payUrl = `https://test-payment.momo.vn/v2/gateway/pay?partnerCode=${partnerCode}&orderId=${encodeURIComponent(orderDraft.id)}&amount=${orderDraft.total}&requestId=${requestId}&signature=${signature}`;
  return { partnerCode, requestId, orderInfo, signature, payUrl };
}

function accountPassword(account) {
  const overrides = JSON.parse(localStorage.getItem(PASSWORD_OVERRIDES_KEY) || "{}");
  return overrides[account.accountId] || DEMO_PASSWORD;
}

function setFormFieldError(input, errorNode, message = "") {
  if (!input || !errorNode) return;
  const hasError = Boolean(message);
  errorNode.textContent = message;
  errorNode.hidden = !hasError;
  if (hasError) {
    input.setAttribute("aria-invalid", "true");
  } else {
    input.removeAttribute("aria-invalid");
  }
}

function initializeLogin() {
  const phoneInput = document.querySelector("#phone");
  const passwordInput = document.querySelector("#password");
  const rememberPhone = document.querySelector("#remember-phone");
  const loginForm = document.querySelector("#login-form");
  const loginButton = document.querySelector("#login-button");
  const errorMessage = document.querySelector("#login-error");
  const helpMessage = document.querySelector("#login-help");
  const phoneError = document.querySelector("#phone-error");
  const passwordError = document.querySelector("#password-error");
  const rememberedPhone = localStorage.getItem(REMEMBERED_PHONE_KEY);

  if (rememberedPhone && accounts.some((account) => account.phone === rememberedPhone)) {
    phoneInput.value = rememberedPhone;
    rememberPhone.checked = true;
  }

  loginButton.disabled = false;
  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const phone = phoneInput.value.replace(/[\s()-]/g, "").trim();
    setFormFieldError(phoneInput, phoneError);
    setFormFieldError(passwordInput, passwordError);
    errorMessage.hidden = true;
    if (!phone) {
      setFormFieldError(phoneInput, phoneError, "Vui lòng nhập số điện thoại.");
    }
    if (!passwordInput.value) {
      setFormFieldError(passwordInput, passwordError, "Vui lòng nhập mật khẩu.");
    }
    if (!phone || !passwordInput.value) {
      return;
    }
    const phoneIsValid = /^0\d{9}$/.test(phone);
    const account = phoneIsValid ? accounts.find((entry) => entry.phone === phone) : null;

    if (!account || passwordInput.value !== accountPassword(account)) {
      errorMessage.textContent = "Số điện thoại hoặc mật khẩu chưa đúng. Vui lòng thử lại.";
      errorMessage.hidden = false;
      phoneInput.setAttribute("aria-invalid", "true");
      passwordInput.setAttribute("aria-invalid", "true");
      return;
    }

    if (rememberPhone.checked) {
      localStorage.setItem(REMEMBERED_PHONE_KEY, account.phone);
    } else {
      localStorage.removeItem(REMEMBERED_PHONE_KEY);
    }
    sessionStorage.setItem(SESSION_KEY, account.phone);
    const destination = account.role === "customer" ? "home.html" : roleHome(roles[account.role]);
    location.assign(new URL(destination, document.baseURI));
  });

  [
    [phoneInput, phoneError],
    [passwordInput, passwordError]
  ].forEach(([input, fieldError]) => {
    const clearError = () => {
      const hadFormError = !errorMessage.hidden;
      setFormFieldError(input, fieldError);
      errorMessage.hidden = true;
      if (hadFormError) {
        phoneInput.removeAttribute("aria-invalid");
        passwordInput.removeAttribute("aria-invalid");
      }
    };
    input.addEventListener("focus", clearError);
    input.addEventListener("input", clearError);
  });

  document.querySelector("#toggle-password").addEventListener("click", (event) => {
    const button = event.currentTarget;
    const showingPassword = passwordInput.type === "password";
    passwordInput.type = showingPassword ? "text" : "password";
    button.setAttribute("aria-label", showingPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu");
    button.setAttribute("aria-pressed", String(showingPassword));
    button.classList.toggle("is-visible", showingPassword);
  });

  document.querySelectorAll("[data-password-toggle]").forEach((button) => {
    const targetInput = document.querySelector(`#${button.dataset.passwordToggle}`);
    button.addEventListener("click", () => {
      const showingPassword = targetInput.type === "password";
      targetInput.type = showingPassword ? "text" : "password";
      button.setAttribute("aria-label", showingPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu");
      button.setAttribute("aria-pressed", String(showingPassword));
      button.classList.toggle("is-visible", showingPassword);
    });
  });

  const forgotForm = document.querySelector("#forgot-password-form");
  const forgotPhoneInput = document.querySelector("#forgot-phone");
  const forgotOtpFields = document.querySelector("#forgot-otp-fields");
  const forgotOtpInput = document.querySelector("#forgot-otp");
  const forgotPhoneError = document.querySelector("#forgot-phone-error");
  const forgotOtpError = document.querySelector("#forgot-otp-error");
  const forgotOtpCountdown = document.querySelector("#forgot-otp-countdown");
  const forgotNewPasswordFields = document.querySelector("#forgot-new-password-fields");
  const forgotNewPassword = document.querySelector("#forgot-new-password");
  const forgotConfirmPassword = document.querySelector("#forgot-confirm-password");
  const forgotNewPasswordError = document.querySelector("#forgot-new-password-error");
  const forgotConfirmPasswordError = document.querySelector("#forgot-confirm-password-error");
  const forgotMessage = document.querySelector("#forgot-password-message");
  const forgotRegisterLink = document.querySelector("#forgot-register-link");
  let resetAccount = null;
  let resetOtp = null;
  let resetOtpExpiresAt = null;
  let otpExpiryTimer = null;
  let otpCountdownTimer = null;
  let otpVerified = false;

  const stopOtpCountdown = () => {
    clearInterval(otpCountdownTimer);
    otpCountdownTimer = null;
    forgotOtpCountdown.hidden = true;
  };

  const showForgotMessage = (message, isError = false) => {
    forgotMessage.textContent = message;
    forgotMessage.hidden = false;
    forgotMessage.classList.toggle("is-error", isError);
  };

  const startOtpCountdown = () => {
    clearInterval(otpCountdownTimer);
    const updateCountdown = () => {
      const secondsLeft = Math.max(0, Math.ceil((resetOtpExpiresAt - Date.now()) / 1000));
      forgotOtpCountdown.textContent = `Mã OTP có hiệu lực trong ${secondsLeft}s.`;
      forgotOtpCountdown.hidden = false;
      if (secondsLeft === 0) {
        clearInterval(otpCountdownTimer);
        otpCountdownTimer = null;
      }
    };
    updateCountdown();
    otpCountdownTimer = setInterval(updateCountdown, 1000);
  };

  document.querySelector("#forgot-password").addEventListener("click", () => {
    loginForm.hidden = true;
    forgotForm.hidden = false;
    document.querySelector("#signup-prompt").hidden = true;
    setFormFieldError(phoneInput, phoneError);
    setFormFieldError(passwordInput, passwordError);
    errorMessage.hidden = true;
    helpMessage.hidden = true;
    setFormFieldError(forgotPhoneInput, forgotPhoneError);
    setFormFieldError(forgotOtpInput, forgotOtpError);
    setFormFieldError(forgotNewPassword, forgotNewPasswordError);
    setFormFieldError(forgotConfirmPassword, forgotConfirmPasswordError);
    forgotMessage.hidden = true;
    forgotMessage.classList.remove("is-error");
    forgotRegisterLink.hidden = true;
    forgotPhoneInput.focus();
  });

  const sendOtp = () => {
    const phone = forgotPhoneInput.value.replace(/[\s()-]/g, "");
    clearTimeout(otpExpiryTimer);
    otpExpiryTimer = null;
    stopOtpCountdown();
    setFormFieldError(forgotPhoneInput, forgotPhoneError);
    setFormFieldError(forgotOtpInput, forgotOtpError);
    setFormFieldError(forgotNewPassword, forgotNewPasswordError);
    setFormFieldError(forgotConfirmPassword, forgotConfirmPasswordError);
    forgotMessage.hidden = true;
    forgotMessage.classList.remove("is-error");
    forgotRegisterLink.hidden = true;
    if (!phone) {
      setFormFieldError(forgotPhoneInput, forgotPhoneError, "Vui lòng nhập số điện thoại.");
      return;
    }
    if (!/^0\d{9}$/.test(phone)) {
      setFormFieldError(forgotPhoneInput, forgotPhoneError, "Số điện thoại không hợp lệ.");
      return;
    }
    resetAccount = accounts.find((account) => account.phone === phone);
    if (!resetAccount) {
      resetOtp = null;
      resetOtpExpiresAt = null;
      otpVerified = false;
      forgotOtpFields.hidden = true;
      forgotNewPasswordFields.hidden = true;
      forgotNewPassword.disabled = true;
      forgotConfirmPassword.disabled = true;
      forgotPhoneInput.setAttribute("aria-invalid", "true");
      showForgotMessage("Số điện thoại này chưa được đăng ký tài khoản. Vui lòng đăng ký tài khoản.", true);
      forgotRegisterLink.hidden = false;
      return;
    }
    resetOtp = String(Math.floor(100000 + Math.random() * 900000));
    resetOtpExpiresAt = Date.now() + 30000;
    otpExpiryTimer = setTimeout(() => {
      if (!otpVerified && Date.now() >= resetOtpExpiresAt) {
        forgotOtpInput.setAttribute("aria-invalid", "true");
        showForgotMessage("Mã OTP đã hết hạn. Vui lòng gửi lại mã.", true);
      }
    }, 30000);
    otpVerified = false;
    startOtpCountdown();
    forgotOtpInput.value = "";
    forgotOtpFields.hidden = false;
    forgotNewPasswordFields.hidden = true;
    forgotNewPassword.disabled = true;
    forgotConfirmPassword.disabled = true;
    showForgotMessage(`Mã OTP demo của bạn là ${resetOtp}.`);
    forgotOtpInput.focus();
  };

  document.querySelector("#forgot-send-otp").addEventListener("click", sendOtp);
  document.querySelector("#forgot-verify-otp").addEventListener("click", () => {
    setFormFieldError(forgotOtpInput, forgotOtpError);
    forgotMessage.hidden = true;
    forgotMessage.classList.remove("is-error");
    if (!forgotOtpInput.value.trim()) {
      setFormFieldError(forgotOtpInput, forgotOtpError, "Vui lòng nhập mã OTP.");
      return;
    }
    if (!resetOtpExpiresAt || Date.now() > resetOtpExpiresAt) {
      setFormFieldError(forgotOtpInput, forgotOtpError, "Mã OTP đã hết hạn. Vui lòng gửi lại mã.");
      return;
    }
    if (forgotOtpInput.value.trim() !== resetOtp) {
      setFormFieldError(forgotOtpInput, forgotOtpError, "Mã OTP không chính xác. Vui lòng thử lại.");
      return;
    }
    otpVerified = true;
    stopOtpCountdown();
    forgotNewPasswordFields.hidden = false;
    forgotNewPassword.disabled = false;
    forgotConfirmPassword.disabled = false;
    forgotNewPassword.focus();
  });

  forgotForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!otpVerified || !resetAccount) return;
    setFormFieldError(forgotNewPassword, forgotNewPasswordError);
    setFormFieldError(forgotConfirmPassword, forgotConfirmPasswordError);
    forgotMessage.hidden = true;
    forgotMessage.classList.remove("is-error");
    if (!forgotNewPassword.value) {
      setFormFieldError(forgotNewPassword, forgotNewPasswordError, "Vui lòng nhập mật khẩu mới.");
      return;
    }
    if (forgotNewPassword.value.length < 8 || !/[A-Za-z]/.test(forgotNewPassword.value) || !/\d/.test(forgotNewPassword.value)) {
      setFormFieldError(forgotNewPassword, forgotNewPasswordError, "Mật khẩu phải có ít nhất 8 ký tự, bao gồm cả chữ cái và chữ số.");
      return;
    }
    if (!forgotConfirmPassword.value) {
      setFormFieldError(forgotConfirmPassword, forgotConfirmPasswordError, "Vui lòng nhập lại mật khẩu.");
      return;
    }
    if (forgotNewPassword.value !== forgotConfirmPassword.value) {
      setFormFieldError(forgotConfirmPassword, forgotConfirmPasswordError, "Mật khẩu xác nhận không khớp.");
      return;
    }
    const overrides = JSON.parse(localStorage.getItem(PASSWORD_OVERRIDES_KEY) || "{}");
    overrides[resetAccount.accountId] = forgotNewPassword.value;
    localStorage.setItem(PASSWORD_OVERRIDES_KEY, JSON.stringify(overrides));
    forgotForm.hidden = true;
    loginForm.hidden = false;
    document.querySelector("#signup-prompt").hidden = false;
    helpMessage.textContent = "Đổi mật khẩu thành công";
    helpMessage.hidden = false;
    forgotForm.reset();
    forgotOtpFields.hidden = true;
    forgotNewPasswordFields.hidden = true;
    forgotNewPassword.disabled = true;
    forgotConfirmPassword.disabled = true;
    setFormFieldError(forgotPhoneInput, forgotPhoneError);
    setFormFieldError(forgotOtpInput, forgotOtpError);
    setFormFieldError(forgotNewPassword, forgotNewPasswordError);
    setFormFieldError(forgotConfirmPassword, forgotConfirmPasswordError);
    forgotMessage.classList.remove("is-error");
    resetAccount = null;
    resetOtp = null;
    resetOtpExpiresAt = null;
    clearTimeout(otpExpiryTimer);
    otpExpiryTimer = null;
    stopOtpCountdown();
    otpVerified = false;
  });

  [
    [forgotPhoneInput, forgotPhoneError],
    [forgotOtpInput, forgotOtpError],
    [forgotNewPassword, forgotNewPasswordError],
    [forgotConfirmPassword, forgotConfirmPasswordError]
  ].forEach(([input, fieldError]) => {
    const clearError = () => {
      setFormFieldError(input, fieldError);
      if (input === forgotPhoneInput && forgotMessage.classList.contains("is-error")) {
        forgotMessage.hidden = true;
        forgotMessage.classList.remove("is-error");
        forgotRegisterLink.hidden = true;
      }
      if (input === forgotOtpInput && forgotMessage.classList.contains("is-error")) {
        forgotMessage.hidden = true;
        forgotMessage.classList.remove("is-error");
      }
    };
    input.addEventListener("focus", clearError);
    input.addEventListener("input", clearError);
  });

  document.querySelector("#forgot-password-cancel").addEventListener("click", () => {
    forgotForm.hidden = true;
    loginForm.hidden = false;
    document.querySelector("#signup-prompt").hidden = false;
    forgotMessage.hidden = true;
    forgotMessage.classList.remove("is-error");
    forgotForm.reset();
    forgotOtpFields.hidden = true;
    forgotNewPasswordFields.hidden = true;
    forgotNewPassword.disabled = true;
    forgotConfirmPassword.disabled = true;
    setFormFieldError(forgotPhoneInput, forgotPhoneError);
    setFormFieldError(forgotOtpInput, forgotOtpError);
    setFormFieldError(forgotNewPassword, forgotNewPasswordError);
    setFormFieldError(forgotConfirmPassword, forgotConfirmPasswordError);
    forgotRegisterLink.hidden = true;
    resetAccount = null;
    resetOtp = null;
    resetOtpExpiresAt = null;
    clearTimeout(otpExpiryTimer);
    otpExpiryTimer = null;
    stopOtpCountdown();
    otpVerified = false;
  });
  forgotRegisterLink.addEventListener("click", () => {
    location.assign(new URL("pages/customer/customer-register.html", document.baseURI));
  });
  document.querySelector("#register-link").addEventListener("click", () => {
    location.assign(new URL("pages/customer/customer-register.html", document.baseURI));
  });
}

function initializeRegistration() {
  const registrationMessage = document.querySelector("#registration-message");
  document.querySelectorAll("[data-password-toggle]").forEach((button) => {
    const targetInput = document.querySelector(`#${button.dataset.passwordToggle}`);
    button.addEventListener("click", () => {
      const showingPassword = targetInput.type === "password";
      targetInput.type = showingPassword ? "text" : "password";
      button.setAttribute("aria-label", showingPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu");
      button.setAttribute("aria-pressed", String(showingPassword));
      button.classList.toggle("is-visible", showingPassword);
    });
  });

  document.querySelector("#registration-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name")).trim();
    const phone = String(formData.get("phone")).replace(/[\s()-]/g, "");
    const password = String(formData.get("password"));
    const confirmPassword = String(formData.get("confirmPassword"));
    const message = registrationMessage;
    const nameError = document.querySelector("#register-name-error");
    const phoneError = document.querySelector("#register-phone-error");
    const passwordError = document.querySelector("#register-password-error");
    const confirmPasswordError = document.querySelector("#register-confirm-password-error");
    const nameInput = document.querySelector("#register-name");
    const phoneInput = document.querySelector("#register-phone");
    const passwordInput = document.querySelector("#register-password");
    const confirmPasswordInput = document.querySelector("#register-confirm-password");

    setFormFieldError(nameInput, nameError);
    setFormFieldError(phoneInput, phoneError);
    setFormFieldError(passwordInput, passwordError);
    setFormFieldError(confirmPasswordInput, confirmPasswordError);
    message.hidden = true;
    message.classList.remove("is-error");
    if (name.length < 2) {
      setFormFieldError(nameInput, nameError, "Vui lòng nhập họ tên.");
    }
    if (!phone) {
      setFormFieldError(phoneInput, phoneError, "Vui lòng nhập số điện thoại.");
    } else if (!/^0\d{9}$/.test(phone)) {
      setFormFieldError(phoneInput, phoneError, "Số điện thoại không hợp lệ.");
    }
    if (!password) {
      setFormFieldError(passwordInput, passwordError, "Vui lòng nhập mật khẩu mới.");
    } else if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setFormFieldError(passwordInput, passwordError, "Mật khẩu phải có ít nhất 8 ký tự, bao gồm cả chữ cái và chữ số.");
    }
    if (!confirmPassword) {
      setFormFieldError(confirmPasswordInput, confirmPasswordError, "Vui lòng nhập lại mật khẩu.");
    } else if (password !== confirmPassword) {
      setFormFieldError(confirmPasswordInput, confirmPasswordError, "Mật khẩu xác nhận không khớp.");
    }
    if (name.length < 2 || !/^0\d{9}$/.test(phone) || !password || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password) || !confirmPassword || password !== confirmPassword) {
      return;
    }
    if (accounts.some((account) => account.phone === phone)) {
      message.textContent = "Số điện thoại này đã được đăng ký.";
      message.hidden = false;
      message.classList.add("is-error");
      phoneInput.setAttribute("aria-invalid", "true");
      return;
    }

    const customer = { accountId: `cust-${Date.now()}`, name, phone, role: "customer" };
    const registered = storedArray(REGISTERED_CUSTOMERS_KEY, "Saved demo customer accounts");
    registered.push(customer);
    localStorage.setItem(REGISTERED_CUSTOMERS_KEY, JSON.stringify(registered));
    const overrides = JSON.parse(localStorage.getItem(PASSWORD_OVERRIDES_KEY) || "{}");
    overrides[customer.accountId] = password;
    localStorage.setItem(PASSWORD_OVERRIDES_KEY, JSON.stringify(overrides));
    sessionStorage.setItem(SESSION_KEY, phone);
    location.assign(new URL("home.html", document.baseURI));
  });

  [
    ["#register-name", "#register-name-error"],
    ["#register-phone", "#register-phone-error"],
    ["#register-password", "#register-password-error"],
    ["#register-confirm-password", "#register-confirm-password-error"]
  ].forEach(([inputSelector, errorSelector]) => {
    const input = document.querySelector(inputSelector);
    const fieldError = document.querySelector(errorSelector);
    const clearError = () => {
      setFormFieldError(input, fieldError);
      if (inputSelector === "#register-phone" && registrationMessage.classList.contains("is-error")) {
        registrationMessage.hidden = true;
        registrationMessage.classList.remove("is-error");
      }
    };
    input.addEventListener("focus", clearError);
    input.addEventListener("input", clearError);
  });
}

function initializeProfile() {
  const phone = sessionStorage.getItem(SESSION_KEY);
  const account = accounts.find((item) => item.phone === phone);
  const form = document.querySelector("#profile-form");
  if (!account || !form) {
    location.replace(new URL("index.html", document.baseURI));
    return;
  }

  form.elements.namedItem("name").value = account.name || "";
  form.elements.namedItem("phone").value = account.phone;

  document.querySelectorAll("[data-password-toggle]").forEach((button) => {
    const targetInput = document.querySelector(`#${button.dataset.passwordToggle}`);
    if (!targetInput) return;
    const syncToggleVisibility = () => {
      const hasValue = targetInput.value.length > 0;
      button.hidden = !hasValue;
      if (!hasValue) {
        targetInput.type = "password";
        button.setAttribute("aria-label", "Hiện mật khẩu");
        button.setAttribute("aria-pressed", "false");
        button.classList.remove("is-visible");
      }
    };
    syncToggleVisibility();
    targetInput.addEventListener("input", syncToggleVisibility);
    button.addEventListener("click", () => {
      const showingPassword = targetInput.type === "password";
      targetInput.type = showingPassword ? "text" : "password";
      button.setAttribute("aria-label", showingPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu");
      button.setAttribute("aria-pressed", String(showingPassword));
      button.classList.toggle("is-visible", showingPassword);
    });
  });

  const passwordForm = document.querySelector("#password-form");
  const passwordMessage = document.querySelector("#password-message");
  if (passwordForm && passwordMessage) {
    passwordForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(passwordForm);
      const currentPassword = String(data.get("currentPassword") || "");
      const newPassword = String(data.get("newPassword") || "");
      const confirmPassword = String(data.get("confirmPassword") || "");
      passwordMessage.hidden = true;
      if (currentPassword !== accountPassword(account)) {
        passwordMessage.textContent = "Mật khẩu hiện tại chưa chính xác.";
        passwordMessage.hidden = false;
        return;
      }
      if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
        passwordMessage.textContent = "Mật khẩu mới phải có ít nhất 8 ký tự, gồm cả chữ cái và chữ số.";
        passwordMessage.hidden = false;
        return;
      }
      if (newPassword !== confirmPassword) {
        passwordMessage.textContent = "Mật khẩu xác nhận không khớp.";
        passwordMessage.hidden = false;
        return;
      }
      const passwordOverrides = JSON.parse(localStorage.getItem(PASSWORD_OVERRIDES_KEY) || "{}");
      passwordOverrides[account.accountId] = newPassword;
      localStorage.setItem(PASSWORD_OVERRIDES_KEY, JSON.stringify(passwordOverrides));
      passwordForm.reset();
      passwordForm.querySelectorAll("[data-password-toggle]").forEach((button) => {
        const targetInput = document.querySelector(`#${button.dataset.passwordToggle}`);
        if (targetInput) targetInput.type = "password";
        button.hidden = true;
        button.setAttribute("aria-label", "Hiện mật khẩu");
        button.setAttribute("aria-pressed", "false");
        button.classList.remove("is-visible");
      });
      passwordMessage.textContent = "Mật khẩu đã được cập nhật thành công.";
      passwordMessage.hidden = false;
    });
  }

  // Initialize Sổ địa chỉ nếu là khách hàng
  if (account.role === "customer") {
    const profileLayout = document.querySelector(".profile-layout");
    const addressCard = document.querySelector("#address-book-card");
    const addressList = document.querySelector("#address-list");
    const addAddressForm = document.querySelector("#add-address-form");
    const addressMessage = document.querySelector("#address-message");
    profileLayout?.classList.add("has-address-book");

    function openAddressOptionsModal(addresses, index, recipient) {
      const backdrop = makeElement("div", "modal-backdrop");
      const modal = makeElement("div", "modal-content");
      let autoCloseTimer = null;
      const closeModal = () => {
        if (autoCloseTimer) window.clearTimeout(autoCloseTimer);
        backdrop.remove();
      };
      const fullText = [recipient.name, recipient.phone, recipient.address].filter(Boolean).join(" · ");
      modal.append(
        makeElement("h3", "", "Tùy chọn địa chỉ"),
        makeElement("p", "", fullText)
      );
      if (index === 0) {
        modal.append(makeElement("span", "default-badge", "Địa chỉ mặc định"));
      }
      const btnGroup = makeElement("div", "modal-buttons");
      const cancelBtn = makeElement("button", "button", "Hủy");
      cancelBtn.type = "button";
      cancelBtn.addEventListener("click", closeModal);

      const deleteBtn = makeElement("button", "button button-outline-danger", "Xóa địa chỉ");
      deleteBtn.type = "button";
      deleteBtn.addEventListener("click", () => {
        addresses.splice(index, 1);
        localStorage.setItem(`${CUSTOMER_ADDRESSES_KEY_PREFIX}${account.phone}`, JSON.stringify(addresses));
        renderAddressBook();
        modal.replaceChildren();
        const notice = makeElement("p", "modal-success-notice", "Đã xóa địa chỉ khỏi danh sách.");
        notice.setAttribute("role", "status");
        modal.append(makeElement("h3", "", "Xóa thành công"), notice);
        autoCloseTimer = window.setTimeout(closeModal, 3000);
      });

      btnGroup.append(cancelBtn, deleteBtn);

      if (index !== 0) {
        const setDefaultBtn = makeElement("button", "button button-primary", "Đặt làm mặc định");
        setDefaultBtn.type = "button";
        setDefaultBtn.addEventListener("click", () => {
          const [selected] = addresses.splice(index, 1);
          addresses.unshift(selected);
          localStorage.setItem(`${CUSTOMER_ADDRESSES_KEY_PREFIX}${account.phone}`, JSON.stringify(addresses));
          renderAddressBook();
          modal.replaceChildren();
          const notice = makeElement("p", "modal-success-notice", "Đã đặt địa chỉ này làm địa chỉ mặc định.");
          notice.setAttribute("role", "status");
          modal.append(makeElement("h3", "", "Cập nhật thành công"), notice);
          autoCloseTimer = window.setTimeout(closeModal, 3000);
        });
        btnGroup.append(setDefaultBtn);
      }

      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal();
      });
      modal.append(btnGroup);
      backdrop.append(modal);
      document.body.append(backdrop);
    }

    function renderAddressBook() {
      if (!addressCard || !addressList) return;
      addressCard.hidden = false;
      addressList.replaceChildren();
      const addresses = storedArray(`${CUSTOMER_ADDRESSES_KEY_PREFIX}${account.phone}`, "Saved customer addresses");
      if (addresses.length === 0) {
        addressList.append(makeElement("p", "empty-state", "Chưa có địa chỉ nhận hàng nào được lưu."));
        return;
      }
      addresses.forEach((addr, index) => {
        const recipient = normalizeSavedRecipient(addr, { name: account.name, phone: account.phone });
        const item = makeElement("div", `address-card${index === 0 ? " is-default" : ""}`);
        item.tabIndex = 0;
        item.setAttribute("role", "button");
        item.setAttribute("aria-label", `Tùy chọn địa chỉ ${recipient.address}`);
        const info = makeElement("div", "address-card-info");
        info.append(
          makeElement(
            "div",
            "address-card-text",
            [recipient.name, recipient.phone, recipient.address]
              .filter(Boolean)
              .join(" · "),
          ),
        );
        if (index === 0) {
          info.append(makeElement("span", "default-badge", "Địa chỉ mặc định"));
        }
        item.append(info);
        item.addEventListener("click", () => {
          openAddressOptionsModal(addresses, index, recipient);
        });
        item.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openAddressOptionsModal(addresses, index, recipient);
          }
        });
        addressList.append(item);
      });
    }

    if (addAddressForm) {
      addAddressForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = addAddressForm.elements.namedItem("newAddress");
        const newAddr = String(input.value).trim();
        if (newAddr.length < 5) {
          if (addressMessage) {
            addressMessage.textContent = "Vui lòng nhập địa chỉ cụ thể hơn (tối thiểu 5 ký tự).";
            addressMessage.hidden = false;
          }
          return;
        }
        const addresses = storedArray(`${CUSTOMER_ADDRESSES_KEY_PREFIX}${account.phone}`, "Saved customer addresses");
        if (addresses.some((address) => normalizeSavedRecipient(address, { name: account.name, phone: account.phone }).address === newAddr)) {
          if (addressMessage) {
            addressMessage.textContent = "Địa chỉ này đã có trong danh sách.";
            addressMessage.hidden = false;
          }
          return;
        }
        addresses.push(newAddr);
        localStorage.setItem(`${CUSTOMER_ADDRESSES_KEY_PREFIX}${account.phone}`, JSON.stringify(addresses));
        input.value = "";
        if (addressMessage) {
          addressMessage.textContent = "Đã thêm địa chỉ mới thành công.";
          addressMessage.hidden = false;
        }
        renderAddressBook();
      });
    }

    renderAddressBook();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const name = String(formData.get("name")).trim();
    const updatedPhone = String(formData.get("phone")).replace(/[\s()-]/g, "");
    const message = document.querySelector("#profile-message");
    if (name.length < 2 || !/^\d{10,11}$/.test(updatedPhone)) {
      message.textContent = "Vui lòng nhập họ tên và số điện thoại hợp lệ.";
      message.hidden = false;
      return;
    }
    if (accounts.some((item) => item.phone === updatedPhone && item.accountId !== account.accountId)) {
      message.textContent = "Số điện thoại này đã được tài khoản khác sử dụng.";
      message.hidden = false;
      return;
    }

    const overrides = JSON.parse(localStorage.getItem(ACCOUNT_OVERRIDES_KEY) || "{}");
    overrides[account.accountId] = { name, phone: updatedPhone };
    localStorage.setItem(ACCOUNT_OVERRIDES_KEY, JSON.stringify(overrides));

    if (account.role === "customer") {
      const registered = storedArray(REGISTERED_CUSTOMERS_KEY, "Saved demo customer accounts");
      const registeredAccount = registered.find((item) => item.accountId === account.accountId || (!item.accountId && item.phone === phone));
      if (registeredAccount) {
        registeredAccount.accountId = account.accountId;
        registeredAccount.name = name;
        registeredAccount.phone = updatedPhone;
        localStorage.setItem(REGISTERED_CUSTOMERS_KEY, JSON.stringify(registered));
      }
    }

    const updateStoredRecords = (key, description, predicate, update) => {
      const records = storedArray(key, description);
      records.forEach((record) => {
        if (predicate(record)) update(record);
      });
      localStorage.setItem(key, JSON.stringify(records));
    };
    updateStoredRecords(
      CUSTOMER_ORDERS_KEY,
      "Saved demo orders",
      (record) => record.customerPhone === phone,
      (record) => {
        record.customerPhone = updatedPhone;
        record.customerName = name;
      }
    );
    updateStoredRecords(
      CUSTOMER_REVIEWS_KEY,
      "Saved demo reviews",
      (record) => record.customerPhone === phone,
      (record) => {
        record.customerPhone = updatedPhone;
        record.customerName = name;
      }
    );
    updateStoredRecords(
      CUSTOMER_CONTACTS_KEY,
      "Saved customer contacts",
      (record) => record.phone === phone,
      (record) => {
        record.phone = updatedPhone;
        record.customerName = name;
      }
    );
    if (account.role === "customer" && updatedPhone !== phone) {
      saveCustomerCart(updatedPhone, getCustomerCart(phone));
      localStorage.removeItem(customerCartKey(phone));
      const oldAddressKey = `${CUSTOMER_ADDRESSES_KEY_PREFIX}${phone}`;
      const newAddressKey = `${CUSTOMER_ADDRESSES_KEY_PREFIX}${updatedPhone}`;
      if (localStorage.getItem(oldAddressKey)) {
        localStorage.setItem(newAddressKey, localStorage.getItem(oldAddressKey));
        localStorage.removeItem(oldAddressKey);
      }
    }
    if (localStorage.getItem(REMEMBERED_PHONE_KEY) === phone) {
      localStorage.setItem(REMEMBERED_PHONE_KEY, updatedPhone);
    }
    sessionStorage.setItem(SESSION_KEY, updatedPhone);
    account.phone = updatedPhone;
    account.name = name;
    message.textContent = "Thông tin tài khoản đã được cập nhật.";
    message.hidden = false;
  });
}

function initializeContactForm(account) {
  const form = document.querySelector("#contact-form");
  const message = document.querySelector("#contact-message");
  const status = document.querySelector("#contact-status");
  const nameEl = document.querySelector("#contact-customer-name");
  const phoneEl = document.querySelector("#contact-customer-phone");
  if (nameEl) nameEl.textContent = account.name || "Khách hàng";
  if (phoneEl) phoneEl.textContent = account.phone;

  form.addEventListener("input", () => {
    if (status) status.hidden = true;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const subject = String(formData.get("subject"));
    const content = String(formData.get("content")).trim();
    if (!content) return;

    const contacts = storedArray(CUSTOMER_CONTACTS_KEY, "Saved customer contacts");
    contacts.unshift({
      id: `LH${Date.now()}`,
      customerName: account.name || "Khách hàng",
      phone: account.phone,
      subject,
      content,
      createdAt: new Date().toISOString()
    });
    localStorage.setItem(CUSTOMER_CONTACTS_KEY, JSON.stringify(contacts));
    form.reset();
    if (message) {
      message.textContent = "Cảm ơn bạn đã gửi liên hệ. Bộ phận CSKH sẽ phản hồi sớm nhất.";
      message.hidden = false;
    }
  });
}

function renderFlowerProducts(account) {
  const grid = document.querySelector("#products-grid");
  const toolbar = document.querySelector(".product-toolbar");
  const categoryList = document.querySelector("#product-categories");
  const categoryButton = document.querySelector("#product-category-toggle");
  const search = document.querySelector("#product-search");
  const count = document.querySelector("#product-count");
  const isCustomer = account?.role === "customer";
  const updateStickyToolbar = () => {
    const nav = document.querySelector(".main-nav");
    const navBottom = nav ? nav.getBoundingClientRect().bottom : 0;
    toolbar.style.top = `${navBottom}px`;
    toolbar.classList.toggle("is-stuck", toolbar.getBoundingClientRect().top <= navBottom + 1);
  };
  window.addEventListener("scroll", updateStickyToolbar, { passive: true });
  window.addEventListener("resize", updateStickyToolbar, { passive: true });
  updateStickyToolbar();
  const params = new URLSearchParams(location.search);
  search.value = params.get("q") || "";
  let selectedGroup = ["hoa", "phu-kien"].includes(params.get("group")) ? params.get("group") : "";
  let selectedCategory = params.get("category") || "";
  const searchField = search.closest(".product-search-field");
  const suggestions = makeElement("div", "product-search-suggestions");
  suggestions.setAttribute("role", "listbox");
  suggestions.hidden = true;
  search.setAttribute("aria-autocomplete", "list");
  search.setAttribute("aria-controls", "product-search-suggestions");
  search.setAttribute("aria-expanded", "false");
  suggestions.id = "product-search-suggestions";
  searchField.append(suggestions);

  document.querySelector("#shopping-note").textContent = isCustomer
    ? "Hoa và phụ kiện được bán theo đơn vị ghi trên từng sản phẩm. Số lượng giỏ hàng được lưu cho tài khoản của bạn."
    : "Bạn có thể xem danh mục sản phẩm miễn phí. Đăng nhập bằng tài khoản khách hàng để thêm vào giỏ.";
  document.querySelector("#shopping-login-link").hidden = isCustomer;

  function drawCategories() {
    categoryList.replaceChildren();
    const groups = [
      { id: "hoa", label: "Hoa" },
      { id: "phu-kien", label: "Phụ kiện" }
    ];
    const activeFlowers = flowers.filter((product) => !isProductDiscontinued(product));
    const categories = [...new Set(activeFlowers
      .filter((product) => !selectedGroup || product.group === selectedGroup)
      .map((product) => product.category))];
    if (!categories.includes(selectedCategory)) selectedCategory = "";
    const currentGroup = groups.find((group) => group.id === selectedGroup);
    categoryButton.setAttribute("aria-label", selectedCategory
      ? `Danh mục sản phẩm: ${selectedCategory}`
      : currentGroup ? `Danh mục sản phẩm: ${currentGroup.label}` : "Chọn danh mục sản phẩm");
    const addCategoryOption = (label, { group = "", category = "" } = {}) => {
      const option = makeElement("button", `product-category-option${category ? " product-category-option--child" : ""}`, label);
      option.type = "button";
      option.setAttribute("aria-pressed", String(selectedGroup === group && selectedCategory === category));
      option.addEventListener("click", () => {
        selectedGroup = group;
        selectedCategory = category;
        drawCategories();
        drawProducts();
        categoryList.hidden = true;
        categoryButton.setAttribute("aria-expanded", "false");
      });
      categoryList.append(option);
    };
    addCategoryOption("Tất cả sản phẩm");
    groups.forEach((group) => {
      const groupCategories = [...new Set(activeFlowers
        .filter((product) => product.group === group.id)
        .map((product) => product.category))];
      addCategoryOption(group.label, { group: group.id });
      groupCategories.forEach((category) => {
        addCategoryOption(category, { group: group.id, category });
      });
    });
  }

  categoryButton.addEventListener("click", () => {
    const expanded = categoryButton.getAttribute("aria-expanded") === "true";
    categoryButton.setAttribute("aria-expanded", String(!expanded));
    categoryList.hidden = expanded;
  });
  document.addEventListener("click", (event) => {
    if (!categoryList.contains(event.target) && !categoryButton.contains(event.target)) {
      categoryList.hidden = true;
      categoryButton.setAttribute("aria-expanded", "false");
    }
  });

  function drawProducts() {
    grid.replaceChildren();
    const query = search.value.trim().toLocaleLowerCase("vi");
    const visibleProducts = flowers.filter((product) => {
      if (isProductDiscontinued(product)) return false;
      const matchesGroup = !selectedGroup || product.group === selectedGroup;
      const matchesCategory = !selectedCategory || product.category === selectedCategory;
      const matchesQuery = !query || `${product.name} ${product.category} ${product.variety} ${product.description}`.toLocaleLowerCase("vi").includes(query);
      return matchesGroup && matchesCategory && matchesQuery;
    });

    count.textContent = `${visibleProducts.length} sản phẩm`;

    visibleProducts.forEach((product) => {
      const card = makeElement("article", "flower-card");
      const detailUrl = `pages/customer/customer-product-detail.html?id=${encodeURIComponent(product.id)}`;
      card.tabIndex = 0;
      card.setAttribute("role", "link");
      card.setAttribute("aria-label", `Xem chi tiết ${product.name}`);
      card.addEventListener("click", (event) => {
        if (event.target.closest("a, button, input, select, textarea")) return;
        location.assign(new URL(detailUrl, document.baseURI));
      });
      card.addEventListener("keydown", (event) => {
        if (event.target !== card || !["Enter", " "].includes(event.key)) return;
        event.preventDefault();
        location.assign(new URL(detailUrl, document.baseURI));
      });
      const art = makeElement("div", `flower-art flower-art--${product.style}`, product.symbol);
      art.setAttribute("aria-hidden", "true");
      art.setAttribute("role", "img");
      art.setAttribute("aria-label", product.name);
      const details = makeElement("div", "flower-details");
      details.append(
        makeElement("p", "flower-category-label", product.category),
        makeElement("h2", "", product.name),
        makeElement("p", "flower-variety", `${product.group === "hoa" ? "Giống" : "Loại"}: ${product.variety}`),
        makeElement("p", "flower-description", product.description)
      );
      const stock = makeElement("p", "flower-stock", `Còn ${product.stock} ${product.unit}`);
      const price = makeElement("p", "flower-price", `${currency.format(product.price)} / ${product.unit}`);
      details.append(stock, price);
      const detailLink = makeElement("a", "product-detail-link", "Xem chi tiết");
      detailLink.href = detailUrl;
      details.append(detailLink);
      card.append(art, details);
      grid.append(card);
    });

    if (visibleProducts.length === 0) {
      grid.append(makeElement("p", "empty-state", "Không tìm thấy sản phẩm phù hợp với bộ lọc hiện tại."));
    }
  }

  function drawSearchSuggestions() {
    const query = search.value.trim().toLocaleLowerCase("vi");
    suggestions.replaceChildren();
    if (!query) {
      suggestions.hidden = true;
      search.setAttribute("aria-expanded", "false");
      return;
    }
    const matches = flowers
      .filter((product) => !isProductDiscontinued(product))
      .filter((product) => `${product.name} ${product.category} ${product.variety} ${product.description}`
        .toLocaleLowerCase("vi").includes(query))
      .slice(0, 6);
    if (!matches.length) {
      suggestions.append(makeElement("p", "nav-search-empty", "Không tìm thấy sản phẩm phù hợp."));
      suggestions.hidden = false;
      search.setAttribute("aria-expanded", "true");
      return;
    }
    matches.forEach((product) => {
      const suggestion = makeElement("button", "nav-search-suggestion");
      suggestion.type = "button";
      suggestion.setAttribute("role", "option");
      suggestion.append(
        makeElement("span", `nav-search-suggestion-art flower-art--${product.style}`, product.symbol),
        makeElement("span", "nav-search-suggestion-details", product.name)
      );
      suggestion.addEventListener("click", () => {
        const detailUrl = new URL("pages/customer/customer-product-detail.html", document.baseURI);
        detailUrl.searchParams.set("id", product.id);
        location.assign(detailUrl);
      });
      suggestions.append(suggestion);
    });
    suggestions.hidden = false;
    search.setAttribute("aria-expanded", "true");
  }

  drawCategories();
  search.addEventListener("input", () => {
    drawProducts();
    drawSearchSuggestions();
  });
  search.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      suggestions.replaceChildren();
      suggestions.hidden = true;
      search.setAttribute("aria-expanded", "false");
      search.blur();
    }
    if (event.key === "Enter") {
      suggestions.hidden = true;
      search.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("click", (event) => {
    if (!searchField.contains(event.target)) {
      suggestions.hidden = true;
      search.setAttribute("aria-expanded", "false");
    }
  });
  drawProducts();
}

function showActionNoticeModal({ title, message, variant = "success", durationMs = 3000 }) {
  document.querySelectorAll(".modal-backdrop--notice").forEach((el) => el.remove());
  const backdrop = makeElement("div", "modal-backdrop modal-backdrop--notice");
  const modal = makeElement("div", "modal-content");
  const noticeClass = variant === "error" ? "modal-error-notice" : "modal-success-notice";
  const notice = makeElement("p", noticeClass, message);
  notice.setAttribute("role", variant === "error" ? "alert" : "status");
  modal.append(
    makeElement("h3", "", title),
    notice
  );
  let autoCloseTimer = null;
  const closeModal = () => {
    if (autoCloseTimer) window.clearTimeout(autoCloseTimer);
    backdrop.remove();
  };
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) closeModal();
  });
  backdrop.append(modal);
  document.body.append(backdrop);
  autoCloseTimer = window.setTimeout(closeModal, durationMs);
}

function addFlowerToCart(account, flower, quantity, message) {
  if (message) message.hidden = true;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > flower.stock) {
    showActionNoticeModal({
      title: "Số lượng không hợp lệ",
      message: `Số lượng "${flower.name}" phải từ 1 đến ${flower.stock} ${flower.unit}.`,
      variant: "error"
    });
    return false;
  }
  const cart = getCustomerCart(account.phone);
  const item = cart.find((entry) => entry.id === flower.id);
  if (item && item.quantity + quantity > flower.stock) {
    showActionNoticeModal({
      title: "Không thể thêm vào giỏ hàng",
      message: `Giỏ hàng đã có ${item.quantity} ${flower.unit} "${flower.name}"; số lượng tồn hiện tại là ${flower.stock} ${flower.unit}.`,
      variant: "error"
    });
    return false;
  }
  if (item) {
    item.quantity += quantity;
  } else {
    cart.push({ id: flower.id, name: flower.name, price: flower.price, unit: flower.unit, quantity });
  }
  saveCustomerCart(account.phone, cart);
  updateCartCount(account.phone);
  showActionNoticeModal({
    title: "Thêm vào giỏ hàng thành công",
    message: `Đã thêm ${quantity} ${flower.unit} "${flower.name}" vào giỏ hàng.`,
    variant: "success"
  });
  return true;
}

function renderProductDetail(account) {
  const product = flowers.find((flower) => flower.id === new URLSearchParams(location.search).get("id"));
  const content = document.querySelector("#product-detail");
  if (!product) {
    content.append(
      makeElement("div", "empty-state", "Không tìm thấy sản phẩm."),
      Object.assign(makeElement("a", "button button-primary", "Quay lại sản phẩm"), { href: "pages/customer/customer-products.html" })
    );
    return;
  }

  const breadcrumb = document.querySelector("#product-breadcrumb");
  breadcrumb.append(makeElement("span", "", product.name));
  document.title = `${product.name} | Hoa Xinh`;
  const art = makeElement("div", `product-detail-art flower-art--${product.style}`, product.symbol);
  art.setAttribute("role", "img");
  art.setAttribute("aria-label", product.name);

  // Ratings calculation
  const allReviews = storedArray(CUSTOMER_REVIEWS_KEY, "Saved demo reviews").filter((r) => r.productId === product.id);
  const avgRating = allReviews.length
    ? (allReviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / allReviews.length).toFixed(1)
    : null;
  const ratingBadge = makeElement("div", "product-rating-badge");
  if (avgRating) {
    const starCount = Math.round(Number(avgRating));
    ratingBadge.append(
      makeElement("span", "product-rating-stars", "★".repeat(starCount) + "☆".repeat(5 - starCount)),
      makeElement("strong", "", `${avgRating} / 5`),
      makeElement("span", "product-rating-count", `(${allReviews.length} đánh giá)`)
    );
  } else {
    ratingBadge.append(
      makeElement("span", "product-rating-stars", "★★★★★"),
      makeElement("span", "product-rating-count", "(Chưa có đánh giá)")
    );
  }

  const info = makeElement("section", "product-detail-info");
  info.append(
    makeElement("p", "flower-category-label", product.category),
    makeElement("h1", "", product.name),
    ratingBadge,
    makeElement("p", "product-detail-variety", `${product.group === "hoa" ? "Giống hoa" : "Loại phụ kiện"}: ${product.variety}`),
    makeElement("p", "product-detail-price", `${currency.format(product.price)} / ${product.unit}`),
    makeElement("p", "flower-stock", `Còn ${product.stock} ${product.unit}`),
    makeElement("p", "product-detail-description", product.description)
  );
  const formMessage = makeElement("p", "contact-status");
  formMessage.setAttribute("role", "status");
  formMessage.hidden = true;
  const actions = makeElement("div", "product-detail-actions");
  if (isProductDiscontinued(product)) {
    actions.append(makeElement("p", "flower-stock-empty", "Sản phẩm đã ngừng kinh doanh"));
  } else if (account?.role === "customer" && product.stock > 0) {
    const quantityRow = makeElement("div", "product-quantity-row");
    const quantityLabel = makeElement("label", "", "Số lượng:");
    const quantity = document.createElement("input");
    quantity.type = "number";
    quantity.min = "1";
    quantity.max = String(product.stock);
    quantity.value = "1";
    quantity.name = "quantity";
    quantity.id = "product-quantity";
    quantity.setAttribute("aria-label", `Số lượng ${product.name}`);
    quantityLabel.htmlFor = quantity.id;
    const decrement = makeElement("button", "quantity-stepper", "-");
    decrement.type = "button";
    decrement.setAttribute("aria-label", "Giảm số lượng");
    const increment = makeElement("button", "quantity-stepper", "+");
    increment.type = "button";
    increment.setAttribute("aria-label", "Tăng số lượng");
    const updateStepperState = () => {
      const amount = Number(quantity.value);
      decrement.disabled = !Number.isInteger(amount) || amount <= 1;
      increment.disabled = !Number.isInteger(amount) || amount >= product.stock;
    };
    decrement.addEventListener("click", () => {
      quantity.value = String(Math.max(1, Number(quantity.value) - 1));
      updateStepperState();
    });
    increment.addEventListener("click", () => {
      quantity.value = String(Math.min(product.stock, Number(quantity.value) + 1));
      updateStepperState();
    });
    quantity.addEventListener("input", () => {
      const typed = Number(quantity.value);
      if (Number.isFinite(typed) && typed > product.stock) {
        quantity.value = String(product.stock);
        formMessage.textContent = `Số lượng "${product.name}" vượt tồn kho hiện tại nên đã được đưa về mức tối đa (${product.stock} ${product.unit}).`;
        formMessage.hidden = false;
      } else if (Number.isInteger(typed) && typed >= 1) {
        formMessage.hidden = true;
      }
      updateStepperState();
    });
    quantityRow.append(quantityLabel, decrement, quantity, increment);
    const purchaseButtons = makeElement("div", "product-purchase-buttons");
    const addButton = makeElement("button", "button product-add-button");
    addButton.type = "button";
    addButton.setAttribute("aria-label", "Thêm vào giỏ hàng");
    addButton.title = "Thêm vào giỏ hàng";
    addButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><circle cx="18" cy="17" r="4" fill="#fff"/><path d="M18 14.8v4.4m-2.2-2.2h4.4"/></svg>';
    addButton.addEventListener("click", () => {
      addFlowerToCart(account, product, Number(quantity.value), formMessage);
    });
    const buyButton = makeElement("button", "button product-buy-button", "Mua ngay");
    buyButton.type = "button";
    buyButton.addEventListener("click", () => {
      const amount = Number(quantity.value);
      if (!Number.isInteger(amount) || amount < 1 || amount > product.stock) {
        formMessage.hidden = true;
        showActionNoticeModal({
          title: "Số lượng không hợp lệ",
          message: `Số lượng "${product.name}" phải từ 1 đến ${product.stock} ${product.unit}.`,
          variant: "error"
        });
        return;
      }
      const checkout = new URL("pages/customer/customer-place-order.html", document.baseURI);
      checkout.searchParams.set("buyNow", product.id);
      checkout.searchParams.set("quantity", String(amount));
      location.assign(checkout);
    });
    purchaseButtons.append(buyButton, addButton);
    actions.append(quantityRow, purchaseButtons);
  } else if (account?.role === "customer") {
    actions.append(makeElement("p", "flower-stock-empty", "Tạm hết hàng"));
  } else {
    const loginLink = makeElement("a", "button button-primary", "Đăng nhập để mua");
    loginLink.href = "index.html";
    actions.append(loginLink);
  }
  info.append(formMessage, actions);
  const meta = makeElement("p", "product-detail-category", `Danh mục: ${product.category}`);
  const layout = makeElement("section", "product-detail-layout");
  layout.setAttribute("aria-label", `Chi tiết ${product.name}`);
  layout.append(art, info);
  content.append(layout, meta);

  // Cross-sell & Related Products Section (1-click navigation)
  const relatedSection = makeElement("section", "product-related-section");
  relatedSection.append(makeElement("h2", "", product.group === "hoa" ? "Gợi ý phụ kiện cắm hoa & Sản phẩm liên quan" : "Hoa tươi phối kèm phụ kiện"));
  const relatedGrid = makeElement("div", "related-grid");
  let relatedItems = [];
  if (product.group === "hoa") {
    const accessories = flowers.filter((f) => !isProductDiscontinued(f) && f.group === "phu-kien").slice(0, 2);
    const otherFlowers = flowers.filter((f) => !isProductDiscontinued(f) && f.group === "hoa" && f.id !== product.id).slice(0, 2);
    relatedItems = [...accessories, ...otherFlowers];
  } else {
    relatedItems = flowers.filter((f) => !isProductDiscontinued(f) && f.group === "hoa").slice(0, 4);
  }
  relatedItems.forEach((rel) => {
    const card = makeElement("a", "related-card");
    card.href = `pages/customer/customer-product-detail.html?id=${encodeURIComponent(rel.id)}`;
    const cardArt = makeElement("span", `related-card-art flower-art--${rel.style}`, rel.symbol);
    card.append(
      cardArt,
      makeElement("span", "related-card-title", rel.name),
      makeElement("span", "related-card-price", `${currency.format(rel.price)} / ${rel.unit}`)
    );
    relatedGrid.append(card);
  });
  relatedSection.append(relatedGrid);
  content.append(relatedSection);

  // Customer Reviews on Product Detail
  const reviewsSection = makeElement("section", "product-reviews-section");
  reviewsSection.append(makeElement("h2", "", `Đánh giá từ khách hàng (${allReviews.length})`));
  if (allReviews.length === 0) {
    reviewsSection.append(makeElement("p", "empty-state", "Chưa có nhận xét nào cho sản phẩm này. Hãy mua hoa để gửi đánh giá đầu tiên!"));
  } else {
    const list = makeElement("div", "product-reviews-list");
    allReviews.forEach((review) => {
      const item = makeElement("article", "product-review-item");
      const header = makeElement("div", "product-review-header");
      header.append(
        makeElement("span", "product-review-user", review.customerName || "Khách hàng"),
        makeElement("span", "product-review-date", review.createdAt ? new Date(review.createdAt).toLocaleDateString("vi-VN") : "")
      );
      const starRating = Number(review.rating || 5);
      const stars = makeElement("p", "review-stars", "★".repeat(starRating) + "☆".repeat(5 - starRating));
      const comment = makeElement("p", "product-review-comment", review.content || "");
      item.append(header, stars, comment);
      if (Array.isArray(review.images) && review.images.length) {
        const imgRow = makeElement("div", "review-image-preview product-review-images");
        imgRow.style.justifyContent = "flex-start";
        review.images.forEach((src, imgIdx) => {
          const thumb = makeElement("div", "review-image-thumb");
          if (String(src).startsWith("data:video/")) {
            const video = document.createElement("video");
            video.src = src;
            video.controls = true;
            thumb.append(video);
          } else {
            const img = document.createElement("img");
            img.src = src;
            img.alt = `Ảnh đánh giá ${product.name} ${imgIdx + 1}`;
            thumb.append(img);
          }
          imgRow.append(thumb);
        });
        item.append(imgRow);
      }
      list.append(item);
    });
    reviewsSection.append(list);
  }
  content.append(reviewsSection);
}

function renderCart(account, moduleView) {
  const cart = getCustomerCart(account.phone);
  moduleView.replaceChildren();

  function openCartDeleteConfirmModal({ title, message, confirmLabel, successMessage, onConfirm }) {
    const backdrop = makeElement("div", "modal-backdrop");
    const modal = makeElement("div", "modal-content");
    let autoCloseTimer = null;
    const closeModal = () => {
      if (autoCloseTimer) window.clearTimeout(autoCloseTimer);
      backdrop.remove();
    };
    modal.append(
      makeElement("h3", "", title),
      makeElement("p", "", message)
    );
    const btnGroup = makeElement("div", "modal-buttons");
    const cancelBtn = makeElement("button", "button", "Hủy");
    cancelBtn.type = "button";
    const confirmBtn = makeElement("button", "button button-outline-danger", confirmLabel);
    confirmBtn.type = "button";
    cancelBtn.addEventListener("click", closeModal);
    confirmBtn.addEventListener("click", () => {
      onConfirm();
      modal.replaceChildren();
      const notice = makeElement("p", "modal-success-notice", successMessage);
      notice.setAttribute("role", "status");
      modal.append(
        makeElement("h3", "", "Xóa thành công"),
        notice
      );
      autoCloseTimer = window.setTimeout(closeModal, 3000);
    });
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal();
    });
    btnGroup.append(cancelBtn, confirmBtn);
    modal.append(btnGroup);
    backdrop.append(modal);
    document.body.append(backdrop);
  }

  if (cart.length === 0) {
    const empty = makeElement("div", "empty-state");
    empty.append(
      makeElement("h2", "", "Giỏ hàng đang trống"),
      makeElement("p", "", "Chọn hoa hoặc phụ kiện để bắt đầu."),
      Object.assign(makeElement("a", "button button-primary", "Xem sản phẩm"), { href: "pages/customer/customer-products.html" })
    );
    moduleView.append(empty);
    return;
  }

  const cartSection = makeElement("section", "cart-content");
  const feedback = makeElement("p", "form-message");
  feedback.hidden = true;

  // Tự động đưa các sản phẩm vượt quá tồn kho hiện tại (còn hàng > 0) về đúng mức tối đa tồn kho
  let cartAutoAdjusted = false;
  cart.forEach((entry) => {
    const targetFlower = flowers.find((f) => f.id === entry.id);
    if (!isProductDiscontinued(targetFlower) && targetFlower.stock > 0 && entry.quantity > targetFlower.stock) {
      const previousQuantity = entry.quantity;
      entry.quantity = targetFlower.stock;
      entry.autoAdjustedFrom = previousQuantity;
      cartAutoAdjusted = true;
    }
  });
  if (cartAutoAdjusted) {
    saveCustomerCart(account.phone, cart);
    updateCartCount(account.phone);
  }

  const listHeader = makeElement("div", "cart-list-header");
  listHeader.append(makeElement("h2", "", "Sản phẩm trong giỏ hàng"));
  const list = makeElement("div", "cart-list");
  let selectionMode = false;
  const selectedItemIds = new Set();
  const selectionControls = makeElement("div", "cart-selection-controls");
  const selectAllLabel = makeElement("label", "cart-select-all");
  const selectAllInput = document.createElement("input");
  selectAllInput.type = "checkbox";
  selectAllInput.setAttribute("aria-label", "Chọn tất cả sản phẩm trong giỏ hàng");
  selectAllLabel.append(selectAllInput, makeElement("span", "", "Chọn tất cả"));
  const deleteSelectedButton = makeElement("button", "button button-outline-danger cart-delete-selected", "Xóa sản phẩm đã chọn (0)");
  deleteSelectedButton.type = "button";
  deleteSelectedButton.hidden = true;
  deleteSelectedButton.disabled = true;
  selectionControls.append(selectAllLabel, deleteSelectedButton);
  const updateSelectionControls = () => {
    list.querySelectorAll(".cart-item-select").forEach((label) => {
      label.hidden = !selectionMode;
    });
    const isAllSelected = cart.length > 0 && selectedItemIds.size === cart.length;
    selectAllInput.checked = isAllSelected;
    selectAllInput.indeterminate = selectedItemIds.size > 0 && selectedItemIds.size < cart.length;
    deleteSelectedButton.hidden = !selectionMode || selectedItemIds.size === 0;
    deleteSelectedButton.disabled = selectedItemIds.size === 0;
    deleteSelectedButton.textContent = isAllSelected
      ? `Xóa toàn bộ (${selectedItemIds.size})`
      : `Xóa sản phẩm đã chọn (${selectedItemIds.size})`;
  };
  selectAllInput.addEventListener("change", () => {
    selectedItemIds.clear();
    if (selectAllInput.checked) cart.forEach((item) => selectedItemIds.add(item.id));
    selectionMode = selectedItemIds.size > 0;
    list.querySelectorAll(".cart-item-checkbox").forEach((checkbox) => {
      checkbox.checked = selectAllInput.checked;
    });
    updateSelectionControls();
  });
  deleteSelectedButton.addEventListener("click", () => {
    if (selectedItemIds.size === 0) return;
    const deletedCount = selectedItemIds.size;
    const isDeleteAll = deletedCount === cart.length;
    openCartDeleteConfirmModal({
      title: isDeleteAll ? "Xác nhận xóa toàn bộ giỏ hàng" : "Xác nhận xóa sản phẩm đã chọn",
      message: isDeleteAll
        ? `Bạn có chắc chắn muốn xóa toàn bộ ${deletedCount} sản phẩm khỏi danh sách giỏ hàng không?`
        : `Bạn có chắc chắn muốn xóa ${deletedCount} sản phẩm đã chọn khỏi danh sách giỏ hàng không?`,
      confirmLabel: isDeleteAll ? "Xóa toàn bộ" : "Xóa sản phẩm đã chọn",
      successMessage: isDeleteAll
        ? `Đã xóa toàn bộ ${deletedCount} sản phẩm khỏi giỏ hàng.`
        : `Đã xóa ${deletedCount} sản phẩm đã chọn khỏi giỏ hàng.`,
      onConfirm: () => {
        const remainingItems = cart.filter((item) => !selectedItemIds.has(item.id));
        saveCustomerCart(account.phone, remainingItems);
        updateCartCount(account.phone);
        renderCart(account, moduleView);
      }
    });
  });
  let totalText;
  const getCartValidationIssues = () => {
    const discontinuedItems = [];
    const overStockItems = [];
    cart.forEach((entry) => {
      const targetFlower = flowers.find((f) => f.id === entry.id);
      if (isProductDiscontinued(targetFlower)) {
        discontinuedItems.push(entry);
      } else if (targetFlower.stock <= 0 || entry.quantity > targetFlower.stock) {
        overStockItems.push({ entry, stock: targetFlower.stock });
      }
    });
    return { discontinuedItems, overStockItems };
  };
  const updateCartSummary = () => {
    const validTotal = cart.reduce((sum, entry) => {
      const targetFlower = flowers.find((f) => f.id === entry.id);
      if (isProductDiscontinued(targetFlower)) return sum;
      return sum + entry.price * entry.quantity;
    }, 0);
    totalText.textContent = `Tạm tính: ${currency.format(validTotal)}`;
  };
  cart.forEach((item) => {
    const flower = flowers.find((entry) => entry.id === item.id);
    const isDiscontinued = isProductDiscontinued(flower);
    const availableStock = isDiscontinued ? 0 : Number(flower.stock || 0);
    const isOutOfStock = !isDiscontinued && availableStock <= 0;
    const wasAdjustedToMax =
      !isDiscontinued &&
      availableStock > 0 &&
      Number.isInteger(item.autoAdjustedFrom) &&
      item.autoAdjustedFrom > availableStock &&
      item.quantity === availableStock;

    const row = makeElement(
      "article",
      `cart-row${isDiscontinued ? " cart-row--discontinued" : (isOutOfStock || wasAdjustedToMax) ? " cart-row--overstock" : ""}`
    );
    const details = makeElement("div", "cart-row-details");
    const productHeading = makeElement("div", "cart-row-product-heading");
    const itemSelectLabel = makeElement("label", "cart-item-select");
    const itemCheckbox = document.createElement("input");
    itemCheckbox.type = "checkbox";
    itemCheckbox.className = "cart-item-checkbox";
    itemCheckbox.setAttribute("aria-label", `Chọn ${item.name} để xóa khỏi giỏ hàng`);
    itemCheckbox.addEventListener("change", () => {
      if (itemCheckbox.checked) selectedItemIds.add(item.id);
      else selectedItemIds.delete(item.id);
      selectionMode = selectedItemIds.size > 0;
      updateSelectionControls();
    });
    itemSelectLabel.append(itemCheckbox);
    productHeading.append(itemSelectLabel, makeElement("h3", "", item.name));
    if (isDiscontinued) {
      productHeading.append(makeElement("span", "cart-item-badge cart-item-badge--discontinued", "Đã ngừng kinh doanh"));
    } else if (isOutOfStock) {
      productHeading.append(makeElement("span", "cart-item-badge cart-item-badge--overstock", "Tạm hết hàng"));
    } else if (wasAdjustedToMax) {
      productHeading.append(makeElement("span", "cart-item-badge cart-item-badge--overstock", `Tối đa tồn kho (${availableStock})`));
    }
    details.append(productHeading, makeElement("p", "", `${currency.format(item.price)} / ${item.unit}`));
    let rowAdjustNote = null;
    if (isDiscontinued) {
      details.append(
        makeElement(
          "p",
          "cart-item-warning",
          "Sản phẩm này hiện đã ngừng kinh doanh. Vui lòng xóa khỏi giỏ hàng trước khi đặt mua."
        )
      );
    } else if (isOutOfStock) {
      details.append(
        makeElement(
          "p",
          "cart-item-warning",
          "Sản phẩm hiện đã hết hàng trong kho. Vui lòng xóa khỏi giỏ hàng."
        )
      );
    } else if (wasAdjustedToMax) {
      rowAdjustNote = makeElement(
        "p",
        "cart-item-warning cart-item-warning--adjusted",
        `Số lượng trước đó (${item.autoAdjustedFrom} ${item.unit}) vượt tồn kho hiện tại nên đã được tự động đưa về mức tối đa ${availableStock} ${item.unit}.`
      );
      details.append(rowAdjustNote);
    }
    const quantityControl = makeElement("div", "cart-quantity-control");
    const decrement = makeElement("button", "quantity-stepper", "-");
    decrement.type = "button";
    decrement.setAttribute("aria-label", `Giảm số lượng ${item.name}`);
    const quantity = document.createElement("input");
    quantity.type = "number";
    quantity.min = isDiscontinued || availableStock <= 0 ? "0" : "1";
    quantity.max = String(Math.max(availableStock, 0));
    quantity.value = String(item.quantity);
    quantity.setAttribute("aria-label", `Số lượng ${item.name}`);
    const increment = makeElement("button", "quantity-stepper", "+");
    increment.type = "button";
    increment.setAttribute("aria-label", `Tăng số lượng ${item.name}`);
    const lineTotal = makeElement(
      "strong",
      "cart-line-total",
      isDiscontinued ? "Ngừng bán" : currency.format(item.price * item.quantity)
    );
    if (isDiscontinued || availableStock <= 0) {
      decrement.disabled = true;
      quantity.disabled = true;
      increment.disabled = true;
    } else {
      const syncQuantity = ({ commitEmpty = false } = {}) => {
        const rawValue = quantity.value.trim();
        if (rawValue === "" && !commitEmpty) return;
        let nextQuantity = rawValue === "" ? NaN : Number(rawValue);
        let clampedToMax = false;
        if (Number.isFinite(nextQuantity) && nextQuantity > availableStock) {
          nextQuantity = availableStock;
          quantity.value = String(availableStock);
          clampedToMax = true;
        }
        if (!Number.isInteger(nextQuantity) || nextQuantity < 1) {
          nextQuantity = 1;
          quantity.value = "1";
          feedback.hidden = true;
          showActionNoticeModal({
            title: "Số lượng không hợp lệ",
            message: `Số lượng "${item.name}" tối thiểu là 1 ${item.unit}.`,
            variant: "error"
          });
        }
        delete item.autoAdjustedFrom;
        if (clampedToMax) {
          row.classList.add("cart-row--overstock");
          if (!row.querySelector(".cart-item-badge--overstock")) {
            productHeading.append(makeElement("span", "cart-item-badge cart-item-badge--overstock", `Tối đa tồn kho (${availableStock})`));
          }
          if (!rowAdjustNote) {
            rowAdjustNote = makeElement("p", "cart-item-warning cart-item-warning--adjusted", "");
            details.append(rowAdjustNote);
          }
          rowAdjustNote.textContent = `Số lượng vượt tồn kho hiện tại nên đã được tự động đưa về mức tối đa ${availableStock} ${item.unit}.`;
          showActionNoticeModal({
            title: "Đã điều chỉnh số lượng",
            message: `Số lượng "${item.name}" vượt tồn kho hiện tại nên đã được đưa về mức tối đa ${availableStock} ${item.unit}.`,
            variant: "error"
          });
        } else if (rowAdjustNote) {
          rowAdjustNote.remove();
          rowAdjustNote = null;
          row.classList.remove("cart-row--overstock");
          row.querySelector(".cart-item-badge--overstock")?.remove();
        }
        item.quantity = nextQuantity;
        saveCustomerCart(account.phone, cart);
        updateCartCount(account.phone);
        lineTotal.textContent = currency.format(item.price * nextQuantity);
        feedback.hidden = true;
        updateCartSummary();
      };
      const updateStepperState = () => {
        const amount = Number(quantity.value);
        decrement.disabled = !Number.isInteger(amount) || amount <= 1;
        increment.disabled = !Number.isInteger(amount) || amount >= availableStock;
      };
      decrement.addEventListener("click", () => {
        quantity.value = String(Math.max(1, Number(quantity.value) - 1));
        updateStepperState();
        syncQuantity({ commitEmpty: true });
      });
      increment.addEventListener("click", () => {
        quantity.value = String(Math.min(availableStock, Number(quantity.value) + 1));
        updateStepperState();
        syncQuantity({ commitEmpty: true });
      });
      quantity.addEventListener("input", () => {
        syncQuantity();
        updateStepperState();
      });
      quantity.addEventListener("change", () => {
        syncQuantity({ commitEmpty: true });
        updateStepperState();
      });
      updateStepperState();
    }
    quantityControl.append(decrement, quantity, increment);
    const removeButton = makeElement("button", "cart-remove-button");
    removeButton.type = "button";
    removeButton.setAttribute("aria-label", `Xóa ${item.name} khỏi giỏ hàng`);
    removeButton.title = `Xóa ${item.name}`;
    removeButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>';
    removeButton.addEventListener("click", () => {
      openCartDeleteConfirmModal({
        title: "Xác nhận xóa sản phẩm",
        message: `Bạn có chắc chắn muốn xóa "${item.name}" khỏi giỏ hàng không?`,
        confirmLabel: "Xóa",
        successMessage: `Đã xóa "${item.name}" khỏi giỏ hàng.`,
        onConfirm: () => {
          saveCustomerCart(account.phone, cart.filter((entry) => entry.id !== item.id));
          updateCartCount(account.phone);
          renderCart(account, moduleView);
        }
      });
    });
    row.append(details, quantityControl, lineTotal, removeButton);
    list.append(row);
  });
  updateSelectionControls();

  const summary = makeElement("div", "cart-summary");
  totalText = makeElement("p", "", "");
  summary.append(totalText);
  updateCartSummary();
  const checkout = makeElement("a", "button button-primary", "Đặt hàng");
  checkout.href = "pages/customer/customer-place-order.html";
  checkout.addEventListener("click", (event) => {
    const { discontinuedItems, overStockItems } = getCartValidationIssues();
    if (discontinuedItems.length || overStockItems.length) {
      event.preventDefault();
      feedback.hidden = true;
      let noticeMessage = "";
      if (discontinuedItems.length && !overStockItems.length) {
        const names = discontinuedItems.map((i) => `"${i.name}"`).join(", ");
        noticeMessage = `Vui lòng xóa sản phẩm đã ngừng kinh doanh (${names}) khỏi giỏ hàng trước khi đặt hàng.`;
      } else if (!discontinuedItems.length && overStockItems.length) {
        const outOfStockOnly = overStockItems.every(({ stock }) => stock <= 0);
        if (outOfStockOnly) {
          const names = overStockItems.map(({ entry }) => `"${entry.name}"`).join(", ");
          noticeMessage = `Vui lòng xóa sản phẩm tạm hết hàng (${names}) khỏi giỏ hàng trước khi đặt hàng.`;
        } else {
          const detailsText = overStockItems
            .map(({ entry, stock }) => `"${entry.name}" (còn ${stock} ${entry.unit})`)
            .join(", ");
          noticeMessage = `Số lượng ${detailsText} vượt tồn kho hiện tại. Vui lòng điều chỉnh hoặc xóa khỏi giỏ hàng trước khi đặt hàng.`;
        }
      } else {
        const discNames = discontinuedItems.map((i) => `"${i.name}"`).join(", ");
        const stockNames = overStockItems
          .map(({ entry, stock }) => (stock <= 0 ? `"${entry.name}" (tạm hết hàng)` : `"${entry.name}" (còn ${stock} ${entry.unit})`))
          .join(", ");
        noticeMessage = `Vui lòng xóa sản phẩm đã ngừng kinh doanh (${discNames}) và kiểm tra lại ${stockNames} trong giỏ hàng trước khi đặt hàng.`;
      }
      showActionNoticeModal({
        title: "Chưa thể đặt hàng",
        message: noticeMessage,
        variant: "error"
      });
    }
  });
  summary.append(checkout);
  cartSection.append(feedback, listHeader, selectionControls, list, summary);
  moduleView.append(cartSection);
}

function renderCheckout(account, moduleView) {
  const searchParams = new URLSearchParams(location.search);
  const buyNowId = searchParams.get("buyNow");
  const isDirectPurchase = buyNowId !== null;
  let checkoutItems = getCustomerCart(account.phone);
  if (isDirectPurchase) {
    const flower = flowers.find((item) => item.id === buyNowId);
    const quantity = Number(searchParams.get("quantity"));
    if (isProductDiscontinued(flower) || !Number.isInteger(quantity) || quantity < 1 || quantity > flower.stock) {
      moduleView.replaceChildren();
      moduleView.append(
        makeElement("div", "empty-state", "Thông tin sản phẩm hoặc số lượng không hợp lệ."),
        Object.assign(makeElement("a", "button button-primary", "Quay lại sản phẩm"), { href: "pages/customer/customer-products.html" })
      );
      return;
    }
    checkoutItems = [{ id: flower.id, name: flower.name, price: flower.price, unit: flower.unit, quantity }];
  } else {
    const invalidCartItem = checkoutItems.find((item) => {
      const flower = flowers.find((entry) => entry.id === item.id);
      return isProductDiscontinued(flower) || item.quantity > flower.stock;
    });
    if (invalidCartItem) {
      moduleView.replaceChildren();
      const invalidBox = makeElement("div", "empty-state");
      invalidBox.append(
        makeElement("h2", "", "Giỏ hàng cần được cập nhật trước khi đặt hàng"),
        makeElement("p", "", `Sản phẩm "${invalidCartItem.name}" hiện đã ngừng kinh doanh hoặc vượt quá số lượng tồn kho. Vui lòng kiểm tra lại giỏ hàng.`),
        Object.assign(makeElement("a", "button button-primary", "Quay lại giỏ hàng"), { href: "pages/customer/customer-cart.html" })
      );
      moduleView.append(invalidBox);
      return;
    }
  }
  moduleView.replaceChildren();
  if (checkoutItems.length === 0) {
    const empty = makeElement("div", "empty-state");
    empty.append(
      makeElement("h2", "", "Chưa có sản phẩm trong giỏ"),
      makeElement("p", "", "Thêm hoa hoặc phụ kiện vào giỏ trước khi gửi đơn đặt hàng."),
      Object.assign(makeElement("a", "button button-primary", "Chọn sản phẩm"), { href: "pages/customer/customer-products.html" })
    );
    moduleView.append(empty);
    return;
  }

  const subtotal = checkoutItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  let fulfillment = "delivery";
  let deliveryType = "standard";

  // Tự động tính toán danh sách khuyến mãi đủ điều kiện từ bảng khuyến mãi
  const evaluatedPromotions = promotions.map((promo) => ({
    promo,
    ...evaluatePromotionForOrder(promo, checkoutItems, subtotal)
  }));
  const eligiblePromotions = evaluatedPromotions
    .filter((entry) => entry.eligible)
    .sort((a, b) => b.discountAmount - a.discountAmount);
  let selectedPromotionId = "";

  // Trạng thái tính khoảng cách (km) & phí ship theo địa chỉ (Photon Geocoding + OSRM Routing)
  const shippingQuote = {
    calculated: false,
    loading: false,
    outOfRange: false,
    isFreeShip: false,
    distanceKm: 0,
    durationMinutes: 0,
    baseFee: 0,
    fee: 0,
    tierLabel: "",
    routeSource: "",
    coords: null,
    addressSnapshot: ""
  };
  let shippingQuoteTimer = null;
  let shippingQuoteController = null;
  let pendingSelectedCoords = null;

  const form = document.createElement("form");
  form.id = "checkout-form";
  form.noValidate = true;
  form.innerHTML = `
    <fieldset class="checkout-fulfillment">
      <legend>Vui lòng chọn cách nhận hàng</legend>
      <button class="checkout-fulfillment-option is-selected" type="button" data-fulfillment="delivery" aria-pressed="true">Giao hàng tận nơi</button>
      <button class="checkout-fulfillment-option" type="button" data-fulfillment="pickup" aria-pressed="false">Nhận tại cửa hàng</button>
    </fieldset>
    <div class="checkout-columns">
      <div class="checkout-customer-column">
        <section class="checkout-section">
          <h2>Thông tin người nhận</h2>
          <div class="checkout-saved-recipient-field">
            <label for="checkout-saved-recipient-trigger">Người nhận đã lưu</label>
            <div class="checkout-recipient-picker">
              <button id="checkout-saved-recipient-trigger" class="checkout-recipient-trigger" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="checkout-saved-recipient-list">
                <span data-recipient-selection>Chưa có người nhận đã lưu</span>
                <span class="checkout-recipient-chevron" aria-hidden="true"></span>
              </button>
              <div id="checkout-saved-recipient-list" class="checkout-recipient-list" role="listbox" aria-label="Người nhận đã lưu" hidden></div>
            </div>
          </div>
          <label>Tên người nhận<input name="name" autocomplete="name" placeholder="Tên người nhận"></label>
          <label>Số điện thoại<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="Số điện thoại"></label>
          <div class="checkout-address-fields" id="checkout-address-fields">
            <label class="checkout-new-address-label" for="checkout-address">Địa chỉ</label>
            <textarea id="checkout-address" name="address" autocomplete="street-address" rows="3" placeholder="Số nhà, đường, phường tại Cần Thơ..." aria-autocomplete="list" aria-controls="checkout-address-suggestions" aria-expanded="false"></textarea>
            <div id="checkout-address-suggestions" class="checkout-address-suggestions" role="listbox" aria-label="Gợi ý địa chỉ" hidden></div>
            <p id="checkout-shipping-quote" class="checkout-shipping-quote is-pending" role="status">Nhập địa chỉ nhận hàng để định vị bản đồ & tính khoảng cách từ cửa hàng (${STORE_LOCATION.shortAddress}).</p>
            <div class="checkout-shipping-meta-row">
              <label class="checkout-save-address"><input type="checkbox" name="saveAddress">Lưu thông tin này cho lần mua sau</label>
              <button id="checkout-shipping-rules-btn" class="checkout-promo-view-all" type="button">Xem bảng phí vận chuyển</button>
            </div>
          </div>
        </section>
        <section class="checkout-section checkout-delivery">
          <h2>Thông tin giao hàng</h2>
          <div id="checkout-delivery-options" class="checkout-delivery-options">
            <label class="delivery-option-card is-active" data-type="standard">
              <div class="delivery-option-info">
                <span class="delivery-option-title">Giao tiêu chuẩn (Trong ngày)</span>
                <span class="delivery-option-desc">Giao theo khung giờ đã chọn</span>
              </div>
              <span class="delivery-option-fee" id="fee-standard-label">${subtotal >= 500000 ? "Miễn phí (≥500k)" : "25.000 ₫"}</span>
            </label>
          </div>
          <label id="checkout-delivery-time-field"><span id="checkout-delivery-time-label">Khung giờ nhận hàng</span>
            <select name="deliveryTime">
              <option value="">Chọn khung giờ</option>
              <option value="08:00 - 12:00">08:00 - 12:00</option>
              <option value="12:00 - 17:00">12:00 - 17:00</option>
              <option value="17:00 - 21:00">17:00 - 21:00</option>
            </select>
          </label>
          <label>Ghi chú cho cửa hàng<textarea name="note" rows="2" placeholder="Lời dặn hoặc lưu ý giao hoa"></textarea></label>
        </section>
      </div>
      <div class="checkout-order-column">
        <section class="checkout-section">
          <h2>Sản phẩm đặt hàng</h2>
          <div id="checkout-items" class="checkout-items"></div>
        </section>
        <section class="checkout-section checkout-promotion-box" aria-label="Áp dụng khuyến mãi">
          <div class="checkout-promotion-header">
            <h2>Áp dụng khuyến mãi</h2>
            <span class="checkout-promo-badge">${eligiblePromotions.length} mã phù hợp</span>
          </div>
          <div class="checkout-promo-picker">
            <button id="checkout-promo-trigger" class="checkout-promo-trigger" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="checkout-promo-list">
              <span data-promo-selection>${eligiblePromotions.length ? `Chọn khuyến mãi (${eligiblePromotions.length} khả dụng)` : "Chưa có khuyến mãi đủ điều kiện"}</span>
              <span class="checkout-recipient-chevron" aria-hidden="true"></span>
            </button>
            <div id="checkout-promo-list" class="checkout-promo-list" role="listbox" aria-label="Danh sách khuyến mãi đủ điều kiện" hidden></div>
          </div>
          <div class="checkout-promo-actions">
            <div id="checkout-promo-applied-wrap" class="checkout-promo-applied-wrap" hidden>
              <p id="checkout-promo-applied-note" class="checkout-promo-applied-note"></p>
              <button id="checkout-promo-clear-btn" class="promo-remove-circle-btn" type="button" aria-label="Bỏ áp dụng mã khuyến mãi" title="Bỏ áp dụng mã khuyến mãi">×</button>
            </div>
            <button id="checkout-promo-view-details" class="checkout-promo-view-all" type="button">Xem chi tiết khuyến mãi</button>
          </div>
        </section>
        <section class="checkout-section checkout-payment">
          <h2>Phương thức thanh toán</h2>
          <label class="checkout-payment-option"><input type="radio" name="payment" value="COD" checked>Tiền mặt khi nhận hàng (COD)</label>
          <label class="checkout-payment-option"><input type="radio" name="payment" value="MOMO">Thanh toán trực tuyến qua MoMo</label>
          <div id="checkout-summary" class="checkout-summary"></div>
          <p id="checkout-error" class="form-message" role="alert" hidden></p>
          <button class="button button-primary checkout-submit" type="submit">Đặt hàng</button>
        </section>
      </div>
    </div>
  `;

  form.elements.namedItem("name").value = account.name || "";
  form.elements.namedItem("phone").value = account.phone;

  const shippingQuoteNode = form.querySelector("#checkout-shipping-quote");
  const shippingRulesBtn = form.querySelector("#checkout-shipping-rules-btn");
  const addressInput = form.querySelector("#checkout-address");
  const nameInput = form.elements.namedItem("name");
  const phoneInput = form.elements.namedItem("phone");

  function openShippingRulesModal() {
    const backdrop = makeElement("div", "modal-backdrop");
    const modal = makeElement("div", "modal-content checkout-modal-card");
    modal.innerHTML = `
      <h3>Bảng phí vận chuyển</h3>
      <p class="section-hint">Điểm xuất phát (0 km): <strong>${STORE_LOCATION.name}</strong>.<br>Khoảng cách đường bộ được định vị qua <strong>OpenStreetMap Photon & OSRM Routing API</strong>.</p>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Khoảng cách đường bộ</th>
              <th>Mức phí chuẩn</th>
              <th>Đơn từ 500.000 ₫</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Nhận tại cửa hàng (0 km)</td><td>0 ₫</td><td>0 ₫</td></tr>
            <tr><td>Mức 1: ≤ 3 km</td><td>15.000 ₫</td><td>Miễn phí (0 ₫)</td></tr>
            <tr><td>Mức 2: &gt; 3 km – 7 km</td><td>25.000 ₫</td><td>Miễn phí (0 ₫)</td></tr>
            <tr><td>Mức 3: &gt; 7 km – 15 km</td><td>40.000 ₫</td><td>Miễn phí (0 ₫)</td></tr>
            <tr><td><strong>&gt; 15 km</strong></td><td colspan="2" style="color:#b51d1d;font-weight:600">Từ chối giao tận nơi</td></tr>
          </tbody>
        </table>
      </div>
      <div class="modal-buttons">
        <button type="button" class="button button-primary" id="shipping-rules-close">Đóng</button>
      </div>
    `;
    backdrop.append(modal);
    document.body.append(backdrop);
    modal.querySelector("#shipping-rules-close").addEventListener("click", () => backdrop.remove());
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.remove();
    });
  }
  shippingRulesBtn.addEventListener("click", openShippingRulesModal);

  async function executeShippingQuoteCalculation(addr, knownCoords, signal) {
    const routeResult = await calculateRoadDistanceToAddress(addr, knownCoords, signal);
    if (signal?.aborted) return false;
    const ruleResult = evaluateShippingByDistance(routeResult.distanceKm, subtotal);
    shippingQuote.calculated = true;
    shippingQuote.loading = false;
    shippingQuote.outOfRange = ruleResult.outOfRange;
    shippingQuote.isFreeShip = ruleResult.isFreeShip;
    shippingQuote.distanceKm = ruleResult.distanceKm;
    shippingQuote.durationMinutes = routeResult.durationMinutes;
    shippingQuote.baseFee = ruleResult.baseFee;
    shippingQuote.fee = ruleResult.fee;
    shippingQuote.tierLabel = ruleResult.tierLabel;
    shippingQuote.routeSource = routeResult.routeSource;
    shippingQuote.coords = routeResult.coords;
    shippingQuote.addressSnapshot = addr;

    const kmText = ruleResult.distanceKm.toLocaleString("vi-VN");
    if (ruleResult.outOfRange) {
      shippingQuoteNode.textContent = `Khoảng cách đường bộ: ${kmText} km — Vượt phạm vi giao hàng tối đa ${SHIPPING_FEE_CONFIG.maxRadiusKm} km. Vui lòng nhập địa chỉ ≤ ${SHIPPING_FEE_CONFIG.maxRadiusKm} km hoặc chọn Nhận tại cửa hàng.`;
      shippingQuoteNode.className = "checkout-shipping-quote is-out-of-range";
    } else if (ruleResult.isFreeShip) {
      shippingQuoteNode.textContent = `Khoảng cách: ${kmText} km (~${routeResult.durationMinutes} phút · ${ruleResult.tierLabel}) · Miễn phí vận chuyển 0 ₫ (Đơn ≥ 500.000 ₫, miễn giảm ${currency.format(ruleResult.baseFee)}).`;
      shippingQuoteNode.className = "checkout-shipping-quote is-free";
      setFieldError(addressInput, "");
    } else {
      shippingQuoteNode.textContent = `Khoảng cách: ${kmText} km (~${routeResult.durationMinutes} phút · ${ruleResult.tierLabel}) · Phí vận chuyển: ${currency.format(ruleResult.fee)}.`;
      shippingQuoteNode.className = "checkout-shipping-quote";
      setFieldError(addressInput, "");
    }
    updateSummary();
    return true;
  }

  function requestShippingQuote(immediate = false, knownCoords = null) {
    window.clearTimeout(shippingQuoteTimer);
    shippingQuoteController?.abort();
    if (fulfillment !== "delivery") {
      shippingQuote.calculated = true;
      shippingQuote.loading = false;
      shippingQuote.outOfRange = false;
      shippingQuote.distanceKm = 0;
      shippingQuote.fee = 0;
      shippingQuote.tierLabel = "Nhận tại cửa hàng";
      updateSummary();
      return Promise.resolve(true);
    }
    const addr = String(addressInput.value || "").trim();
    if (addr.length < 10) {
      shippingQuote.calculated = false;
      shippingQuote.loading = false;
      shippingQuote.outOfRange = false;
      shippingQuote.distanceKm = 0;
      shippingQuote.fee = 0;
      shippingQuote.tierLabel = "";
      shippingQuote.addressSnapshot = "";
      shippingQuoteNode.textContent = `Nhập địa chỉ nhận hàng (tối thiểu 10 ký tự) để định vị bản đồ & tính khoảng cách từ ${STORE_LOCATION.shortAddress}.`;
      shippingQuoteNode.className = "checkout-shipping-quote is-pending";
      updateSummary();
      return Promise.resolve(false);
    }

    const run = async () => {
      const controller = new AbortController();
      shippingQuoteController = controller;
      shippingQuote.loading = true;
      shippingQuoteNode.textContent = "Đang định vị bản đồ & tính khoảng cách đường bộ (OSRM)...";
      shippingQuoteNode.className = "checkout-shipping-quote is-pending";
      updateSummary();
      try {
        return await executeShippingQuoteCalculation(addr, knownCoords || pendingSelectedCoords, controller.signal);
      } catch (err) {
        if (err?.name !== "AbortError") console.error(err);
        return false;
      }
    };

    if (immediate) {
      return run();
    }
    shippingQuote.loading = true;
    shippingQuoteNode.textContent = "Đang gửi yêu cầu tính khoảng cách & phí vận chuyển...";
    shippingQuoteNode.className = "checkout-shipping-quote is-pending";
    updateSummary();
    return new Promise((resolve) => {
      shippingQuoteTimer = window.setTimeout(() => {
        run().then(resolve);
      }, 380);
    });
  }

  // Người nhận đã lưu
  const savedRecipients = storedArray(`${CUSTOMER_ADDRESSES_KEY_PREFIX}${account.phone}`, "Saved customer addresses")
    .map((entry) => normalizeSavedRecipient(entry, { name: account.name, phone: account.phone }));
  const recipientPicker = form.querySelector(".checkout-recipient-picker");
  const recipientTrigger = form.querySelector("#checkout-saved-recipient-trigger");
  const recipientSelection = recipientTrigger.querySelector("[data-recipient-selection]");
  const recipientList = form.querySelector("#checkout-saved-recipient-list");
  const selectionPrompt = savedRecipients.length ? "Chọn người nhận đã lưu" : "Chưa có người nhận đã lưu";
  let selectedRecipientIndex = null;

  function closeRecipientList() {
    recipientList.hidden = true;
    recipientTrigger.setAttribute("aria-expanded", "false");
  }

  function resetRecipientSelection() {
    selectedRecipientIndex = null;
    recipientSelection.textContent = selectionPrompt;
    recipientTrigger.removeAttribute("aria-label");
    recipientList.querySelectorAll('[role="option"][aria-selected="true"]')
      .forEach((option) => option.setAttribute("aria-selected", "false"));
    addressInput.readOnly = false;
  }

  function selectRecipient(index) {
    if (index === null) {
      resetRecipientSelection();
      nameInput.value = account.name || "";
      phoneInput.value = account.phone;
      addressInput.value = "";
      pendingSelectedCoords = null;
      requestShippingQuote(true);
      return;
    }
    const recipient = savedRecipients[index];
    if (!recipient) return;
    selectedRecipientIndex = index;
    nameInput.value = recipient.name;
    phoneInput.value = recipient.phone;
    addressInput.value = recipient.address;
    addressInput.readOnly = true;
    recipientSelection.textContent = recipient.name;
    recipientList
      .querySelectorAll('[role="option"]')
      .forEach((option) =>
        option.setAttribute(
          "aria-selected",
          String(option.dataset.recipientIndex === String(index)),
        ),
      );
    form.elements.namedItem("saveAddress").checked = false;
    setFieldError(nameInput, "");
    setFieldError(phoneInput, "");
    setFieldError(addressInput, "");
    pendingSelectedCoords = Number.isFinite(recipient.lat) && Number.isFinite(recipient.lon)
      ? { lat: recipient.lat, lon: recipient.lon }
      : null;
    requestShippingQuote(true, pendingSelectedCoords);
  }

  function appendRecipientOption(label, index, disabled = false) {
    const option = document.createElement(disabled ? "div" : "button");
    if (!disabled) {
      option.type = "button";
      option.addEventListener("click", () => {
        selectRecipient(index);
        closeRecipientList();
      });
    } else {
      option.setAttribute("aria-disabled", "true");
      option.classList.add("is-empty");
    }
    option.classList.add("checkout-recipient-option");
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");
    option.textContent = label;
    recipientList.append(option);
  }

  if (savedRecipients.length) {
    appendRecipientOption(selectionPrompt, null);
    savedRecipients.forEach((recipient, index) => {
      appendRecipientOption(
        [recipient.name, recipient.phone, recipient.address]
          .filter(Boolean)
          .join(" · "),
        index,
      );
      recipientList.lastElementChild.dataset.recipientIndex = String(index);
    });
  } else {
    appendRecipientOption(selectionPrompt, null, true);
  }

  recipientTrigger.addEventListener("click", () => {
    const expanded = recipientTrigger.getAttribute("aria-expanded") === "true";
    recipientList.hidden = expanded;
    recipientTrigger.setAttribute("aria-expanded", String(!expanded));
  });
  recipientPicker.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeRecipientList();
      recipientTrigger.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!recipientPicker.contains(event.target)) closeRecipientList();
  });
  [nameInput, phoneInput, addressInput].forEach((field) => {
    field.addEventListener("input", () => {
      if (selectedRecipientIndex !== null) resetRecipientSelection();
    });
  });

  // Dropdown khuyến mãi đủ điều kiện + Xem chi tiết khuyến mãi
  const promoPicker = form.querySelector(".checkout-promo-picker");
  const promoTrigger = form.querySelector("#checkout-promo-trigger");
  const promoSelectionText = promoTrigger.querySelector("[data-promo-selection]");
  const promoList = form.querySelector("#checkout-promo-list");
  const promoAppliedWrap = form.querySelector("#checkout-promo-applied-wrap");
  const promoAppliedNote = form.querySelector("#checkout-promo-applied-note");
  const promoClearBtn = form.querySelector("#checkout-promo-clear-btn");
  const promoViewDetailsBtn = form.querySelector("#checkout-promo-view-details");

  function getSelectedPromoEntry() {
    return eligiblePromotions.find((entry) => entry.promo.id === selectedPromotionId) || null;
  }

  function closePromoList() {
    promoList.hidden = true;
    promoTrigger.setAttribute("aria-expanded", "false");
  }

  function confirmRemovePromotion(promo, onConfirmed = null) {
    if (!promo) return;
    const confirmBackdrop = makeElement("div", "modal-backdrop");
    confirmBackdrop.style.zIndex = "1100";
    const confirmModal = makeElement("div", "modal-content");
    let autoCloseTimer = null;
    const closeConfirmModal = () => {
      if (autoCloseTimer) window.clearTimeout(autoCloseTimer);
      confirmBackdrop.remove();
    };
    confirmModal.append(
      makeElement("h3", "", "Xác nhận bỏ khuyến mãi"),
      makeElement("p", "", `Bạn có chắc chắn muốn bỏ áp dụng mã khuyến mãi ${promo.code} không?`)
    );
    const btnGroup = makeElement("div", "modal-buttons");
    const cancelBtn = makeElement("button", "button", "Hủy");
    cancelBtn.type = "button";
    const removeBtn = makeElement("button", "button button-outline-danger", "Bỏ áp dụng");
    removeBtn.type = "button";
    cancelBtn.addEventListener("click", closeConfirmModal);
    removeBtn.addEventListener("click", () => {
      selectPromotion("");
      if (typeof onConfirmed === "function") onConfirmed();
      confirmModal.replaceChildren();
      const notice = makeElement("p", "modal-success-notice", `Đã bỏ áp dụng mã khuyến mãi ${promo.code}.`);
      notice.setAttribute("role", "status");
      confirmModal.append(
        makeElement("h3", "", "Đã bỏ khuyến mãi"),
        notice
      );
      document.body.append(confirmBackdrop);
      autoCloseTimer = window.setTimeout(closeConfirmModal, 3000);
    });
    confirmBackdrop.addEventListener("click", (e) => {
      if (e.target === confirmBackdrop) closeConfirmModal();
    });
    btnGroup.append(cancelBtn, removeBtn);
    confirmModal.append(btnGroup);
    confirmBackdrop.append(confirmModal);
    document.body.append(confirmBackdrop);
  }

  promoClearBtn.addEventListener("click", () => {
    const selectedEntry = getSelectedPromoEntry();
    if (selectedEntry) {
      confirmRemovePromotion(selectedEntry.promo);
    }
  });

  function openPromotionDetailModal(focusPromoId = null) {
    const backdrop = makeElement("div", "modal-backdrop");
    const modal = makeElement("div", "modal-content checkout-modal-card");
    const itemsToShow = focusPromoId
      ? evaluatedPromotions.filter((entry) => entry.promo.id === focusPromoId)
      : evaluatedPromotions;

    const heading = makeElement("h3", "", focusPromoId ? "Chi tiết chương trình khuyến mãi" : "Chi tiết bảng khuyến mãi");
    const hint = makeElement(
      "p",
      "section-hint",
      `Giá trị tiền hàng hiện tại: ${currency.format(subtotal)}. Hệ thống tự động kiểm tra điều kiện áp dụng cho đơn của bạn.`
    );
    const listWrap = makeElement("div", "promo-detail-list");

    itemsToShow.forEach((entry) => {
      const { promo, eligible, reason } = entry;
      const isApplied = selectedPromotionId === promo.id;
      const card = makeElement(
        "article",
        `promo-detail-card${eligible ? " is-eligible" : ""}${isApplied ? " has-remove-btn" : ""}`
      );
      if (isApplied) {
        const removeCircleBtn = makeElement("button", "promo-remove-circle-btn", "×");
        removeCircleBtn.type = "button";
        removeCircleBtn.title = "Bỏ áp dụng mã khuyến mãi";
        removeCircleBtn.setAttribute("aria-label", `Bỏ áp dụng mã khuyến mãi ${promo.code}`);
        removeCircleBtn.addEventListener("click", () => {
          confirmRemovePromotion(promo, () => {
            backdrop.remove();
            openPromotionDetailModal(focusPromoId);
          });
        });
        card.append(removeCircleBtn);
      }
      const head = makeElement("div", "promo-detail-card-head");
      head.append(
        makeElement("span", "promo-detail-code", promo.code),
        makeElement("span", `promo-detail-status ${eligible ? "is-ok" : "is-locked"}`, reason)
      );
      const benefitText = promo.discountType === "percent"
        ? `Giảm ${promo.discountValue}%${promo.maxDiscount ? ` (tối đa ${currency.format(promo.maxDiscount)})` : ""}`
        : `Giảm trực tiếp ${currency.format(promo.discountValue)}`;
      const scopeText = promo.applicableGroup === "hoa"
        ? "Đơn có sản phẩm Hoa tươi"
        : promo.applicableGroup === "phu-kien"
          ? "Đơn có sản phẩm Phụ kiện"
          : "Tất cả sản phẩm";
      card.append(
        head,
        makeElement("h4", "", promo.name),
        makeElement("p", "", `Mức ưu đãi: ${benefitText}`),
        makeElement("p", "", `Điều kiện đơn tối thiểu: ${currency.format(promo.minOrderValue || 0)} · Phạm vi: ${scopeText}`),
        makeElement("p", "", `Thời gian áp dụng: ${promo.startDate} đến ${promo.endDate}`),
        makeElement("p", "", `Mô tả: ${promo.description || ""}`)
      );
      listWrap.append(card);
    });

    const footerBtns = makeElement("div", "modal-buttons");
    if (focusPromoId && evaluatedPromotions.length > 1) {
      const viewAllLink = makeElement("button", "checkout-promo-view-all", "Xem tất cả khuyến mãi");
      viewAllLink.type = "button";
      viewAllLink.addEventListener("click", () => {
        backdrop.remove();
        openPromotionDetailModal(null);
      });
      footerBtns.append(viewAllLink);
    }
    const closeBtn = makeElement("button", "button button-primary", "Đóng");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", () => backdrop.remove());
    footerBtns.append(closeBtn);

    modal.append(heading, hint, listWrap, footerBtns);
    backdrop.append(modal);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.remove();
    });
    document.body.append(backdrop);
  }

  function selectPromotion(promoId) {
    selectedPromotionId = promoId || "";
    const selectedEntry = getSelectedPromoEntry();
    if (selectedEntry) {
      promoSelectionText.textContent = `${selectedEntry.promo.code} · ${selectedEntry.promo.name} (-${currency.format(selectedEntry.discountAmount)})`;
      promoAppliedNote.textContent = `Đã áp dụng mã ${selectedEntry.promo.code}: tiết kiệm ${currency.format(selectedEntry.discountAmount)}`;
      promoAppliedWrap.hidden = false;
    } else {
      promoSelectionText.textContent = eligiblePromotions.length
        ? `Không áp dụng khuyến mãi (${eligiblePromotions.length} mã khả dụng)`
        : "Chưa có khuyến mãi đủ điều kiện";
      promoAppliedNote.textContent = "";
      promoAppliedWrap.hidden = true;
    }
    promoList.querySelectorAll(".checkout-promo-item").forEach((row) => {
      row.classList.toggle("is-selected", row.dataset.promoId === selectedPromotionId);
    });
    updateSummary();
  }

  function buildPromoDropdown() {
    promoList.replaceChildren();
    const dropdownNote = makeElement(
      "p",
      "checkout-promo-dropdown-note",
      "Mỗi đơn hàng chỉ áp dụng 1 mã giảm giá"
    );
    promoList.append(dropdownNote);
    const noneRow = makeElement("div", `checkout-promo-item${selectedPromotionId === "" ? " is-selected" : ""}`);
    noneRow.dataset.promoId = "";
    const noneBtn = makeElement("button", "checkout-promo-option");
    noneBtn.type = "button";
    noneBtn.setAttribute("role", "option");
    noneBtn.append(
      makeElement("span", "checkout-promo-option-title", "Không áp dụng khuyến mãi"),
      makeElement("span", "checkout-promo-option-meta", eligiblePromotions.length ? "Giữ nguyên giá trị đơn hàng" : "Đơn hàng hiện chưa đạt điều kiện mã khuyến mãi")
    );
    noneBtn.addEventListener("click", () => {
      closePromoList();
      const selectedEntry = getSelectedPromoEntry();
      if (selectedEntry) {
        confirmRemovePromotion(selectedEntry.promo);
      } else {
        selectPromotion("");
      }
    });
    noneRow.append(noneBtn);
    promoList.append(noneRow);

    eligiblePromotions.forEach((entry) => {
      const { promo, discountAmount } = entry;
      const itemRow = makeElement("div", `checkout-promo-item${selectedPromotionId === promo.id ? " is-selected" : ""}`);
      itemRow.dataset.promoId = promo.id;

      const chooseBtn = makeElement("button", "checkout-promo-option");
      chooseBtn.type = "button";
      chooseBtn.setAttribute("role", "option");
      chooseBtn.append(
        makeElement("span", "checkout-promo-option-title", `${promo.code} · ${promo.name}`),
        makeElement("span", "checkout-promo-option-meta", `Giảm ${currency.format(discountAmount)} · Đơn từ ${currency.format(promo.minOrderValue || 0)}`)
      );
      chooseBtn.addEventListener("click", () => {
        selectPromotion(promo.id);
        closePromoList();
      });

      const detailBtn = makeElement("button", "checkout-promo-detail-btn", "Chi tiết");
      detailBtn.type = "button";
      detailBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        closePromoList();
        openPromotionDetailModal(promo.id);
      });

      itemRow.append(chooseBtn, detailBtn);
      promoList.append(itemRow);
    });
  }

  buildPromoDropdown();
  promoTrigger.addEventListener("click", () => {
    const expanded = promoTrigger.getAttribute("aria-expanded") === "true";
    promoList.hidden = expanded;
    promoTrigger.setAttribute("aria-expanded", String(!expanded));
  });
  promoPicker.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closePromoList();
      promoTrigger.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!promoPicker.contains(event.target)) closePromoList();
  });
  promoViewDetailsBtn.addEventListener("click", () => {
    const selectedEntry = getSelectedPromoEntry();
    openPromotionDetailModal(selectedEntry ? selectedEntry.promo.id : null);
  });

  // Gợi ý địa chỉ Photon + tự động gửi yêu cầu tính phí ship khi nhập/chọn địa chỉ
  const addressSuggestions = form.querySelector("#checkout-address-suggestions");
  let addressSearchTimer;
  let addressSearchController;
  let activeSuggestionIndex = -1;

  function formatPhotonAddress(properties) {
    const street = [properties.housenumber, properties.street || properties.name].filter(Boolean).join(" ");
    const locality = [properties.district, properties.city, properties.state, properties.country]
      .filter((part, index, parts) => part && parts.indexOf(part) === index);
    return [...(street ? [street] : []), ...locality].join(", ");
  }

  function closeAddressSuggestions() {
    addressSuggestions.replaceChildren();
    addressSuggestions.hidden = true;
    addressInput.setAttribute("aria-expanded", "false");
    activeSuggestionIndex = -1;
  }

  function selectAddress(address, coords = null) {
    addressInput.value = address;
    addressInput.readOnly = false;
    pendingSelectedCoords = coords;
    closeAddressSuggestions();
    setFieldError(addressInput, "");
    requestShippingQuote(true, coords);
  }

  addressInput.addEventListener("input", () => {
    pendingSelectedCoords = null;
    requestShippingQuote(false, null);
    window.clearTimeout(addressSearchTimer);
    addressSearchController?.abort();
    const query = addressInput.value.trim();
    closeAddressSuggestions();
    if (query.length < 3) return;

    addressSearchTimer = window.setTimeout(async () => {
      const controller = new AbortController();
      addressSearchController = controller;
      try {
        const url = new URL("https://photon.komoot.io/api/");
        url.searchParams.set("q", query);
        url.searchParams.set("lat", String(STORE_LOCATION.lat));
        url.searchParams.set("lon", String(STORE_LOCATION.lon));
        url.searchParams.set("limit", "6");
        url.searchParams.set("lang", "vi");
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`Địa chỉ gợi ý không khả dụng (${response.status}).`);
        const data = await response.json();
        if (controller.signal.aborted) return;
        const seenLabels = new Set();
        const suggestions = [];
        (data.features || []).forEach((feature) => {
          const label = formatPhotonAddress(feature.properties || {});
          if (!label || seenLabels.has(label)) return;
          seenLabels.add(label);
          const rawCoords = feature?.geometry?.coordinates;
          const coords = Array.isArray(rawCoords) && rawCoords.length >= 2
            ? { lon: Number(rawCoords[0]), lat: Number(rawCoords[1]) }
            : null;
          suggestions.push({ label, coords });
        });
        if (!suggestions.length) return;

        addressSuggestions.replaceChildren();
        suggestions.forEach((item, index) => {
          const option = makeElement("button", "checkout-address-suggestion", item.label);
          option.type = "button";
          option.id = `checkout-address-suggestion-${index}`;
          option.setAttribute("role", "option");
          if (item.coords) {
            option.dataset.lat = String(item.coords.lat);
            option.dataset.lon = String(item.coords.lon);
          }
          option.addEventListener("click", () => selectAddress(item.label, item.coords));
          addressSuggestions.append(option);
        });
        addressSuggestions.hidden = false;
        addressInput.setAttribute("aria-expanded", "true");
      } catch (error) {
        if (error.name === "AbortError") return;
        console.error(error);
      }
    }, 350);
  });

  addressInput.addEventListener("keydown", (event) => {
    const options = [...addressSuggestions.querySelectorAll('[role="option"]')];
    if (addressSuggestions.hidden || !options.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      activeSuggestionIndex = (activeSuggestionIndex + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
      options.forEach((option, index) => option.setAttribute("aria-selected", String(index === activeSuggestionIndex)));
      addressInput.setAttribute("aria-activedescendant", options[activeSuggestionIndex].id);
    } else if (event.key === "Enter" && activeSuggestionIndex >= 0) {
      event.preventDefault();
      const chosen = options[activeSuggestionIndex];
      const chosenCoords = chosen.dataset.lat && chosen.dataset.lon
        ? { lat: Number(chosen.dataset.lat), lon: Number(chosen.dataset.lon) }
        : null;
      selectAddress(chosen.textContent, chosenCoords);
    } else if (event.key === "Escape") {
      closeAddressSuggestions();
    }
  });

  // Chọn phương thức nhận hàng: Giao tận nơi vs Nhận tại cửa hàng (khớp lưu đồ)
  const addressFields = form.querySelector("#checkout-address-fields");
  const deliveryTimeLabel = form.querySelector("#checkout-delivery-time-label");
  form.querySelectorAll("[data-fulfillment]").forEach((button) => {
    button.addEventListener("click", () => {
      fulfillment = button.dataset.fulfillment;
      form.querySelectorAll("[data-fulfillment]").forEach((option) => {
        const selected = option === button;
        option.classList.toggle("is-selected", selected);
        option.setAttribute("aria-pressed", String(selected));
      });
      addressFields.hidden = fulfillment !== "delivery";
      deliveryTimeLabel.textContent = fulfillment === "pickup" ? "Khung giờ nhận tại cửa hàng" : "Khung giờ nhận hàng";
      if (fulfillment !== "delivery") {
        setFieldError(addressInput, "");
      }
      requestShippingQuote(true);
    });
  });

  // Danh sách sản phẩm đặt hàng
  const itemList = form.querySelector("#checkout-items");
  checkoutItems.forEach((item) => {
    const flower = flowers.find((entry) => entry.id === item.id);
    const row = makeElement("article", "checkout-item");
    const art = makeElement("span", `checkout-item-art flower-art--${flower?.style || "rose"}`, flower?.symbol || "✿");
    art.setAttribute("aria-hidden", "true");
    const details = makeElement("span", "checkout-item-details");
    details.append(
      makeElement("strong", "", item.name),
      makeElement("span", "", `${item.quantity} ${item.unit}`)
    );
    row.append(art, details, makeElement("strong", "checkout-item-total", currency.format(item.price * item.quantity)));
    itemList.append(row);
  });

  // Tính và cập nhật tổng tiền đơn hàng (Tiền hàng - Khuyến mãi + Phí vận chuyển)
  const summary = form.querySelector("#checkout-summary");
  function getCalculatedTotals() {
    const selectedPromo = getSelectedPromoEntry();
    const discountAmount = selectedPromo ? selectedPromo.discountAmount : 0;
    const shippingFee = fulfillment === "pickup"
      ? 0
      : (shippingQuote.calculated && !shippingQuote.outOfRange ? shippingQuote.fee : 0);
    const finalTotal = Math.max(0, subtotal - discountAmount) + shippingFee;
    return { selectedPromo, discountAmount, shippingFee, finalTotal };
  }

  function updateSummary() {
    summary.replaceChildren();
    const { selectedPromo, discountAmount, shippingFee, finalTotal } = getCalculatedTotals();

    let shippingLabel = "0 ₫ (Nhận tại cửa hàng)";
    if (fulfillment === "delivery") {
      if (shippingQuote.loading) {
        shippingLabel = "Đang tính khoảng cách...";
      } else if (!shippingQuote.calculated) {
        shippingLabel = "Chưa tính (nhập địa chỉ)";
      } else if (shippingQuote.outOfRange) {
        shippingLabel = `Vượt phạm vi (${shippingQuote.distanceKm.toLocaleString("vi-VN")} km > 15 km)`;
      } else {
        const kmStr = `${shippingQuote.distanceKm.toLocaleString("vi-VN")} km`;
        shippingLabel = shippingFee === 0
          ? `0 ₫ (${kmStr} · Miễn phí)`
          : `${currency.format(shippingFee)} (${kmStr})`;
      }
    }

    const subtotalLine = makeElement("div", "checkout-total-line");
    subtotalLine.append(makeElement("span", "", "Tổng tiền hàng"), makeElement("span", "", currency.format(subtotal)));
    summary.append(subtotalLine);

    if (selectedPromo && discountAmount > 0) {
      const discountLine = makeElement("div", "checkout-total-line checkout-total-discount");
      discountLine.append(
        makeElement("span", "", `Khuyến mãi (${selectedPromo.promo.code})`),
        makeElement("span", "", `-${currency.format(discountAmount)}`)
      );
      summary.append(discountLine);
    }

    const shipLine = makeElement("div", "checkout-total-line");
    shipLine.append(makeElement("span", "", "Phí vận chuyển"), makeElement("span", "", shippingLabel));
    summary.append(shipLine);

    const totalLine = makeElement("div", "checkout-total-line checkout-total-final");
    totalLine.append(makeElement("strong", "", "Tổng thanh toán"), makeElement("strong", "", currency.format(finalTotal)));
    summary.append(totalLine);
  }

  const fieldNames = {
    name: form.elements.namedItem("name"),
    phone: form.elements.namedItem("phone"),
    address: form.elements.namedItem("address"),
    deliveryTime: form.elements.namedItem("deliveryTime")
  };

  function setFieldError(field, message) {
    if (!field) return;
    const wrapper = field.closest("label") || field.closest(".checkout-address-fields") || field.parentElement;
    if (!wrapper) return;
    const errorNode = wrapper.querySelector(".field-error");
    const saveAddressNode = wrapper.querySelector(".checkout-save-address");
    field.classList.toggle("is-invalid", Boolean(message));
    field.setAttribute("aria-invalid", String(Boolean(message)));
    wrapper.classList.toggle("has-error", Boolean(message));
    if (message) {
      if (errorNode) {
        errorNode.textContent = message;
        errorNode.hidden = false;
      } else {
        const node = makeElement("div", "field-error", message);
        node.setAttribute("role", "alert");
        if (wrapper.classList.contains("checkout-address-fields") && saveAddressNode) wrapper.insertBefore(node, saveAddressNode);
        else wrapper.append(node);
      }
    } else if (errorNode) {
      errorNode.textContent = "";
      errorNode.hidden = true;
    }
  }

  function validateCheckoutFields() {
    let hasError = false;
    const nameValue = String(fieldNames.name?.value ?? "").trim();
    if (!nameValue) {
      hasError = true;
      setFieldError(fieldNames.name, "Vui lòng nhập tên người nhận");
    } else if (nameValue.length < 2 || /[0-9]|[^\p{L}\s'.-]/u.test(nameValue)) {
      hasError = true;
      setFieldError(fieldNames.name, "Tên người nhận không hợp lệ");
    } else setFieldError(fieldNames.name, "");

    const phoneValue = String(fieldNames.phone?.value ?? "").replace(/[\s()-]/g, "").trim();
    if (!phoneValue) {
      hasError = true;
      setFieldError(fieldNames.phone, "Vui lòng nhập số điện thoại");
    } else if (!/^0\d{9}$/.test(phoneValue)) {
      hasError = true;
      setFieldError(fieldNames.phone, "Số điện thoại không hợp lệ");
    } else setFieldError(fieldNames.phone, "");

    if (fulfillment === "delivery") {
      const addressValue = String(fieldNames.address?.value ?? "").trim();
      if (!addressValue) {
        hasError = true;
        setFieldError(fieldNames.address, "Vui lòng nhập địa chỉ giao hàng");
      } else if (addressValue.length < 10) {
        hasError = true;
        setFieldError(fieldNames.address, "Địa chỉ không hợp lệ");
      } else setFieldError(fieldNames.address, "");
    } else {
      setFieldError(fieldNames.address, "");
    }

    if (!String(fieldNames.deliveryTime?.value ?? "").trim()) {
      hasError = true;
      setFieldError(fieldNames.deliveryTime, "Vui lòng chọn khung giờ nhận hàng");
    } else setFieldError(fieldNames.deliveryTime, "");

    return !hasError;
  }

  Object.values(fieldNames).forEach((field) => {
    field?.addEventListener("input", () => setFieldError(field, ""));
    field?.addEventListener("change", () => setFieldError(field, ""));
  });

  // Lưu đơn hàng vào CSDL (localStorage), cập nhật tồn kho sản phẩm, gửi xác nhận và chuyển trang Theo dõi đơn hàng
  function persistOrderAndRedirect(order) {
    const orders = storedArray(CUSTOMER_ORDERS_KEY, "Saved demo orders");
    orders.unshift(order);
    localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(orders));
    adjustFlowerStock(order.items, -1);
    if (!isDirectPurchase) saveCustomerCart(account.phone, []);
    location.assign(`pages/customer/customer-orders.html?placed=${encodeURIComponent(order.id)}`);
  }

  // Modal cổng thanh toán MoMo (tạo link mã hóa -> khách thanh toán -> nhận Webhook MoMo -> lưu đơn)
  function openMomoPaymentModal(orderDraft) {
    const momoReq = createMomoPaymentRequest(orderDraft);
    const backdrop = makeElement("div", "modal-backdrop");
    const modal = makeElement("div", "modal-content checkout-modal-card");
    modal.innerHTML = `
      <div class="momo-modal-header">
        <span class="momo-badge" aria-hidden="true">MoMo</span>
        <div>
          <h3 style="margin:0">Thanh toán trực tuyến MoMo</h3>
          <p class="section-hint" style="margin:2px 0 0">Đã tạo Link Thanh toán & mã hóa tham số chuẩn MoMo</p>
        </div>
      </div>
      <div class="momo-qr-box">
        <svg viewBox="0 0 120 120" aria-label="Mã QR thanh toán MoMo minh họa">
          <rect width="120" height="120" rx="8" fill="#fff" stroke="#a50064" stroke-width="3"/>
          <rect x="12" y="12" width="28" height="28" fill="none" stroke="#a50064" stroke-width="4"/>
          <rect x="20" y="20" width="12" height="12" fill="#a50064"/>
          <rect x="80" y="12" width="28" height="28" fill="none" stroke="#a50064" stroke-width="4"/>
          <rect x="88" y="20" width="12" height="12" fill="#a50064"/>
          <rect x="12" y="80" width="28" height="28" fill="none" stroke="#a50064" stroke-width="4"/>
          <rect x="20" y="88" width="12" height="12" fill="#a50064"/>
          <path d="M50 16h8v8h-8zM64 16h8v16h-8zM50 32h8v16h-8zM48 56h16v8H48zM72 48h16v8H72zM96 48h12v16H96zM52 72h12v12H52zM72 68h8v20h-8zM88 76h20v8H88zM52 96h24v12H52zM84 92h24v16H84z" fill="#41383a"/>
        </svg>
        <span style="font-size:.82rem;color:#a50064;font-weight:600">Quét mã QR bằng ứng dụng MoMo để thanh toán</span>
      </div>
      <dl class="momo-meta-grid">
        <dt>Mã đơn hàng</dt><dd>#${orderDraft.id}</dd>
        <dt>Số tiền</dt><dd>${currency.format(orderDraft.total)}</dd>
        <dt>Mã yêu cầu</dt><dd>${momoReq.requestId}</dd>
        <dt>Chữ ký MoMo</dt><dd>${momoReq.signature}</dd>
      </dl>
      <p id="momo-webhook-status" class="section-hint" style="margin:10px 0 0">Nhấn xác nhận bên dưới sau khi thanh toán để hệ thống nhận Webhook từ MoMo và hoàn tất lưu đơn hàng.</p>
      <div class="modal-buttons">
        <button type="button" class="button" id="momo-cancel-btn">Quay lại</button>
        <button type="button" class="button button-primary" id="momo-confirm-btn">Xác nhận đã thanh toán MoMo</button>
      </div>
    `;
    backdrop.append(modal);
    document.body.append(backdrop);

    modal.querySelector("#momo-cancel-btn").addEventListener("click", () => backdrop.remove());
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.remove();
    });
    modal.querySelector("#momo-confirm-btn").addEventListener("click", () => {
      const confirmBtn = modal.querySelector("#momo-confirm-btn");
      const statusText = modal.querySelector("#momo-webhook-status");
      confirmBtn.disabled = true;
      statusText.textContent = "Đã nhận Webhook MoMo báo nhận tiền thành công! Đang lưu đơn hàng và gửi thông báo xác nhận...";
      window.setTimeout(() => {
        const nowIso = new Date().toISOString();
        orderDraft.paymentStatus = "Đã thanh toán";
        orderDraft.paidAt = nowIso;
        orderDraft.momoTransId = `MOMO-${Math.floor(10000000 + Math.random() * 90000000)}`;
        orderDraft.momoSignature = momoReq.signature;
        orderDraft.confirmationSentAt = nowIso;
        backdrop.remove();
        persistOrderAndRedirect(orderDraft);
      }, 300);
    });
  }

  requestShippingQuote(true);

  // Xử lý khi nhấn nút "Đặt hàng" theo đúng lưu đồ + kiểm tra khoảng cách giao hàng
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitBtn = form.querySelector(".checkout-submit");
    const data = new FormData(form);
    const name = String(data.get("name")).trim();
    const phone = String(data.get("phone")).replace(/[\s()-]/g, "");
    const address = String(data.get("address")).trim();
    const error = form.querySelector("#checkout-error");
    error.hidden = true;
    if (!validateCheckoutFields()) return;

    if (fulfillment === "delivery" && (!shippingQuote.calculated || shippingQuote.loading || shippingQuote.addressSnapshot !== address)) {
      submitBtn.disabled = true;
      await requestShippingQuote(true, pendingSelectedCoords);
      submitBtn.disabled = false;
    }

    if (fulfillment === "delivery" && shippingQuote.outOfRange) {
      setFieldError(
        fieldNames.address,
        `Khoảng cách ${shippingQuote.distanceKm.toLocaleString("vi-VN")} km vượt phạm vi giao hàng tối đa ${SHIPPING_FEE_CONFIG.maxRadiusKm} km`
      );
      error.textContent = `Không thể đặt giao tận nơi cho địa chỉ cách cửa hàng ${shippingQuote.distanceKm.toLocaleString("vi-VN")} km.`;
      error.hidden = false;
      return;
    }

    const unavailable = checkoutItems.find((item) => {
      const flower = flowers.find((entry) => entry.id === item.id);
      return isProductDiscontinued(flower) || item.quantity > flower.stock;
    });
    if (unavailable) {
      error.textContent = `Sản phẩm "${unavailable.name}" hiện đã ngừng kinh doanh hoặc vượt quá hàng có sẵn. Vui lòng cập nhật giỏ hàng.`;
      error.hidden = false;
      return;
    }

    if (fulfillment === "delivery" && data.get("saveAddress") === "on" && !savedRecipients.some((recipient) => recipient.name === name && recipient.phone === phone && recipient.address === address)) {
      const savedEntry = {
        name,
        phone,
        address,
        ...(Number.isFinite(shippingQuote.coords?.lat) && Number.isFinite(shippingQuote.coords?.lon)
          ? { lat: shippingQuote.coords.lat, lon: shippingQuote.coords.lon }
          : {})
      };
      savedRecipients.push(savedEntry);
      localStorage.setItem(`${CUSTOMER_ADDRESSES_KEY_PREFIX}${account.phone}`, JSON.stringify(savedRecipients));
    }

    const { selectedPromo, discountAmount, shippingFee, finalTotal } = getCalculatedTotals();
    const paymentMethod = String(data.get("payment")) === "MOMO" ? "MOMO" : "COD";
    const existingOrders = storedArray(CUSTOMER_ORDERS_KEY, "Saved demo orders");
    const nowIso = new Date().toISOString();

    const orderDraft = {
      id: generateOrderCode(existingOrders),
      customerPhone: account.phone,
      customerName: name,
      phone,
      fulfillment,
      deliveryType: fulfillment === "delivery" ? deliveryType : "pickup",
      address: fulfillment === "delivery" ? address : `Nhận trực tiếp tại ${STORE_LOCATION.shortAddress}`,
      deliveryTime: String(data.get("deliveryTime")),
      distanceKm: fulfillment === "delivery" ? shippingQuote.distanceKm : 0,
      shippingTierLabel: fulfillment === "delivery" ? shippingQuote.tierLabel : "Nhận tại cửa hàng",
      paymentMethod,
      payment: paymentMethod === "MOMO" ? "Thanh toán trực tuyến MoMo" : "Tiền mặt khi nhận hàng (COD)",
      paymentStatus: "Chưa thanh toán",
      note: String(data.get("note")).trim(),
      items: checkoutItems.map((item) => ({ ...item })),
      subtotal,
      promotionCode: selectedPromo ? selectedPromo.promo.code : "",
      promotionName: selectedPromo ? selectedPromo.promo.name : "",
      discountAmount,
      shippingFee,
      total: finalTotal,
      status: "Chờ xác nhận",
      confirmationEmailSent: true,
      confirmationSentAt: nowIso,
      createdAt: nowIso
    };

    if (paymentMethod === "MOMO") {
      openMomoPaymentModal(orderDraft);
      return;
    }

    // Nhánh Tiền mặt (COD): Tạo đơn hàng (Trạng thái: Chưa thanh toán) -> Lưu CSDL & cập nhật tồn kho -> Gửi xác nhận -> 200 OK -> Theo dõi đơn hàng
    persistOrderAndRedirect(orderDraft);
  });

  moduleView.append(form);
}

function createPaymentBadge(order) {
  const payStatus = resolveOrderPaymentStatus(order);
  const cls = payStatus === "Đã thanh toán"
    ? "payment-badge--paid"
    : payStatus.includes("hoàn tiền")
      ? "payment-badge--refund"
      : "payment-badge--unpaid";
  return makeElement("span", `payment-badge ${cls}`, payStatus);
}

function renderOrders(account, moduleView) {
  moduleView.replaceChildren();
  const params = new URLSearchParams(location.search);
  const placedOrderId = params.get("placed");
  if (placedOrderId) {
    const banner = makeElement(
      "div",
      "order-placed-banner",
      `Đặt hàng thành công (200 OK) · Mã đơn hàng: #${placedOrderId}. Hệ thống đã lưu đơn và gửi thông báo xác nhận đơn hàng của bạn.`
    );
    banner.setAttribute("role", "status");
    moduleView.append(banner);
  }
  const reviewedOrderId = params.get("reviewed");
  if (reviewedOrderId) {
    const reviewBanner = makeElement(
      "div",
      "order-placed-banner",
      `Đã lưu đánh giá cho đơn hàng #${reviewedOrderId}.`
    );
    reviewBanner.setAttribute("role", "status");
    moduleView.append(reviewBanner);
  }

  const allOrders = storedArray(CUSTOMER_ORDERS_KEY, "Saved demo orders")
    .filter((order) => order.customerPhone === account.phone);

  if (allOrders.length === 0) {
    const empty = makeElement("div", "empty-state");
    empty.append(
      makeElement("h2", "", "Bạn chưa có đơn hàng"),
      makeElement("p", "", "Đơn hàng sau khi đặt sẽ xuất hiện tại đây để bạn theo dõi."),
      Object.assign(makeElement("a", "button button-primary", "Chọn sản phẩm"), { href: "pages/customer/customer-products.html" })
    );
    moduleView.append(empty);
    return;
  }

  const shippingStatuses = ["Đã xác nhận", "Đang xử lý", "Đang chuẩn bị", "Đang giao", "Chờ giao lại"];
  let currentFilter = "all";
  const tabsContainer = makeElement("div", "orders-filter-tabs");
  const tabDefs = [
    { id: "all", label: `Tất cả (${allOrders.length})` },
    { id: "pending", label: `Chờ xác nhận (${allOrders.filter((o) => o.status === "Chờ xác nhận").length})` },
    { id: "shipping", label: `Đang xử lý / Giao (${allOrders.filter((o) => shippingStatuses.includes(o.status)).length})` },
    { id: "completed", label: `Hoàn thành (${allOrders.filter((o) => ["Hoàn thành", "Đã giao"].includes(o.status)).length})` },
    { id: "canceled", label: `Đã hủy (${allOrders.filter((o) => o.status === "Đã hủy").length})` }
  ];

  const orderListContainer = makeElement("div", "orders-list");

  function drawOrders() {
    orderListContainer.replaceChildren();
    const filteredOrders = allOrders.filter((order) => {
      if (currentFilter === "all") return true;
      if (currentFilter === "pending") return order.status === "Chờ xác nhận";
      if (currentFilter === "shipping") return shippingStatuses.includes(order.status);
      if (currentFilter === "completed") return ["Hoàn thành", "Đã giao"].includes(order.status);
      if (currentFilter === "canceled") return order.status === "Đã hủy";
      return true;
    });

    if (filteredOrders.length === 0) {
      orderListContainer.append(makeElement("p", "empty-state", "Không có đơn hàng nào trong mục này."));
      return;
    }

    filteredOrders.forEach((order) => {
      const card = makeElement("article", "order-card");
      const isPickup = order.fulfillment === "pickup";
      const displayedStatus = isPickup && ["Đang giao", "Đang chuẩn bị"].includes(order.status)
        ? "Đang chuẩn bị"
        : isPickup && ["Hoàn thành", "Đã giao"].includes(order.status)
          ? "Đã nhận tại cửa hàng"
          : order.status;

      let statusClass = "order-status--pending";
      if (["Đã xác nhận", "Đang xử lý", "Đang chuẩn bị", "Chờ giao lại"].includes(order.status)) statusClass = "order-status--confirmed";
      else if (order.status === "Đang giao") statusClass = "order-status--shipping";
      else if (["Hoàn thành", "Đã giao"].includes(order.status)) statusClass = "order-status--completed";
      else if (order.status === "Đang hủy" || order.status === "Đã hủy") statusClass = "order-status--canceled";

      const heading = makeElement("header", "order-card-heading");
      const titleGroup = makeElement("div", "order-card-title-group");
      titleGroup.append(
        makeElement("h2", "", `Đơn hàng #${order.id}`),
        makeElement("span", `order-status ${statusClass}`, displayedStatus),
        createPaymentBadge(order)
      );
      heading.append(titleGroup);
      if (["Hoàn thành", "Đã giao", "Đã hủy"].includes(order.status)) {
        const deleteBtn = makeElement("button", "order-delete-button");
        deleteBtn.type = "button";
        deleteBtn.setAttribute("aria-label", `Xóa đơn hàng #${order.id}`);
        deleteBtn.title = "Xóa đơn hàng";
        deleteBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3"/></svg>';
        deleteBtn.addEventListener("click", () => {
          if (!window.confirm(`Bạn có chắc muốn xóa đơn hàng #${order.id} khỏi lịch sử?`)) return;
          const remainingOrders = storedArray(CUSTOMER_ORDERS_KEY, "Saved demo orders")
            .filter((savedOrder) => savedOrder.id !== order.id);
          localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(remainingOrders));
          renderOrders(account, moduleView);
        });
        heading.append(deleteBtn);
      }

      const meta = makeElement("div", "order-card-meta");
      meta.append(
        makeElement("span", "", `Ngày đặt: ${new Date(order.createdAt).toLocaleString("vi-VN")} · Thanh toán: ${order.payment || "COD"}`)
      );

      card.append(heading, meta);

      if (order.status !== "Đã hủy") {
        const timeline = makeElement("div", "order-timeline");
        const steps = [
          { label: "Đặt hàng", done: true, active: order.status === "Chờ xác nhận" },
          {
            label: "Xác nhận đơn",
            done: ["Đã xác nhận", "Đang xử lý", "Đang chuẩn bị", "Đang giao", "Chờ giao lại", "Hoàn thành", "Đã giao"].includes(order.status),
            active: ["Chờ xác nhận", "Đã xác nhận", "Đang xử lý"].includes(order.status)
          },
          {
            label: isPickup ? "Đang chuẩn bị" : "Đang giao",
            done: ["Hoàn thành", "Đã giao"].includes(order.status),
            active: ["Đang chuẩn bị", "Đang giao", "Chờ giao lại"].includes(order.status)
          },
          {
            label: isPickup ? "Đã nhận tại cửa hàng" : "Giao thành công",
            done: ["Hoàn thành", "Đã giao"].includes(order.status),
            active: ["Hoàn thành", "Đã giao"].includes(order.status)
          }
        ];
        steps.forEach((st, idx) => {
          const nextStep = steps[idx + 1];
          const hasProgress = nextStep && (nextStep.done || nextStep.active);
          const stepEl = makeElement("div", `timeline-step${st.done ? " is-done" : ""}${st.active ? " is-active" : ""}${hasProgress ? " has-progress" : ""}`);
          stepEl.append(makeElement("div", "timeline-dot", String(idx + 1)), makeElement("span", "timeline-label", st.label));
          timeline.append(stepEl);
        });
        card.append(timeline);

        if (order.status === "Chờ giao lại" && order.deliveryIssueReason) {
          const retryNotice = makeElement("p", "", `Ghi chú giao hàng: ${order.deliveryIssueReason} (Nhân viên giao hàng sẽ liên hệ giao lại).`);
          retryNotice.style.cssText = "padding:8px 12px;background:#fff8e1;border-left:4px solid #f57c00;border-radius:4px;font-size:.85rem;color:#7a4100;";
          card.append(retryNotice);
        }
      } else if (order.status === "Đã hủy") {
        const cancelBox = makeElement("div", "order-cancel-notice");
        cancelBox.style.cssText = "padding:10px 14px; background:#ffebee; border-left:4px solid #d32f2f; border-radius:4px; font-size:.88rem; color:#b71c1c; margin:4px 0 10px;";
        cancelBox.textContent = `Đơn hàng đã được hủy${order.cancelReason ? `. Lý do: ${order.cancelReason}` : ""}${order.canceledAt ? ` (Lúc: ${new Date(order.canceledAt).toLocaleTimeString("vi-VN")} ${new Date(order.canceledAt).toLocaleDateString("vi-VN")})` : ""}`;
        card.append(cancelBox);
      }

      if (order.fulfillment === "delivery" && order.address) {
        card.append(makeElement("p", "", `Địa chỉ giao: ${order.address}${order.deliveryTime ? ` (${order.deliveryTime})` : ""}`));
      } else {
        card.append(makeElement("p", "", `Nhận tại cửa hàng Hoa Xinh${order.deliveryTime ? ` · Khung giờ: ${order.deliveryTime}` : ""}`));
      }

      if (order.shipperName && order.fulfillment === "delivery") {
        card.append(makeElement("p", "", `Nhân viên giao hàng: ${order.shipperName}${order.shipperPhone ? ` (${order.shipperPhone})` : ""}`));
      }

      order.items.forEach((item) => {
        card.append(makeElement("p", "order-item", `${item.name} × ${item.quantity} ${item.unit} · ${currency.format(item.price * item.quantity)}`));
      });

      if (order.discountAmount > 0) {
        card.append(makeElement("p", "order-item", `Khuyến mãi${order.promotionCode ? ` (${order.promotionCode})` : ""}: -${currency.format(order.discountAmount)}`));
      }

      if (order.fulfillment === "delivery") {
        const kmNote = order.distanceKm ? ` (${Number(order.distanceKm).toLocaleString("vi-VN")} km${order.shippingTierLabel ? ` · ${order.shippingTierLabel}` : ""})` : "";
        card.append(makeElement("p", "order-item", `Phí vận chuyển: ${order.shippingFee ? currency.format(order.shippingFee) : "0 ₫"}${kmNote}`));
      }

      card.append(makeElement("strong", "order-total", `Tổng thanh toán: ${currency.format(order.total)}`));

      const actionsRow = makeElement("div", "order-card-actions");

      if (isOrderCompleted(order)) {
        const reviewStatus = evaluateOrderReviewEligibility(account.phone, order);
        if (reviewStatus.canCreate) {
          const reviewButton = makeElement(
            "a",
            "button button-primary order-review-button",
            reviewStatus.label
          );
          reviewButton.href = `pages/customer/customer-reviews.html?orderId=${encodeURIComponent(order.id)}`;
          actionsRow.append(reviewButton);
        } else if (reviewStatus.canEdit) {
          const editButton = makeElement(
            "a",
            "button button-outline order-review-button",
            reviewStatus.label
          );
          editButton.href = `pages/customer/customer-reviews.html?orderId=${encodeURIComponent(order.id)}&mode=edit`;
          actionsRow.append(editButton);
        } else if (reviewStatus.label) {
          actionsRow.append(makeElement("span", "order-reviewed-label", reviewStatus.label));
        }
      }

      if (order.status === "Chờ xác nhận") {
        const cancelBtn = makeElement("button", "button button-outline-danger", "Hủy đơn hàng");
        cancelBtn.type = "button";
        cancelBtn.addEventListener("click", () => {
          openCancelModal(order);
        });
        actionsRow.append(cancelBtn);
      }

      if (actionsRow.childElementCount) card.append(actionsRow);
      orderListContainer.append(card);
    });
  }

  function openCancelModal(order) {
    const backdrop = makeElement("div", "modal-backdrop");
    const modal = makeElement("div", "modal-content");
    modal.innerHTML = `
      <h3>Hủy đơn hàng #${order.id}</h3>
      <p class="section-hint">Bạn có chắc chắn muốn hủy đơn hàng này không? Vui lòng chọn lý do:</p>
      <label for="cancel-reason-select">Lý do hủy đơn:</label>
      <select id="cancel-reason-select" class="product-select" style="width:100%">
        <option value="Tôi muốn đổi sản phẩm hoặc số lượng">Tôi muốn đổi sản phẩm hoặc số lượng</option>
        <option value="Tôi muốn đổi địa chỉ hoặc giờ giao hàng">Tôi muốn đổi địa chỉ hoặc giờ giao hàng</option>
        <option value="Tìm thấy giá tốt hơn ở nơi khác">Tìm thấy giá tốt hơn ở nơi khác</option>
        <option value="Đổi ý, không muốn mua nữa">Đổi ý, không muốn mua nữa</option>
        <option value="Lý do khác">Lý do khác</option>
      </select>
      <div class="modal-buttons">
        <button type="button" class="button" id="modal-cancel-close">Đóng</button>
        <button type="button" class="button button-outline-danger" id="modal-cancel-confirm">Xác nhận hủy đơn</button>
      </div>
    `;
    backdrop.append(modal);
    document.body.append(backdrop);

    modal.querySelector("#modal-cancel-close").addEventListener("click", () => backdrop.remove());
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.remove();
    });
    modal.querySelector("#modal-cancel-confirm").addEventListener("click", () => {
      const reason = modal.querySelector("#cancel-reason-select").value;
      const canceledAt = new Date().toISOString();
      const allUpdated = storedArray(CUSTOMER_ORDERS_KEY, "Saved demo orders");
      const targetOrder = allUpdated.find((o) => o.id === order.id);
      if (targetOrder) {
        targetOrder.status = "Đã hủy";
        targetOrder.cancelReason = reason;
        targetOrder.canceledAt = canceledAt;
        if (resolveOrderPaymentStatus(targetOrder) === "Đã thanh toán") {
          targetOrder.paymentStatus = "Chờ hoàn tiền MoMo";
        }
        localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(allUpdated));
        adjustFlowerStock(targetOrder.items, 1);
      }
      backdrop.remove();
      renderOrders(account, moduleView);
    });
  }

  tabDefs.forEach((tab) => {
    const tabBtn = makeElement("button", `orders-tab${tab.id === currentFilter ? " is-active" : ""}`, tab.label);
    tabBtn.type = "button";
    tabBtn.addEventListener("click", () => {
      currentFilter = tab.id;
      tabsContainer.querySelectorAll(".orders-tab").forEach((btn) => btn.classList.toggle("is-active", btn === tabBtn));
      drawOrders();
    });
    tabsContainer.append(tabBtn);
  });

  moduleView.append(tabsContainer, orderListContainer);
  drawOrders();
}

function renderReviews(account, moduleView) {
  moduleView.replaceChildren();
  const search = new URLSearchParams(location.search);
  const orderId = search.get("orderId");
  const isEditing = search.get("mode") === "edit";
  const order = storedArray(CUSTOMER_ORDERS_KEY, "Saved demo orders")
    .find((item) => item.id === orderId && item.customerPhone === account.phone && isOrderCompleted(item));
  if (!order) {
    const empty = makeElement("div", "empty-state");
    empty.append(
      makeElement("h2", "", "Không tìm thấy đơn hàng"),
      makeElement("p", "", "Chỉ đánh giá được đơn đã giao thành công."),
      Object.assign(makeElement("a", "button button-primary", "Xem đơn hàng"), { href: "pages/customer/customer-orders.html" })
    );
    moduleView.append(empty);
    return;
  }

  const savedReviews = getOrderReviews(account.phone, order.id);
  const reviewEligibility = evaluateOrderReviewEligibility(account.phone, order);
  const effectiveEditing = isEditing || reviewEligibility.canEdit;

  if (reviewEligibility.state === "expired_create") {
    const expiredBox = makeElement("div", "empty-state");
    expiredBox.append(
      makeElement("h2", "", "Đã quá thời hạn gửi đánh giá"),
      makeElement("p", "", "Đơn hàng chỉ được gửi đánh giá mới trong vòng 24 giờ kể từ khi giao thành công."),
      Object.assign(makeElement("a", "button button-primary", "Quay lại đơn hàng"), { href: "pages/customer/customer-orders.html" })
    );
    moduleView.append(expiredBox);
    return;
  }

  if (reviewEligibility.state === "expired_edit" || (effectiveEditing && !reviewEligibility.canEdit && savedReviews.length > 0)) {
    const expiredEditBox = makeElement("div", "empty-state");
    expiredEditBox.append(
      makeElement("h2", "", "Đã hết thời hạn sửa đánh giá"),
      makeElement("p", "", "Đánh giá chỉ được phép chỉnh sửa trong vòng 15 ngày kể từ khi gửi lần đầu."),
      Object.assign(makeElement("a", "button button-primary", "Quay lại đơn hàng"), { href: "pages/customer/customer-orders.html" })
    );
    moduleView.append(expiredEditBox);
    return;
  }

  const existing = effectiveEditing ? savedReviews : [];
  const existingByProduct = new Map(existing.map((review) => [review.productId, review]));
  let selectedImages = effectiveEditing ? [...(existing.find((review) => Array.isArray(review.images))?.images || [])] : [];
  const form = document.createElement("form");
  form.id = "review-form";
  form.append(
    makeElement("h2", "review-form-title", effectiveEditing ? `Sửa đánh giá · Đơn #${order.id}` : `Đánh giá đơn #${order.id}`)
  );
  const productList = makeElement("div", "review-product-list");
  (order.items || []).forEach((item) => {
    const saved = effectiveEditing ? existingByProduct.get(item.id) : null;
    const card = makeElement("article", "review-product-card");
    card.dataset.productId = item.id;
    card.dataset.productName = item.name;
    const flower = flowers.find((product) => product.id === item.id);
    const identity = makeElement("div", "review-product-identity");
    const thumbnail = makeElement("div", `review-product-thumb flower-art flower-art--${flower?.style || "rose"}`, flower?.symbol || "✿");
    thumbnail.setAttribute("role", "img");
    thumbnail.setAttribute("aria-label", item.name);
    const productDetails = makeElement("div", "review-product-details");
    productDetails.append(
      makeElement("h3", "", item.name),
      makeElement("p", "review-order-meta", `${item.quantity} ${item.unit}`)
    );
    identity.append(thumbnail, productDetails);
    card.append(
      identity,
      makeElement("label", "", "Đánh giá sản phẩm"),
      createStarPicker(`rating-${item.id}`, saved?.rating || 0)
    );
    const contentLabel = makeElement("label", "", "Nội dung đánh giá");
    const textarea = document.createElement("textarea");
    textarea.name = `content-${item.id}`;
    textarea.rows = 3;
    textarea.placeholder = "Chia sẻ cảm nhận về sản phẩm...";
    textarea.value = saved?.content || "";
    contentLabel.append(textarea);
    card.append(contentLabel);
    productList.append(card);
  });
  form.append(productList);

  const imageSection = makeElement("div", "review-images-section");
  imageSection.append(makeElement("h3", "", `Thêm ít nhất ${REVIEW_MIN_IMAGES} hình ảnh/video về sản phẩm`));
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/*,video/*";
  fileInput.multiple = true;
  fileInput.id = "review-images";
  fileInput.className = "review-upload-input";
  fileInput.setAttribute("aria-label", "Chọn hình ảnh hoặc video về sản phẩm");
  const uploadFrame = makeElement("div", "review-upload-frame");
  const uploadButton = makeElement("label", "review-upload-button", "Chọn ảnh / video");
  uploadButton.htmlFor = fileInput.id;
  const dropzoneHint = makeElement(
    "p",
    "review-dropzone-hint",
    "Hoặc kéo và thả hình ảnh / video trực tiếp vào khung này"
  );
  const preview = makeElement("div", "review-image-preview");
  const renderPreview = () => {
    preview.replaceChildren();
    preview.hidden = selectedImages.length === 0;
    selectedImages.forEach((src, index) => {
      const thumb = makeElement("div", "review-image-thumb");
      if (src.startsWith("data:video/")) {
        const video = document.createElement("video");
        video.src = src;
        video.setAttribute("aria-label", `Video đánh giá ${index + 1}`);
        video.controls = true;
        thumb.append(video);
      } else {
        const image = document.createElement("img");
        image.src = src;
        image.alt = `Ảnh đánh giá ${index + 1}`;
        thumb.append(image);
      }
      const removeThumbBtn = makeElement("button", "review-thumb-remove", "×");
      removeThumbBtn.type = "button";
      removeThumbBtn.title = "Gỡ tệp này";
      removeThumbBtn.setAttribute("aria-label", `Gỡ tệp đánh giá ${index + 1}`);
      removeThumbBtn.addEventListener("click", () => {
        selectedImages = selectedImages.filter((_, itemIndex) => itemIndex !== index);
        renderPreview();
      });
      thumb.append(removeThumbBtn);
      preview.append(thumb);
    });
  };
  renderPreview();
  uploadFrame.append(fileInput, uploadButton, dropzoneHint, preview);
  imageSection.append(uploadFrame);
  form.append(imageSection);

  const message = makeElement("p", "review-form-message");
  message.id = "review-message";
  message.setAttribute("role", "alert");
  message.hidden = true;
  form.insertBefore(message, imageSection);
  productList.addEventListener("click", (event) => {
    if (event.target.closest(".review-star-button")) message.hidden = true;
  });
  const actions = makeElement("div", "review-form-actions");
  actions.append(
    Object.assign(makeElement("a", "button button-outline", "Quay lại đơn hàng"), { href: "pages/customer/customer-orders.html" }),
    Object.assign(makeElement("button", "button button-primary", effectiveEditing ? "Lưu chỉnh sửa" : "Gửi đánh giá"), { type: "submit" })
  );
  form.append(actions);

  async function handleIncomingReviewFiles(rawFiles) {
    const allFiles = [...(rawFiles || [])];
    if (!allFiles.length) return;
    const validFiles = allFiles.filter((file) => /^(image|video)\//i.test(file.type || ""));
    if (!validFiles.length) {
      message.textContent = "Chỉ hỗ trợ kéo thả hoặc tải lên tệp hình ảnh hoặc video.";
      message.hidden = false;
      return;
    }
    try {
      const incomingUrls = await readFilesAsDataUrls(validFiles);
      const existingSet = new Set(selectedImages);
      incomingUrls.forEach((url) => {
        if (url && !existingSet.has(url)) {
          existingSet.add(url);
          selectedImages.push(url);
        }
      });
      renderPreview();
      if (validFiles.length < allFiles.length) {
        message.textContent = "Một số tệp không phải hình ảnh/video đã được bỏ qua.";
        message.hidden = false;
      } else {
        message.hidden = true;
      }
    } catch (error) {
      console.error(error);
      message.textContent = "Không đọc được ảnh. Hãy thử chọn hoặc kéo thả lại.";
      message.hidden = false;
    }
  }

  fileInput.addEventListener("change", async () => {
    await handleIncomingReviewFiles(fileInput.files);
    fileInput.value = "";
  });

  let dragDepth = 0;
  uploadFrame.addEventListener("dragenter", (event) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepth += 1;
    uploadFrame.classList.add("is-dragover");
  });
  uploadFrame.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    uploadFrame.classList.add("is-dragover");
  });
  uploadFrame.addEventListener("dragleave", (event) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) uploadFrame.classList.remove("is-dragover");
  });
  uploadFrame.addEventListener("drop", async (event) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepth = 0;
    uploadFrame.classList.remove("is-dragover");
    await handleIncomingReviewFiles(event.dataTransfer?.files);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    message.hidden = true;
    const latestEligibility = evaluateOrderReviewEligibility(account.phone, order);
    if (!latestEligibility.canCreate && !latestEligibility.canEdit) {
      message.textContent = latestEligibility.state === "expired_create"
        ? "Đơn hàng đã quá hạn 24 giờ để gửi đánh giá mới."
        : "Đánh giá của đơn hàng này đã quá hạn 15 ngày để chỉnh sửa.";
      message.hidden = false;
      return;
    }
    const entries = [...productList.querySelectorAll(".review-product-card")].map((card) => {
      const productId = card.dataset.productId;
      return {
        productId,
        productName: card.dataset.productName,
        rating: Number(card.querySelector(`input[name="rating-${productId}"]`)?.value || 0),
        content: String(card.querySelector(`textarea[name="content-${productId}"]`)?.value || "").trim()
      };
    });
    const ratedEntries = entries.filter((entry) => entry.rating >= 1);
    if (!ratedEntries.length) {
      message.textContent = "Bạn chưa chọn số sao kìa! Cho shop xin đánh giá nhé!";
      message.hidden = false;
      return;
    }
    const now = new Date().toISOString();
    const reviews = storedArray(CUSTOMER_REVIEWS_KEY, "Saved demo reviews");
    ratedEntries.forEach((entry) => {
      const reviewIndex = reviews.findIndex((review) => review.customerPhone === account.phone && review.orderId === order.id && review.productId === entry.productId);
      const previousReview = reviewIndex >= 0 ? reviews[reviewIndex] : null;
      const updatedReview = {
        ...previousReview,
        orderId: order.id,
        productId: entry.productId,
        productName: entry.productName,
        customerPhone: account.phone,
        customerName: account.name || "Khách hàng",
        rating: entry.rating,
        content: entry.content,
        images: selectedImages,
        createdAt: previousReview?.createdAt || now,
        updatedAt: now
      };
      if (reviewIndex >= 0) reviews[reviewIndex] = updatedReview;
      else reviews.unshift(updatedReview);
    });
    localStorage.setItem(CUSTOMER_REVIEWS_KEY, JSON.stringify(reviews));
    location.assign(`pages/customer/customer-orders.html?reviewed=${encodeURIComponent(order.id)}`);
  });
  moduleView.append(form);
}

function renderModule(moduleView, feature) {
  moduleView.replaceChildren();
  const description = document.createElement("p");
  description.className = "module-description";
  description.textContent = feature.description;
  const taskList = document.createElement("div");
  taskList.className = "module-task-list";

  feature.tasks.forEach((task, index) => {
    const item = document.createElement("article");
    item.className = "module-task";
    const number = document.createElement("span");
    number.className = "module-task-number";
    number.textContent = String(index + 1).padStart(2, "0");
    const label = document.createElement("h4");
    label.textContent = task;
    const placeholder = document.createElement("p");
    placeholder.textContent = "Giao diện minh họa cho chức năng này đang được kết nối trong demo.";
    item.append(number, label, placeholder);
    taskList.append(item);
  });

  moduleView.append(description, taskList);
}

function renderRoleDashboard(account) {
  const role = roles[account.role];
  if (!role || account.role === "customer") {
    location.replace(new URL("index.html", document.baseURI));
    return;
  }

  const title = document.querySelector("#dashboard-title");
  title.textContent = "Trang chủ";
  document.title = "Trang chủ | Hoa Xinh";

  const profile = document.querySelector("#dashboard-profile");
  profile.replaceChildren();
  profile.append(makeElement("h2", "", account.role === "owner" ? "Thông tin chủ cửa hàng" : "Thông tin nhân viên"));
  const fields = account.role === "owner"
    ? [["Họ tên", account.name], ["Chức vụ", role.label], ["Số điện thoại", account.phone], ["Địa chỉ", account.address]]
    : [["Họ tên", account.name], ["Mã NV", account.employeeId], ["Giới tính", account.gender], ["Chức vụ", account.position || role.label], ["Số điện thoại", account.phone], ["Địa chỉ", account.address]];
  const details = document.createElement("dl");
  details.className = "dashboard-profile-details";
  fields.forEach(([label, value]) => {
    details.append(
      makeElement("dt", "", label),
      makeElement("dd", "", value || "Chưa cập nhật")
    );
  });
  profile.append(details);

  const actions = document.querySelector("#dashboard-actions");
  actions.replaceChildren();
  const featureIcons = {
    "product-catalog": "✿",
    "daily-flowers": "↑",
    users: "♙",
    stats: "▤",
    promotions: "%",
    "new-orders": "▣",
    "confirm-orders": "✓",
    "order-status": "↻",
    invoices: "▤",
    delivery: "➜",
    "assigned-orders": "▣",
    "active-delivery": "➜",
    "delivery-history": "✓",
    "reply-contact": "☎",
    "reply-reviews": "★",
    "find-orders": "⌕",
    "find-users": "♙",
    "stock-in": "↓",
    "stock-loss": "−",
    "stock-report": "▦",
    "stock-in-report": "▤",
    "loss-report": "!"
  };
  role.features.forEach((feature, index) => {
    const link = document.createElement("a");
    link.className = "dashboard-action-card";
    link.href = feature.file;
    const icon = makeElement("span", "dashboard-action-icon", featureIcons[feature.id] || String(index + 1).padStart(2, "0"));
    icon.setAttribute("aria-hidden", "true");
    link.append(icon, makeElement("span", "dashboard-action-title", feature.title));
    actions.append(link);
  });
}

function renderOwnerPromotions(moduleView) {
  moduleView.replaceChildren();
  const intro = makeElement(
    "p",
    "module-description",
    "Danh sách bảng khuyến mãi dưới đây được đồng bộ trực tiếp với ô Áp dụng khuyến mãi tại trang Đặt hàng của khách."
  );

  const form = document.createElement("form");
  form.className = "promo-admin-form";
  form.innerHTML = `
    <label>Mã khuyến mãi<input name="code" placeholder="VD: HOA30K" required></label>
    <label>Tên chương trình<input name="name" placeholder="VD: Giảm 30k đơn từ 250k" required></label>
    <label>Loại ưu đãi
      <select name="discountType">
        <option value="fixed">Giảm tiền trực tiếp (₫)</option>
        <option value="percent">Giảm theo phần trăm (%)</option>
      </select>
    </label>
    <label>Giá trị giảm<input name="discountValue" type="number" min="1" value="30000" required></label>
    <label>Giảm tối đa (₫)<input name="maxDiscount" type="number" min="0" value="30000"></label>
    <label>Đơn tối thiểu (₫)<input name="minOrderValue" type="number" min="0" value="250000" required></label>
    <label>Nhóm áp dụng
      <select name="applicableGroup">
        <option value="all">Tất cả sản phẩm</option>
        <option value="hoa">Nhóm Hoa tươi</option>
        <option value="phu-kien">Nhóm Phụ kiện</option>
      </select>
    </label>
    <label>Hạn áp dụng<input name="endDate" type="date" value="2026-12-31" required></label>
    <label class="full-span">Mô tả điều kiện chi tiết<input name="description" placeholder="Mô tả hiển thị khi khách bấm Xem chi tiết khuyến mãi"></label>
    <div class="full-span" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <span id="promo-admin-msg" class="contact-status" hidden></span>
      <button type="submit" class="button button-primary">Thêm chương trình khuyến mãi</button>
    </div>
  `;

  const tableWrap = makeElement("div", "admin-table-wrap");
  function drawTable() {
    tableWrap.replaceChildren();
    const table = makeElement("table", "admin-table");
    table.innerHTML = `
      <thead>
        <tr>
          <th>Mã KM</th>
          <th>Tên chương trình</th>
          <th>Mức giảm</th>
          <th>Đơn tối thiểu</th>
          <th>Phạm vi</th>
          <th>Hạn dùng</th>
          <th>Trạng thái</th>
          <th>Thao tác</th>
        </tr>
      </thead>
      <tbody></tbody>
    `;
    const tbody = table.querySelector("tbody");
    promotions.forEach((promo, index) => {
      const tr = document.createElement("tr");
      const benefit = promo.discountType === "percent"
        ? `${promo.discountValue}% (tối đa ${currency.format(promo.maxDiscount || 0)})`
        : currency.format(promo.discountValue || 0);
      const scope = promo.applicableGroup === "hoa"
        ? "Hoa tươi"
        : promo.applicableGroup === "phu-kien"
          ? "Phụ kiện"
          : "Tất cả";
      const isActive = promo.status === "active";
      tr.append(
        makeElement("td", "", promo.code),
        makeElement("td", "", promo.name),
        makeElement("td", "", benefit),
        makeElement("td", "", currency.format(promo.minOrderValue || 0)),
        makeElement("td", "", scope),
        makeElement("td", "", `${promo.startDate || "2026-01-01"} → ${promo.endDate || "2026-12-31"}`)
      );
      const statusTd = document.createElement("td");
      statusTd.append(
        makeElement(
          "span",
          `payment-badge ${isActive ? "payment-badge--paid" : "payment-badge--unpaid"}`,
          isActive ? "Đang áp dụng" : "Tạm ngưng"
        )
      );
      const actionsTd = document.createElement("td");
      actionsTd.style.display = "flex";
      actionsTd.style.gap = "6px";
      const toggleBtn = makeElement("button", "btn-icon-text", isActive ? "Tạm ngưng" : "Kích hoạt");
      toggleBtn.type = "button";
      toggleBtn.addEventListener("click", () => {
        promo.status = isActive ? "inactive" : "active";
        savePromotions([...promotions]);
        drawTable();
      });
      const delBtn = makeElement("button", "btn-icon-text btn-delete", "Xóa");
      delBtn.type = "button";
      delBtn.addEventListener("click", () => {
        const next = promotions.filter((_, idx) => idx !== index);
        savePromotions(next);
        drawTable();
      });
      actionsTd.append(toggleBtn, delBtn);
      tr.append(statusTd, actionsTd);
      tbody.append(tr);
    });
    tableWrap.append(table);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const code = String(data.get("code") || "").trim().toUpperCase();
    const name = String(data.get("name") || "").trim();
    const msg = form.querySelector("#promo-admin-msg");
    if (!code || !name) return;
    if (promotions.some((p) => p.code.toUpperCase() === code)) {
      msg.textContent = `Mã khuyến mãi ${code} đã tồn tại trong bảng.`;
      msg.hidden = false;
      return;
    }
    const discountType = String(data.get("discountType"));
    const discountValue = Math.max(1, Number(data.get("discountValue") || 0));
    const maxDiscount = Math.max(0, Number(data.get("maxDiscount") || (discountType === "fixed" ? discountValue : 0)));
    const minOrderValue = Math.max(0, Number(data.get("minOrderValue") || 0));
    const newPromo = {
      id: `promo-${Date.now()}`,
      code,
      name,
      discountType,
      discountValue,
      maxDiscount,
      minOrderValue,
      applicableGroup: String(data.get("applicableGroup") || "all"),
      startDate: new Date().toISOString().slice(0, 10),
      endDate: String(data.get("endDate") || "2026-12-31"),
      status: "active",
      description: String(data.get("description") || "").trim() || `${name} cho đơn từ ${currency.format(minOrderValue)}.`
    };
    savePromotions([newPromo, ...promotions]);
    form.reset();
    msg.textContent = `Đã thêm mã khuyến mãi ${code} vào bảng khuyến mãi.`;
    msg.hidden = false;
    drawTable();
  });

  drawTable();
  moduleView.append(intro, form, tableWrap);
}

function renderSalesWorkspace(account, featureId, moduleView) {
  moduleView.replaceChildren();
  const orders = storedArray(CUSTOMER_ORDERS_KEY, "Saved demo orders");
  const shippers = accounts.filter((acc) => acc.role === "delivery");
  const defaultShipper = shippers[0] || { phone: "0901234566", name: "Nhân viên giao hàng" };

  if (featureId === "invoices") {
    const desc = makeElement("p", "module-description", "Bảng hóa đơn tổng hợp tiền hàng, mã khuyến mãi, phí vận chuyển và trạng thái thanh toán của từng đơn.");
    const wrap = makeElement("div", "admin-table-wrap");
    const table = makeElement("table", "admin-table");
    table.innerHTML = `
      <thead>
        <tr>
          <th>Mã đơn</th>
          <th>Khách hàng</th>
          <th>Hình thức</th>
          <th>Tiền hàng</th>
          <th>Khuyến mãi</th>
          <th>Phí ship</th>
          <th>Tổng cộng</th>
          <th>Thanh toán</th>
          <th>Trạng thái đơn</th>
        </tr>
      </thead>
      <tbody></tbody>
    `;
    const tbody = table.querySelector("tbody");
    orders.forEach((order) => {
      const tr = document.createElement("tr");
      tr.append(
        makeElement("td", "", `#${order.id}`),
        makeElement("td", "", `${order.customerName} (${order.phone || order.customerPhone})`),
        makeElement("td", "", order.fulfillment === "pickup" ? "Nhận tại quầy" : "Giao tận nơi"),
        makeElement("td", "", currency.format(order.subtotal || order.total || 0)),
        makeElement("td", "", order.discountAmount ? `-${currency.format(order.discountAmount)} (${order.promotionCode})` : "0 ₫"),
        makeElement("td", "", currency.format(order.shippingFee || 0)),
        makeElement("td", "", currency.format(order.total || 0))
      );
      const payTd = document.createElement("td");
      payTd.append(createPaymentBadge(order));
      tr.append(payTd, makeElement("td", "", order.status));
      tbody.append(tr);
    });
    wrap.append(table);
    moduleView.append(desc, wrap);
    return;
  }

  let filtered = orders;
  let emptyText = "Hiện chưa có đơn hàng nào trong danh mục này.";
  if (featureId === "new-orders" || featureId === "confirm-orders") {
    filtered = orders.filter((o) => o.status === "Chờ xác nhận");
    emptyText = "Không có đơn hàng mới nào đang chờ xác nhận.";
  } else if (featureId === "delivery") {
    filtered = orders.filter((o) => o.fulfillment === "delivery" && o.status !== "Đã hủy");
    emptyText = "Chưa có đơn giao tận nơi nào cần điều phối.";
  } else if (featureId === "order-status") {
    filtered = orders.filter((o) => o.status !== "Đã hủy");
  }

  if (!filtered.length) {
    moduleView.append(makeElement("p", "empty-state", emptyText));
    return;
  }

  const list = makeElement("div", "orders-list");
  filtered.forEach((order) => {
    const card = makeElement("article", "order-card");
    const isPickup = order.fulfillment === "pickup";
    const head = makeElement("header", "order-card-heading");
    const titleGroup = makeElement("div", "order-card-title-group");
    titleGroup.append(
      makeElement("h2", "", `Đơn #${order.id}`),
      makeElement("span", "order-status order-status--confirmed", order.status),
      createPaymentBadge(order)
    );
    head.append(titleGroup);
    card.append(
      head,
      makeElement("p", "", `Khách nhận: ${order.customerName} · SĐT: ${order.phone || order.customerPhone} · Phương thức: ${order.payment || "COD"}`),
      makeElement("p", "", isPickup ? `Nhận tại cửa hàng (${order.deliveryTime || "Trong ngày"})` : `Giao tận nơi: ${order.address} (${order.deliveryTime || "Trong ngày"})`)
    );
    (order.items || []).forEach((item) => {
      card.append(makeElement("p", "order-item", `${item.name} × ${item.quantity} ${item.unit}`));
    });
    card.append(makeElement("strong", "order-total", `Tổng thanh toán: ${currency.format(order.total)}`));

    if (order.shipperName && !isPickup) {
      card.append(makeElement("p", "", `Phân công giao hàng: ${order.shipperName} (${order.shipperPhone})`));
    }

    const actions = makeElement("div", "order-card-actions");
    const saveOrderChange = (mutator) => {
      const latest = storedArray(CUSTOMER_ORDERS_KEY, "Saved demo orders");
      const target = latest.find((o) => o.id === order.id);
      if (!target) return;
      mutator(target);
      localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(latest));
      renderSalesWorkspace(account, featureId, moduleView);
    };

    if (order.status === "Chờ xác nhận") {
      const confirmBtn = makeElement("button", "button button-primary", "Xác nhận đơn hàng");
      confirmBtn.type = "button";
      confirmBtn.addEventListener("click", () => {
        saveOrderChange((target) => {
          target.status = "Đã xác nhận";
          target.confirmedAt = new Date().toISOString();
          if (target.fulfillment === "delivery" && !target.shipperPhone) {
            target.shipperPhone = defaultShipper.phone;
            target.shipperName = defaultShipper.name;
          }
        });
      });
      actions.append(confirmBtn);
    }

    if (!isPickup && ["Đã xác nhận", "Đang xử lý"].includes(order.status) && !order.shipperPhone) {
      const assignBtn = makeElement("button", "button button-primary", `Bàn giao cho ${defaultShipper.name}`);
      assignBtn.type = "button";
      assignBtn.addEventListener("click", () => {
        saveOrderChange((target) => {
          target.shipperPhone = defaultShipper.phone;
          target.shipperName = defaultShipper.name;
          target.handoverAt = new Date().toISOString();
        });
      });
      actions.append(assignBtn);
    }

    // Với đơn Nhận tại cửa hàng: chuẩn bị & thu tiền tại quầy trước khi hoàn tất
    if (isPickup && order.status === "Đã xác nhận") {
      const prepBtn = makeElement("button", "button button-primary", "Chuyển sang Đang chuẩn bị hoa");
      prepBtn.type = "button";
      prepBtn.addEventListener("click", () => {
        saveOrderChange((target) => {
          target.status = "Đang chuẩn bị";
        });
      });
      actions.append(prepBtn);
    }

    if (isPickup && ["Đã xác nhận", "Đang chuẩn bị"].includes(order.status)) {
      const unpaid = resolveOrderPaymentStatus(order) !== "Đã thanh toán";
      let pickupPaidCheckbox = null;
      const pickupErr = makeElement("p", "form-message");
      pickupErr.hidden = true;
      if (unpaid) {
        const codBox = makeElement("div", "delivery-cod-box");
        codBox.append(makeElement("strong", "", `Khách thanh toán tại quầy: ${currency.format(order.total)}`));
        const label = makeElement("label", "delivery-cod-check");
        pickupPaidCheckbox = document.createElement("input");
        pickupPaidCheckbox.type = "checkbox";
        label.append(pickupPaidCheckbox, makeElement("span", "", "Xác nhận đã thu đủ tiền tại cửa hàng"));
        codBox.append(document.createElement("br"), label);
        card.append(codBox, pickupErr);
      }
      const completePickupBtn = makeElement("button", "button button-primary", "Xác nhận khách đã nhận tại cửa hàng");
      completePickupBtn.type = "button";
      completePickupBtn.addEventListener("click", () => {
        if (unpaid && !pickupPaidCheckbox?.checked) {
          pickupErr.textContent = "Vui lòng xác nhận đã thu tiền trước khi hoàn tất bàn giao hoa tại quầy.";
          pickupErr.hidden = false;
          return;
        }
        saveOrderChange((target) => {
          const nowIso = new Date().toISOString();
          target.status = "Hoàn thành";
          target.paymentStatus = "Đã thanh toán";
          target.paidAt = target.paidAt || nowIso;
          target.deliveredAt = nowIso;
        });
      });
      actions.append(completePickupBtn);
    }

    if (actions.childElementCount) card.append(actions);
    list.append(card);
  });

  moduleView.append(list);
}

function renderDeliveryWorkspace(account, featureId, moduleView) {
  moduleView.replaceChildren();
  const allOrders = storedArray(CUSTOMER_ORDERS_KEY, "Saved demo orders")
    .filter((order) => order.fulfillment === "delivery");

  // 1. Lịch sử giao & Đối soát thu hộ COD
  if (featureId === "delivery-history") {
    const completed = allOrders.filter((o) => ["Đã giao", "Hoàn thành"].includes(o.status));
    const failed = allOrders.filter((o) => o.status === "Đã hủy" && o.deliveryIssueReason);
    const codCollectedTotal = completed
      .filter((o) => o.paymentMethod === "COD" || String(o.payment || "").includes("COD"))
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    const statsGrid = makeElement("div", "customer-stats-grid");
    statsGrid.style.marginBottom = "18px";
    [
      { label: "Đơn đã giao thành công", value: completed.length },
      { label: "Tổng tiền COD đã thu hộ", value: currency.format(codCollectedTotal) },
      { label: "Đơn sự cố / hủy giao", value: failed.length }
    ].forEach((st) => {
      const statCard = makeElement("div", "customer-stat-card");
      statCard.append(makeElement("div", "stat-number", String(st.value)), makeElement("div", "stat-label", st.label));
      statsGrid.append(statCard);
    });
    moduleView.append(statsGrid);

    const historyOrders = [...completed, ...failed];
    if (!historyOrders.length) {
      moduleView.append(makeElement("p", "empty-state", "Chưa có lịch sử giao hàng nào."));
      return;
    }
    const list = makeElement("div", "orders-list");
    historyOrders.forEach((order) => {
      const card = makeElement("article", "order-card");
      const head = makeElement("header", "order-card-heading");
      const tg = makeElement("div", "order-card-title-group");
      tg.append(
        makeElement("h2", "", `Đơn #${order.id}`),
        makeElement("span", `order-status ${order.status === "Đã hủy" ? "order-status--canceled" : "order-status--completed"}`, order.status),
        createPaymentBadge(order)
      );
      head.append(tg);
      card.append(
        head,
        makeElement("p", "", `Người nhận: ${order.customerName} (${order.phone || order.customerPhone})`),
        makeElement("p", "", `Địa chỉ: ${order.address}`),
        makeElement("p", "", `Hoàn tất lúc: ${order.deliveredAt ? new Date(order.deliveredAt).toLocaleString("vi-VN") : (order.canceledAt ? new Date(order.canceledAt).toLocaleString("vi-VN") : "—")}`),
        makeElement("strong", "order-total", `Giá trị đơn: ${currency.format(order.total)} (${order.payment || "COD"})`)
      );
      list.append(card);
    });
    moduleView.append(list);
    return;
  }

  // 2. Đơn hàng chờ nhận giao (assigned-orders)
  if (featureId === "assigned-orders") {
    const waitingOrders = allOrders.filter((o) => ["Đã xác nhận", "Đang xử lý", "Chờ giao lại", "Chờ xác nhận"].includes(o.status));
    const intro = makeElement(
      "p",
      "module-description",
      "Danh sách các đơn giao tận nơi cần nhân viên giao hàng tiếp nhận. Khi bấm Nhận đơn & Bắt đầu giao, trạng thái đơn của khách sẽ chuyển sang Đang giao."
    );
    moduleView.append(intro);

    if (!waitingOrders.length) {
      moduleView.append(makeElement("p", "empty-state", "Hiện không có đơn hàng nào đang chờ nhận giao."));
      return;
    }

    const list = makeElement("div", "orders-list");
    waitingOrders.forEach((order) => {
      const card = makeElement("article", "order-card");
      const payStatus = resolveOrderPaymentStatus(order);
      const codAmount = payStatus === "Đã thanh toán" ? 0 : order.total;

      const head = makeElement("header", "order-card-heading");
      const tg = makeElement("div", "order-card-title-group");
      tg.append(
        makeElement("h2", "", `Đơn #${order.id}`),
        makeElement("span", "order-status order-status--confirmed", order.status),
        createPaymentBadge(order)
      );
      head.append(tg);

      card.append(
        head,
        makeElement("p", "", `Người nhận: ${order.customerName} · SĐT: ${order.phone || order.customerPhone}`),
        makeElement("p", "", `Địa chỉ giao: ${order.address}${order.distanceKm ? ` · Khoảng cách: ${Number(order.distanceKm).toLocaleString("vi-VN")} km` : ""}`),
        makeElement("p", "", `Khung giờ yêu cầu: ${order.deliveryTime || "Trong ngày"}${order.note ? ` · Ghi chú: ${order.note}` : ""}`)
      );
      (order.items || []).forEach((item) => {
        card.append(makeElement("p", "order-item", `${item.name} × ${item.quantity} ${item.unit}`));
      });
      card.append(
        makeElement(
          "strong",
          "order-total",
          codAmount > 0
            ? `Cần thu hộ COD khi giao: ${currency.format(codAmount)}`
            : `Đã thanh toán trước qua MoMo · Thu hộ: 0 ₫`
        )
      );

      const actions = makeElement("div", "order-card-actions");
      const startBtn = makeElement("button", "button button-primary", "Nhận đơn & Bắt đầu giao");
      startBtn.type = "button";
      startBtn.addEventListener("click", () => {
        const latest = storedArray(CUSTOMER_ORDERS_KEY, "Saved demo orders");
        const target = latest.find((o) => o.id === order.id);
        if (target) {
          target.status = "Đang giao";
          target.shipperPhone = account.phone;
          target.shipperName = account.name;
          target.shippingStartedAt = new Date().toISOString();
          localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(latest));
        }
        renderDeliveryWorkspace(account, featureId, moduleView);
      });
      actions.append(startBtn);
      card.append(actions);
      list.append(card);
    });
    moduleView.append(list);
    return;
  }

  // 3. Cập nhật giao hàng & Thanh toán (active-delivery)
  const activeOrders = allOrders.filter((o) => o.status === "Đang giao");
  const intro = makeElement(
    "p",
    "module-description",
    "Lưu ý giao hàng: Với đơn COD chưa thanh toán, nhân viên giao hàng cần xác nhận đã thu đủ tiền mặt từ người nhận trước khi hoàn tất giao hàng. Với đơn MoMo đã thanh toán, không thu thêm tiền mặt."
  );
  moduleView.append(intro);

  if (!activeOrders.length) {
    const empty = makeElement("div", "empty-state");
    empty.append(
      makeElement("h2", "", "Chưa có đơn hàng nào đang trên đường giao"),
      makeElement("p", "", "Hãy sang mục Đơn hàng chờ nhận giao để nhận đơn mới."),
      Object.assign(makeElement("a", "button button-primary", "Xem đơn chờ nhận giao"), { href: "pages/delivery/delivery-assigned-orders.html" })
    );
    moduleView.append(empty);
    return;
  }

  function openDeliveryIssueModal(order) {
    const backdrop = makeElement("div", "modal-backdrop");
    const modal = makeElement("div", "modal-content");
    modal.innerHTML = `
      <h3>Báo sự cố giao hàng · Đơn #${order.id}</h3>
      <label for="delivery-issue-reason">Lý do chưa giao được:</label>
      <select id="delivery-issue-reason" class="product-select" style="width:100%">
        <option value="Không liên lạc được với người nhận">Không liên lạc được với người nhận</option>
        <option value="Người nhận hẹn giao lại khung giờ khác">Người nhận hẹn giao lại khung giờ khác</option>
        <option value="Sai hoặc không tìm thấy địa chỉ giao hàng">Sai hoặc không tìm thấy địa chỉ giao hàng</option>
        <option value="Người nhận từ chối nhận hàng">Người nhận từ chối nhận hàng</option>
      </select>
      <label for="delivery-issue-action">Hướng xử lý:</label>
      <select id="delivery-issue-action" class="product-select" style="width:100%">
        <option value="retry">Chuyển về Chờ giao lại (Giữ đơn để liên hệ lại)</option>
        <option value="cancel">Hủy đơn giao thất bại & Hoàn lại tồn kho</option>
      </select>
      <div class="modal-buttons">
        <button type="button" class="button" id="issue-close-btn">Đóng</button>
        <button type="button" class="button button-outline-danger" id="issue-confirm-btn">Xác nhận cập nhật</button>
      </div>
    `;
    backdrop.append(modal);
    document.body.append(backdrop);

    modal.querySelector("#issue-close-btn").addEventListener("click", () => backdrop.remove());
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.remove();
    });
    modal.querySelector("#issue-confirm-btn").addEventListener("click", () => {
      const reason = modal.querySelector("#delivery-issue-reason").value;
      const actionType = modal.querySelector("#delivery-issue-action").value;
      const latest = storedArray(CUSTOMER_ORDERS_KEY, "Saved demo orders");
      const target = latest.find((o) => o.id === order.id);
      if (target) {
        const nowIso = new Date().toISOString();
        target.deliveryIssueReason = reason;
        target.deliveryAttemptAt = nowIso;
        if (actionType === "cancel") {
          target.status = "Đã hủy";
          target.cancelReason = `Giao hàng thất bại (${reason})`;
          target.canceledAt = nowIso;
          if (resolveOrderPaymentStatus(target) === "Đã thanh toán") {
            target.paymentStatus = "Chờ hoàn tiền MoMo";
          }
          adjustFlowerStock(target.items, 1);
        } else {
          target.status = "Chờ giao lại";
        }
        localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(latest));
      }
      backdrop.remove();
      renderDeliveryWorkspace(account, featureId, moduleView);
    });
  }

  const list = makeElement("div", "orders-list");
  activeOrders.forEach((order) => {
    const card = makeElement("article", "order-card");
    const payStatus = resolveOrderPaymentStatus(order);
    const isUnpaidCod = payStatus !== "Đã thanh toán";

    const head = makeElement("header", "order-card-heading");
    const tg = makeElement("div", "order-card-title-group");
    tg.append(
      makeElement("h2", "", `Đơn #${order.id}`),
      makeElement("span", "order-status order-status--shipping", "Đang giao"),
      createPaymentBadge(order)
    );
    head.append(tg);

    card.append(
      head,
      makeElement("p", "", `Người nhận: ${order.customerName} · SĐT: ${order.phone || order.customerPhone}`),
      makeElement("p", "", `Địa chỉ giao: ${order.address}${order.distanceKm ? ` · Khoảng cách: ${Number(order.distanceKm).toLocaleString("vi-VN")} km` : ""}`),
      makeElement("p", "", `Khung giờ: ${order.deliveryTime || "Trong ngày"}${order.note ? ` · Ghi chú: ${order.note}` : ""}`)
    );
    (order.items || []).forEach((item) => {
      card.append(makeElement("p", "order-item", `${item.name} × ${item.quantity} ${item.unit}`));
    });

    const codBox = makeElement("div", `delivery-cod-box${isUnpaidCod ? "" : " is-prepaid"}`);
    let codCheckInput = null;
    if (isUnpaidCod) {
      codBox.append(makeElement("strong", "", `Thu tiền mặt COD từ người nhận: ${currency.format(order.total)}`));
      const checkLabel = makeElement("label", "delivery-cod-check");
      codCheckInput = document.createElement("input");
      codCheckInput.type = "checkbox";
      checkLabel.append(codCheckInput, makeElement("span", "", `Xác nhận đã thu đủ ${currency.format(order.total)} tiền mặt`));
      codBox.append(document.createElement("br"), checkLabel);
    } else {
      codBox.append(makeElement("strong", "", `Đơn đã thanh toán qua MoMo (${currency.format(order.total)}) · Số tiền cần thu khi giao: 0 ₫`));
    }

    const rowError = makeElement("p", "form-message");
    rowError.hidden = true;
    if (codCheckInput) {
      codCheckInput.addEventListener("change", () => {
        if (codCheckInput.checked) rowError.hidden = true;
      });
    }

    const actions = makeElement("div", "order-card-actions");
    const completeBtn = makeElement("button", "button button-primary", "Xác nhận giao hàng thành công");
    completeBtn.type = "button";
    completeBtn.addEventListener("click", () => {
      if (isUnpaidCod && !codCheckInput?.checked) {
        rowError.textContent = "Vui lòng thu tiền mặt COD từ khách và tích xác nhận trước khi hoàn tất đơn giao hàng.";
        rowError.hidden = false;
        return;
      }
      const latest = storedArray(CUSTOMER_ORDERS_KEY, "Saved demo orders");
      const target = latest.find((o) => o.id === order.id);
      if (target) {
        const nowIso = new Date().toISOString();
        target.status = "Đã giao";
        target.deliveredAt = nowIso;
        target.shipperPhone = account.phone;
        target.shipperName = account.name;
        if (resolveOrderPaymentStatus(target) !== "Đã thanh toán") {
          target.paymentStatus = "Đã thanh toán";
          target.paidAt = nowIso;
          target.codCollectedBy = account.name;
        }
        localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify(latest));
      }
      renderDeliveryWorkspace(account, featureId, moduleView);
    });

    const issueBtn = makeElement("button", "button button-outline-danger", "Giao không thành công / Hẹn lại");
    issueBtn.type = "button";
    issueBtn.addEventListener("click", () => openDeliveryIssueModal(order));

    actions.append(completeBtn, issueBtn);
    card.append(codBox, rowError, actions);
    list.append(card);
  });

  moduleView.append(list);
}

function renderWorkspace(roleKey, featureId) {
  const role = roles[roleKey];
  const feature = role?.features.find((item) => item.id === featureId);
  const account = accounts.find((item) => item.phone === sessionStorage.getItem(SESSION_KEY));
  if (!role || !feature || account?.role !== roleKey) {
    location.replace(new URL("index.html", document.baseURI));
    return;
  }

  document.title = `${feature.title} | Hoa Xinh`;
  const isContactPage = featureId === "contact";
  if (isContactPage) {
    initializeContactForm(account);
  } else {
    document.querySelector("#workspace-title").textContent = feature.title;
  }
  document.querySelector(".dashboard-disclaimer")?.remove();
  const moduleView = document.querySelector("#module-view");
  if (roleKey === "customer" && featureId === "cart") {
    renderCart(account, moduleView);
    updateCartCount(account.phone);
  } else if (roleKey === "customer" && featureId === "orders") {
    renderOrders(account, moduleView);
  } else if (roleKey === "customer" && featureId === "reviews") {
    renderReviews(account, moduleView);
  } else if (roleKey === "owner" && featureId === "promotions") {
    renderOwnerPromotions(moduleView);
  } else if (roleKey === "sales") {
    renderSalesWorkspace(account, featureId, moduleView);
  } else if (roleKey === "delivery") {
    renderDeliveryWorkspace(account, featureId, moduleView);
  } else if (!isContactPage) {
    renderModule(moduleView, feature);
  }
}

function initializeBackButton() {
  const main = document.querySelector("main");
  if (!main || main.querySelector(".page-back-button")) return;

  const button = makeElement("button", "button page-back-button");
  button.type = "button";
  button.setAttribute("aria-label", "Quay lại");
  button.title = "Quay lại";
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m7 7-7-7 7-7"/></svg>';
  const updateBackButtonPosition = () => {
    const nav = document.querySelector(".main-nav");
    const navBottom = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0;
    document.documentElement.style.setProperty("--main-nav-bottom", `${navBottom}px`);
  };
  updateBackButtonPosition();
  window.addEventListener("scroll", updateBackButtonPosition, { passive: true });
  window.addEventListener("resize", updateBackButtonPosition, { passive: true });
  button.addEventListener("click", () => {
    const referrer = document.referrer ? new URL(document.referrer) : null;
    if (referrer?.origin === location.origin && referrer.href !== location.href) {
      history.back();
      return;
    }

    const phone = sessionStorage.getItem(SESSION_KEY);
    const account = accounts.find((item) => item.phone === phone);
    const currentPath = location.pathname.toLocaleLowerCase();
    let fallback = "index.html";
    if (account) {
      fallback = account.role === "customer" ? "pages/customer/customer-products.html" : "pages/dashboard.html";
    } else if (currentPath.endsWith("/index.html")) {
      fallback = "home.html";
    }
    if (new URL(fallback, document.baseURI).pathname !== location.pathname) {
      location.assign(new URL(fallback, document.baseURI));
    }
  });
  main.prepend(button);

  const topButton = makeElement("button", "button page-top-button");
  topButton.type = "button";
  topButton.setAttribute("aria-label", "Lên đầu trang");
  topButton.title = "Lên đầu trang";
  topButton.hidden = window.scrollY < 240;
  topButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg>';
  topButton.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  window.addEventListener("scroll", () => {
    topButton.hidden = window.scrollY < 240;
  }, { passive: true });
  document.body.append(topButton);
}

loadAccounts().then(() => {
  seedDemoCustomerOrders();
  initializeNavigation();
  initializeBackButton();
  const page = document.body.dataset.page;
  if (page === "login") {
    initializeLogin();
  } else if (page === "register") {
    initializeRegistration();
  } else if (page === "profile") {
    initializeProfile();
  } else if (page === "dashboard") {
    const account = accounts.find((item) => item.phone === sessionStorage.getItem(SESSION_KEY));
    if (!account || account.role === "customer") {
      location.replace(new URL("index.html", document.baseURI));
      return;
    }
    renderRoleDashboard(account);
  } else if (page === "products") {
    return loadFlowers().then(() => {
      const account = accounts.find((item) => item.phone === sessionStorage.getItem(SESSION_KEY));
      renderFlowerProducts(account);
    });
  } else if (page === "product-detail") {
    return loadFlowers().then(() => {
      const account = accounts.find((item) => item.phone === sessionStorage.getItem(SESSION_KEY));
      renderProductDetail(account);
    });
  } else if (page === "checkout") {
    const account = accounts.find((item) => item.phone === sessionStorage.getItem(SESSION_KEY));
    if (account?.role !== "customer") {
      location.replace(new URL("index.html", document.baseURI));
      return;
    }
    return Promise.all([loadFlowers(), loadPromotions()]).then(() =>
      renderCheckout(account, document.querySelector("#checkout-view"))
    );
  } else if (page === "workspace") {
    const roleKey = document.body.dataset.role;
    const featureId = document.body.dataset.feature;
    if (roleKey === "customer" && ["cart", "reviews", "orders"].includes(featureId)) {
      return loadFlowers().then(() => renderWorkspace(roleKey, featureId));
    }
    if (roleKey === "owner" && featureId === "promotions") {
      return loadPromotions().then(() => renderWorkspace(roleKey, featureId));
    }
    if (roleKey === "sales" || roleKey === "delivery") {
      return loadFlowers().then(() => renderWorkspace(roleKey, featureId));
    }
    renderWorkspace(roleKey, featureId);
  }
}).catch((error) => {
  showPageError(error);
});
