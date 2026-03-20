import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  FileText,
  Download,
  FileSpreadsheet,
  Printer,
  Upload,
  Image,
} from "lucide-react";
import type { ClassArm, Subject, Teacher, TimetableEntry } from "@shared/schema";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

const DEFAULT_PERIODS = [
  { start: "08:00", end: "08:30", type: "assembly", label: "Assembly/Devotion" },
  { start: "08:30", end: "09:10", type: "period", label: "Period 1" },
  { start: "09:10", end: "09:50", type: "period", label: "Period 2" },
  { start: "09:50", end: "10:30", type: "period", label: "Period 3" },
  { start: "10:30", end: "10:45", type: "break", label: "Short Break" },
  { start: "10:45", end: "11:25", type: "period", label: "Period 4" },
  { start: "11:25", end: "12:05", type: "period", label: "Period 5" },
  { start: "12:05", end: "12:45", type: "period", label: "Period 6" },
  { start: "12:45", end: "01:15", type: "break", label: "Lunch Break" },
  { start: "01:15", end: "01:55", type: "period", label: "Period 7" },
  { start: "01:55", end: "02:35", type: "period", label: "Period 8" },
];

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function ExportPage() {
  const { toast } = useToast();
  const [exportClass, setExportClass] = useState<string>("all");
  const [logoUrl, setLogoUrl] = useState<string>("");

  const { data: classArms = [] } = useQuery<ClassArm[]>({ queryKey: ["/api/class-arms"] });
  const { data: subjects = [] } = useQuery<Subject[]>({ queryKey: ["/api/subjects"] });
  const { data: teachers = [] } = useQuery<Teacher[]>({ queryKey: ["/api/teachers"] });
  const { data: entries = [] } = useQuery<TimetableEntry[]>({ queryKey: ["/api/timetable"] });

  const getSubject = (id: number | null) => subjects.find((s) => s.id === id);
  const getTeacher = (id: number | null) => teachers.find((t) => t.id === id);

  const periodIndices = DEFAULT_PERIODS.map((p, i) => ({ ...p, index: i }));

  const generatePrintableHTML = (classId: number | "all") => {
    const armsToExport = classId === "all" ? classArms : classArms.filter((a) => a.id === classId);

    let html = `<!DOCTYPE html>
<html><head>
<meta charset="utf-8">
<title>Timetable - The Incubators Secondary Academy Ufuma</title>
<style>
  @page { size: landscape; margin: 1cm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 10px; color: #1a1a1a; }
  .page { page-break-after: always; padding: 12px; }
  .page:last-child { page-break-after: avoid; }
  .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; border-bottom: 3px solid #1a7a3e; padding-bottom: 8px; }
  .header-left { display: flex; align-items: center; gap: 12px; }
  .school-name { font-size: 16px; font-weight: 700; color: #1a7a3e; }
  .school-sub { font-size: 11px; color: #555; }
  .class-title { font-size: 14px; font-weight: 600; margin-bottom: 6px; color: #1a7a3e; }
  .term-label { font-size: 10px; color: #777; margin-bottom: 8px; }
  .logo-placeholder { width: 50px; height: 50px; border: 1px dashed #aaa; display: flex; align-items: center; justify-content: center; font-size: 8px; color: #aaa; border-radius: 6px; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #1a7a3e; color: white; padding: 5px 6px; font-size: 10px; text-align: center; }
  th:first-child { text-align: left; }
  td { border: 1px solid #ccc; padding: 4px 5px; text-align: center; font-size: 9px; }
  .period-label { text-align: left; font-weight: 600; background: #f0f7f2; white-space: nowrap; }
  .break-row td { background: #f5f5f5; color: #888; font-style: italic; }
  .subject-name { font-weight: 600; }
  .teacher-name { font-size: 8px; color: #666; }
  @media print {
    .no-print { display: none; }
  }
</style>
</head><body>`;

    for (const arm of armsToExport) {
      const armEntries = entries.filter((e) => e.classArmId === arm.id);

      html += `<div class="page">
  <div class="header">
    <div class="header-left">
      <div>
        <div class="school-name">The Incubators Secondary Academy Ufuma</div>
        <div class="school-sub">Ufuma, Anambra State, Nigeria</div>
      </div>
    </div>
    <div class="logo-placeholder">${logoUrl ? `<img src="${logoUrl}" style="width:50px;height:50px;object-fit:contain;" />` : "Logo"}</div>
  </div>
  <div class="class-title">${arm.name} — Weekly Timetable</div>
  <div class="term-label">First Term, 2025/2026 Academic Session</div>
  <table>
    <thead>
      <tr>
        <th style="width:120px">Time / Period</th>
        ${DAYS.map((d) => `<th>${d}</th>`).join("")}
      </tr>
    </thead>
    <tbody>`;

      for (const period of periodIndices) {
        const isSpecial = period.type === "break" || period.type === "assembly";
        html += `<tr${isSpecial ? ' class="break-row"' : ""}>`;
        html += `<td class="period-label">${period.label}<br><span style="font-size:8px;color:#888">${period.start}–${period.end}</span></td>`;

        for (const day of DAYS) {
          if (isSpecial) {
            html += `<td>${period.label}</td>`;
          } else {
            const entry = armEntries.find(
              (e) => e.day === day && e.periodIndex === period.index
            );
            const subject = entry ? getSubject(entry.subjectId) : null;
            const teacher = entry ? getTeacher(entry.teacherId) : null;

            html += `<td>`;
            if (subject) {
              html += `<div class="subject-name" style="color:${subject.color}">${subject.name}</div>`;
              if (teacher) html += `<div class="teacher-name">${teacher.initials}</div>`;
            } else {
              html += `—`;
            }
            html += `</td>`;
          }
        }
        html += `</tr>`;
      }

      html += `</tbody></table></div>`;
    }

    html += `</body></html>`;
    return html;
  };

  const handleExportPDF = () => {
    const classId = exportClass === "all" ? "all" : Number(exportClass);
    const html = generatePrintableHTML(classId as any);
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, "_blank");
    if (win) {
      win.onload = () => {
        setTimeout(() => win.print(), 500);
      };
    }
    toast({ title: "Printable timetable opened. Use Ctrl+P to save as PDF." });
  };

  const handleExportCSV = () => {
    const classId = exportClass === "all" ? "all" : Number(exportClass);
    const armsToExport =
      classId === "all" ? classArms : classArms.filter((a) => a.id === classId);

    let csv = "Class,Day,Period,Time,Subject,Teacher\n";

    for (const arm of armsToExport) {
      const armEntries = entries.filter((e) => e.classArmId === arm.id);
      for (const day of DAYS) {
        for (const period of periodIndices) {
          const isSpecial = period.type === "break" || period.type === "assembly";
          if (isSpecial) {
            csv += `"${arm.name}","${day}","${period.label}","${period.start}-${period.end}","${period.label}",""\n`;
          } else {
            const entry = armEntries.find(
              (e) => e.day === day && e.periodIndex === period.index
            );
            const subject = entry ? getSubject(entry.subjectId) : null;
            const teacher = entry ? getTeacher(entry.teacherId) : null;
            csv += `"${arm.name}","${day}","${period.label}","${period.start}-${period.end}","${
              subject?.name || ""
            }","${teacher?.name || ""}"\n`;
          }
        }
      }
    }

    const blob = new Blob([csv], { type: "text/csv" });
    const className = classId === "all" ? "Master" : classArms.find((a) => a.id === classId)?.name || "Class";
    downloadBlob(blob, `Timetable_${className}.csv`);
    toast({ title: "CSV exported successfully" });
  };

  const noData = entries.length === 0;

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-semibold" data-testid="text-export-title">Export Timetable</h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Export as printable PDF, CSV, or Excel for admin records
        </p>
      </div>

      {/* Logo upload placeholder */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Image className="w-4 h-4 text-primary" />
            School Logo
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground mb-3">
            Enter a URL for the school logo to include in printed timetables. Leave blank for a placeholder.
          </p>
          <div className="flex gap-2 items-center">
            <Input
              placeholder="https://example.com/logo.png"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              data-testid="input-logo-url"
            />
            {logoUrl && (
              <div className="w-12 h-12 border rounded flex items-center justify-center shrink-0 overflow-hidden">
                <img src={logoUrl} alt="Logo preview" className="w-full h-full object-contain" />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Class selector */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Download className="w-4 h-4 text-primary" />
            Export Options
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs">Select Class to Export</Label>
            <Select value={exportClass} onValueChange={setExportClass}>
              <SelectTrigger className="w-60" data-testid="select-export-class">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes (Master Timetable)</SelectItem>
                {classArms.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Button
              variant="default"
              onClick={handleExportPDF}
              disabled={noData}
              className="gap-2"
              data-testid="button-export-pdf"
            >
              <Printer className="w-4 h-4" />
              Print / Save as PDF
            </Button>
            <Button
              variant="outline"
              onClick={handleExportCSV}
              disabled={noData}
              className="gap-2"
              data-testid="button-export-csv"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export as CSV
            </Button>
            <Button
              variant="outline"
              onClick={handleExportCSV}
              disabled={noData}
              className="gap-2"
              data-testid="button-export-excel"
            >
              <FileText className="w-4 h-4" />
              Export as Excel
            </Button>
          </div>

          {noData && (
            <p className="text-xs text-muted-foreground">
              No timetable data to export. Generate a timetable first.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Preview */}
      {!noData && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Print Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="border rounded-lg p-4 bg-white text-black overflow-x-auto">
              <div className="flex items-center justify-between mb-3 border-b-2 border-green-700 pb-2">
                <div>
                  <div className="text-lg font-bold text-green-800">
                    The Incubators Secondary Academy Ufuma
                  </div>
                  <div className="text-xs text-gray-500">
                    Ufuma, Anambra State, Nigeria
                  </div>
                </div>
                <div className="w-12 h-12 border border-dashed border-gray-300 rounded flex items-center justify-center text-[8px] text-gray-400 shrink-0">
                  {logoUrl ? (
                    <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
                  ) : (
                    "Logo"
                  )}
                </div>
              </div>
              <div className="text-sm font-semibold text-green-800 mb-1">
                {exportClass === "all"
                  ? "Master Timetable"
                  : `${classArms.find((a) => a.id === Number(exportClass))?.name || ""} — Weekly Timetable`}
              </div>
              <div className="text-[10px] text-gray-500 mb-2">
                First Term, 2025/2026 Academic Session
              </div>
              <table className="w-full border-collapse text-[10px] min-w-[500px]">
                <thead>
                  <tr>
                    <th className="bg-green-700 text-white px-2 py-1 text-left">Period</th>
                    {DAYS.map((d) => (
                      <th key={d} className="bg-green-700 text-white px-2 py-1 text-center">
                        {d}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const classId =
                      exportClass === "all"
                        ? classArms[0]?.id
                        : Number(exportClass);
                    const armEntries = entries.filter((e) => e.classArmId === classId);

                    return periodIndices.map((period) => {
                      const isSpecial =
                        period.type === "break" || period.type === "assembly";
                      return (
                        <tr key={period.index}>
                          <td
                            className={`border px-2 py-1 font-medium ${
                              isSpecial ? "bg-gray-100 text-gray-500 italic" : ""
                            }`}
                          >
                            {period.label}
                            <br />
                            <span className="text-[8px] text-gray-400">
                              {period.start}–{period.end}
                            </span>
                          </td>
                          {DAYS.map((day) => {
                            if (isSpecial) {
                              return (
                                <td
                                  key={day}
                                  className="border px-2 py-1 text-center bg-gray-50 text-gray-400 italic"
                                >
                                  {period.label}
                                </td>
                              );
                            }
                            const entry = armEntries.find(
                              (e) =>
                                e.day === day && e.periodIndex === period.index
                            );
                            const subject = entry
                              ? getSubject(entry.subjectId)
                              : null;
                            const teacher = entry
                              ? getTeacher(entry.teacherId)
                              : null;
                            return (
                              <td
                                key={day}
                                className="border px-2 py-1 text-center"
                              >
                                {subject ? (
                                  <>
                                    <div
                                      className="font-semibold"
                                      style={{ color: subject.color }}
                                    >
                                      {subject.name}
                                    </div>
                                    {teacher && (
                                      <div className="text-[8px] text-gray-500">
                                        {teacher.initials}
                                      </div>
                                    )}
                                  </>
                                ) : (
                                  "—"
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
