"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  Package,
  Pencil,
  Plus,
  Receipt,
  Search,
  Trash2,
  User,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  getTeacherMonthlySalary,
  useCampus,
  type AccountingTransaction,
} from "@/lib/campus-store";

export type AccountingView =
  | "overview"
  | "receivables"
  | "salaries"
  | "staff"
  | "bills"
  | "materials"
  | "expenses";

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
    desc: "Tüm öğrenci tahsilatları, öğretmen hakediş ödemeleri ve kurum giderlerinin genel özeti.",
  },
  receivables: {
    eyebrow: "Öğrenci Ücret Alımı",
    title: "Ödeme Al (Öğrenci Listesi)",
    desc: "Soldan öğrenci seçin; o öğrencinin şu ana kadar yaptığı tüm ödemeleri görün ve adına yeni ödeme alın.",
  },
  salaries: {
    eyebrow: "Personel Hakedişleri",
    title: "Öğretmen Ücret Ödemeleri",
    desc: "Soldan öğretmen seçin; anlaşılan aylık ücreti, yapılan ödemeleri görün ve adına yeni ücret ödemesi yapın.",
  },
  staff: {
    eyebrow: "İdari & Destek Kadrosu",
    title: "Diğer Personel Maaşları",
    desc: "Öğretmen dışındaki çalışanları (sekreterya, güvenlik, temizlik, kantin vb.) yönetin ve aylık maaş ödemelerini kaydedin.",
  },
  bills: {
    eyebrow: "Sabit İşletme Giderleri",
    title: "Kira & Faturalar",
    desc: "Bina kirası, aidat, elektrik, su, doğalgaz ve internet faturalarını takip edin.",
  },
  materials: {
    eyebrow: "Eğitim & Baskı Giderleri",
    title: "Yayın & Materyal",
    desc: "Deneme kitapçıkları, soru bankaları, baskı/fotokopi ve kırtasiye harcamalarını yönetin.",
  },
  expenses: {
    eyebrow: "Genel Gelir & Gider",
    title: "Kurum Gelir & Giderleri",
    desc: "Öğrenci taksitleri dışında kalan kira, fatura ve genel kurum gelir/gider kayıtlarını yönetin.",
  },
};

