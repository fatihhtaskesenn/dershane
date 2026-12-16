"use client";

import React from "react";
import { usePathname } from "next/navigation";
import {
  Banknote,
  BookOpen,
  BookOpenCheck,
  Building2,
  CalendarDays,
  CalendarPlus,
  CreditCard,
  FileUp,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Receipt,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { PanelSidebar, type SidebarNavItem } from "@/components/panel-sidebar";

const ADMIN_NAV: SidebarNavItem[] = [
  {
    label: "Genel Bakış",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Ders Programı Oluştur",
    href: "/admin/schedule-builder",
    icon: CalendarDays,
    section: "Program & Sınıf",
  },
  {
    label: "Birebir Oluştur",
    href: "/admin/one-on-one",
    icon: CalendarPlus,
    section: "Program & Sınıf",
  },
  {
    label: "Sınıflar",
    href: "/admin/classes",
    icon: Layers,
    section: "Program & Sınıf",
  },
  {
    label: "Öğrenci Durumları",
    href: "/admin/students",
    icon: Users,
    section: "Öğrenci & Sınav",
  },
  {
    label: "Öğrenci Oluştur",
    href: "/admin/create-student",
    icon: UserPlus,
    section: "Öğrenci & Sınav",
  },
  {
    label: "Deneme PDF Yükle",
    href: "/admin/exams",
    icon: FileUp,
    section: "Öğrenci & Sınav",
  },
  {
    label: "Yoklama Durumu",
    href: "/admin/attendance",
    icon: UserCheck,
    section: "Öğrenci & Sınav",
  },
  {
    label: "Öğretmen Durumları",
    href: "/admin/teachers",
    icon: BookOpenCheck,
    section: "Öğretmen Kadrosu",
  },
  {
    label: "Öğretmen Oluştur",
    href: "/admin/create-teacher",
    icon: GraduationCap,
    section: "Öğretmen Kadrosu",
  },
  {
    label: "Siteyi Yönet",
    href: "/admin/content",
    icon: ImageIcon,
    section: "Kurum",
  },
];

const ACCOUNTING_NAV: SidebarNavItem[] = [
  {
    label: "Muhasebe Özeti",
    href: "/admin/accounting",
    icon: Wallet,
    section: "Genel Durum",
  },
  {
    label: "Ödeme Al",
    href: "/admin/accounting/receivables",
    icon: CreditCard,
    section: "Öğrenci & Tahsilat",
  },
  {
    label: "Öğretmen Ödemeleri",
    href: "/admin/accounting/salaries",
    icon: Banknote,
    section: "Kadro & Personel",
  },
  {
    label: "Diğer Personel Maaşları",
    href: "/admin/accounting/staff",
    icon: Users,
    section: "Kadro & Personel",
  },
  {
    label: "Kira & Faturalar",
    href: "/admin/accounting/bills",
    icon: Zap,
    section: "Kurum Giderleri",
  },
  {
    label: "Yayın & Materyal",
    href: "/admin/accounting/materials",
    icon: BookOpen,
    section: "Kurum Giderleri",
  },
  {
    label: "Kurum Gelir & Gider",
    href: "/admin/accounting/expenses",
    icon: Receipt,
    section: "Kurum Giderleri",
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  if (pathname === "/admin") {
    return <>{children}</>;
  }

  const isAccounting = pathname.startsWith("/admin/accounting");

  return (
    <PanelSidebar
      portalName={isAccounting ? "Muhasebe Paneli" : "Yönetici Paneli"}
      userName="Ahmet Hakan Demir"
      userMeta="Kurum Müdürü • Süper Yönetici"
      items={isAccounting ? ACCOUNTING_NAV : ADMIN_NAV}
      mobileDockItems={
        isAccounting
          ? [
              { label: "Özet", href: "/admin/accounting", icon: Wallet },
              {
                label: "Ödeme Al",
                href: "/admin/accounting/receivables",
                icon: CreditCard,
              },
              {
                label: "Öğretmen",
                href: "/admin/accounting/salaries",
                icon: Banknote,
              },
              {
                label: "Personel",
                href: "/admin/accounting/staff",
                icon: Users,
              },
            ]
          : [
              { label: "Özet", href: "/admin/dashboard", icon: LayoutDashboard },
              { label: "Sınıflar", href: "/admin/classes", icon: Layers },
              { label: "Öğrenciler", href: "/admin/students", icon: Users },
              {
                label: "Program",
                href: "/admin/schedule-builder",
                icon: CalendarDays,
              },
            ]
      }
      modeSwitcher={[
        {
          label: "Muhasebe & Finans",
          href: "/admin/accounting",
          icon: Wallet,
          active: isAccounting,
          variant: "gold",
        },
        {
          label: "Kampüs Yönetimi",
          href: "/admin/dashboard",
          icon: Building2,
          active: !isAccounting,
          variant: "navy",
        },
      ]}
      logoutHref="/admin"
    >
      {children}
    </PanelSidebar>
  );
}
