import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  Plus,
  Trash2,
  GraduationCap,
  BookOpen,
  Users,
  ClipboardList,
  Loader2,
} from "lucide-react";
import type { ClassArm, Subject, Teacher, TeacherAssignment } from "@shared/schema";

const SUBJECT_COLORS = [
  "#2563eb", "#dc2626", "#059669", "#d97706", "#7c3aed",
  "#db2777", "#0891b2", "#65a30d", "#ea580c", "#4f46e5",
  "#0d9488", "#b91c1c", "#1d4ed8", "#a21caf", "#c2410c",
  "#15803d", "#7e22ce", "#0369a1", "#ca8a04", "#be185d",
];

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

export default function SetupPage() {
  const { toast } = useToast();
  const [newClassName, setNewClassName] = useState("");
  const [newClassLevel, setNewClassLevel] = useState("JSS");
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newTeacherName, setNewTeacherName] = useState("");
  const [newTeacherInitials, setNewTeacherInitials] = useState("");
  const [assignTeacher, setAssignTeacher] = useState("");
  const [assignSubject, setAssignSubject] = useState("");
  const [assignClass, setAssignClass] = useState("");

  const { data: classArms = [] } = useQuery<ClassArm[]>({ queryKey: ["/api/class-arms"] });
  const { data: subjects = [] } = useQuery<Subject[]>({ queryKey: ["/api/subjects"] });
  const { data: teachers = [] } = useQuery<Teacher[]>({ queryKey: ["/api/teachers"] });
  const { data: assignments = [] } = useQuery<TeacherAssignment[]>({ queryKey: ["/api/assignments"] });

  const addClassMutation = useMutation({
    mutationFn: async () => {
      const name = `${newClassLevel}${newClassName}`;
      await apiRequest("POST", "/api/class-arms", { name, level: newClassLevel });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/class-arms"] });
      setNewClassName("");
      toast({ title: "Class arm added" });
    },
  });

  const deleteClassMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/class-arms/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/class-arms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/assignments"] });
      toast({ title: "Class arm removed" });
    },
  });

  const addSubjectMutation = useMutation({
    mutationFn: async () => {
      const color = SUBJECT_COLORS[subjects.length % SUBJECT_COLORS.length];
      await apiRequest("POST", "/api/subjects", { name: newSubjectName, color });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subjects"] });
      setNewSubjectName("");
      toast({ title: "Subject added" });
    },
  });

  const deleteSubjectMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/subjects/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subjects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/assignments"] });
      toast({ title: "Subject removed" });
    },
  });

  const addTeacherMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/teachers", {
        name: newTeacherName,
        initials: newTeacherInitials || newTeacherName.split(" ").map((w) => w[0]).join("").toUpperCase(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teachers"] });
      setNewTeacherName("");
      setNewTeacherInitials("");
      toast({ title: "Teacher added" });
    },
  });

  const deleteTeacherMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/teachers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teachers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/assignments"] });
      toast({ title: "Teacher removed" });
    },
  });

  const addAssignmentMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/assignments", {
        teacherId: Number(assignTeacher),
        subjectId: Number(assignSubject),
        classArmId: Number(assignClass),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/assignments"] });
      toast({ title: "Assignment created" });
    },
  });

  const deleteAssignmentMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/assignments/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/assignments"] });
      toast({ title: "Assignment removed" });
    },
  });

  // Save default config on mount
  const { data: config } = useQuery({
    queryKey: ["/api/config"],
  });

  const saveConfigMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/config", {
        periodsPerDay: 8,
        termLabel: "First Term, 2025/2026 Academic Session",
        periodDefinitions: JSON.stringify(DEFAULT_PERIODS),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/config"] });
      toast({ title: "Period configuration saved" });
    },
  });

  const getTeacherName = (id: number) => teachers.find((t) => t.id === id)?.name || "Unknown";
  const getSubjectName = (id: number) => subjects.find((s) => s.id === id)?.name || "Unknown";
  const getClassName = (id: number) => classArms.find((c) => c.id === id)?.name || "Unknown";

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-6">
      {/* Page header */}
      <div>
        <h2 className="text-xl font-semibold" data-testid="text-page-title">School Setup</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Configure class arms, subjects, teachers, and their assignments
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Class Arms */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-primary" />
              Class Arms
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Select value={newClassLevel} onValueChange={setNewClassLevel}>
                <SelectTrigger className="w-24" data-testid="select-class-level">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="JSS">JSS</SelectItem>
                  <SelectItem value="SS">SS</SelectItem>
                </SelectContent>
              </Select>
              <Input
                placeholder="e.g. 1A, 2B, 3C"
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && newClassName && addClassMutation.mutate()}
                data-testid="input-class-name"
              />
              <Button
                size="sm"
                onClick={() => addClassMutation.mutate()}
                disabled={!newClassName || addClassMutation.isPending}
                data-testid="button-add-class"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {classArms.map((arm) => (
                <Badge
                  key={arm.id}
                  variant="secondary"
                  className="gap-1 py-1 px-2.5"
                  data-testid={`badge-class-${arm.id}`}
                >
                  {arm.name}
                  <button
                    onClick={() => deleteClassMutation.mutate(arm.id)}
                    className="ml-1 hover:text-destructive"
                    data-testid={`button-delete-class-${arm.id}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
              {classArms.length === 0 && (
                <p className="text-xs text-muted-foreground">No class arms added yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Subjects */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              Subjects
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input
                placeholder="e.g. Mathematics, English Language"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && newSubjectName && addSubjectMutation.mutate()}
                data-testid="input-subject-name"
              />
              <Button
                size="sm"
                onClick={() => addSubjectMutation.mutate()}
                disabled={!newSubjectName || addSubjectMutation.isPending}
                data-testid="button-add-subject"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {subjects.map((sub) => (
                <Badge
                  key={sub.id}
                  variant="outline"
                  className="gap-1 py-1 px-2.5"
                  style={{ borderColor: sub.color, color: sub.color }}
                  data-testid={`badge-subject-${sub.id}`}
                >
                  <span
                    className="w-2 h-2 rounded-full inline-block"
                    style={{ backgroundColor: sub.color }}
                  />
                  {sub.name}
                  <button
                    onClick={() => deleteSubjectMutation.mutate(sub.id)}
                    className="ml-1 hover:text-destructive"
                    data-testid={`button-delete-subject-${sub.id}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
              {subjects.length === 0 && (
                <p className="text-xs text-muted-foreground">No subjects added yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Teachers */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              Teachers
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input
                placeholder="Full name"
                value={newTeacherName}
                onChange={(e) => setNewTeacherName(e.target.value)}
                data-testid="input-teacher-name"
              />
              <Input
                placeholder="Initials"
                className="w-20"
                value={newTeacherInitials}
                onChange={(e) => setNewTeacherInitials(e.target.value.toUpperCase())}
                maxLength={4}
                data-testid="input-teacher-initials"
              />
              <Button
                size="sm"
                onClick={() => addTeacherMutation.mutate()}
                disabled={!newTeacherName || addTeacherMutation.isPending}
                data-testid="button-add-teacher"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {teachers.map((t) => (
                <Badge
                  key={t.id}
                  variant="secondary"
                  className="gap-1 py-1 px-2.5"
                  data-testid={`badge-teacher-${t.id}`}
                >
                  {t.name} ({t.initials})
                  <button
                    onClick={() => deleteTeacherMutation.mutate(t.id)}
                    className="ml-1 hover:text-destructive"
                    data-testid={`button-delete-teacher-${t.id}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
              {teachers.length === 0 && (
                <p className="text-xs text-muted-foreground">No teachers added yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Period Config */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-primary" />
              Period Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-xs text-muted-foreground mb-2">
              Default: 8 periods/day, Monday–Friday. Assembly & break periods included.
            </div>
            <div className="rounded-lg border overflow-hidden">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="text-left px-3 py-1.5 font-medium">Time</th>
                    <th className="text-left px-3 py-1.5 font-medium">Slot</th>
                    <th className="text-left px-3 py-1.5 font-medium">Type</th>
                  </tr>
                </thead>
                <tbody>
                  {DEFAULT_PERIODS.map((p, i) => (
                    <tr key={i} className="border-t">
                      <td className="px-3 py-1.5 font-mono">
                        {p.start}–{p.end}
                      </td>
                      <td className="px-3 py-1.5">{p.label}</td>
                      <td className="px-3 py-1.5">
                        <Badge
                          variant={
                            p.type === "assembly"
                              ? "default"
                              : p.type === "break"
                              ? "secondary"
                              : "outline"
                          }
                          className="text-[10px] py-0"
                        >
                          {p.type}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => saveConfigMutation.mutate()}
              disabled={saveConfigMutation.isPending}
              className="w-full"
              data-testid="button-save-config"
            >
              {saveConfigMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              Save Period Configuration
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Teacher-Subject-Class Assignments */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-primary" />
            Teacher-Subject-Class Assignments
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Assign each teacher to the subjects and classes they teach. This is used for auto-generation and clash detection.
          </p>
          <div className="flex flex-wrap gap-2 items-end">
            <div className="space-y-1">
              <Label className="text-xs">Teacher</Label>
              <Select value={assignTeacher} onValueChange={setAssignTeacher}>
                <SelectTrigger className="w-48" data-testid="select-assign-teacher">
                  <SelectValue placeholder="Select teacher" />
                </SelectTrigger>
                <SelectContent>
                  {teachers.map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Subject</Label>
              <Select value={assignSubject} onValueChange={setAssignSubject}>
                <SelectTrigger className="w-48" data-testid="select-assign-subject">
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Class</Label>
              <Select value={assignClass} onValueChange={setAssignClass}>
                <SelectTrigger className="w-36" data-testid="select-assign-class">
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
            </div>
            <Button
              size="sm"
              onClick={() => addAssignmentMutation.mutate()}
              disabled={
                !assignTeacher || !assignSubject || !assignClass || addAssignmentMutation.isPending
              }
              data-testid="button-add-assignment"
            >
              <Plus className="w-4 h-4 mr-1" />
              Assign
            </Button>
          </div>

          {/* Assignments table */}
          {assignments.length > 0 && (
            <div className="rounded-lg border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="text-left px-3 py-2 font-medium text-xs">Teacher</th>
                    <th className="text-left px-3 py-2 font-medium text-xs">Subject</th>
                    <th className="text-left px-3 py-2 font-medium text-xs">Class</th>
                    <th className="w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.map((a) => (
                    <tr key={a.id} className="border-t">
                      <td className="px-3 py-1.5 text-xs">{getTeacherName(a.teacherId)}</td>
                      <td className="px-3 py-1.5 text-xs">{getSubjectName(a.subjectId)}</td>
                      <td className="px-3 py-1.5 text-xs">{getClassName(a.classArmId)}</td>
                      <td className="px-3 py-1.5">
                        <button
                          onClick={() => deleteAssignmentMutation.mutate(a.id)}
                          className="text-muted-foreground hover:text-destructive"
                          data-testid={`button-delete-assignment-${a.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