export function AdminAccountingWorkspace({ view }: { view: AccountingView }) {
  const {
    accountingTxs,
    students,
    teachers,
    staffMembers,
    classes,
    packages,
    updateStudent,
    updateTeacher,
    addStaffMember,
    updateStaffMember,
    deleteStaffMember,
    addAccountingTx,
    toggleAccountingTxStatus,
    deleteAccountingTx,
  } = useCampus();

  // Master-detail selections for receivables & salaries
  const [mobilePanel, setMobilePanel] = useState<"list" | "detail">("list");
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    students[0]?.id ?? ""
  );
  const [editingContract, setEditingContract] = useState(false);
  const [contractFeeInput, setContractFeeInput] = useState("");
  const [contractPkgInput, setContractPkgInput] = useState("");
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(
    teachers[0]?.id ?? ""
  );
  const [editingSalary, setEditingSalary] = useState(false);
  const [salaryInput, setSalaryInput] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    staffMembers[0]?.id ?? ""
  );
  const [addingStaff, setAddingStaff] = useState(false);
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffRole, setNewStaffRole] = useState("Temizlik & Kat Görevlisi");
  const [newStaffPhone, setNewStaffPhone] = useState("+90 532 000 00 00");
  const [newStaffSalary, setNewStaffSalary] = useState("25000");
  const [editingStaffSalary, setEditingStaffSalary] = useState(false);
  const [staffSalaryInput, setStaffSalaryInput] = useState("");
  const [rosterSearch, setRosterSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");

  // Overview / Expenses table filters
  const [filterType, setFilterType] = useState<
    "ALL" | "Gelir" | "Gider" | "PENDING"
  >("ALL");
  const [search, setSearch] = useState("");

  // Form state
  const [txType, setTxType] = useState<"Gelir" | "Gider">(
    view === "salaries" ||
      view === "staff" ||
      view === "bills" ||
      view === "materials" ||
      view === "expenses"
      ? "Gider"
      : "Gelir"
  );
  const [txCategory, setTxCategory] = useState<AccountingTransaction["category"]>(
    view === "salaries" || view === "staff"
      ? "Personel Maaşı"
      : view === "bills" || view === "expenses"
      ? "Kira & Aidat"
      : view === "materials"
      ? "Kitap & Deneme"
      : "Kayıt / Taksit"
  );
  const [txTitle, setTxTitle] = useState("");
  const [txAmount, setTxAmount] = useState("");
  const [txDate, setTxDate] = useState("2026-12-16");
  const [txStatus, setTxStatus] =
    useState<AccountingTransaction["status"]>("Ödendi");
  const [txMethod, setTxMethod] =
    useState<AccountingTransaction["paymentMethod"]>("Havale / EFT");

  useEffect(() => {
    setTxDate(new Date().toISOString().slice(0, 10));
  }, []);

  const selectedStudent =
    students.find((s) => s.id === selectedStudentId) ?? students[0];
  const selectedTeacher =
    teachers.find((t) => t.id === selectedTeacherId) ?? teachers[0];
  const selectedStaff =
    staffMembers.find((st) => st.id === selectedStaffId) ?? staffMembers[0];

  const kpis = useMemo(() => {
    let paidIncome = 0;
    let paidExpense = 0;
    let pendingReceivable = 0;
    let pendingCount = 0;
    let teacherPaidTotal = 0;

    accountingTxs.forEach((tx) => {
      if (tx.type === "Gelir") {
        if (tx.status === "Ödendi") paidIncome += tx.amount;
        else {
          pendingReceivable += tx.amount;
          pendingCount += 1;
        }
      } else {
        if (tx.status === "Ödendi") paidExpense += tx.amount;
        if (tx.category === "Personel Maaşı" && tx.status === "Ödendi") {
          teacherPaidTotal += tx.amount;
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
        fullName: cat,
        Gelir: gelir,
        Gider: gider,
      };
    }).filter((d) => d.Gelir > 0 || d.Gider > 0);
  }, [accountingTxs]);

  // Filtered students for 'receivables'
  const filteredStudents = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (classFilter !== "ALL" && s.classId !== classFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q) ||
        s.studentNo.toLowerCase().includes(q)
      );
    });
  }, [students, rosterSearch, classFilter]);

  // Filtered teachers for 'salaries'
  const filteredTeachers = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.branch.toLowerCase().includes(q)
    );
  }, [teachers, rosterSearch]);

  // Payments belonging to the selected student
  const selectedStudentTxs = useMemo(() => {
    if (!selectedStudent) return [];
    return accountingTxs.filter(
      (t) => t.type === "Gelir" && t.personName === selectedStudent.name
    );
  }, [accountingTxs, selectedStudent]);

  // Payments belonging to the selected teacher
  const selectedTeacherTxs = useMemo(() => {
    if (!selectedTeacher) return [];
    return accountingTxs.filter(
      (t) =>
        t.type === "Gider" &&
        t.category === "Personel Maaşı" &&
        t.personName === selectedTeacher.name
    );
  }, [accountingTxs, selectedTeacher]);

  // Filtered non-teacher staff for 'staff'
  const filteredStaff = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    if (!q) return staffMembers;
    return staffMembers.filter(
      (st) =>
        st.name.toLowerCase().includes(q) || st.role.toLowerCase().includes(q)
    );
  }, [staffMembers, rosterSearch]);

  // Payments belonging to the selected non-teacher staff
  const selectedStaffTxs = useMemo(() => {
    if (!selectedStaff) return [];
    return accountingTxs.filter(
      (t) =>
        t.type === "Gider" &&
        t.category === "Personel Maaşı" &&
        t.personName === selectedStaff.name
    );
  }, [accountingTxs, selectedStaff]);

  // Scoped transactions for overview/expenses/bills/materials table
  const scopedTxs = useMemo(() => {
    const base =
      view === "bills"
        ? accountingTxs.filter(
            (tx) =>
              tx.category === "Kira & Aidat" ||
              tx.category === "Fatura & İşletme"
          )
        : view === "materials"
        ? accountingTxs.filter((tx) => tx.category === "Kitap & Deneme")
        : view === "expenses"
        ? accountingTxs.filter(
            (tx) =>
              tx.category !== "Kayıt / Taksit" && tx.category !== "Personel Maaşı"
          )
        : accountingTxs;
    const q = search.trim().toLowerCase();
    return base.filter((tx) => {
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
  }, [accountingTxs, view, filterType, search]);

  const handleStudentPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    const numericAmount = Number(txAmount);
    if (!numericAmount || numericAmount <= 0) return;

    const nextInstallmentNo = selectedStudentTxs.length + 1;
    addAccountingTx({
      type: "Gelir",
      category:
        txCategory === "Kitap & Deneme" ? "Kitap & Deneme" : "Kayıt / Taksit",
      title:
        txTitle.trim() ||
        `${selectedStudent.name} — ${nextInstallmentNo}. Taksit Ödemesi`,
      amount: numericAmount,
      date: txDate,
      status: txStatus,
      paymentMethod: txMethod,
      personName: selectedStudent.name,
    });

    setTxTitle("");
    setTxAmount("");
  };

  const handleTeacherSalarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacher) return;
    const numericAmount = Number(txAmount);
    if (!numericAmount || numericAmount <= 0) return;

    addAccountingTx({
      type: "Gider",
      category: "Personel Maaşı",
      title:
        txTitle.trim() ||
        `${selectedTeacher.name} — Maaş / Hakediş Ödemesi`,
      amount: numericAmount,
      date: txDate,
      status: txStatus,
      paymentMethod: txMethod,
      personName: selectedTeacher.name,
    });

    setTxTitle("");
    setTxAmount("");
  };

  const handleStaffSalarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(txAmount);
    if (!selectedStaff || !numericAmount || numericAmount <= 0) return;

    addAccountingTx({
      type: "Gider",
      category: "Personel Maaşı",
      title:
        txTitle.trim() || `${selectedStaff.name} — Aylık Maaş / Avans Ödemesi`,
      amount: numericAmount,
      date: txDate,
      status: txStatus,
      paymentMethod: txMethod,
      personName: selectedStaff.name,
    });

    setTxTitle("");
    setTxAmount("");
  };

  const handleGeneralExpenseSubmit = (e: React.FormEvent) => {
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
    });

    setTxTitle("");
    setTxAmount("");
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
          ) : view === "staff" ? (
            <Users className="h-6 w-6 text-[#135D43]" />
          ) : view === "bills" ? (
            <Zap className="h-6 w-6 text-[#135D43]" />
          ) : view === "materials" ? (
            <BookOpen className="h-6 w-6 text-[#135D43]" />
          ) : view === "expenses" ? (
            <Receipt className="h-6 w-6 text-[#135D43]" />
          ) : (
            <Wallet className="h-6 w-6 text-[#135D43]" />
          )}
          <span>{meta.title}</span>
        </h1>
        <p className="mt-1 text-xs text-[#64748B] sm:text-sm">{meta.desc}</p>
      </div>

      {/* Mobile Quick Section Switcher (Simple & Clear) */}
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:hidden">
        {[
          { id: "overview", label: "Özet", href: "/admin/accounting" },
          { id: "receivables", label: "Ödeme Al", href: "/admin/accounting/receivables" },
          { id: "salaries", label: "Öğretmen", href: "/admin/accounting/salaries" },
          { id: "staff", label: "Personel", href: "/admin/accounting/staff" },
          { id: "bills", label: "Kira & Fatura", href: "/admin/accounting/bills" },
          { id: "materials", label: "Yayın", href: "/admin/accounting/materials" },
          { id: "expenses", label: "Gelir / Gider", href: "/admin/accounting/expenses" },
        ].map((tab) => {
          const isCur = view === tab.id;
          return (
            <Link
              key={tab.id}
              href={tab.href}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                isCur
                  ? "bg-[#135D43] text-white shadow-2xs"
                  : "border border-[#DCE4EE] bg-white text-[#203B5C]"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {/* =====================================================================
          VIEW 1: ÖDEME AL (STUDENT MASTER-DETAIL WORKSPACE)
         ===================================================================== */}
      {view === "receivables" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: Student List */}
          <div
            className={`${
              mobilePanel === "list" ? "flex" : "hidden lg:flex"
            } flex-col overflow-hidden rounded-2xl border border-[#DCE4EE] bg-white shadow-2xs lg:col-span-5`}
          >
            <div className="space-y-2.5 border-b border-[#E9EBEE] bg-[#FCFBF8] p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#11284B]">
                  Öğrenciler ({filteredStudents.length})
                </h2>
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="rounded-lg border border-[#DCE4EE] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#11284B]"
                >
                  <option value="ALL">Tüm Sınıflar</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  placeholder="Öğrenci adı, sınıf veya numara ara..."
                  className="w-full rounded-lg border border-[#DCE4EE] bg-white py-2 pr-3 pl-8 text-xs text-[#11284B] focus:border-[#135D43] focus:outline-none"
                />
              </div>
            </div>

            <div className="max-h-[580px] divide-y divide-[#F1F5F9] overflow-y-auto">
              {filteredStudents.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#64748B]">
                  Aramanızla eşleşen öğrenci bulunamadı.
                </p>
              ) : (
                filteredStudents.map((stu) => {
                  const isActive = selectedStudent?.id === stu.id;
                  const stuTxs = accountingTxs.filter(
                    (t) => t.type === "Gelir" && t.personName === stu.name
                  );
                  const paidSum = stuTxs
                    .filter((t) => t.status === "Ödendi")
                    .reduce((s, t) => s + t.amount, 0);
                  const agreedFee =
                    stu.agreedFee ??
                    (stu.grade === "Mezun (YKS)"
                      ? 78000
                      : stu.grade === "11. Sınıf"
                      ? 64000
                      : 72000);
                  const pkgName =
                    stu.enrolledPackage ??
                    (stu.grade === "Mezun (YKS)"
                      ? "Mezun YKS Tam Gün Paketi"
                      : stu.grade === "11. Sınıf"
                      ? "11. Sınıf Erken Hazırlık Paketi"
                      : "12. Sınıf Örgün YKS Paketi");
                  const remaining = Math.max(0, agreedFee - paidSum);

                  return (
                    <button
                      key={stu.id}
                      type="button"
                      onClick={() => {
                        setSelectedStudentId(stu.id);
                        setEditingContract(false);
                        setTxTitle("");
                        setMobilePanel("detail");
                      }}
                      className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs transition ${
                        isActive
                          ? "border-l-[3px] border-l-[#135D43] bg-[#F2F8F5]"
                          : "hover:bg-[#FAF8F5]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#11284B]">
                          {stu.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                          {stu.className} · {pkgName}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-0.5 text-[10px]">
                        <span className="font-bold text-[#11284B]">
                          Anlaşılan: {formatCurrency(agreedFee)}
                        </span>
                        <span
                          className={`font-semibold ${
                            remaining === 0
                              ? "text-[#135D43]"
                              : "text-[#92400E]"
                          }`}
                        >
                          {remaining === 0
                            ? "Tamamlandı"
                            : `Kalan: ${formatCurrency(remaining)}`}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT: Selected Student Contract, Package, 1-on-1s, Payments & Take Payment */}
          {selectedStudent && (
            <div
              className={`${
                mobilePanel === "detail" ? "block" : "hidden lg:block"
              } space-y-4 lg:col-span-7`}
            >
              <button
                type="button"
                onClick={() => setMobilePanel("list")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EE] bg-white px-3 py-1.5 text-xs font-semibold text-[#203B5C] lg:hidden"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Öğrenci Listesine Dön</span>
              </button>
              {(() => {
                const paid = selectedStudentTxs
                  .filter((t) => t.status === "Ödendi")
                  .reduce((s, t) => s + t.amount, 0);
                const agreedFee =
                  selectedStudent.agreedFee ??
                  (selectedStudent.grade === "Mezun (YKS)"
                    ? 78000
                    : selectedStudent.grade === "11. Sınıf"
                    ? 64000
                    : 72000);
                const pkgName =
                  selectedStudent.enrolledPackage ??
                  (selectedStudent.grade === "Mezun (YKS)"
                    ? "Mezun YKS Tam Gün Paketi"
                    : selectedStudent.grade === "11. Sınıf"
                    ? "11. Sınıf Erken Hazırlık Paketi"
                    : "12. Sınıf Örgün YKS Paketi");
                const remaining = Math.max(0, agreedFee - paid);
                const paidPct =
                  agreedFee > 0
                    ? Math.min(100, Math.round((paid / agreedFee) * 100))
                    : 0;

                const studentOneOnOnes = teachers.flatMap((t) =>
                  t.oneOnOneSlots
                    .filter(
                      (oo) =>
                        oo.studentId === selectedStudent.id ||
                        oo.studentName === selectedStudent.name
                    )
                    .map((oo) => ({
                      ...oo,
                      teacherName: t.name,
                      sessionPrice: oo.price ?? t.oneOnOnePrice ?? 1200,
                    }))
                );

                return (
                  <>
                    {/* 1. Refined Student Contract & Summary Card */}
                    <div className="rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-2xs">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4F7FA] text-[#11284B]">
                            <User className="h-5 w-5" />
                          </span>
                          <div>
                            <h2 className="font-editorial text-xl font-semibold text-[#11284B] sm:text-2xl">
                              {selectedStudent.name}
                            </h2>
                            <p className="text-xs text-[#64748B]">
                              {selectedStudent.className} · No:{" "}
                              {selectedStudent.studentNo} · Veli:{" "}
                              {selectedStudent.parentName} (
                              {selectedStudent.phone})
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setContractFeeInput(String(agreedFee));
                            setContractPkgInput(pkgName);
                            setEditingContract((v) => !v);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EE] bg-[#FCFBF8] px-2.5 py-1.5 text-[11px] font-semibold text-[#203B5C] hover:border-[#B18A52]"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Sözleşmeyi Düzenle</span>
                        </button>
                      </div>

                      {editingContract && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            updateStudent(selectedStudent.id, {
                              agreedFee: Math.max(
                                0,
                                Number(contractFeeInput) || agreedFee
                              ),
                              enrolledPackage: contractPkgInput.trim() || pkgName,
                            });
                            setEditingContract(false);
                          }}
                          className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-[#DCE4EE] bg-[#FAF8F5] p-3 text-xs sm:grid-cols-3"
                        >
                          <select
                            value={contractPkgInput}
                            onChange={(e) => setContractPkgInput(e.target.value)}
                            className="rounded-lg border border-[#DCE4EE] bg-white px-2.5 py-1.5"
                          >
                            {packages.map((p) => (
                              <option key={p.slug} value={p.title}>
                                {p.title}
                              </option>
                            ))}
                            {!packages.some(
                              (p) => p.title === contractPkgInput
                            ) && (
                              <option value={contractPkgInput}>
                                {contractPkgInput}
                              </option>
                            )}
                          </select>
                          <input
                            type="number"
                            min={0}
                            value={contractFeeInput}
                            onChange={(e) => setContractFeeInput(e.target.value)}
                            placeholder="Anlaşılan Ücret (₺)"
                            className="rounded-lg border border-[#DCE4EE] bg-white px-2.5 py-1.5 font-bold text-[#135D43]"
                          />
                          <div className="flex gap-1.5">
                            <button
                              type="submit"
                              className="flex-1 rounded-lg bg-[#135D43] px-3 py-1.5 font-bold text-white"
                            >
                              Kaydet
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingContract(false)}
                              className="rounded-lg border border-[#DCE4EE] bg-white px-2.5 py-1.5 text-[#64748B]"
                            >
                              İptal
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="mt-4 grid grid-cols-3 gap-2.5 text-xs">
                        <div className="rounded-xl border border-[#E2E8F0] bg-[#FAF8F5] px-3.5 py-2.5">
                          <p className="text-[10px] font-semibold text-[#64748B] uppercase">
                            Anlaşılan Fiyat
                          </p>
                          <p className="mt-0.5 text-base font-bold text-[#11284B]">
                            {formatCurrency(agreedFee)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-[#D5E6DD] bg-[#F4FAF7] px-3.5 py-2.5">
                          <p className="text-[10px] font-semibold text-[#135D43] uppercase">
                            Ödenen Toplam
                          </p>
                          <p className="mt-0.5 text-base font-bold text-[#135D43]">
                            {formatCurrency(paid)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-[#F3E5C8] bg-[#FFFDF7] px-3.5 py-2.5">
                          <p className="text-[10px] font-semibold text-[#92400E] uppercase">
                            Kalan Bakiye
                          </p>
                          <p className="mt-0.5 text-base font-bold text-[#92400E]">
                            {formatCurrency(remaining)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3">
                        <div className="mb-1 flex justify-between text-[10px] font-semibold text-[#64748B]">
                          <span>Tahsilat İlerlemesi</span>
                          <span>%{paidPct}</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2F6]">
                          <div
                            className="h-full rounded-full bg-[#135D43] transition-all"
                            style={{ width: `${paidPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* 2. Enrolled Package & 1-on-1 Sessions */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-2xl border border-[#DCE4EE] bg-white p-4 shadow-2xs">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                          <Package className="h-3.5 w-3.5 text-[#B18A52]" />
                          <span>Kayıtlı Eğitim Paketi</span>
                        </p>
                        <p className="mt-1.5 text-sm font-bold text-[#11284B]">
                          {pkgName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          Alan: {selectedStudent.track} · {selectedStudent.grade}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#DCE4EE] bg-white p-4 shadow-2xs">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                          <BookOpen className="h-3.5 w-3.5 text-[#135D43]" />
                          <span>Aldığı Birebirler ({studentOneOnOnes.length})</span>
                        </p>
                        {studentOneOnOnes.length === 0 ? (
                          <p className="mt-1.5 text-xs text-[#94A3B8]">
                            Henüz planlanmış birebir dersi yok.
                          </p>
                        ) : (
                          <div className="mt-1.5 max-h-20 space-y-1 overflow-y-auto text-[11px]">
                            {studentOneOnOnes.map((oo) => (
                              <p
                                key={oo.id}
                                className="truncate text-[#203B5C]"
                              >
                                <strong>{oo.subject}</strong> · {oo.teacherName}{" "}
                                <span className="text-[#64748B]">
                                  ({oo.day} {oo.time.split(" - ")[0]})
                                </span>{" "}
                                <span className="font-semibold text-[#135D43]">
                                  +{formatCurrency(oo.sessionPrice)}
                                </span>
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                );
              })()}

              {/* 3. Take Payment Form (Select Student & Pay) */}
              <form
                onSubmit={handleStudentPaymentSubmit}
                className="space-y-3.5 rounded-2xl border border-[#D5E6DD] bg-white p-5 shadow-2xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                  <div>
                    <h3 className="font-editorial text-lg font-semibold text-[#11284B]">
                      Öğrenci Ödemesi Al
                    </h3>
                    <p className="text-[11px] text-[#64748B]">
                      Öğrenciyi seçip ödeme tutarını girin.
                    </p>
                  </div>
                  <select
                    value={selectedStudent.id}
                    onChange={(e) => {
                      setSelectedStudentId(e.target.value);
                      setEditingContract(false);
                      setTxTitle("");
                    }}
                    className="rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-1.5 text-xs font-bold text-[#11284B]"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.className})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-semibold text-[#11284B]">
                      Ödeme Türü
                    </label>
                    <select
                      value={
                        txCategory === "Kitap & Deneme"
                          ? "Kitap & Deneme"
                          : "Kayıt / Taksit"
                      }
                      onChange={(e) =>
                        setTxCategory(
                          e.target.value as AccountingTransaction["category"]
                        )
                      }
                      className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 text-[#11284B]"
                    >
                      <option value="Kayıt / Taksit">Kayıt / Taksit</option>
                      <option value="Kitap & Deneme">Kitap &amp; Deneme</option>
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
                      placeholder="14500"
                      className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 font-bold text-[#135D43] focus:border-[#135D43] focus:bg-white focus:outline-none"
                    />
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
                        setTxStatus(
                          e.target.value as AccountingTransaction["status"]
                        )
                      }
                      className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 text-[#11284B]"
                    >
                      <option value="Ödendi">Ödendi</option>
                      <option value="Bekliyor">Bekliyor (Taksit Planı)</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-[#11284B]">
                      Not / Taksit Adı (Opsiyonel)
                    </label>
                    <input
                      type="text"
                      value={txTitle}
                      onChange={(e) => setTxTitle(e.target.value)}
                      placeholder={`${selectedStudentTxs.length + 1}. Taksit Ödemesi`}
                      className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 text-[#11284B] focus:border-[#135D43] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#135D43] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0E4A35]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{selectedStudent.name} Adına Ödeme Al</span>
                </button>
              </form>

              {/* Selected Student's Payment History */}
              <div className="overflow-hidden rounded-2xl border border-[#DCE4EE] bg-white shadow-2xs">
                <div className="border-b border-[#E9EBEE] bg-[#FCFBF8] px-5 py-3.5">
                  <h3 className="text-sm font-bold text-[#11284B]">
                    Şu Ana Kadar Yapılan Ödemeler ({selectedStudentTxs.length})
                  </h3>
                </div>
                {selectedStudentTxs.length === 0 ? (
                  <p className="px-5 py-8 text-center text-xs text-[#64748B]">
                    {selectedStudent.name} adına henüz kayıtlı ödeme bulunmuyor.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-bold tracking-wider text-[#64748B] uppercase">
                        <tr>
                          <th className="px-4 py-2.5">Tarih</th>
                          <th className="px-4 py-2.5">Açıklama</th>
                          <th className="px-4 py-2.5">Yöntem</th>
                          <th className="px-4 py-2.5 text-right">Tutar</th>
                          <th className="px-4 py-2.5 text-center">Durum</th>
                          <th className="px-4 py-2.5 text-right">Sil</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {selectedStudentTxs.map((tx) => (
                          <tr key={tx.id} className="hover:bg-[#FAF8F5]">
                            <td className="px-4 py-2.5 font-mono text-[11px] text-[#64748B]">
                              {tx.date}
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-[#11284B]">
                              {tx.title}
                            </td>
                            <td className="px-4 py-2.5 text-[#475569]">
                              {tx.paymentMethod}
                            </td>
                            <td className="px-4 py-2.5 text-right font-bold text-[#135D43]">
                              {formatCurrency(tx.amount)}
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              <button
                                type="button"
                                onClick={() => toggleAccountingTxStatus(tx.id)}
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
                                <span>
                                  {tx.status === "Ödendi"
                                    ? "Ödendi"
                                    : `${tx.status} (Tahsil Et)`}
                                </span>
                              </button>
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => deleteAccountingTx(tx.id)}
                                className="rounded p-1 text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          VIEW 2: ÖĞRETMEN ÖDEMELERİ (TEACHER MASTER-DETAIL WORKSPACE)
         ===================================================================== */}
      {view === "salaries" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: Teacher List */}
          <div
            className={`${
              mobilePanel === "list" ? "flex" : "hidden lg:flex"
            } flex-col overflow-hidden rounded-2xl border border-[#DCE4EE] bg-white shadow-2xs lg:col-span-5`}
          >
            <div className="space-y-2.5 border-b border-[#E9EBEE] bg-[#FCFBF8] p-4">
              <h2 className="text-sm font-bold text-[#11284B]">
                Öğretmenler ({filteredTeachers.length})
              </h2>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  placeholder="Öğretmen adı veya branş ara..."
                  className="w-full rounded-lg border border-[#DCE4EE] bg-white py-2 pr-3 pl-8 text-xs text-[#11284B] focus:border-[#135D43] focus:outline-none"
                />
              </div>
            </div>

            <div className="max-h-[580px] divide-y divide-[#F1F5F9] overflow-y-auto">
              {filteredTeachers.map((t) => {
                const isActive = selectedTeacher?.id === t.id;
                const hrs = t.schedule.length + t.oneOnOneSlots.length;
                const agreedMonthly = getTeacherMonthlySalary(t);
                const paidSum = accountingTxs
                  .filter(
                    (tx) =>
                      tx.type === "Gider" &&
                      tx.category === "Personel Maaşı" &&
                      tx.personName === t.name &&
                      tx.status === "Ödendi"
                  )
                  .reduce((s, tx) => s + tx.amount, 0);
                const remainingMonthly = Math.max(0, agreedMonthly - paidSum);

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedTeacherId(t.id);
                      setEditingSalary(false);
                      setTxTitle("");
                      setMobilePanel("detail");
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs transition ${
                      isActive
                        ? "border-l-4 border-l-[#B18A52] bg-[#FFFBEB]"
                        : "hover:bg-[#FAF8F5]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#11284B]">
                        {t.name}
                      </p>
                      <p className="truncate text-[11px] text-[#64748B]">
                        {t.branch} · {hrs} Saat/Hf
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-0.5 text-[10px]">
                      <span className="font-bold text-[#11284B]">
                        Aylık: {formatCurrency(agreedMonthly)}
                      </span>
                      <span
                        className={`font-semibold ${
                          remainingMonthly === 0
                            ? "text-[#135D43]"
                            : "text-[#92400E]"
                        }`}
                      >
                        {remainingMonthly === 0
                          ? "Tamamlandı"
                          : `Kalan: ${formatCurrency(remainingMonthly)}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Selected Teacher Payment History + Pay Form */}
          {selectedTeacher && (() => {
            const agreedMonthly = getTeacherMonthlySalary(selectedTeacher);
            const paidMonthly = selectedTeacherTxs
              .filter((t) => t.status === "Ödendi")
              .reduce((s, t) => s + t.amount, 0);
            const remainingMonthly = Math.max(0, agreedMonthly - paidMonthly);
            const salaryPct =
              agreedMonthly > 0
                ? Math.min(100, Math.round((paidMonthly / agreedMonthly) * 100))
                : 0;

            return (
            <div
              className={`${
                mobilePanel === "detail" ? "block" : "hidden lg:block"
              } space-y-5 lg:col-span-7`}
            >
              <button
                type="button"
                onClick={() => setMobilePanel("list")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EE] bg-white px-3 py-1.5 text-xs font-semibold text-[#203B5C] lg:hidden"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Öğretmen Listesine Dön</span>
              </button>
              <div className="rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-2xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-editorial text-2xl font-semibold text-[#11284B]">
                      {selectedTeacher.name}
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      {selectedTeacher.role} · {selectedTeacher.branch} · Haftalık{" "}
                      {selectedTeacher.schedule.length +
                        selectedTeacher.oneOnOneSlots.length}{" "}
                      Saat
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSalaryInput(String(agreedMonthly));
                      setEditingSalary((v) => !v);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EE] bg-[#FCFBF8] px-2.5 py-1.5 text-[11px] font-semibold text-[#203B5C] hover:border-[#B18A52]"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Aylık Ücreti Düzenle</span>
                  </button>
                </div>

                {editingSalary && (
                  <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl border border-[#DCE4EE] bg-[#FAF8F5] p-3 text-xs">
                    <div className="min-w-[180px] flex-1">
                      <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                        Anlaşılan Aylık Ücret (₺)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={salaryInput}
                        onChange={(e) => setSalaryInput(e.target.value)}
                        className="w-full rounded-lg border border-[#DCE4EE] bg-white px-2.5 py-1.5 font-semibold text-[#11284B]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        updateTeacher(selectedTeacher.id, {
                          monthlySalary: Math.max(
                            0,
                            Number(salaryInput) || agreedMonthly
                          ),
                        });
                        setEditingSalary(false);
                      }}
                      className="rounded-lg bg-[#135D43] px-3 py-1.5 font-semibold text-white hover:bg-[#0E4A35]"
                    >
                      Kaydet
                    </button>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
                    <p className="text-[10px] font-semibold text-[#64748B] uppercase">
                      Anlaşılan Aylık
                    </p>
                    <p className="mt-0.5 text-base font-bold text-[#11284B]">
                      {formatCurrency(agreedMonthly)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#D5E6DD] bg-[#F4FAF7] px-3.5 py-2.5">
                    <p className="text-[10px] font-semibold text-[#135D43] uppercase">
                      Ödenen Toplam
                    </p>
                    <p className="mt-0.5 text-base font-bold text-[#135D43]">
                      {formatCurrency(paidMonthly)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#F3E5C8] bg-[#FFFDF7] px-3.5 py-2.5">
                    <p className="text-[10px] font-semibold text-[#92400E] uppercase">
                      Kalan Aylık Bakiye
                    </p>
                    <p className="mt-0.5 text-base font-bold text-[#92400E]">
                      {formatCurrency(remainingMonthly)}
                    </p>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-[10px] font-semibold text-[#64748B]">
                    <span>Aylık Ödeme İlerlemesi</span>
                    <span>%{salaryPct}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2F6]">
                    <div
                      className="h-full rounded-full bg-[#B18A52] transition-all"
                      style={{ width: `${salaryPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <form
                onSubmit={handleTeacherSalarySubmit}
                className="space-y-4 rounded-2xl border border-[#E8C483] bg-white p-5 shadow-2xs"
              >
                <div className="border-b border-[#E9EBEE] pb-3">
                  <h3 className="font-editorial text-lg font-semibold text-[#11284B]">
                    {selectedTeacher.name} Adına Ücret / Hakediş Öde
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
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
                      placeholder="25000"
                      className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 font-bold text-[#11284B] focus:border-[#135D43] focus:bg-white focus:outline-none"
                    />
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
                      Açıklama (Opsiyonel)
                    </label>
                    <input
                      type="text"
                      value={txTitle}
                      onChange={(e) => setTxTitle(e.target.value)}
                      placeholder="Aralık Ayı Maaş & Ders Hakedişi"
                      className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 text-[#11284B]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#11284B] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1a3a6b]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{selectedTeacher.name} Adına Ödeme Yap</span>
                </button>
              </form>

              <div className="overflow-hidden rounded-2xl border border-[#DCE4EE] bg-white shadow-2xs">
                <div className="border-b border-[#E9EBEE] bg-[#FCFBF8] px-5 py-3.5">
                  <h3 className="text-sm font-bold text-[#11284B]">
                    Şu Ana Kadar Yapılan Ödemeler ({selectedTeacherTxs.length})
                  </h3>
                </div>
                {selectedTeacherTxs.length === 0 ? (
                  <p className="px-5 py-8 text-center text-xs text-[#64748B]">
                    {selectedTeacher.name} adına henüz ödeme kaydı bulunmuyor.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-bold tracking-wider text-[#64748B] uppercase">
                        <tr>
                          <th className="px-4 py-2.5">Tarih</th>
                          <th className="px-4 py-2.5">Açıklama</th>
                          <th className="px-4 py-2.5 text-right">Tutar</th>
                          <th className="px-4 py-2.5 text-center">Durum</th>
                          <th className="px-4 py-2.5 text-right">Sil</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {selectedTeacherTxs.map((tx) => (
                          <tr key={tx.id} className="hover:bg-[#FAF8F5]">
                            <td className="px-4 py-2.5 font-mono text-[11px] text-[#64748B]">
                              {tx.date}
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-[#11284B]">
                              {tx.title}
                            </td>
                            <td className="px-4 py-2.5 text-right font-bold text-rose-700">
                              {formatCurrency(tx.amount)}
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              <button
                                type="button"
                                onClick={() => toggleAccountingTxStatus(tx.id)}
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  tx.status === "Ödendi"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                <span>{tx.status}</span>
                              </button>
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => deleteAccountingTx(tx.id)}
                                className="rounded p-1 text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
            );
          })()}
        </div>
      )}

      {/* =====================================================================
          VIEW 2B: DİĞER PERSONEL MAAŞLARI (NON-TEACHER STAFF WORKSPACE)
         ===================================================================== */}
      {view === "staff" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: Staff List + Add Staff */}
          <div
            className={`${
              mobilePanel === "list" ? "flex" : "hidden lg:flex"
            } flex-col overflow-hidden rounded-2xl border border-[#DCE4EE] bg-white shadow-2xs lg:col-span-5`}
          >
            <div className="space-y-2.5 border-b border-[#E9EBEE] bg-[#FCFBF8] p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#11284B]">
                  Kurum Personeli ({filteredStaff.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setAddingStaff((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#135D43] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0E4A35]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Personel Ekle</span>
                </button>
              </div>

              {addingStaff && (
                <div className="space-y-2 rounded-xl border border-[#DCE4EE] bg-white p-3 text-xs">
                  <input
                    type="text"
                    placeholder="Ad Soyad"
                    value={newStaffName}
                    onChange={(e) => setNewStaffName(e.target.value)}
                    className="w-full rounded-lg border border-[#DCE4EE] bg-[#F8FAFC] px-2.5 py-1.5"
                  />
                  <select
                    value={newStaffRole}
                    onChange={(e) => setNewStaffRole(e.target.value)}
                    className="w-full rounded-lg border border-[#DCE4EE] bg-[#F8FAFC] px-2.5 py-1.5"
                  >
                    <option value="Öğrenci İşleri & Sekreterya">Öğrenci İşleri &amp; Sekreterya</option>
                    <option value="Güvenlik Görevlisi">Güvenlik Görevlisi</option>
                    <option value="Temizlik & Kat Görevlisi">Temizlik &amp; Kat Görevlisi</option>
                    <option value="Kantin & İkram Sorumlusu">Kantin &amp; İkram Sorumlusu</option>
                    <option value="Servis & Ulaşım Şoförü">Servis &amp; Ulaşım Şoförü</option>
                    <option value="İdari & Muhasebe Personeli">İdari &amp; Muhasebe Personeli</option>
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Telefon"
                      value={newStaffPhone}
                      onChange={(e) => setNewStaffPhone(e.target.value)}
                      className="rounded-lg border border-[#DCE4EE] bg-[#F8FAFC] px-2.5 py-1.5"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Aylık Maaş (₺)"
                      value={newStaffSalary}
                      onChange={(e) => setNewStaffSalary(e.target.value)}
                      className="rounded-lg border border-[#DCE4EE] bg-[#F8FAFC] px-2.5 py-1.5 font-semibold text-[#11284B]"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setAddingStaff(false)}
                      className="rounded-lg border border-[#DCE4EE] px-2.5 py-1 font-semibold text-[#64748B]"
                    >
                      Vazgeç
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newStaffName.trim()) return;
                        addStaffMember({
                          name: newStaffName.trim(),
                          role: newStaffRole,
                          phone: newStaffPhone.trim(),
                          monthlySalary: Math.max(0, Number(newStaffSalary) || 25000),
                        });
                        setNewStaffName("");
                        setAddingStaff(false);
                      }}
                      className="rounded-lg bg-[#0D2558] px-3 py-1 font-semibold text-white"
                    >
                      Kaydet
                    </button>
                  </div>
                </div>
              )}

              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  placeholder="Personel adı veya görev ara..."
                  className="w-full rounded-lg border border-[#DCE4EE] bg-white py-2 pr-3 pl-8 text-xs text-[#11284B] focus:border-[#135D43] focus:outline-none"
                />
              </div>
            </div>

            <div className="max-h-[580px] divide-y divide-[#F1F5F9] overflow-y-auto">
              {filteredStaff.map((st) => {
                const isActive = selectedStaff?.id === st.id;
                const paidSum = accountingTxs
                  .filter(
                    (tx) =>
                      tx.type === "Gider" &&
                      tx.category === "Personel Maaşı" &&
                      tx.personName === st.name &&
                      tx.status === "Ödendi"
                  )
                  .reduce((s, tx) => s + tx.amount, 0);
                const remaining = Math.max(0, st.monthlySalary - paidSum);

                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setSelectedStaffId(st.id);
                      setEditingStaffSalary(false);
                      setTxTitle("");
                      setMobilePanel("detail");
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs transition ${
                      isActive
                        ? "border-l-4 border-l-[#B18A52] bg-[#FFFBEB]"
                        : "hover:bg-[#FAF8F5]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#11284B]">
                        {st.name}
                      </p>
                      <p className="truncate text-[11px] text-[#64748B]">
                        {st.role}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-0.5 text-[10px]">
                      <span className="font-bold text-[#11284B]">
                        Aylık: {formatCurrency(st.monthlySalary)}
                      </span>
                      <span
                        className={`font-semibold ${
                          remaining === 0 ? "text-[#135D43]" : "text-[#92400E]"
                        }`}
                      >
                        {remaining === 0
                          ? "Tamamlandı"
                          : `Kalan: ${formatCurrency(remaining)}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Selected Staff Summary + Pay Form + History */}
          {selectedStaff && (() => {
            const paidMonthly = selectedStaffTxs
              .filter((t) => t.status === "Ödendi")
              .reduce((s, t) => s + t.amount, 0);
            const remainingMonthly = Math.max(
              0,
              selectedStaff.monthlySalary - paidMonthly
            );
            const salaryPct =
              selectedStaff.monthlySalary > 0
                ? Math.min(
                    100,
                    Math.round((paidMonthly / selectedStaff.monthlySalary) * 100)
                  )
                : 0;

            return (
              <div
                className={`${
                  mobilePanel === "detail" ? "block" : "hidden lg:block"
                } space-y-5 lg:col-span-7`}
              >
                <button
                  type="button"
                  onClick={() => setMobilePanel("list")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EE] bg-white px-3 py-1.5 text-xs font-semibold text-[#203B5C] lg:hidden"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Personel Listesine Dön</span>
                </button>
                <div className="rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-2xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-editorial text-2xl font-semibold text-[#11284B]">
                        {selectedStaff.name}
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        {selectedStaff.role} · {selectedStaff.phone}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setStaffSalaryInput(String(selectedStaff.monthlySalary));
                          setEditingStaffSalary((v) => !v);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EE] bg-[#FCFBF8] px-2.5 py-1.5 text-[11px] font-semibold text-[#203B5C] hover:border-[#B18A52]"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Maaşı Düzenle</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteStaffMember(selectedStaff.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Sil</span>
                      </button>
                    </div>
                  </div>

                  {editingStaffSalary && (
                    <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl border border-[#DCE4EE] bg-[#FAF8F5] p-3 text-xs">
                      <div className="min-w-[180px] flex-1">
                        <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                          Anlaşılan Aylık Maaş (₺)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={staffSalaryInput}
                          onChange={(e) => setStaffSalaryInput(e.target.value)}
                          className="w-full rounded-lg border border-[#DCE4EE] bg-white px-2.5 py-1.5 font-semibold text-[#11284B]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          updateStaffMember(selectedStaff.id, {
                            monthlySalary: Math.max(
                              0,
                              Number(staffSalaryInput) || selectedStaff.monthlySalary
                            ),
                          });
                          setEditingStaffSalary(false);
                        }}
                        className="rounded-lg bg-[#135D43] px-3 py-1.5 font-semibold text-white hover:bg-[#0E4A35]"
                      >
                        Kaydet
                      </button>
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
                      <p className="text-[10px] font-semibold text-[#64748B] uppercase">
                        Anlaşılan Aylık
                      </p>
                      <p className="mt-0.5 text-base font-bold text-[#11284B]">
                        {formatCurrency(selectedStaff.monthlySalary)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#D5E6DD] bg-[#F4FAF7] px-3.5 py-2.5">
                      <p className="text-[10px] font-semibold text-[#135D43] uppercase">
                        Ödenen Toplam
                      </p>
                      <p className="mt-0.5 text-base font-bold text-[#135D43]">
                        {formatCurrency(paidMonthly)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#F3E5C8] bg-[#FFFDF7] px-3.5 py-2.5">
                      <p className="text-[10px] font-semibold text-[#92400E] uppercase">
                        Kalan Aylık Bakiye
                      </p>
                      <p className="mt-0.5 text-base font-bold text-[#92400E]">
                        {formatCurrency(remainingMonthly)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-[10px] font-semibold text-[#64748B]">
                      <span>Aylık Ödeme İlerlemesi</span>
                      <span>%{salaryPct}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2F6]">
                      <div
                        className="h-full rounded-full bg-[#B18A52] transition-all"
                        style={{ width: `${salaryPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={handleStaffSalarySubmit}
                  className="space-y-4 rounded-2xl border border-[#E8C483] bg-white p-5 shadow-2xs"
                >
                  <div className="border-b border-[#E9EBEE] pb-3">
                    <h3 className="font-editorial text-lg font-semibold text-[#11284B]">
                      {selectedStaff.name} Adına Maaş / Avans Öde
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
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
                        placeholder={String(selectedStaff.monthlySalary)}
                        className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 font-bold text-[#11284B] focus:border-[#135D43] focus:bg-white focus:outline-none"
                      />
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
                        className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 font-medium text-[#11284B] focus:border-[#135D43] focus:bg-white focus:outline-none"
                      >
                        <option value="Havale / EFT">Havale / EFT</option>
                        <option value="Nakit">Nakit</option>
                        <option value="Kredi Kartı">Kredi Kartı</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-[#11284B]">
                        Açıklama (Opsiyonel)
                      </label>
                      <input
                        type="text"
                        value={txTitle}
                        onChange={(e) => setTxTitle(e.target.value)}
                        placeholder="Örn: Aralık Ayı Maaş Ödemesi"
                        className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 text-[#11284B] focus:border-[#135D43] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-[#11284B]">
                        Tarih
                      </label>
                      <input
                        type="date"
                        value={txDate}
                        onChange={(e) => setTxDate(e.target.value)}
                        className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 font-mono text-[#11284B] focus:border-[#135D43] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D2558] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#163B82]"
                  >
                    <Plus className="h-4 w-4 text-[#E8C483]" />
                    <span>{selectedStaff.name} Adına Ödeme Yap</span>
                  </button>
                </form>

                <div className="overflow-hidden rounded-2xl border border-[#DCE4EE] bg-white shadow-2xs">
                  <div className="border-b border-[#E9EBEE] bg-[#FCFBF8] px-5 py-3.5">
                    <h3 className="text-sm font-bold text-[#11284B]">
                      Şu Ana Kadar Yapılan Ödemeler ({selectedStaffTxs.length})
                    </h3>
                  </div>
                  {selectedStaffTxs.length === 0 ? (
                    <p className="px-5 py-8 text-center text-xs text-[#64748B]">
                      {selectedStaff.name} adına henüz ödeme kaydı bulunmuyor.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-bold tracking-wider text-[#64748B] uppercase">
                          <tr>
                            <th className="px-4 py-2.5">Tarih</th>
                            <th className="px-4 py-2.5">Açıklama</th>
                            <th className="px-4 py-2.5 text-right">Tutar</th>
                            <th className="px-4 py-2.5 text-center">Durum</th>
                            <th className="px-4 py-2.5 text-right">Sil</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {selectedStaffTxs.map((tx) => (
                            <tr key={tx.id} className="hover:bg-[#FAF8F5]">
                              <td className="px-4 py-2.5 font-mono text-[11px] text-[#64748B]">
                                {tx.date}
                              </td>
                              <td className="px-4 py-2.5 font-semibold text-[#11284B]">
                                {tx.title}
                              </td>
                              <td className="px-4 py-2.5 text-right font-bold text-rose-700">
                                {formatCurrency(tx.amount)}
                              </td>
                              <td className="px-4 py-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => toggleAccountingTxStatus(tx.id)}
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                    tx.status === "Ödendi"
                                      ? "bg-[#EAF6F0] text-[#135D43]"
                                      : "bg-amber-50 text-amber-700"
                                  }`}
                                >
                                  {tx.status === "Ödendi" ? (
                                    <CheckCircle2 className="h-3 w-3" />
                                  ) : (
                                    <Clock className="h-3 w-3" />
                                  )}
                                  {tx.status}
                                </button>
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => deleteAccountingTx(tx.id)}
                                  className="rounded p-1 text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* =====================================================================
          VIEW 3 & 4: MUHASEBE ÖZETİ & KURUM GELİR / GİDERLERİ
         ===================================================================== */}
      {(view === "overview" ||
        view === "expenses" ||
        view === "bills" ||
        view === "materials") && (
        <>
          {/* 4 KPI Cards (2x2 on mobile, 4-col on desktop) */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#BBE0CE] border-t-[3px] border-t-[#135D43] bg-white p-3.5 shadow-2xs sm:p-5">
              <div className="flex items-center justify-between gap-1">
                <p className="text-[10px] font-bold tracking-wider text-[#64748B] uppercase sm:text-[11px]">
                  Tahsil Edilen
                </p>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAF6F0] text-[#135D43] sm:h-8 sm:w-8">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
              <p className="font-editorial mt-2 text-lg font-bold text-[#135D43] sm:text-3xl">
                {formatCurrency(kpis.paidIncome)}
              </p>
            </div>

            <div className="rounded-2xl border border-[#FDE68A] border-t-[3px] border-t-[#B8860B] bg-white p-3.5 shadow-2xs sm:p-5">
              <div className="flex items-center justify-between gap-1">
                <p className="text-[10px] font-bold tracking-wider text-[#64748B] uppercase sm:text-[11px]">
                  Bekleyen
                </p>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FFFBEB] text-[#B8860B] sm:h-8 sm:w-8">
                  <Clock className="h-4 w-4" />
                </span>
              </div>
              <p className="font-editorial mt-2 text-2xl font-bold text-[#92400E] sm:text-3xl">
                {formatCurrency(kpis.pendingReceivable)}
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
            </div>

            <div className="rounded-2xl border border-[#DCE4EE] border-t-[3px] border-t-[#11284B] bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                  Net Kasa Bakiyesi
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
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {(view === "expenses" || view === "bills" || view === "materials") && (
              <form
                onSubmit={handleGeneralExpenseSubmit}
                className="space-y-4 rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-2xs lg:col-span-5"
              >
                <div className="flex items-center justify-between border-b border-[#E9EBEE] pb-3">
                  <h2 className="font-editorial text-xl font-semibold text-[#11284B]">
                    Kurum Gelir / Gider Kaydı
                  </h2>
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
                      placeholder="Örn: Aralık Ayı Bina Kirası / Elektrik Faturası"
                      className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 text-[#11284B]"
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
                      <option value="Kira & Aidat">Kira &amp; Aidat</option>
                      <option value="Fatura & İşletme">Fatura &amp; İşletme</option>
                      <option value="Kitap & Deneme">Kitap &amp; Deneme</option>
                      <option value="Diğer">Diğer</option>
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
                      className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 font-bold text-[#11284B]"
                    />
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
                        setTxStatus(
                          e.target.value as AccountingTransaction["status"]
                        )
                      }
                      className="w-full rounded-lg border border-[#DCE4EE] bg-[#FAF8F5] px-3 py-2 text-[#11284B]"
                    >
                      <option value="Ödendi">Ödendi</option>
                      <option value="Bekliyor">Bekliyor</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#11284B] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1a3a6b]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Kaydı Ekle</span>
                </button>
              </form>
            )}

            <div
              className={`rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-2xs ${
                view === "expenses" ||
                view === "bills" ||
                view === "materials" ||
                view === "overview"
                  ? "lg:col-span-7"
                  : "lg:col-span-12"
              }`}
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E9EBEE] pb-3">
                <div>
                  <h2 className="font-editorial text-xl font-semibold text-[#11284B]">
                    Kategori Bazlı Gelir &amp; Gider Dağılımı
                  </h2>
                  <p className="text-[11px] text-[#64748B]">
                    Ödenen kalemlerin kategorilere göre karşılaştırması
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#135D43]">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#135D43]" />
                    Gelir
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-rose-600">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#E11D48]" />
                    Gider
                  </span>
                </div>
              </div>
              {(() => {
                const maxVal = Math.max(
                  1,
                  ...categoryChartData.map((d) => Math.max(d.Gelir, d.Gider))
                );
                const totalGelir = categoryChartData.reduce(
                  (s, d) => s + d.Gelir,
                  0
                );
                const totalGider = categoryChartData.reduce(
                  (s, d) => s + d.Gider,
                  0
                );
                const donutData = [
                  { name: "Toplam Gelir", value: totalGelir, color: "#135D43" },
                  { name: "Toplam Gider", value: totalGider, color: "#E11D48" },
                ].filter((d) => d.value > 0);
                const totalVolume = totalGelir + totalGider;
                const incomeRatio =
                  totalVolume > 0
                    ? Math.round((totalGelir / totalVolume) * 100)
                    : 0;

                return (
                  <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
                    {/* Donut Chart */}
                    <div className="relative flex flex-col items-center justify-center md:col-span-5">
                      <div className="relative h-[190px] w-[190px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={donutData}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              innerRadius={56}
                              outerRadius={80}
                              paddingAngle={4}
                              stroke="none"
                            >
                              {donutData.map((entry) => (
                                <Cell key={entry.name} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip
                              formatter={(value) =>
                                formatCurrency(Number(value ?? 0))
                              }
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                          <span className="text-[10px] font-semibold tracking-wider text-[#64748B] uppercase">
                            Gelir Payı
                          </span>
                          <span className="font-editorial text-2xl font-bold text-[#11284B]">
                            %{incomeRatio}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1 flex items-center gap-4 text-[11px]">
                        <span className="font-semibold text-[#135D43]">
                          Gelir: {formatCurrency(totalGelir)}
                        </span>
                        <span className="text-[#CBD5E1]">•</span>
                        <span className="font-semibold text-rose-700">
                          Gider: {formatCurrency(totalGider)}
                        </span>
                      </div>
                    </div>

                    {/* Refined Hairline Category Breakdown */}
                    <div className="divide-y divide-[#F1F5F9] md:col-span-7">
                      {categoryChartData.map((item) => {
                        const gelirPct = Math.round(
                          (item.Gelir / maxVal) * 100
                        );
                        const giderPct = Math.round(
                          (item.Gider / maxVal) * 100
                        );
                        const gelirShare =
                          totalGelir > 0
                            ? Math.round((item.Gelir / totalGelir) * 100)
                            : 0;
                        const giderShare =
                          totalGider > 0
                            ? Math.round((item.Gider / totalGider) * 100)
                            : 0;

                        return (
                          <div
                            key={item.fullName}
                            className="py-2.5 first:pt-0 last:pb-0"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#11284B]">
                                {item.fullName}
                              </span>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                                {item.Gelir > 0 && (
                                  <span className="text-[#135D43]">
                                    +{formatCurrency(item.Gelir)}{" "}
                                    <span className="text-[10px] opacity-75">
                                      (%{gelirShare})
                                    </span>
                                  </span>
                                )}
                                {item.Gider > 0 && (
                                  <span className="text-rose-700">
                                    −{formatCurrency(item.Gider)}{" "}
                                    <span className="text-[10px] opacity-75">
                                      (%{giderShare})
                                    </span>
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="mt-1.5 space-y-1">
                              {item.Gelir > 0 && (
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2F6]">
                                  <div
                                    className="h-full rounded-full bg-[#135D43] transition-all"
                                    style={{
                                      width: `${Math.max(4, gelirPct)}%`,
                                    }}
                                  />
                                </div>
                              )}
                              {item.Gider > 0 && (
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2F6]">
                                  <div
                                    className="h-full rounded-full bg-[#E11D48] transition-all"
                                    style={{
                                      width: `${Math.max(4, giderPct)}%`,
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>

            {view === "overview" && (() => {
              const totalAgreedTuition = students.reduce(
                (sum, s) =>
                  sum +
                  (s.agreedFee ??
                    (s.grade === "Mezun (YKS)"
                      ? 78000
                      : s.grade === "11. Sınıf"
                      ? 64000
                      : 72000)),
                0
              );
              const collectedTuition = accountingTxs
                .filter(
                  (t) =>
                    t.type === "Gelir" &&
                    t.category === "Kayıt / Taksit" &&
                    t.status === "Ödendi"
                )
                .reduce((s, t) => s + t.amount, 0);
              const tuitionPct =
                totalAgreedTuition > 0
                  ? Math.min(
                      100,
                      Math.round((collectedTuition / totalAgreedTuition) * 100)
                    )
                  : 0;

              const totalMonthlyPayroll =
                teachers.reduce((s, t) => s + getTeacherMonthlySalary(t), 0) +
                staffMembers.reduce((s, st) => s + st.monthlySalary, 0);
              const paidPayroll = accountingTxs
                .filter(
                  (t) =>
                    t.type === "Gider" &&
                    t.category === "Personel Maaşı" &&
                    t.status === "Ödendi"
                )
                .reduce((s, t) => s + t.amount, 0);
              const payrollPct =
                totalMonthlyPayroll > 0
                  ? Math.min(
                      100,
                      Math.round((paidPayroll / totalMonthlyPayroll) * 100)
                    )
                  : 0;

              return (
                <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-2xs lg:col-span-5">
                  <div className="border-b border-[#E9EBEE] pb-3">
                    <h2 className="font-editorial text-xl font-semibold text-[#11284B]">
                      Tahsilat &amp; Kadro Özeti
                    </h2>
                    <p className="text-[11px] text-[#64748B]">
                      Sözleşme tahsilatı ve aylık personel maaş durumu
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-3.5 rounded-xl border border-[#E9EBEE] bg-[#FAF8F5] px-4 py-3">
                      <div className="relative h-12 w-12 shrink-0">
                        <svg viewBox="0 0 36 36" className="h-12 w-12 -rotate-90">
                          <circle
                            cx="18"
                            cy="18"
                            r="15"
                            fill="none"
                            stroke="#E2E8F0"
                            strokeWidth="3.5"
                          />
                          <circle
                            cx="18"
                            cy="18"
                            r="15"
                            fill="none"
                            stroke="#135D43"
                            strokeWidth="3.5"
                            strokeDasharray={`${tuitionPct * 0.942} 100`}
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-[#135D43]">
                          %{tuitionPct}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#11284B]">
                          Öğrenci Tahsilat Oranı
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          {formatCurrency(collectedTuition)} /{" "}
                          {formatCurrency(totalAgreedTuition)} ({students.length}{" "}
                          öğrenci)
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3.5 rounded-xl border border-[#E9EBEE] bg-[#FAF8F5] px-4 py-3">
                      <div className="relative h-12 w-12 shrink-0">
                        <svg viewBox="0 0 36 36" className="h-12 w-12 -rotate-90">
                          <circle
                            cx="18"
                            cy="18"
                            r="15"
                            fill="none"
                            stroke="#E2E8F0"
                            strokeWidth="3.5"
                          />
                          <circle
                            cx="18"
                            cy="18"
                            r="15"
                            fill="none"
                            stroke="#B18A52"
                            strokeWidth="3.5"
                            strokeDasharray={`${payrollPct * 0.942} 100`}
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-[#92400E]">
                          %{payrollPct}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#11284B]">
                          Aylık Kadro Ödemesi ({teachers.length + staffMembers.length}{" "}
                          kişi)
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          {formatCurrency(paidPayroll)} /{" "}
                          {formatCurrency(totalMonthlyPayroll)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-semibold">
                    <Link
                      href="/admin/accounting/receivables"
                      className="rounded-lg border border-[#DCE4EE] bg-[#F4FAF7] px-3 py-2 text-center text-[#135D43] transition hover:border-[#135D43]"
                    >
                      + Öğrenci Ödemesi Al
                    </Link>
                    <Link
                      href="/admin/accounting/salaries"
                      className="rounded-lg border border-[#DCE4EE] bg-[#FFFDF7] px-3 py-2 text-center text-[#92400E] transition hover:border-[#B18A52]"
                    >
                      Öğretmen Ödemeleri
                    </Link>
                    <Link
                      href="/admin/accounting/staff"
                      className="rounded-lg border border-[#DCE4EE] bg-[#F8FAFC] px-3 py-2 text-center text-[#11284B] transition hover:border-[#11284B]"
                    >
                      Diğer Personel Maaşı
                    </Link>
                    <Link
                      href="/admin/accounting/bills"
                      className="rounded-lg border border-[#DCE4EE] bg-[#F8FAFC] px-3 py-2 text-center text-[#11284B] transition hover:border-[#11284B]"
                    >
                      Kira &amp; Faturalar
                    </Link>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Ledger Table */}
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

            {/* Mobile Card List (Zero Horizontal Scroll) */}
            <div className="divide-y divide-[#F1F5F9] sm:hidden">
              {scopedTxs.map((tx) => (
                <div key={tx.id} className="space-y-1.5 px-4 py-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-[#11284B]">{tx.title}</p>
                      <p className="text-[11px] text-[#64748B]">
                        {tx.date} · {tx.category}
                        {tx.personName ? ` · ${tx.personName}` : ""}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 font-bold ${
                        tx.type === "Gelir" ? "text-[#135D43]" : "text-rose-700"
                      }`}
                    >
                      {tx.type === "Gelir" ? "+" : "−"}
                      {formatCurrency(tx.amount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => toggleAccountingTxStatus(tx.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        tx.status === "Ödendi"
                          ? "bg-[#EAF6F0] text-[#135D43]"
                          : tx.status === "Gecikmiş"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {tx.status}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAccountingTx(tx.id)}
                      className="rounded p-1 text-[#94A3B8] hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-bold tracking-wider text-[#64748B] uppercase">
                  <tr>
                    <th className="px-4 py-3">Tarih</th>
                    <th className="px-4 py-3">Açıklama &amp; Kişi</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3 text-right">Tutar</th>
                    <th className="px-4 py-3 text-center">Durum</th>
                    <th className="px-4 py-3 text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {scopedTxs.map((tx) => (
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
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-md bg-[#F4F7FA] px-2 py-0.5 text-[11px] font-semibold text-[#203B5C]">
                          {tx.category}
                        </span>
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
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            tx.status === "Ödendi"
                              ? "bg-emerald-50 text-emerald-700"
                              : tx.status === "Gecikmiş"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          <span>{tx.status}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => deleteAccountingTx(tx.id)}
                          className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
