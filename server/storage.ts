import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, and } from "drizzle-orm";
import {
  classArms, subjects, teachers, teacherAssignments, schoolConfig, timetableEntries,
  type ClassArm, type InsertClassArm,
  type Subject, type InsertSubject,
  type Teacher, type InsertTeacher,
  type TeacherAssignment, type InsertTeacherAssignment,
  type SchoolConfig, type InsertSchoolConfig,
  type TimetableEntry, type InsertTimetableEntry,
} from "@shared/schema";

const sqlite = new Database("timetable.db");
sqlite.pragma("journal_mode = WAL");
const db = drizzle(sqlite);

// Create tables
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS class_arms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    level TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    color TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    initials TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS teacher_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    subject_id INTEGER NOT NULL,
    class_arm_id INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS school_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    periods_per_day INTEGER NOT NULL DEFAULT 8,
    term_label TEXT NOT NULL DEFAULT 'First Term, 2025/2026 Academic Session',
    period_definitions TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS timetable_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    class_arm_id INTEGER NOT NULL,
    day TEXT NOT NULL,
    period_index INTEGER NOT NULL,
    subject_id INTEGER,
    teacher_id INTEGER
  );
`);

export interface IStorage {
  // Class Arms
  getClassArms(): ClassArm[];
  createClassArm(data: InsertClassArm): ClassArm;
  deleteClassArm(id: number): void;

  // Subjects
  getSubjects(): Subject[];
  createSubject(data: InsertSubject): Subject;
  deleteSubject(id: number): void;

  // Teachers
  getTeachers(): Teacher[];
  createTeacher(data: InsertTeacher): Teacher;
  deleteTeacher(id: number): void;

  // Teacher Assignments
  getTeacherAssignments(): TeacherAssignment[];
  createTeacherAssignment(data: InsertTeacherAssignment): TeacherAssignment;
  deleteTeacherAssignment(id: number): void;

  // School Config
  getSchoolConfig(): SchoolConfig | undefined;
  upsertSchoolConfig(data: InsertSchoolConfig): SchoolConfig;

  // Timetable
  getTimetableEntries(): TimetableEntry[];
  getTimetableEntriesByClass(classArmId: number): TimetableEntry[];
  saveTimetableEntries(entries: InsertTimetableEntry[]): void;
  updateTimetableEntry(id: number, data: Partial<InsertTimetableEntry>): TimetableEntry | undefined;
  clearTimetable(): void;
}

export class DatabaseStorage implements IStorage {
  getClassArms(): ClassArm[] {
    return db.select().from(classArms).all();
  }

  createClassArm(data: InsertClassArm): ClassArm {
    return db.insert(classArms).values(data).returning().get();
  }

  deleteClassArm(id: number): void {
    db.delete(classArms).where(eq(classArms.id, id)).run();
    db.delete(teacherAssignments).where(eq(teacherAssignments.classArmId, id)).run();
    db.delete(timetableEntries).where(eq(timetableEntries.classArmId, id)).run();
  }

  getSubjects(): Subject[] {
    return db.select().from(subjects).all();
  }

  createSubject(data: InsertSubject): Subject {
    return db.insert(subjects).values(data).returning().get();
  }

  deleteSubject(id: number): void {
    db.delete(subjects).where(eq(subjects.id, id)).run();
    db.delete(teacherAssignments).where(eq(teacherAssignments.subjectId, id)).run();
  }

  getTeachers(): Teacher[] {
    return db.select().from(teachers).all();
  }

  createTeacher(data: InsertTeacher): Teacher {
    return db.insert(teachers).values(data).returning().get();
  }

  deleteTeacher(id: number): void {
    db.delete(teachers).where(eq(teachers.id, id)).run();
    db.delete(teacherAssignments).where(eq(teacherAssignments.teacherId, id)).run();
  }

  getTeacherAssignments(): TeacherAssignment[] {
    return db.select().from(teacherAssignments).all();
  }

  createTeacherAssignment(data: InsertTeacherAssignment): TeacherAssignment {
    return db.insert(teacherAssignments).values(data).returning().get();
  }

  deleteTeacherAssignment(id: number): void {
    db.delete(teacherAssignments).where(eq(teacherAssignments.id, id)).run();
  }

  getSchoolConfig(): SchoolConfig | undefined {
    return db.select().from(schoolConfig).get();
  }

  upsertSchoolConfig(data: InsertSchoolConfig): SchoolConfig {
    const existing = this.getSchoolConfig();
    if (existing) {
      db.update(schoolConfig).set(data).where(eq(schoolConfig.id, existing.id)).run();
      return db.select().from(schoolConfig).where(eq(schoolConfig.id, existing.id)).get()!;
    }
    return db.insert(schoolConfig).values(data).returning().get();
  }

  getTimetableEntries(): TimetableEntry[] {
    return db.select().from(timetableEntries).all();
  }

  getTimetableEntriesByClass(classArmId: number): TimetableEntry[] {
    return db.select().from(timetableEntries).where(eq(timetableEntries.classArmId, classArmId)).all();
  }

  saveTimetableEntries(entries: InsertTimetableEntry[]): void {
    // Clear existing and insert new
    db.delete(timetableEntries).run();
    for (const entry of entries) {
      db.insert(timetableEntries).values(entry).run();
    }
  }

  updateTimetableEntry(id: number, data: Partial<InsertTimetableEntry>): TimetableEntry | undefined {
    db.update(timetableEntries).set(data).where(eq(timetableEntries.id, id)).run();
    return db.select().from(timetableEntries).where(eq(timetableEntries.id, id)).get();
  }

  clearTimetable(): void {
    db.delete(timetableEntries).run();
  }
}

export const storage = new DatabaseStorage();
