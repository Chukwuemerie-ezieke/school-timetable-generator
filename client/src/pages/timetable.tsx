import { useState, useCallback, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Wand2,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCcw,
  Calendar,
} from "lucide-react";
import type { ClassArm, Subject, Teacher, TeacherAssignment, TimetableEntry } from "@shared/schema";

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

interface Clash {
  teacherId: number;
  teacherName: string;
  day: string;
  periodIndex: number;
  classes: string[];
  suggestion: string;
}

interface TimetableCell {
  subjectId: number | null;
  teacherId: number | null;
  entryId?: number;
}

type TimetableGrid = Record<string, Record<number, TimetableCell>>;

function generateTimetable(
  classArms: ClassArm[],
  subjects: Subject[],
  teachers: Teacher[],
  assignments: TeacherAssignment[]
): { grids: Record<number, TimetableGrid>; clashes: Clash[] } {
  const grids: Record<number, TimetableGrid> = {};
  const teacherSchedule: Record<string, { classArmId: number; subjectId: number }> = {};
  const clashes: Clash[] = [];

  const periodIndices = DEFAULT_PERIODS
    .map((p, i) => ({ ...p, index: i }))
    .filter((p) => p.type === "period");

  for (const arm of classArms) {
    const grid: TimetableGrid = {};
    const classAssignments = assignments.filter((a) => a.classArmId === arm.id);

    for (const day of DAYS) {
      grid[day] = {};
    }

    if (classAssignments.length === 0) {
      grids[arm.id] = grid;
      continue;
    }

    // Distribute subjects evenly across the week
    const totalSlots = periodIndices.length * DAYS.length;
    const subjectSlotCounts: Record<number, number> = {};
    const subjectTeacherMap: Record<number, number> = {};

    for (const a of classAssignments) {
      subjectTeacherMap[a.subjectId] = a.teacherId;
      subjectSlotCounts[a.subjectId] = 0;
    }

    const slotsPerSubject = Math.max(1, Math.floor(totalSlots / classAssignments.length));

    // Create a pool of subject slots
    const subjectPool: { subjectId: number; teacherId: number }[] = [];
    for (const a of classAssignments) {
      for (let i = 0; i < slotsPerSubject; i++) {
        subjectPool.push({ subjectId: a.subjectId, teacherId: a.teacherId });
      }
    }

    // Fill remaining slots
    let idx = 0;
    while (subjectPool.length < totalSlots) {
      const a = classAssignments[idx % classAssignments.length];
      subjectPool.push({ subjectId: a.subjectId, teacherId: a.teacherId });
      idx++;
    }

    // Shuffle pool
    for (let i = subjectPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [subjectPool[i], subjectPool[j]] = [subjectPool[j], subjectPool[i]];
    }

    // Assign subjects respecting max 2 per day rule
    let poolIdx = 0;
    const daySubjectCounts: Record<string, Record<number, number>> = {};
    DAYS.forEach((d) => (daySubjectCounts[d] = {}));

    for (const day of DAYS) {
      for (const period of periodIndices) {
        let assigned = false;
        let attempts = 0;

        while (!assigned && attempts < subjectPool.length) {
          const candidate = subjectPool[poolIdx % subjectPool.length];
          const dayCount = daySubjectCounts[day][candidate.subjectId] || 0;

          if (dayCount < 2) {
            const key = `${day}-${period.index}`;
            const teacherKey = `${candidate.teacherId}-${day}-${period.index}`;

            if (teacherSchedule[teacherKey] && teacherSchedule[teacherKey].classArmId !== arm.id) {
              // Teacher clash detected
              poolIdx++;
              attempts++;
              continue;
            }

            grid[day][period.index] = {
              subjectId: candidate.subjectId,
              teacherId: candidate.teacherId,
            };
            teacherSchedule[teacherKey] = { classArmId: arm.id, subjectId: candidate.subjectId };
            daySubjectCounts[day][candidate.subjectId] = dayCount + 1;
            subjectPool.splice(poolIdx % subjectPool.length, 1);
            assigned = true;
          } else {
            poolIdx++;
            attempts++;
          }
        }

        if (!assigned && subjectPool.length > 0) {
          // Force assign the next available
          const fallback = subjectPool.shift()!;
          grid[day][period.index] = {
            subjectId: fallback.subjectId,
            teacherId: fallback.teacherId,
          };
          const teacherKey = `${fallback.teacherId}-${day}-${period.index}`;
          teacherSchedule[teacherKey] = { classArmId: arm.id, subjectId: fallback.subjectId };
          daySubjectCounts[day][fallback.subjectId] =
            (daySubjectCounts[day][fallback.subjectId] || 0) + 1;
        }
      }
    }

    grids[arm.id] = grid;
  }

  // Detect clashes across all classes
  const teacherSlotMap: Record<string, { classArmId: number; subjectId: number }[]> = {};
  for (const arm of classArms) {
    const grid = grids[arm.id];
    for (const day of DAYS) {
      for (const period of periodIndices) {
        const cell = grid[day]?.[period.index];
        if (cell?.teacherId) {
          const key = `${cell.teacherId}-${day}-${period.index}`;
          if (!teacherSlotMap[key]) teacherSlotMap[key] = [];
          teacherSlotMap[key].push({ classArmId: arm.id, subjectId: cell.subjectId! });
        }
      }
    }
  }

  for (const [key, entries] of Object.entries(teacherSlotMap)) {
    if (entries.length > 1) {
      const [tid, day, pidx] = key.split("-");
      const teacher = teachers.find((t) => t.id === Number(tid));
      const classNames = entries.map(
        (e) => classArms.find((c) => c.id === e.classArmId)?.name || "?"
      );
      clashes.push({
        teacherId: Number(tid),
        teacherName: teacher?.name || "Unknown",
        day,
        periodIndex: Number(pidx),
        classes: classNames,
        suggestion: `Move one of ${classNames.join("/")} ${
          subjects.find((s) => s.id === entries[0].subjectId)?.name || "subject"
        } to a different period`,
      });
    }
  }

  return { grids, clashes };
}

