import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";

export function registerRoutes(server: Server, app: Express) {
  // Class Arms
  app.get("/api/class-arms", (_req, res) => {
    res.json(storage.getClassArms());
  });

  app.post("/api/class-arms", (req, res) => {
    const { name, level } = req.body;
    if (!name || !level) return res.status(400).json({ error: "Name and level required" });
    const arm = storage.createClassArm({ name, level });
    res.json(arm);
  });

  app.delete("/api/class-arms/:id", (req, res) => {
    storage.deleteClassArm(Number(req.params.id));
    res.json({ success: true });
  });

  // Subjects
  app.get("/api/subjects", (_req, res) => {
    res.json(storage.getSubjects());
  });

  app.post("/api/subjects", (req, res) => {
    const { name, color } = req.body;
    if (!name || !color) return res.status(400).json({ error: "Name and color required" });
    const subject = storage.createSubject({ name, color });
    res.json(subject);
  });

  app.delete("/api/subjects/:id", (req, res) => {
    storage.deleteSubject(Number(req.params.id));
    res.json({ success: true });
  });

  // Teachers
  app.get("/api/teachers", (_req, res) => {
    res.json(storage.getTeachers());
  });

  app.post("/api/teachers", (req, res) => {
    const { name, initials } = req.body;
    if (!name || !initials) return res.status(400).json({ error: "Name and initials required" });
    const teacher = storage.createTeacher({ name, initials });
    res.json(teacher);
  });

  app.delete("/api/teachers/:id", (req, res) => {
    storage.deleteTeacher(Number(req.params.id));
    res.json({ success: true });
  });

  // Teacher Assignments
  app.get("/api/assignments", (_req, res) => {
    res.json(storage.getTeacherAssignments());
  });

  app.post("/api/assignments", (req, res) => {
    const { teacherId, subjectId, classArmId } = req.body;
    if (!teacherId || !subjectId || !classArmId) {
      return res.status(400).json({ error: "teacherId, subjectId, classArmId required" });
    }
    const assignment = storage.createTeacherAssignment({ teacherId, subjectId, classArmId });
    res.json(assignment);
  });

  app.delete("/api/assignments/:id", (req, res) => {
    storage.deleteTeacherAssignment(Number(req.params.id));
    res.json({ success: true });
  });

  // School Config
  app.get("/api/config", (_req, res) => {
    const config = storage.getSchoolConfig();
    res.json(config || null);
  });

  app.post("/api/config", (req, res) => {
    const { periodsPerDay, termLabel, periodDefinitions } = req.body;
    const config = storage.upsertSchoolConfig({
      periodsPerDay: periodsPerDay || 8,
      termLabel: termLabel || "First Term, 2025/2026 Academic Session",
      periodDefinitions: typeof periodDefinitions === "string" ? periodDefinitions : JSON.stringify(periodDefinitions),
    });
    res.json(config);
  });

  // Timetable
  app.get("/api/timetable", (_req, res) => {
    res.json(storage.getTimetableEntries());
  });

  app.get("/api/timetable/:classArmId", (req, res) => {
    res.json(storage.getTimetableEntriesByClass(Number(req.params.classArmId)));
  });

  app.post("/api/timetable/generate", (_req, res) => {
    // Auto-generation happens on frontend; this saves the generated result
    const { entries } = _req.body;
    if (!Array.isArray(entries)) return res.status(400).json({ error: "entries array required" });
    storage.saveTimetableEntries(entries);
    res.json({ success: true, count: entries.length });
  });

  app.patch("/api/timetable/:id", (req, res) => {
    const updated = storage.updateTimetableEntry(Number(req.params.id), req.body);
    res.json(updated);
  });

  app.delete("/api/timetable", (_req, res) => {
    storage.clearTimetable();
    res.json({ success: true });
  });
}
