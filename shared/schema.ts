import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Class arms (e.g., JSS1A, JSS1B, SS2A)
export const classArms = sqliteTable("class_arms", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(), // e.g. "JSS1A"
  level: text("level").notNull(), // "JSS" or "SS"
});

// Subjects
export const subjects = sqliteTable("subjects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  color: text("color").notNull(), // hex color for timetable display
});

// Teachers
export const teachers = sqliteTable("teachers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  initials: text("initials").notNull(),
});

// Teacher-Subject-Class assignments (which teacher teaches which subject to which class)
export const teacherAssignments = sqliteTable("teacher_assignments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  teacherId: integer("teacher_id").notNull(),
  subjectId: integer("subject_id").notNull(),
  classArmId: integer("class_arm_id").notNull(),
});

// School config (periods, breaks, etc.)
export const schoolConfig = sqliteTable("school_config", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  periodsPerDay: integer("periods_per_day").notNull().default(8),
  termLabel: text("term_label").notNull().default("First Term, 2025/2026 Academic Session"),
  // JSON string of period definitions [{start, end, type: 'period'|'break'|'assembly'}]
  periodDefinitions: text("period_definitions").notNull(),
});

// Timetable entries
export const timetableEntries = sqliteTable("timetable_entries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  classArmId: integer("class_arm_id").notNull(),
  day: text("day").notNull(), // Monday, Tuesday, etc.
  periodIndex: integer("period_index").notNull(), // 0-based index
  subjectId: integer("subject_id"),
  teacherId: integer("teacher_id"),
});

// Insert schemas
export const insertClassArmSchema = createInsertSchema(classArms).omit({ id: true });
export const insertSubjectSchema = createInsertSchema(subjects).omit({ id: true });
export const insertTeacherSchema = createInsertSchema(teachers).omit({ id: true });
export const insertTeacherAssignmentSchema = createInsertSchema(teacherAssignments).omit({ id: true });
export const insertSchoolConfigSchema = createInsertSchema(schoolConfig).omit({ id: true });
export const insertTimetableEntrySchema = createInsertSchema(timetableEntries).omit({ id: true });

// Types
export type ClassArm = typeof classArms.$inferSelect;
export type InsertClassArm = z.infer<typeof insertClassArmSchema>;
export type Subject = typeof subjects.$inferSelect;
export type InsertSubject = z.infer<typeof insertSubjectSchema>;
export type Teacher = typeof teachers.$inferSelect;
export type InsertTeacher = z.infer<typeof insertTeacherSchema>;
export type TeacherAssignment = typeof teacherAssignments.$inferSelect;
export type InsertTeacherAssignment = z.infer<typeof insertTeacherAssignmentSchema>;
export type SchoolConfig = typeof schoolConfig.$inferSelect;
export type InsertSchoolConfig = z.infer<typeof insertSchoolConfigSchema>;
export type TimetableEntry = typeof timetableEntries.$inferSelect;
export type InsertTimetableEntry = z.infer<typeof insertTimetableEntrySchema>;
