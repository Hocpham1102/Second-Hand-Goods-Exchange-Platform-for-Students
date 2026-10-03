"use client";

import React, { useState } from "react";
import {
  BookOpen,
  Home as HomeIcon,
  Laptop,
  Bike,
  Activity,
  Search,
  MapPin,
  RefreshCw,
  PlusCircle,
  ShieldCheck,
  Star,
  LogIn,
  UserCheck,
  Tag
} from "lucide-react";

export default function Home() {
  const [selectedCampus, setSelectedCampus] = useState("all");
  const [activeTab, setActiveTab] = useState("all");
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [studentCode, setStudentCode] = useState("");
  const [password, setPassword] = useState("");

  const categories = [
    { id: 1, name: "Giáo Trình & Sách", icon: BookOpen, count: "128 món" },
    { id: 2, name: "Đồ Dùng KTX & Trọ", icon: HomeIcon, count: "94 món" },
    { id: 3, name: "Đồ Điện Tử & PK", icon: Laptop, count: "76 món" },
    { id: 4, name: "Phương Tiện Đi Lại", icon: Bike, count: "42 món" },
    { id: 5, name: "Thể Thao & Đời Sống", icon: Activity, count: "35 món" },
  ];

  const sampleProducts = [
    {
      id: 1,
      title: "Giáo trình Cấu trúc dữ liệu & Giải thuật (Mới 95%)",
      price: 45000,
      isExchange: true,
      exchangeTarget: "Đổi giáo trình Cơ sở dữ liệu",
      condition: "Mới 95%",
      campus: "KTX Khu A, ĐHQG",
      seller: "Nguyễn Văn An",
      mssv: "20210001",
      trustScore: 4.9,
      category: "Giáo Trình & Sách",
      time: "15 phút trước",
    },
    {
      id: 2,
      title: "Bàn gấp học bài sinh viên + Quạt bàn Senko",
      price: 120000,
      isExchange: false,
      exchangeTarget: null,
      condition: "Dùng tốt",
      campus: "KTX Khu B, ĐHQG",
      seller: "Trần Thị Mai",
      mssv: "20224512",
      trustScore: 5.0,
      category: "Đồ Dùng KTX & Trọ",
      time: "1 giờ trước",
    },
    {
      id: 3,
      title: "Máy tính Casio FX 580VN X chính hãng",
      price: 350000,
      isExchange: true,
      exchangeTarget: "Đổi màn hình phụ hoặc bán",
      condition: "Như mới 98%",
      campus: "ĐH Bách Khoa Cơ sở 1",
      seller: "Lê Hoàng Nam",
      mssv: "20207890",
      trustScore: 4.8,
      category: "Đồ Điện Tử & PK",
      time: "3 giờ trước",
    },
    {
      id: 4,
      title: "Xe đạp thể thao sinh viên còn rất tốt",
      price: 750000,
      isExchange: false,
      exchangeTarget: null,
      condition: "85%",
      campus: "KTX Đại học Quốc Gia",
      seller: "Phạm Quang Minh",
      mssv: "20213344",
      trustScore: 4.9,
      category: "Phương Tiện Đi Lại",
      time: "Hôm qua",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      {/* Header / Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-xl shadow-md shadow-blue-500/20">
              SV
            </div>
            <div>
              <span className="font-bold text-lg text-slate-900 tracking-tight">CampusExchange</span>
              <span className="hidden sm:inline-block ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                Sàn Đồ Cũ Sinh Viên
              </span>
            </div>
          </div>

          {/* Search bar */}
          <div className="flex-1 max-w-xl hidden md:flex items-center relative">
            <Search className="absolute left-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm giáo trình, quạt KTX, máy tính Casio..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-100 border border-transparent rounded-full focus:bg-white focus:border-blue-500 focus:outline-none transition-all"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowLoginModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>Đăng nhập MSSV</span>
            </button>
            <button
              onClick={() => setShowLoginModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm shadow-blue-600/30 transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Đăng tin</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-blue-50/60 to-transparent py-10 px-4 sm:px-6 lg:px-8 border-b border-slate-200/60">
        <div className="max-w-7xl mx-auto text-center md:text-left md:flex items-center justify-between gap-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold mb-4">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              Xác thực bằng Mã Số Sinh Viên (MSSV) an toàn 100%
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Trao đổi & Mua bán đồ cũ <br />
              <span className="text-blue-600">ngay tại ký túc xá & khuôn viên trường</span>
            </h1>
            <p className="mt-3 text-base text-slate-600 max-w-xl">
              Đổi sách giáo trình kỳ trước lấy kỳ sau, thanh lý đồ phòng trọ khi chuyển KTX. Giao dịch trực tiếp, không phí ship, chuẩn sinh viên.
            </p>

            {/* Quick Campus Filter */}
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-blue-500" /> Khu vực:
              </span>
              {["Tất cả", "KTX Khu A", "KTX Khu B", "ĐH Bách Khoa", "ĐH KHTN", "ĐH Kinh Tế - Luật"].map((campus, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedCampus(campus)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                    selectedCampus === campus || (campus === "Tất cả" && selectedCampus === "all")
                      ? "bg-blue-600 text-white border-blue-600 font-medium shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {campus}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Stats or Promo card */}
          <div className="hidden lg:block bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-sm w-full">
            <h3 className="font-semibold text-slate-900 text-sm">Điểm nổi bật của sàn:</h3>
            <ul className="mt-3 space-y-2.5 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 font-bold">✓</span>
                <span>Đăng ký & đăng nhập tiện lợi bằng <strong>Mã số sinh viên (MSSV)</strong>.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 font-bold">✓</span>
                <span>Hỗ trợ cả 2 hình thức: <strong>Bán tiền mặt</strong> hoặc <strong>Đổi đồ (Barter)</strong>.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 font-bold">✓</span>
                <span>Hẹn gặp trực tiếp tại thư viện, sảnh KTX, không sợ lừa đảo cọc.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 font-bold">✓</span>
                <span>Hệ thống chấm điểm tín nhiệm (Trust Score) minh bạch.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {/* Category Carousel / Grid */}
        <div className="mb-8">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Danh mục phổ biến</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <div
                  key={cat.id}
                  className="bg-white p-4 rounded-xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group flex flex-col items-center text-center"
                >
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="font-semibold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                    {cat.name}
                  </span>
                  <span className="text-xs text-slate-400 mt-0.5">{cat.count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filter Tabs & Products Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 mb-6">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("all")}
              className={`px-3 py-1.5 text-sm font-semibold rounded-lg transition-colors ${
                activeTab === "all" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Tất cả tin mới
            </button>
            <button
              onClick={() => setActiveTab("exchange")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-lg transition-colors ${
                activeTab === "exchange"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Chuyên đổi đồ (Barter)</span>
            </button>
          </div>

          <span className="text-xs text-slate-500 font-medium">
            Hiển thị <strong>4 món đồ</strong> tại khu vực đã chọn
          </span>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {sampleProducts
            .filter((p) => (activeTab === "exchange" ? p.isExchange : true))
            .map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg transition-all flex flex-col group"
              >
                {/* Image Placeholder */}
                <div className="h-44 bg-gradient-to-tr from-slate-100 to-slate-200 relative flex items-center justify-center text-slate-400">
                  <Tag className="w-10 h-10 opacity-30" />
                  {item.isExchange && (
                    <span className="absolute top-2.5 left-2.5 bg-emerald-600 text-white text-[11px] font-bold px-2 py-0.5 rounded shadow">
                      ĐỔI ĐỒ
                    </span>
                  )}
                  <span className="absolute bottom-2.5 right-2.5 bg-slate-900/70 text-white text-[10px] px-2 py-0.5 rounded backdrop-blur">
                    {item.condition}
                  </span>
                </div>

                {/* Content */}
                <div className="p-4 flex flex-col flex-1">
                  <div className="text-xs text-slate-400 mb-1 flex items-center justify-between">
                    <span>{item.category}</span>
                    <span>{item.time}</span>
                  </div>

                  <h3 className="font-semibold text-slate-900 text-sm line-clamp-2 group-hover:text-blue-600 transition-colors">
                    {item.title}
                  </h3>

                  <div className="mt-2.5">
                    <span className="text-lg font-bold text-rose-600">
                      {item.price.toLocaleString("vi-VN")} đ
                    </span>
                  </div>

                  {item.isExchange && item.exchangeTarget && (
                    <div className="mt-2 text-xs bg-emerald-50 text-emerald-800 p-2 rounded-lg border border-emerald-100 flex items-start gap-1">
                      <RefreshCw className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span className="line-clamp-1">Muốn: {item.exchangeTarget}</span>
                    </div>
                  )}

                  <div className="mt-auto pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
                    <span className="flex items-center gap-1 line-clamp-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {item.campus}
                    </span>
                    <span className="flex items-center gap-0.5 font-semibold text-amber-500 shrink-0">
                      <Star className="w-3 h-3 fill-current" />
                      {item.trustScore}
                    </span>
                  </div>
                </div>
              </div>
            ))}
        </div>
      </main>

      {/* Modal Đăng nhập / Đăng ký bằng MSSV */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative border border-slate-200">
            <button
              onClick={() => setShowLoginModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 text-lg font-bold"
            >
              ✕
            </button>

            <div className="text-center mb-5">
              <div className="w-12 h-12 mx-auto rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-2">
                <UserCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Đăng Nhập Bằng MSSV</h3>
              <p className="text-xs text-slate-500 mt-1">
                Dành riêng cho sinh viên các trường đại học & cao đẳng
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                alert(`Đăng nhập thành công với MSSV: ${studentCode}! Bạn có thể kết nối với Backend API tại http://localhost:8080`);
                setShowLoginModal(false);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mã Số Sinh Viên (MSSV) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: 20210001"
                  value={studentCode}
                  onChange={(e) => setStudentCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mật khẩu <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="p-3 bg-blue-50 rounded-lg text-xs text-blue-800">
                💡 <strong>Tài khoản mẫu:</strong> MSSV: <code>20210001</code> | Mật khẩu: <code>123456</code>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-sm shadow-md shadow-blue-500/20 transition-all"
              >
                Đăng Nhập
              </button>

              <div className="text-center text-xs text-slate-500">
                Chưa có tài khoản?{" "}
                <button
                  type="button"
                  onClick={() => alert("Form đăng ký bằng MSSV đang kết nối API Backend /api/v1/auth/register")}
                  className="text-blue-600 font-semibold hover:underline"
                >
                  Đăng ký tài khoản MSSV mới
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2026 CampusExchange - Nền Tảng Trao Đổi Đồ Cũ Sinh Viên. Backend: Spring Boot 3 | Frontend: Next.js</p>
        </div>
      </footer>
    </div>
  );
}