export default function TimetablePage() {
  const { toast } = useToast();
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [grids, setGrids] = useState<Record<number, TimetableGrid>>({});
  const [clashes, setClashes] = useState<Clash[]>([]);
  const [generated, setGenerated] = useState(false);
  const [dragSource, setDragSource] = useState<{ day: string; period: number } | null>(null);

  const { data: classArms = [] } = useQuery<ClassArm[]>({ queryKey: ["/api/class-arms"] });
  const { data: subjects = [] } = useQuery<Subject[]>({ queryKey: ["/api/subjects"] });
  const { data: teachers = [] } = useQuery<Teacher[]>({ queryKey: ["/api/teachers"] });
  const { data: assignments = [] } = useQuery<TeacherAssignment[]>({ queryKey: ["/api/assignments"] });

  const saveMutation = useMutation({
    mutationFn: async (entries: any[]) => {
      await apiRequest("POST", "/api/timetable/generate", { entries });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetable"] });
      toast({ title: "Timetable saved successfully" });
    },
  });

  const handleGenerate = useCallback(() => {
    if (classArms.length === 0 || assignments.length === 0) {
      toast({
        title: "Setup incomplete",
        description: "Add class arms, subjects, teachers, and assignments first.",
        variant: "destructive",
      });
      return;
    }

    const result = generateTimetable(classArms, subjects, teachers, assignments);
    setGrids(result.grids);
    setClashes(result.clashes);
    setGenerated(true);

    if (!selectedClass && classArms.length > 0) {
      setSelectedClass(String(classArms[0].id));
    }

    // Convert grids to entries and save
    const entries: any[] = [];
    for (const [armId, grid] of Object.entries(result.grids)) {
      for (const day of DAYS) {
        for (const [pidx, cell] of Object.entries(grid[day] || {})) {
          entries.push({
            classArmId: Number(armId),
            day,
            periodIndex: Number(pidx),
            subjectId: cell.subjectId,
            teacherId: cell.teacherId,
          });
        }
      }
    }
    saveMutation.mutate(entries);

    toast({
      title: "Timetable generated",
      description: result.clashes.length > 0
        ? `${result.clashes.length} clash(es) detected`
        : "No clashes detected",
    });
  }, [classArms, subjects, teachers, assignments, selectedClass, toast, saveMutation]);

  const handleDragStart = (day: string, period: number) => {
    setDragSource({ day, period });
  };

  const handleDrop = (targetDay: string, targetPeriod: number) => {
    if (!dragSource || !selectedClass) return;
    const classId = Number(selectedClass);
    const grid = grids[classId];
    if (!grid) return;

    // Swap cells
    const sourceCell = grid[dragSource.day]?.[dragSource.period] || {
      subjectId: null,
      teacherId: null,
    };
    const targetCell = grid[targetDay]?.[targetPeriod] || {
      subjectId: null,
      teacherId: null,
    };

    const newGrid = { ...grid };
    newGrid[dragSource.day] = { ...newGrid[dragSource.day] };
    newGrid[targetDay] = { ...newGrid[targetDay] };
    newGrid[dragSource.day][dragSource.period] = { ...targetCell };
    newGrid[targetDay][targetPeriod] = { ...sourceCell };

    setGrids({ ...grids, [classId]: newGrid });
    setDragSource(null);

    toast({ title: "Period swapped" });
  };

  const getSubject = (id: number | null) => subjects.find((s) => s.id === id);
  const getTeacher = (id: number | null) => teachers.find((t) => t.id === id);
  const currentClassId = Number(selectedClass);
  const currentGrid = grids[currentClassId];

  const periodIndices = DEFAULT_PERIODS.map((p, i) => ({ ...p, index: i }));
  const classClashes = clashes.filter((c) =>
    c.classes.some(
      (cn) => cn === classArms.find((a) => a.id === currentClassId)?.name
    )
  );

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold" data-testid="text-timetable-title">
            Class Timetable
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Generate and edit weekly schedules per class
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedClass} onValueChange={setSelectedClass}>
            <SelectTrigger className="w-40" data-testid="select-class-view">
              <SelectValue placeholder="Select class" />
            </SelectTrigger>
            <SelectContent>
              {classArms.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            onClick={handleGenerate}
            disabled={saveMutation.isPending}
            data-testid="button-generate"
          >
            {saveMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <Wand2 className="w-4 h-4 mr-2" />
            )}
            {generated ? "Regenerate" : "Auto-Generate"}
          </Button>
        </div>
      </div>

      {/* Clash warnings */}
      {classClashes.length > 0 && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="py-3 space-y-2">
            <div className="flex items-center gap-2 text-destructive text-sm font-medium">
              <AlertTriangle className="w-4 h-4" />
              {classClashes.length} Clash{classClashes.length > 1 ? "es" : ""} Detected
            </div>
            {classClashes.map((clash, i) => (
              <div
                key={i}
                className="text-xs bg-destructive/10 rounded-md p-2 border border-destructive/20"
                data-testid={`clash-warning-${i}`}
              >
                <div className="font-medium text-destructive">
                  {clash.teacherName} is double-booked on {clash.day}, Period{" "}
                  {DEFAULT_PERIODS[clash.periodIndex]?.label || clash.periodIndex}
                </div>
                <div className="text-muted-foreground mt-0.5">
                  Classes: {clash.classes.join(", ")} — Suggestion: {clash.suggestion}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {generated && clashes.length === 0 && (
        <div className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/30 px-3 py-2 rounded-lg">
          <CheckCircle2 className="w-4 h-4" />
          No teacher clashes detected. All assignments are valid.
        </div>
      )}

      {/* Timetable grid */}
      {currentGrid && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              {classArms.find((c) => c.id === currentClassId)?.name} — Weekly Schedule
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Drag and drop cells to swap periods. Clashes appear in red.
            </p>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse" data-testid="timetable-grid">
              <thead>
                <tr>
                  <th className="text-left text-xs font-semibold px-2 py-2 bg-primary/10 border border-border w-28">
                    Time / Period
                  </th>
                  {DAYS.map((day) => (
                    <th
                      key={day}
                      className="text-center text-xs font-semibold px-2 py-2 bg-primary/10 border border-border"
                    >
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periodIndices.map((period) => {
                  const isBreak = period.type === "break";
                  const isAssembly = period.type === "assembly";
                  const isSpecial = isBreak || isAssembly;

                  return (
                    <tr key={period.index}>
                      <td
                        className={`text-xs px-2 py-1.5 border border-border font-medium whitespace-nowrap ${
                          isSpecial
                            ? "bg-muted/70 text-muted-foreground"
                            : "bg-card"
                        }`}
                      >
                        <div>{period.label}</div>
                        <div className="text-[10px] text-muted-foreground font-mono">
                          {period.start}–{period.end}
                        </div>
                      </td>
                      {DAYS.map((day) => {
                        if (isSpecial) {
                          return (
                            <td
                              key={day}
                              className="text-center text-xs px-2 py-1.5 border border-border bg-muted/40 text-muted-foreground italic"
                            >
                              {period.label}
                            </td>
                          );
                        }

                        const cell = currentGrid[day]?.[period.index];
                        const subject = cell ? getSubject(cell.subjectId) : null;
                        const teacher = cell ? getTeacher(cell.teacherId) : null;
                        const hasClash = classClashes.some(
                          (c) => c.day === day && c.periodIndex === period.index
                        );

                        return (
                          <td
                            key={day}
                            className={`text-xs px-1.5 py-1 border border-border cursor-grab active:cursor-grabbing transition-colors
                              ${hasClash ? "bg-red-100 dark:bg-red-950/40 ring-2 ring-red-400 ring-inset" : "bg-card hover:bg-accent/50"}
                            `}
                            draggable
                            onDragStart={() => handleDragStart(day, period.index)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => handleDrop(day, period.index)}
                            data-testid={`cell-${day}-${period.index}`}
                          >
                            {subject ? (
                              <div className="min-h-[36px] flex flex-col justify-center">
                                <div
                                  className="font-medium leading-tight"
                                  style={{ color: subject.color }}
                                >
                                  {subject.name}
                                </div>
                                {teacher && (
                                  <div className="text-[10px] text-muted-foreground mt-0.5">
                                    {teacher.initials}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="min-h-[36px] flex items-center justify-center text-muted-foreground/40">
                                —
                              </div>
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
      )}

      {!generated && (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <Wand2 className="w-8 h-8 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              Select a class and click "Auto-Generate" to create the timetable.
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Make sure you have added class arms, subjects, teachers, and assignments in Setup.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
