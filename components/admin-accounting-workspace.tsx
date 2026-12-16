"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  Plus,
  Receipt,
  Search,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  useCampus,
  type AccountingTransaction,
} from "@/lib/campus-store";

export type AccountingView = "overview" | "receivables" | "salaries" | "expenses";

const CATEGORIES: AccountingTransaction["category"][] = [
  "Kayıt / Taksit",
  "Kitap & Deneme",
  "Personel Maaşı",
  "Kira & Aidat",
  "Fatura & İşletme",
  "Diğer",
];

function formatCurrency(val: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 0,
  }).format(val);
}

const VIEW_META: Record<
  AccountingView,
  { eyebrow: string; title: string; desc: string }
> = {
  overview: {
    eyebrow: "Muhasebe & Finans Merkezi",
    title: "Finansal Özet & Kasa",
    desc: "Tüm öğrenci tahsilatları, öğretmen hakediş ödemeleri ve kurum giderlerini tek ekrandan izleyin.",
  },
  receivables: {
    eyebrow: "Öğrenci Ücret Alımı",
    title: "Ödeme Al (Öğrenci Tahsilatı)",
    desc: "Mevcut öğrencilerden birini seçerek taksit veya kitap/deneme ödemesi alın.",
  },
  salaries: {
    eyebrow: "Personel Hakedişleri",
    title: "Öğretmen Maaş & Ücret Ödemeleri",
    desc: "Mevcut öğretmenlerden birini seçerek ders saati hakedişi ve maaş ödemesi yapın.",
  },
  expenses: {
    eyebrow: "Genel Gelir & Gider",
    title: "Kurum Gelir & Giderleri",
    desc: "Öğrenci taksitlerinden bağımsız olarak kira, fatura, işletme giderleri ve diğer kurum gelirlerini yönetin.",
  },
};

