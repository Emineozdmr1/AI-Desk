
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileText,
  FolderOpen,
  LayoutDashboard,
  MessageSquareText,
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  Sparkles,
  UploadCloud,
  Users,
} from "lucide-react";

const navigation = [
  { label: "Genel Bakış", icon: LayoutDashboard, active: true },
  { label: "Dokümanlarım", icon: FileText, active: false },
  { label: "Çalışma Alanlarım", icon: FolderOpen, active: false },
  { label: "AI Sohbetleri", icon: MessageSquareText, active: false },
];

const recentDocuments = [
  {
    name: "Yazılım Mühendisliği Notları",
    type: "PDF Dokümanı",
    date: "Bugün, 14:32",
    size: "2.4 MB",
    color: "bg-rose-50 text-rose-600",
    icon: FileText,
  },
  {
    name: "Proje Gereksinimleri",
    type: "Word Dokümanı",
    date: "Dün, 16:45",
    size: "1.2 MB",
    color: "bg-blue-50 text-blue-600",
    icon: FileText,
  },
  {
    name: "Veri Analizi Raporu",
    type: "PDF Dokümanı",
    date: "28 Aralık 2026",
    size: "3.8 MB",
    color: "bg-rose-50 text-rose-600",
    icon: FileText,
  },
];

