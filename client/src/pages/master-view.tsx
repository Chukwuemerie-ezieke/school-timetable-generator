import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LayoutGrid } from "lucide-react";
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

export default function MasterViewPage() {
  const { data: classArms = [] } = useQuery<ClassArm[]>({ queryKey: ["/api/class-arms"] });
  const { data: subjects = [] } = useQuery<Subject[]>({ queryKey: ["/api/subjects"] });
  const { data: teachers = [] } = useQuery<Teacher[]>({ queryKey: ["/api/teachers"] });
  const { data: entries = [] } = useQuery<TimetableEntry[]>({ queryKey: ["/api/timetable"] });

  const getSubject = (id: number | null) => subjects.find((s) => s.id === id);
  const getTeacher = (id: number | null) => teachers.find((t) => t.id === id);

  const periodIndices = DEFAULT_PERIODS.map((p, i) => ({ ...p, index: i }));

  // Group entries by class
  const entriesByClass: Record<number, TimetableEntry[]> = {};
  for (const entry of entries) {
    if (!entriesByClass[entry.classArmId]) entriesByClass[entry.classArmId] = [];
    entriesByClass[entry.classArmId].push(entry);
  }

  // Detect teacher clashes across all classes
  const teacherSlots: Record<string, { classNames: string[]; teacherName: string }> = {};
  for (const entry of entries) {
    if (!entry.teacherId) continue;
    const key = `${entry.teacherId}-${entry.day}-${entry.periodIndex}`;
    if (!teacherSlots[key]) {
      teacherSlots[key] = {
        classNames: [],
        teacherName: getTeacher(entry.teacherId)?.name || "?",
      };
    }
    const className = classArms.find((c) => c.id === entry.classArmId)?.name || "?";
    teacherSlots[key].classNames.push(className);
  }

  const clashKeys = new Set<string>();
  for (const [key, val] of Object.entries(teacherSlots)) {
    if (val.classNames.length > 1) clashKeys.add(key);
  }

  if (entries.length === 0) {
    return (
      <div className="p-4 lg:p-6 max-w-7xl mx-auto">
        <h2 className="text-xl font-semibold mb-2">Master Timetable</h2>
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <LayoutGrid className="w-8 h-8 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              No timetable data yet. Generate timetables from the Timetable page first.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 max-w-full mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-semibold" data-testid="text-master-title">Master Timetable</h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Overview of all classes and teachers — {classArms.length} class{classArms.length !== 1 ? "es" : ""}, {teachers.length} teacher{teachers.length !== 1 ? "s" : ""}
        </p>
        {clashKeys.size > 0 && (
          <Badge variant="destructive" className="mt-1">
            {clashKeys.size} teacher clash{clashKeys.size !== 1 ? "es" : ""} across classes
          </Badge>
        )}
      </div>

      {/* Master grid by day */}
      {DAYS.map((day) => (
        <Card key={day}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{day}</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-xs" data-testid={`master-grid-${day}`}>
              <thead>
                <tr>
                  <th className="text-left px-2 py-1.5 bg-primary/10 border border-border w-24 font-semibold">
                    Period
                  </th>
                  {classArms.map((arm) => (
                    <th
                      key={arm.id}
                      className="text-center px-2 py-1.5 bg-primary/10 border border-border font-semibold"
                    >
                      {arm.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periodIndices.map((period) => {
                  const isSpecial = period.type === "break" || period.type === "assembly";
                  return (
                    <tr key={period.index}>
                      <td
                        className={`px-2 py-1 border border-border font-medium whitespace-nowrap ${
                          isSpecial ? "bg-muted/70 text-muted-foreground" : "bg-card"
                        }`}
                      >
                        <div>{period.label}</div>
                        <div className="text-[10px] text-muted-foreground font-mono">
                          {period.start}–{period.end}
                        </div>
                      </td>
                      {classArms.map((arm) => {
                        if (isSpecial) {
                          return (
                            <td
                              key={arm.id}
                              className="text-center px-1 py-1 border border-border bg-muted/40 text-muted-foreground italic"
                            >
                              {period.label}
                            </td>
                          );
                        }

                        const entry = entries.find(
                          (e) =>
                            e.classArmId === arm.id &&
                            e.day === day &&
                            e.periodIndex === period.index
                        );
                        const subject = entry ? getSubject(entry.subjectId) : null;
                        const teacher = entry ? getTeacher(entry.teacherId) : null;

                        let hasClash = false;
                        if (entry?.teacherId) {
                          const key = `${entry.teacherId}-${day}-${period.index}`;
                          hasClash = clashKeys.has(key);
                        }

                        return (
                          <td
                            key={arm.id}
                            className={`px-1 py-1 border border-border text-center ${
                              hasClash
                                ? "bg-red-100 dark:bg-red-950/40 ring-1 ring-red-400 ring-inset"
                                : "bg-card"
                            }`}
                          >
                            {subject ? (
                              <div>
                                <div className="font-medium" style={{ color: subject.color }}>
                                  {subject.name}
                                </div>
                                {teacher && (
                                  <div className="text-[10px] text-muted-foreground">
                                    {teacher.initials}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-muted-foreground/30">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
