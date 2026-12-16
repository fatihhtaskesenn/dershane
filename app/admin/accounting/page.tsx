"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Plus,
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

export default function AdminAccountingPage() {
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
  const [txType, setTxType] = useState<"Gelir" | "Gider">("Gelir");
  const [txCategory, setTxCategory] =
    useState<AccountingTransaction["category"]>("Kayıt / Taksit");
  const [txTitle, setTxTitle] = useState("");
  const [txAmount, setTxAmount] = useState("");
  const [txDate, setTxDate] = useState("2026-12-16");

  useEffect(() => {
    setTxDate(new Date().toISOString().slice(0, 10));
  }, []);
  const [txStatus, setTxStatus] =
    useState<AccountingTransaction["status"]>("Ödendi");
  const [txMethod, setTxMethod] =
    useState<AccountingTransaction["paymentMethod"]>("Havale / EFT");
  const [txPerson, setTxPerson] = useState("");

  const kpis = useMemo(() => {
    let paidIncome = 0;
    let paidExpense = 0;
    let pendingReceivable = 0;
    let pendingCount = 0;

    accountingTxs.forEach((tx) => {
      if (tx.type === "Gelir") {
        if (tx.status === "Ödendi") paidIncome += tx.amount;
        else {
          pendingReceivable += tx.amount;
          pendingCount += 1;
        }
      } else {
        if (tx.status === "Ödendi") paidExpense += tx.amount;
      }
    });

    return {
      paidIncome,
      paidExpense,
      netBalance: paidIncome - paidExpense,
      pendingReceivable,
      pendingCount,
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

  const filteredTxs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accountingTxs.filter((tx) => {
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
  }, [accountingTxs, filterType, search]);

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#E9EBEE] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] text-[#B8860B] uppercase">
            Yönetici Özel Modülü
          </p>
          <h1 className="font-editorial mt-1 flex items-center gap-2.5 text-2xl font-medium text-[#11284B] sm:text-3xl">
            <Wallet className="h-6 w-6 text-[#135D43]" />
            <span>Muhasebe &amp; Finans Yönetimi</span>
          </h1>
          <p className="mt-1 text-xs text-[#64748B] sm:text-sm">
            Öğrenci taksit tahsilatları, personel maaşları, kurum giderleri ve
            nakit akışı yalnızca yönetici panelinden yönetilir.
          </p>
        </div>

        <Link
          href="/admin/dashboard"
          className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-[#DCE4EE] bg-white px-4 py-2 text-xs font-semibold text-[#203B5C] transition hover:border-[#11284B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Yönetici Paneline Dön</span>
        </Link>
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
            Ödendi olarak işlenen gelirler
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
            Maaş, kira ve işletme giderleri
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

        <div className="rounded-2xl border border-[#FDE68A] border-t-[3px] border-t-[#B8860B] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
              Bekleyen Tahsilat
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
      </div>

      {/* Add Transaction Form + Category Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* New Entry Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-2xs lg:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-[#E9EBEE] pb-3">
            <h2 className="font-editorial text-xl font-semibold text-[#11284B]">
              Yeni Gelir / Gider Kaydı
            </h2>
            <div className="inline-flex rounded-lg border border-[#DCE4EE] bg-[#FCFBF8] p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setTxType("Gelir");
                  setTxCategory("Kayıt / Taksit");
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
                  setTxCategory("Personel Maaşı");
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
                    : "Örn: Ocak Ayı Bina Kirası"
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
                {CATEGORIES.map((c) => (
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
                İlgili Kişi (Opsiyonel)
              </label>
              <input
                list="acc-persons"
                value={txPerson}
                onChange={(e) => setTxPerson(e.target.value)}
                placeholder="Öğrenci veya Öğretmen"
                className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 text-[#11284B]"
              />
              <datalist id="acc-persons">
                {students.map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
                {teachers.map((t) => (
                  <option key={t.id} value={t.name} />
                ))}
              </datalist>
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
            <span>Kayıt Ekle</span>
          </button>
        </form>

        {/* Category Breakdown Chart */}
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
      </div>

      {/* Transactions Table */}
      <div className="overflow-hidden rounded-2xl border border-[#DCE4EE] bg-white shadow-2xs">
        <div className="flex flex-col justify-between gap-3 border-b border-[#E9EBEE] bg-[#FCFBF8] px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
            {(
              [
                { id: "ALL", label: "Tümü" },
                { id: "Gelir", label: "Gelirler" },
                { id: "Gider", label: "Giderler" },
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
