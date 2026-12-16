"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Layers,
  UserCheck,
  UserX,
} from "lucide-react";
import { filterTwoDayAttendance, useCampus } from "@/lib/campus-store";

function getTwoDayOptions() {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  return {
    todayIso: today.toISOString().slice(0, 10),
    yesterdayIso: yesterday.toISOString().slice(0, 10),
  };
}

export default function AdminAttendancePage() {
  const { classes, students, attendanceRecords } = useCampus();
  const [{ todayIso, yesterdayIso }, setDates] = useState(() => ({
    todayIso: "2026-12-16",
    yesterdayIso: "2026-12-15",
  }));
  const [selectedDate, setSelectedDate] = useState("2026-12-16");
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id ?? "");

  useEffect(() => {
    const opts = getTwoDayOptions();
    setDates(opts);
    setSelectedDate(opts.todayIso);
  }, []);

  const twoDayRecords = useMemo(
    () => filterTwoDayAttendance(attendanceRecords, todayIso),
    [attendanceRecords, todayIso]
  );

  const selectedClass =
    classes.find((c) => c.id === selectedClassId) ?? classes[0];

  const classRecordsForDate = useMemo(() => {
    if (!selectedClass) return [];
    return twoDayRecords.filter(
      (r) => r.classId === selectedClass.id && r.date === selectedDate
    );
  }, [twoDayRecords, selectedClass, selectedDate]);

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E9EBEE] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-[#B18A52] uppercase">
            Yönetici Yoklama Takibi
          </p>
          <h1 className="font-editorial mt-1 flex items-center gap-2.5 text-3xl font-medium text-[#203B5C]">
            <UserCheck className="h-6 w-6 text-[#135D43]" />
            <span>Yoklama Durumu</span>
          </h1>
          <p className="mt-1 text-sm text-[#737B86]">
            Sınıfları seçerek son 2 güne ait yoklama durumlarını görüntüleyin;
            yoklaması henüz alınmayan sınıfları anında takip edin.
          </p>
        </div>

        {/* 2-Day Date Switcher */}
        <div className="inline-flex rounded-xl border border-[#DCE4EE] bg-white p-1 text-xs font-bold shadow-2xs">
          <button
            type="button"
            onClick={() => setSelectedDate(todayIso)}
            className={`rounded-lg px-3.5 py-2 transition ${
              selectedDate === todayIso
                ? "bg-[#0D2558] text-white"
                : "text-[#64748B] hover:text-[#203B5C]"
            }`}
          >
            Bugün ({todayIso})
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(yesterdayIso)}
            className={`rounded-lg px-3.5 py-2 transition ${
              selectedDate === yesterdayIso
                ? "bg-[#0D2558] text-white"
                : "text-[#64748B] hover:text-[#203B5C]"
            }`}
          >
            Dün ({yesterdayIso})
          </button>
        </div>
      </div>

      {/* Master-Detail: Class List & Attendance Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: Classes with Alındı / Alınmadı status */}
        <div className="overflow-hidden rounded-2xl border border-[#DCE4EE] bg-white shadow-2xs lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#E9EBEE] bg-[#FCFBF8] px-4 py-3.5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#203B5C]">
              <Layers className="h-4 w-4 text-[#B18A52]" />
              <span>Sınıflar ({classes.length})</span>
            </h2>
            <span className="text-[11px] font-semibold text-[#64748B]">
              {selectedDate}
            </span>
          </div>

          <div className="divide-y divide-[#F1F5F9]">
            {classes.map((cls) => {
              const recs = twoDayRecords.filter(
                (r) => r.classId === cls.id && r.date === selectedDate
              );
              const taken = recs.length > 0;
              const isSelected = selectedClass?.id === cls.id;
              const classStuCount = students.filter(
                (s) => s.classId === cls.id || s.className === cls.name
              ).length;

              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => setSelectedClassId(cls.id)}
                  className={`flex w-full items-center justify-between gap-2 px-4 py-3.5 text-left text-xs transition ${
                    isSelected
                      ? "border-l-4 border-l-[#135D43] bg-[#F4FAF7]"
                      : "hover:bg-[#FAF8F5]"
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-[#203B5C]">
                      {cls.name}
                    </p>
                    <p className="text-[11px] text-[#737B86]">
                      {cls.track} · {classStuCount} Öğrenci
                    </p>
                  </div>

                  {taken ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF6F0] px-2.5 py-1 text-[11px] font-bold text-[#135D43]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Yoklama Alındı ({recs.length})</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Alınmadı</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Selected Class Attendance Details */}
        <div className="space-y-4 lg:col-span-7">
          {selectedClass && classRecordsForDate.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DCE4EE] bg-white px-6 py-14 text-center shadow-2xs">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h3 className="font-editorial mt-3 text-2xl font-semibold text-[#203B5C]">
                {selectedClass.name} — Yoklama Alınmadı
              </h3>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#64748B]">
                <strong>{selectedDate}</strong> tarihi için bu sınıfta henüz
                hiçbir öğretmen tarafından yoklama kaydı oluşturulmamıştır.
              </p>
            </div>
          ) : (
            classRecordsForDate.map((rec) => {
              const presentStudents = rec.presentStudentIds
                .map((id) => students.find((s) => s.id === id))
                .filter(Boolean);
              const absentStudents = rec.absentStudentIds
                .map((id) => students.find((s) => s.id === id))
                .filter(Boolean);

              return (
                <div
                  key={rec.id}
                  className="overflow-hidden rounded-2xl border border-[#DCE4EE] bg-white shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E9EBEE] bg-[#FCFBF8] px-5 py-4">
                    <div>
                      <h3 className="font-editorial text-xl font-semibold text-[#203B5C]">
                        {rec.className} — {rec.lessonLabel}
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        Öğretmen: <strong>{rec.teacherName}</strong> · Tarih:{" "}
                        <span className="font-mono">{rec.date}</span>
                      </p>
                    </div>
                    <span className="rounded-full bg-[#EAF6F0] px-3 py-1 text-xs font-bold text-[#135D43]">
                      {presentStudents.length} /{" "}
                      {presentStudents.length + absentStudents.length} Mevcut
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#D5E6DD] bg-[#F4FAF7] p-4">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-[#135D43]">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Sınıfta Var ({presentStudents.length})</span>
                      </p>
                      {presentStudents.length === 0 ? (
                        <p className="mt-2 text-xs text-[#64748B]">
                          Mevcut öğrenci yok.
                        </p>
                      ) : (
                        <ul className="mt-2.5 space-y-1.5 text-xs text-[#203B5C]">
                          {presentStudents.map((stu) => (
                            <li
                              key={stu!.id}
                              className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 font-medium"
                            >
                              <span>{stu!.name}</span>
                              <span className="font-mono text-[10px] text-[#64748B]">
                                {stu!.studentNo}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="rounded-xl border border-rose-200 bg-[#FFF5F5] p-4">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
                        <UserX className="h-4 w-4" />
                        <span>Yok Yazılanlar ({absentStudents.length})</span>
                      </p>
                      {absentStudents.length === 0 ? (
                        <p className="mt-2 text-xs text-[#64748B]">
                          Tüm öğrenciler sınıfta mevcut.
                        </p>
                      ) : (
                        <ul className="mt-2.5 space-y-1.5 text-xs text-[#203B5C]">
                          {absentStudents.map((stu) => (
                            <li
                              key={stu!.id}
                              className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 font-semibold text-rose-700"
                            >
                              <span>{stu!.name}</span>
                              <span className="font-mono text-[10px] text-[#64748B]">
                                {stu!.studentNo}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
