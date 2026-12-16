"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  UserCheck,
  X,
} from "lucide-react";
import { filterTwoDayAttendance, useCampus } from "@/lib/campus-store";

function getTwoDayBounds() {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  return {
    todayIso: today.toISOString().slice(0, 10),
    yesterdayIso: yesterday.toISOString().slice(0, 10),
  };
}

export default function TeacherAttendancePage() {
  const {
    classes,
    students,
    activeTeacher,
    attendanceRecords,
    saveAttendanceRecord,
  } = useCampus();

  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id ?? "");
  const [attendanceDate, setAttendanceDate] = useState("2026-12-16");
  const [lessonLabel, setLessonLabel] = useState("Genel Ders Yoklaması");
  const [presentIds, setPresentIds] = useState<string[]>([]);
  const [savedMessage, setSavedMessage] = useState("");
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [modalSummary, setModalSummary] = useState("");
  const [{ todayIso, yesterdayIso }, setDateBounds] = useState(() => ({
    todayIso: "2026-12-16",
    yesterdayIso: "2026-12-15",
  }));

  useEffect(() => {
    const bounds = getTwoDayBounds();
    setDateBounds(bounds);
    setAttendanceDate(bounds.todayIso);
  }, []);

  const twoDayRecords = useMemo(
    () => filterTwoDayAttendance(attendanceRecords, todayIso),
    [attendanceRecords, todayIso]
  );

  const selectedClass =
    classes.find((c) => c.id === selectedClassId) ?? classes[0];

  const classStudents = useMemo(() => {
    if (!selectedClass) return [];
    return students.filter(
      (s) =>
        s.classId === selectedClass.id || s.className === selectedClass.name
    );
  }, [students, selectedClass]);

  // Reset ticks whenever selected class changes (load existing record for today if any, else default all checked or unchecked — let's default unchecked so teacher ticks present students, or load existing!)
  useEffect(() => {
    if (!selectedClass) return;
    const existing = attendanceRecords.find(
      (r) =>
        r.classId === selectedClass.id &&
        r.date === attendanceDate &&
        r.lessonLabel === lessonLabel
    );
    if (existing) {
      setPresentIds(existing.presentStudentIds);
    } else {
      setPresentIds([]);
    }
    setSavedMessage("");
  }, [selectedClass?.id, attendanceDate, lessonLabel, attendanceRecords, selectedClass]);

  const toggleStudent = (studentId: string) => {
    setSavedMessage("");
    setPresentIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const selectAll = () => {
    setSavedMessage("");
    setPresentIds(classStudents.map((s) => s.id));
  };

  const clearAll = () => {
    setSavedMessage("");
    setPresentIds([]);
  };

  const handleSave = () => {
    if (!selectedClass || classStudents.length === 0) return;
    const presentSet = new Set(presentIds);
    const presentStudentIds = classStudents
      .filter((s) => presentSet.has(s.id))
      .map((s) => s.id);
    const absentStudentIds = classStudents
      .filter((s) => !presentSet.has(s.id))
      .map((s) => s.id);

    saveAttendanceRecord({
      date: attendanceDate,
      classId: selectedClass.id,
      className: selectedClass.name,
      lessonLabel: lessonLabel.trim() || "Genel Ders Yoklaması",
      teacherId: activeTeacher?.id ?? "tch-1",
      teacherName: activeTeacher?.name ?? "Öğretmen",
      presentStudentIds,
      absentStudentIds,
    });

    const summary = `${selectedClass.name} • ${lessonLabel.trim() || "Genel Ders Yoklaması"} (${attendanceDate}) — ${presentStudentIds.length}/${classStudents.length} öğrenci mevcut.`;
    setSavedMessage(
      `${selectedClass.name} sınıfı yoklaması kaydedildi (${presentStudentIds.length}/${classStudents.length} öğrenci mevcut).`
    );
    setModalSummary(summary);
    setShowSuccessModal(true);
  };

  const absentCount = Math.max(0, classStudents.length - presentIds.length);

  return (
    <div className="space-y-7">
      <div className="border-b border-[#E9EBEE] pb-5">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-[#B18A52] uppercase">
          Sınıf Yoklama Sistemi
        </p>
        <h1 className="font-editorial mt-1 flex items-center gap-2.5 text-3xl font-medium text-[#203B5C]">
          <UserCheck className="h-6 w-6 text-[#135D43]" />
          <span>Yoklama Al</span>
        </h1>
        <p className="mt-1 text-sm text-[#737B86]">
          Önce yoklama alacağınız sınıfı seçin, ardından sınıfta bulunan
          öğrencilere onay tiki atıp kaydedin.
        </p>
      </div>

      {/* Step 1: Class Selection & Date/Lesson */}
      <div className="rounded-2xl border border-[#DCE4EE] bg-white p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E9EBEE] pb-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#203B5C]">
            <Layers className="h-4 w-4 text-[#B18A52]" />
            <span>1. Sınıf Seçimi</span>
          </h2>
          <span className="text-xs text-[#737B86]">
            Toplam {classes.length} sınıf
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((cls) => {
            const count = students.filter(
              (s) => s.classId === cls.id || s.className === cls.name
            ).length;
            const isSelected = selectedClass?.id === cls.id;
            return (
              <button
                key={cls.id}
                type="button"
                onClick={() => setSelectedClassId(cls.id)}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                  isSelected
                    ? "border-[#135D43] bg-[#F4FAF7] ring-1 ring-[#135D43]"
                    : "border-[#DCE4EE] bg-[#FAF8F5] hover:border-[#B18A52]"
                }`}
              >
                <div>
                  <p className="text-sm font-bold text-[#203B5C]">{cls.name}</p>
                  <p className="text-[11px] text-[#737B86]">
                    {cls.track} · {cls.room}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isSelected
                      ? "bg-[#135D43] text-white"
                      : "bg-white text-[#203B5C] ring-1 ring-[#DCE4EE]"
                  }`}
                >
                  {count} Öğrenci
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E9EBEE] pt-4 text-xs sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-semibold text-[#203B5C]">
              Yoklama Tarihi (Son 2 Gün)
            </label>
            <input
              type="date"
              min={yesterdayIso}
              max={todayIso}
              value={attendanceDate}
              onChange={(e) => setAttendanceDate(e.target.value)}
              className="w-full rounded-lg border border-[#DCE4EE] bg-[#F8FAFC] px-3 py-2 font-mono text-[#203B5C]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#203B5C]">
              Ders / Oturum Adı
            </label>
            <input
              type="text"
              value={lessonLabel}
              onChange={(e) => setLessonLabel(e.target.value)}
              placeholder="Örn: Matematik 1. Ders"
              className="w-full rounded-lg border border-[#DCE4EE] bg-[#F8FAFC] px-3 py-2 text-[#203B5C]"
            />
          </div>
        </div>
      </div>

      {/* Step 2: Student Checklist */}
      {selectedClass && (
        <div className="overflow-hidden rounded-2xl border border-[#DCE4EE] bg-white shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9EBEE] bg-[#FCFBF8] px-5 py-4">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-[#203B5C]">
                2. {selectedClass.name} — Sınıfta Bulunan Öğrenciler
              </h2>
              <p className="mt-0.5 text-xs text-[#737B86]">
                Sınıfta olan öğrencilerin üzerine tıklayarak onay tiki atın.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-lg bg-[#EAF6F0] px-2.5 py-1 font-bold text-[#135D43]">
                Mevcut: {presentIds.length}
              </span>
              <span className="rounded-lg bg-rose-50 px-2.5 py-1 font-bold text-rose-700">
                Yok: {absentCount}
              </span>
              <button
                type="button"
                onClick={selectAll}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EE] bg-white px-2.5 py-1 font-semibold text-[#203B5C] hover:border-[#135D43] hover:text-[#135D43]"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Tümünü Seç</span>
              </button>
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EE] bg-white px-2.5 py-1 font-semibold text-[#737B86] hover:border-rose-300 hover:text-rose-700"
              >
                <X className="h-3.5 w-3.5" />
                <span>Temizle</span>
              </button>
            </div>
          </div>

          {classStudents.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-[#737B86]">
              Bu sınıfa kayıtlı öğrenci bulunmuyor.
            </p>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {classStudents.map((stu, idx) => {
                const isPresent = presentIds.includes(stu.id);
                return (
                  <button
                    key={stu.id}
                    type="button"
                    onClick={() => toggleStudent(stu.id)}
                    className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition ${
                      isPresent
                        ? "bg-[#F4FAF7] hover:bg-[#EAF6F0]"
                        : "hover:bg-[#FAF8F5]"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EEF2F6] text-xs font-bold text-[#203B5C]">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#203B5C]">
                          {stu.name}
                        </p>
                        <p className="text-[11px] text-[#737B86]">
                          No: {stu.studentNo} · {stu.track} · Genel Devam: %
                          {stu.attendance}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isPresent
                            ? "bg-[#EAF6F0] text-[#135D43]"
                            : "bg-[#EEF2F6] text-[#737B86]"
                        }`}
                      >
                        {isPresent ? "Sınıfta Var" : "İşaretlenmedi"}
                      </span>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                          isPresent
                            ? "border-[#135D43] bg-[#135D43] text-white shadow-xs"
                            : "border-[#CBD5E1] bg-white text-transparent"
                        }`}
                      >
                        <Check className="h-4 w-4 stroke-[3]" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {classStudents.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E9EBEE] bg-[#FCFBF8] px-5 py-4 sm:flex-row">
              <div className="text-xs">
                {savedMessage ? (
                  <p className="flex items-center gap-1.5 font-semibold text-[#135D43]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{savedMessage}</span>
                  </p>
                ) : (
                  <p className="text-[#737B86]">
                    {presentIds.length} / {classStudents.length} öğrenci
                    onaylandı.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0D2558] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#163B82]"
              >
                <ClipboardCheck className="h-4 w-4 text-[#E8C483]" />
                <span>Yoklamayı Kaydet</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Recent Attendance History (2-day window) */}
      {twoDayRecords.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[#DCE4EE] bg-white shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E9EBEE] bg-[#FCFBF8] px-5 py-3.5">
            <h3 className="text-sm font-bold text-[#203B5C]">
              Son 2 Günün Yoklamaları ({twoDayRecords.length})
            </h3>
            <span className="text-[11px] text-[#737B86]">
              Yalnızca son 2 günlük veri tutulur
            </span>
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {twoDayRecords.slice(0, 10).map((rec) => {
              const total =
                rec.presentStudentIds.length + rec.absentStudentIds.length;
              const absentNames = rec.absentStudentIds
                .map((id) => students.find((s) => s.id === id)?.name)
                .filter(Boolean);
              return (
                <div
                  key={rec.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#203B5C]">
                      {rec.className} · {rec.lessonLabel}
                    </p>
                    <p className="text-[11px] text-[#737B86]">
                      {rec.date} · {rec.teacherName}
                      {absentNames.length > 0 && (
                        <span className="ml-2 text-rose-700">
                          • Gelmeyenler: {absentNames.join(", ")}
                        </span>
                      )}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#EAF6F0] px-3 py-1 font-bold text-[#135D43]">
                    {rec.presentStudentIds.length} / {total} Mevcut
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Yoklama Alınmıştır Popup Modal */}
      {showSuccessModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="attendance-saved-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#DCE4EE] bg-white p-6 text-center shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF6F0] text-[#135D43]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h3
              id="attendance-saved-title"
              className="font-editorial mt-3 text-2xl font-semibold text-[#203B5C]"
            >
              Yoklama Alınmıştır
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
              {modalSummary}
            </p>
            <button
              type="button"
              onClick={() => setShowSuccessModal(false)}
              className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-[#135D43] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#0E4A35]"
            >
              Tamam
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