const quickActions = [
  {
    title: "Dokümanlarla sohbet et",
    description: "Belgelerine sorular sor, kaynaklı yanıtlar al.",
    icon: MessageSquareText,
    color: "bg-violet-50 text-violet-600",
  },
  {
    title: "Özet oluştur",
    description: "Uzun belgeleri önemli noktalarıyla keşfet.",
    icon: Sparkles,
    color: "bg-amber-50 text-amber-600",
  },
  {
    title: "Bilgilerini keşfet",
    description: "Belgelerindeki önemli bilgileri ortaya çıkar.",
    icon: BookOpen,
    color: "bg-emerald-50 text-emerald-600",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-[#f8f9fc] text-[#172033]">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden w-[250px] shrink-0 flex-col border-r border-[#e8eaf1] bg-white px-5 py-7 lg:flex">
          <a href="/" className="mb-11 flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#635bdb] text-white shadow-lg shadow-indigo-200">
              <Sparkles size={21} strokeWidth={2.2} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">AI Desk</h1>
              <p className="text-[11px] font-medium tracking-wide text-gray-400">
                YOUR AI WORKSPACE
              </p>
            </div>
          </a>

          <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">
            ÇALIŞMA ALANI
          </div>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium ${
                    item.active
                      ? "bg-[#efedff] text-[#635bdb]"
                      : "text-gray-500"
                  }`}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  {item.label}
                  {item.label === "AI Sohbetleri" && (
                    <span className="ml-auto rounded-md bg-gray-100 px-2 py-0.5 text-[10px] text-gray-500">
                      0
                    </span>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="mb-3 mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">
            YÖNETİM
          </div>

          <nav className="space-y-1">
            <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium text-gray-500">
              <Users size={18} strokeWidth={1.8} />
              Paylaşılan Alanlar
            </div>
            <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium text-gray-500">
              <Settings2 size={18} strokeWidth={1.8} />
              Ayarlar
            </div>
          </nav>

          <div className="mt-auto">
            <div className="mb-5 rounded-2xl border border-[#e9e7ff] bg-[#f7f6ff] p-4">
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#635bdb] shadow-sm">
                <Sparkles size={16} />
              </div>
              <h3 className="text-sm font-semibold">AI Desk ile daha fazlası</h3>
              <p className="mt-1 text-xs leading-5 text-gray-500">
                Belgelerini tek bir akıllı çalışma alanında keşfet.
              </p>
            </div>

            <div className="flex items-center gap-3 border-t border-gray-100 px-2 pt-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#edeaff] text-sm font-bold text-[#635bdb]">
                E
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold">Hesabım</p>
                <p className="text-[11px] text-gray-400">Kişisel çalışma alanı</p>
              </div>
              <MoreHorizontal size={19} className="text-gray-400" />
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1">
          {/* Topbar */}
          <header className="flex h-[76px] items-center justify-between border-b border-[#e8eaf1] bg-white px-5 sm:px-8 lg:px-10">
            <div className="flex items-center gap-3 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#635bdb] text-white">
                <Sparkles size={19} />
              </div>
              <span className="font-bold">AI Desk</span>
            </div>

            <div className="relative hidden w-full max-w-md md:block">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="search"
                placeholder="Dokümanlarında veya sohbetlerinde ara..."
                className="h-10 w-full rounded-xl border border-[#e8eaf1] bg-[#fafbfc] pl-10 pr-4 text-xs outline-none transition focus:border-[#635bdb]"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-gray-200 bg-white px-1.5 py-0.5 text-[10px] text-gray-400">
                Ctrl K
              </span>
            </div>

            <div className="ml-auto flex items-center gap-3">
              <button
                type="button"
                aria-label="Bildirimler"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#e8eaf1] text-gray-500"
              >
                <Bell size={17} />
              </button>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#edeaff] text-sm font-bold text-[#635bdb]">
                E
              </div>
            </div>
          </header>

          {/* Dashboard */}
          <div className="mx-auto max-w-[1250px] px-5 py-9 sm:px-8 lg:px-10 lg:py-11">
            {/* Welcome */}
            <section className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#635bdb]">
                  <Sparkles size={14} />
                  AKILLI ÇALIŞMA ALANIN
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-[#172033] sm:text-3xl">
                  Merhaba, hoş geldin! 👋
                </h2>
                <p className="mt-2 text-sm text-gray-500">
                  Bilgilerini keşfetmeye ve üretmeye hazır mısın?
                </p>
              </div>

              <button
                type="button"
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#635bdb] px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-[#5148c7]"
              >
                <Plus size={17} />
                Yeni doküman
              </button>
            </section>

            {/* Stats */}
            <section className="mb-9 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                {
                  label: "Toplam doküman",
                  value: "0",
                  icon: FileText,
                  note: "Henüz doküman eklenmedi",
                  color: "bg-violet-50 text-violet-600",
                },
                {
                  label: "Çalışma alanı",
                  value: "1",
                  icon: FolderOpen,
                  note: "Kişisel alanın hazır",
                  color: "bg-blue-50 text-blue-600",
                },
                {
                  label: "AI sohbeti",
                  value: "0",
                  icon: MessageSquareText,
                  note: "Yeni bir sohbet başlat",
                  color: "bg-emerald-50 text-emerald-600",
                },
              ].map((stat) => {
                const Icon = stat.icon;

                return (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-[#e8eaf1] bg-white p-5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-gray-500">
                        {stat.label}
                      </span>
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.color}`}
                      >
                        <Icon size={18} />
                      </div>
                    </div>
                    <div className="mt-4 text-2xl font-bold">{stat.value}</div>
                    <p className="mt-1 text-[11px] text-gray-400">{stat.note}</p>
                  </div>
                );
              })}
            </section>

            {/* Upload area */}
            <section className="mb-9 overflow-hidden rounded-2xl border border-[#e6e3ff] bg-white">
              <div className="grid items-center gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto]">
                <div>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#efedff] text-[#635bdb]">
                    <UploadCloud size={22} />
                  </div>
                  <h3 className="text-lg font-bold">
                    Bilgilerini AI Desk'e taşı
                  </h3>
                  <p className="mt-2 max-w-lg text-sm leading-6 text-gray-500">
                    PDF, Word ve metin belgelerini tek bir yerde topla.
                    Yapay zekâ ile belgelerini analiz etmeye başla.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-medium text-gray-500">
                    <span className="rounded-md bg-gray-100 px-2.5 py-1.5">PDF</span>
                    <span className="rounded-md bg-gray-100 px-2.5 py-1.5">DOCX</span>
                    <span className="rounded-md bg-gray-100 px-2.5 py-1.5">TXT</span>
                  </div>
                </div>
                <div className="flex flex-col items-start gap-2 sm:items-center">
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#f7f6ff]">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-[#635bdb] shadow-sm">
                      <FileText size={32} strokeWidth={1.5} />
                    </div>
                  </div>
                  <span className="text-[11px] text-gray-400">
                    Belgelerin için yeni bir başlangıç
                  </span>
                </div>
              </div>
            </section>

            {/* Lower sections */}
            <div className="grid gap-8 xl:grid-cols-[1.4fr_1fr]">
              {/* Recent documents */}
              <section id="recent-documents">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold">Son dokümanlar</h3>
                    <p className="mt-1 text-xs text-gray-400">
                      Çalışmalarına kaldığın yerden devam et.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="flex items-center gap-1 text-xs font-semibold text-[#635bdb]"
                  >
                    Tümünü gör <ChevronRight size={15} />
                  </button>
                </div>

                <div className="rounded-2xl border border-[#e8eaf1] bg-white">
                  {recentDocuments.map((document, index) => {
                    const Icon = document.icon;

                    return (
                      <div
                        key={document.name}
                        className={`flex items-center gap-3 px-4 py-4 sm:px-5 ${
                          index !== recentDocuments.length - 1
                            ? "border-b border-gray-100"
                            : ""
                        }`}
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${document.color}`}
                        >
                          <Icon size={19} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-gray-700">
                            {document.name}
                          </p>
                          <p className="mt-1 text-[10px] text-gray-400">
                            {document.type} · {document.date}
                          </p>
                        </div>
                        <span className="hidden text-[10px] text-gray-400 sm:block">
                          {document.size}
                        </span>
                        <MoreHorizontal
                          size={18}
                          className="shrink-0 text-gray-400"
                        />
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Quick actions */}
              <section>
                <div className="mb-4">
                  <h3 className="text-base font-bold">AI araçları</h3>
                  <p className="mt-1 text-xs text-gray-400">
                    Yapay zekâ ile işlerini kolaylaştır.
                  </p>
                </div>

                <div className="space-y-3">
                  {quickActions.map((action) => {
                    const Icon = action.icon;

                    return (
                      <div
                        key={action.title}
                        className="group flex items-center gap-3 rounded-2xl border border-[#e8eaf1] bg-white p-4 transition hover:border-[#d8d3ff] hover:shadow-sm"
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${action.color}`}
                        >
                          <Icon size={19} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-semibold">
                            {action.title}
                          </h4>
                          <p className="mt-1 text-[11px] leading-5 text-gray-400">
                            {action.description}
                          </p>
                        </div>
                        <ArrowUpRight
                          size={17}
                          className="shrink-0 text-gray-300 transition group-hover:text-[#635bdb]"
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Footer */}
            <footer className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[#e8eaf1] py-6 text-[11px] text-gray-400 sm:flex-row">
              <span>© 2027 AI Desk. Tüm hakları saklıdır.</span>
              <div className="flex items-center gap-5">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-emerald-500" />
                  Sistem hazır
                </span>
                <span className="flex items-center gap-1.5">
                  <CircleHelp size={14} />
                  Yardım
                </span>
              </div>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