export function AdminAccountingWorkspace({ view }: { view: AccountingView }) {
  const {
    accountingTxs,
    students,
    teachers,
    addAccountingTx,
    toggleAccountingTxStatus,
    deleteAccountingTx,
  } = useCampus();

  const [filterType, setFilterType] = useState<
    "ALL" | "Gelir" | "Gider" | "PENDING"
  >("ALL");
  const [search, setSearch] = useState("");

  // New Transaction Form
  const [txType, setTxType] = useState<"Gelir" | "Gider">(
    view === "salaries" || view === "expenses" ? "Gider" : "Gelir"
  );
  const [txCategory, setTxCategory] = useState<AccountingTransaction["category"]>(
    view === "salaries"
      ? "Personel Maaşı"
      : view === "expenses"
      ? "Kira & Aidat"
      : "Kayıt / Taksit"
  );
  const [txTitle, setTxTitle] = useState("");
  const [txAmount, setTxAmount] = useState("");
  const [txDate, setTxDate] = useState("2026-12-16");
  const [txStatus, setTxStatus] =
    useState<AccountingTransaction["status"]>("Ödendi");
  const [txMethod, setTxMethod] =
    useState<AccountingTransaction["paymentMethod"]>("Havale / EFT");
  const [txPerson, setTxPerson] = useState("");
  const [rosterSearch, setRosterSearch] = useState("");

  useEffect(() => {
    setTxDate(new Date().toISOString().slice(0, 10));
  }, []);

  const kpis = useMemo(() => {
    let paidIncome = 0;
    let paidExpense = 0;
    let pendingReceivable = 0;
    let pendingCount = 0;
    let teacherPaidTotal = 0;
    let teacherPendingTotal = 0;

    accountingTxs.forEach((tx) => {
      if (tx.type === "Gelir") {
        if (tx.status === "Ödendi") paidIncome += tx.amount;
        else {
          pendingReceivable += tx.amount;
          pendingCount += 1;
        }
      } else {
        if (tx.status === "Ödendi") paidExpense += tx.amount;
        if (tx.category === "Personel Maaşı") {
          if (tx.status === "Ödendi") teacherPaidTotal += tx.amount;
          else teacherPendingTotal += tx.amount;
        }
      }
    });

    return {
      paidIncome,
      paidExpense,
      netBalance: paidIncome - paidExpense,
      pendingReceivable,
      pendingCount,
      teacherPaidTotal,
      teacherPendingTotal,
    };
  }, [accountingTxs]);

  const categoryChartData = useMemo(() => {
    return CATEGORIES.map((cat) => {
      const gelir = accountingTxs
        .filter((t) => t.category === cat && t.type === "Gelir")
        .reduce((s, t) => s + t.amount, 0);
      const gider = accountingTxs
        .filter((t) => t.category === cat && t.type === "Gider")
        .reduce((s, t) => s + t.amount, 0);
      return {
        name: cat.split(" ")[0],
        Gelir: gelir,
        Gider: gider,
      };
    }).filter((d) => d.Gelir > 0 || d.Gider > 0);
  }, [accountingTxs]);

  const scopedTxs = useMemo(() => {
    return accountingTxs.filter((tx) => {
      if (view === "receivables")
        return (
          tx.type === "Gelir" &&
          (tx.category === "Kayıt / Taksit" || tx.category === "Kitap & Deneme")
        );
      if (view === "salaries")
        return tx.type === "Gider" && tx.category === "Personel Maaşı";
      if (view === "expenses")
        return (
          tx.category !== "Kayıt / Taksit" && tx.category !== "Personel Maaşı"
        );
      return true;
    });
  }, [accountingTxs, view]);

  const filteredTxs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedTxs.filter((tx) => {
      if (filterType === "Gelir" && tx.type !== "Gelir") return false;
      if (filterType === "Gider" && tx.type !== "Gider") return false;
      if (filterType === "PENDING" && tx.status === "Ödendi") return false;
      if (!q) return true;
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        (tx.personName ?? "").toLowerCase().includes(q)
      );
    });
  }, [scopedTxs, filterType, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(txAmount);
    if (!txTitle.trim() || !numericAmount || numericAmount <= 0) return;

    addAccountingTx({
      type: txType,
      category: txCategory,
      title: txTitle.trim(),
      amount: numericAmount,
      date: txDate,
      status: txStatus,
      paymentMethod: txMethod,
      personName: txPerson.trim() || undefined,
    });

    setTxTitle("");
    setTxAmount("");
    setTxPerson("");
  };

  const handleQuickTeacherSalary = (teacherName: string, weeklyHours: number) => {
    const suggestedAmount = Math.max(18000, weeklyHours * 950);
    setTxType("Gider");
    setTxCategory("Personel Maaşı");
    setTxPerson(teacherName);
    setTxTitle(`${teacherName} — Aylık Ders & Danışmanlık Hakedişi`);
    setTxAmount(String(suggestedAmount));
    setTxStatus("Ödendi");
  };

  const handleQuickStudentInstallment = (studentName: string) => {
    setTxType("Gelir");
    setTxCategory("Kayıt / Taksit");
    setTxPerson(studentName);
    setTxTitle(`${studentName} — Taksit Ödemesi`);
    if (!txAmount) setTxAmount("14500");
    setTxStatus("Ödendi");
  };

  const meta = VIEW_META[view];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#E9EBEE] pb-5">
        <p className="text-[11px] font-bold tracking-[0.18em] text-[#B8860B] uppercase">
          {meta.eyebrow}
        </p>
        <h1 className="font-editorial mt-1 flex items-center gap-2.5 text-2xl font-medium text-[#11284B] sm:text-3xl">
          {view === "receivables" ? (
            <CreditCard className="h-6 w-6 text-[#135D43]" />
          ) : view === "salaries" ? (
            <Banknote className="h-6 w-6 text-[#135D43]" />
          ) : view === "expenses" ? (
            <Receipt className="h-6 w-6 text-[#135D43]" />
          ) : (
            <Wallet className="h-6 w-6 text-[#135D43]" />
          )}
          <span>{meta.title}</span>
        </h1>
        <p className="mt-1 text-xs text-[#64748B] sm:text-sm">{meta.desc}</p>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#BBE0CE] border-t-[3px] border-t-[#135D43] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
              Tahsil Edilen Gelir
            </p>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF6F0] text-[#135D43]">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <p className="font-editorial mt-2 text-2xl font-bold text-[#135D43] sm:text-3xl">
            {formatCurrency(kpis.paidIncome)}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">
            Öğrencilerden tahsil edilen
          </p>
        </div>

        <div className="rounded-2xl border border-[#FDE68A] border-t-[3px] border-t-[#B8860B] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
              Alınacak Tahsilat
            </p>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFFBEB] text-[#B8860B]">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="font-editorial mt-2 text-2xl font-bold text-[#92400E] sm:text-3xl">
            {formatCurrency(kpis.pendingReceivable)}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">
            {kpis.pendingCount} adet bekleyen/geciken taksit
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200 border-t-[3px] border-t-rose-600 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
              Ödenen Giderler
            </p>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <ArrowDownRight className="h-4 w-4" />
            </span>
          </div>
          <p className="font-editorial mt-2 text-2xl font-bold text-rose-700 sm:text-3xl">
            {formatCurrency(kpis.paidExpense)}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">
            Maaş ({formatCurrency(kpis.teacherPaidTotal)}) + Kurum
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE4EE] border-t-[3px] border-t-[#11284B] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
              Net Dönem Bakiyesi
            </p>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF3F9] text-[#11284B]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p
            className={`font-editorial mt-2 text-2xl font-bold sm:text-3xl ${
              kpis.netBalance >= 0 ? "text-[#11284B]" : "text-rose-700"
            }`}
          >
            {formatCurrency(kpis.netBalance)}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">
            Tahsil edilen gelir − ödenen gider
          </p>
        </div>
      </div>

      {/* Add Transaction Form + Right Contextual Panel (Chart or Teacher Salary Roster) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-2xs lg:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-[#E9EBEE] pb-3">
            <h2 className="font-editorial text-xl font-semibold text-[#11284B]">
              {view === "receivables"
                ? "Öğrenciden Ödeme Al"
                : view === "salaries"
                ? "Öğretmen Ücreti Öde"
                : "Yeni Gelir / Gider Kaydı"}
            </h2>
            {view !== "receivables" && view !== "salaries" && (
              <div className="inline-flex rounded-lg border border-[#DCE4EE] bg-[#FCFBF8] p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setTxType("Gelir");
                    setTxCategory("Diğer");
                  }}
                  className={`rounded-md px-3 py-1 transition ${
                    txType === "Gelir"
                      ? "bg-[#135D43] text-white"
                      : "text-[#64748B]"
                  }`}
                >
                  Gelir (+)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTxType("Gider");
                    setTxCategory("Kira & Aidat");
                  }}
                  className={`rounded-md px-3 py-1 transition ${
                    txType === "Gider"
                      ? "bg-rose-600 text-white"
                      : "text-[#64748B]"
                  }`}
                >
                  Gider (−)
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold text-[#11284B]">
                Açıklama
              </label>
              <input
                type="text"
                required
                value={txTitle}
                onChange={(e) => setTxTitle(e.target.value)}
                placeholder={
                  txType === "Gelir"
                    ? "Örn: Kerem Yılmaz — 5. Taksit"
                    : "Örn: Aralık Ayı Öğretmen Hakedişi"
                }
                className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 text-[#11284B] focus:border-[#135D43] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-[#11284B]">
                Kategori
              </label>
              <select
                value={txCategory}
                onChange={(e) =>
                  setTxCategory(
                    e.target.value as AccountingTransaction["category"]
                  )
                }
                className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 text-[#11284B]"
              >
                {(view === "receivables"
                  ? (["Kayıt / Taksit", "Kitap & Deneme"] as const)
                  : view === "salaries"
                  ? (["Personel Maaşı"] as const)
                  : view === "expenses"
                  ? (["Kira & Aidat", "Fatura & İşletme", "Kitap & Deneme", "Diğer"] as const)
                  : CATEGORIES
                ).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-[#11284B]">
                Tutar (₺)
              </label>
              <input
                type="number"
                required
                min={1}
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="15000"
                className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 font-bold text-[#11284B] focus:border-[#135D43] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-[#11284B]">
                {txCategory === "Kayıt / Taksit"
                  ? "Öğrenci Seç"
                  : txCategory === "Personel Maaşı"
                  ? "Öğretmen Seç"
                  : "İlgili Kişi (Opsiyonel)"}
              </label>
              {txCategory === "Kayıt / Taksit" ? (
                <select
                  required
                  value={txPerson}
                  onChange={(e) => {
                    const name = e.target.value;
                    setTxPerson(name);
                    if (name) {
                      setTxTitle(`${name} — Taksit Ödemesi`);
                    }
                  }}
                  className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 font-medium text-[#11284B]"
                >
                  <option value="">
                    Öğrenci seçin ({students.length} öğrenci)
                  </option>
                  {students.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name} ({s.className} · {s.studentNo})
                    </option>
                  ))}
                </select>
              ) : txCategory === "Personel Maaşı" ? (
                <select
                  required
                  value={txPerson}
                  onChange={(e) => {
                    const name = e.target.value;
                    setTxPerson(name);
                    if (name) {
                      setTxTitle(`${name} — Maaş / Hakediş Ödemesi`);
                    }
                  }}
                  className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 font-medium text-[#11284B]"
                >
                  <option value="">
                    Öğretmen seçin ({teachers.length} öğretmen)
                  </option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name} ({t.branch})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={txPerson}
                  onChange={(e) => setTxPerson(e.target.value)}
                  placeholder="Kurum / Kişi adı"
                  className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 text-[#11284B]"
                />
              )}
            </div>

            <div>
              <label className="mb-1 block font-semibold text-[#11284B]">
                Ödeme Yöntemi
              </label>
              <select
                value={txMethod}
                onChange={(e) =>
                  setTxMethod(
                    e.target.value as AccountingTransaction["paymentMethod"]
                  )
                }
                className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 text-[#11284B]"
              >
                <option value="Havale / EFT">Havale / EFT</option>
                <option value="Kredi Kartı">Kredi Kartı</option>
                <option value="Nakit">Nakit</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-[#11284B]">
                Tarih
              </label>
              <input
                type="date"
                required
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 text-[#11284B]"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-[#11284B]">
                Durum
              </label>
              <select
                value={txStatus}
                onChange={(e) =>
                  setTxStatus(e.target.value as AccountingTransaction["status"])
                }
                className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 text-[#11284B]"
              >
                <option value="Ödendi">Ödendi</option>
                <option value="Bekliyor">Bekliyor</option>
                <option value="Gecikmiş">Gecikmiş</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#11284B] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1a3a6b]"
          >
            <Plus className="h-4 w-4" />
            <span>
              {view === "receivables"
                ? "Ödemeyi Kaydet"
                : view === "salaries"
                ? "Öğretmen Ödemesini Kaydet"
                : "Kayıt Ekle"}
            </span>
          </button>
        </form>

        {/* Right Card: Contextual Roster for receivables/salaries, otherwise Category Chart */}
        {view === "receivables" ? (
          <div className="rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-2xs lg:col-span-7">
            <div className="mb-3 flex flex-col justify-between gap-2 border-b border-[#E9EBEE] pb-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-editorial text-xl font-semibold text-[#11284B]">
                  Mevcut Öğrenciler — Taksit &amp; Ödeme Seçimi
                </h2>
                <p className="text-xs text-[#64748B]">
                  Öğrenci seçip taksit ödemesi ekleyin veya bekleyen taksiti tek
                  tıkla tahsil edin.
                </p>
              </div>
              <div className="relative w-full sm:w-52">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  placeholder="Öğrenci ara..."
                  className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] py-1.5 pr-3 pl-8 text-xs text-[#11284B] focus:border-[#135D43] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
            <div className="max-h-[280px] divide-y divide-[#F1F5F9] overflow-y-auto pr-1 text-xs">
              {students
                .filter((s) => {
                  const q = rosterSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    s.name.toLowerCase().includes(q) ||
                    s.className.toLowerCase().includes(q) ||
                    s.studentNo.toLowerCase().includes(q)
                  );
                })
                .map((stu) => {
                  const stuTxs = accountingTxs.filter(
                    (t) => t.type === "Gelir" && t.personName === stu.name
                  );
                  const paid = stuTxs
                    .filter((t) => t.status === "Ödendi")
                    .reduce((sum, t) => sum + t.amount, 0);
                  const pendingTx = stuTxs.find((t) => t.status !== "Ödendi");
                  const isSelected = txPerson === stu.name;

                  return (
                    <div
                      key={stu.id}
                      className={`flex flex-wrap items-center justify-between gap-2 px-2 py-2.5 transition ${
                        isSelected ? "rounded-lg bg-[#EAF6F0]/70" : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#11284B]">{stu.name}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {stu.className} · No: {stu.studentNo}
                          {paid > 0 && (
                            <span className="ml-2 font-semibold text-[#135D43]">
                              · Ödenen: {formatCurrency(paid)}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {pendingTx && (
                          <button
                            type="button"
                            onClick={() => toggleAccountingTxStatus(pendingTx.id)}
                            className="rounded-lg bg-[#135D43] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#0E4A35]"
                          >
                            Tahsil Et ({formatCurrency(pendingTx.amount)})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleQuickStudentInstallment(stu.name)}
                          className="rounded-lg border border-[#135D43]/30 bg-[#EAF6F0] px-2.5 py-1.5 text-[11px] font-bold text-[#135D43] hover:bg-[#D5EFE2]"
                        >
                          {isSelected ? "Seçili" : "Taksit Öde"}
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        ) : view === "salaries" ? (
          <div className="rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-2xs lg:col-span-7">
            <div className="mb-3 flex flex-col justify-between gap-2 border-b border-[#E9EBEE] pb-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-editorial text-xl font-semibold text-[#11284B]">
                  Mevcut Öğretmenler — Hakediş &amp; Ücret Ödeme
                </h2>
                <p className="text-xs text-[#64748B]">
                  Öğretmen seçip maaş/ders ücreti ödeyin veya bekleyen ödemeyi
                  onaylayın.
                </p>
              </div>
              <div className="relative w-full sm:w-52">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  placeholder="Öğretmen ara..."
                  className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] py-1.5 pr-3 pl-8 text-xs text-[#11284B] focus:border-[#135D43] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
            <div className="max-h-[280px] divide-y divide-[#F1F5F9] overflow-y-auto pr-1 text-xs">
              {teachers
                .filter((t) => {
                  const q = rosterSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    t.name.toLowerCase().includes(q) ||
                    t.branch.toLowerCase().includes(q)
                  );
                })
                .map((t) => {
                  const hrs = t.schedule.length + t.oneOnOneSlots.length;
                  const tTxs = accountingTxs.filter(
                    (tx) =>
                      tx.type === "Gider" &&
                      tx.category === "Personel Maaşı" &&
                      tx.personName === t.name
                  );
                  const paid = tTxs
                    .filter((tx) => tx.status === "Ödendi")
                    .reduce((sum, tx) => sum + tx.amount, 0);
                  const pendingTx = tTxs.find((tx) => tx.status !== "Ödendi");
                  const isSelected = txPerson === t.name;

                  return (
                    <div
                      key={t.id}
                      className={`flex flex-wrap items-center justify-between gap-2 px-2 py-2.5 transition ${
                        isSelected ? "rounded-lg bg-[#FFFBEB]" : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#11284B]">{t.name}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {t.branch} · {hrs} Saat/Hf
                          {paid > 0 && (
                            <span className="ml-2 font-semibold text-[#135D43]">
                              · Ödenen: {formatCurrency(paid)}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {pendingTx && (
                          <button
                            type="button"
                            onClick={() => toggleAccountingTxStatus(pendingTx.id)}
                            className="rounded-lg bg-[#135D43] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#0E4A35]"
                          >
                            Ödendi Yap ({formatCurrency(pendingTx.amount)})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleQuickTeacherSalary(t.name, hrs)}
                          className="rounded-lg border border-[#E8C483] bg-[#FFFBEB] px-3 py-1.5 text-[11px] font-bold text-[#8A6508] hover:bg-[#FEF3C7]"
                        >
                          {isSelected ? "Seçili" : "Ücret Öde"}
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-2xs lg:col-span-7">
            <div className="mb-4 border-b border-[#E9EBEE] pb-3">
              <h2 className="font-editorial text-xl font-semibold text-[#11284B]">
                Kategori Bazlı Gelir &amp; Gider Dağılımı
              </h2>
              <p className="text-xs text-[#64748B]">
                Kurumun kalem bazlı finansal dengesi (TL)
              </p>
            </div>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#475569" }} />
                  <Tooltip
                    formatter={(value) => formatCurrency(Number(value ?? 0))}
                  />
                  <Bar dataKey="Gelir" fill="#135D43" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Gider" fill="#E11D48" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Transactions Table */}
      <div className="overflow-hidden rounded-2xl border border-[#DCE4EE] bg-white shadow-2xs">
        <div className="flex flex-col justify-between gap-3 border-b border-[#E9EBEE] bg-[#FCFBF8] px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
            {(
              [
                { id: "ALL", label: "Tümü" },
                ...(view === "overview"
                  ? ([
                      { id: "Gelir", label: "Gelirler" },
                      { id: "Gider", label: "Giderler" },
                    ] as const)
                  : []),
                { id: "PENDING", label: "Bekleyen / Geciken" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  filterType === tab.id
                    ? "bg-[#11284B] text-white"
                    : "border border-[#DCE4EE] bg-white text-[#64748B] hover:text-[#11284B]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Açıklama, kişi veya kategori ara..."
              className="w-full rounded-lg border border-[#DCE4EE] bg-white py-1.5 pr-3 pl-8 text-xs text-[#11284B] focus:border-[#11284B] focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-bold tracking-wider text-[#64748B] uppercase">
              <tr>
                <th className="px-4 py-3">Tarih</th>
                <th className="px-4 py-3">Açıklama &amp; Kişi</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Yöntem</th>
                <th className="px-4 py-3 text-right">Tutar</th>
                <th className="px-4 py-3 text-center">Durum</th>
                <th className="px-4 py-3 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {filteredTxs.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-xs text-[#64748B]"
                  >
                    Filtreye uygun finansal kayıt bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredTxs.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAF8F5]">
                    <td className="px-4 py-3 font-mono text-[11px] text-[#64748B]">
                      {tx.date}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#11284B]">{tx.title}</p>
                      {tx.personName && (
                        <p className="text-[11px] text-[#64748B]">
                          {tx.personName}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#475569]">{tx.category}</td>
                    <td className="px-4 py-3 text-[#475569]">
                      {tx.paymentMethod}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold ${
                        tx.type === "Gelir" ? "text-[#135D43]" : "text-rose-700"
                      }`}
                    >
                      {tx.type === "Gelir" ? "+" : "−"}
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => toggleAccountingTxStatus(tx.id)}
                        title="Durumu değiştir"
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          tx.status === "Ödendi"
                            ? "bg-emerald-50 text-emerald-700"
                            : tx.status === "Gecikmiş"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {tx.status === "Ödendi" && (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        <span>{tx.status}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteAccountingTx(tx.id)}
                        title="Kaydı Sil"
                        className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
