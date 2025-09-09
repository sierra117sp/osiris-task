import {
  users,
  projects,
  tasks,
  taskStatuses,
  projectMembers,
  taskComments,
  taskTags,
  type User,
  type UpsertUser,
  type Project,
  type Task,
  type TaskStatus,
  type ProjectMember,
  type TaskComment,
  type TaskTag,
  type InsertProject,
  type InsertTask,
  type InsertTaskStatus,
  type InsertProjectMember,
  type InsertTaskComment,
  type InsertTaskTag,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  createProject(project: InsertProject): Promise<Project>;
  getProject(id: number): Promise<Project | undefined>;
  getUserProjects(userId: string): Promise<Project[]>;
  updateProject(id: number, updates: Partial<Project>): Promise<Project | undefined>;
  deleteProject(id: number): Promise<void>;
  
  createTask(task: InsertTask): Promise<Task>;
  getTask(id: number): Promise<Task | undefined>;
  getTasksByProject(projectId: number): Promise<Task[]>;
  updateTask(id: number, updates: Partial<Task>): Promise<Task | undefined>;
  deleteTask(id: number): Promise<void>;
  updateTaskPosition(taskId: number, newStatusId: number, newPosition: number): Promise<void>;
  
  createTaskStatus(status: InsertTaskStatus): Promise<TaskStatus>;
  getTaskStatusesByProject(projectId: number): Promise<TaskStatus[]>;
  updateTaskStatus(id: number, updates: Partial<TaskStatus>): Promise<TaskStatus | undefined>;
  deleteTaskStatus(id: number): Promise<void>;
  
  addProjectMember(member: InsertProjectMember): Promise<ProjectMember>;
  getProjectMembers(projectId: number): Promise<(ProjectMember & { user: User })[]>;
  removeProjectMember(projectId: number, userId: string): Promise<void>;
  getUserProjectRole(projectId: number, userId: string): Promise<string | null>;
  
  createTaskComment(comment: InsertTaskComment): Promise<TaskComment>;
  getTaskComments(taskId: number): Promise<(TaskComment & { user: User })[]>;
  deleteTaskComment(id: number): Promise<void>;
  
  createTaskTag(tag: InsertTaskTag): Promise<TaskTag>;
  getTaskTags(taskId: number): Promise<TaskTag[]>;
  deleteTaskTag(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async createProject(project: InsertProject): Promise<Project> {
    const [newProject] = await db.insert(projects).values(project).returning();
    
    const defaultStatuses = [
      { name: "To Do", color: "#ef4444", position: 0, projectId: newProject.id },
      { name: "In Progress", color: "#f59e0b", position: 1, projectId: newProject.id },
      { name: "Review", color: "#3b82f6", position: 2, projectId: newProject.id },
      { name: "Done", color: "#10b981", position: 3, projectId: newProject.id },
    ];

    await db.insert(taskStatuses).values(defaultStatuses);
    
    return newProject;
  }

  async getProject(id: number): Promise<Project | undefined> {
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    return project;
  }

  async getUserProjects(userId: string): Promise<Project[]> {
    return db
      .select()
      .from(projects)
      .where(eq(projects.ownerId, userId))
      .orderBy(desc(projects.createdAt));
  }

  async updateProject(id: number, updates: Partial<Project>): Promise<Project | undefined> {
    const [updated] = await db
      .update(projects)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning();
    return updated;
  }

  async deleteProject(id: number): Promise<void> {
    await db.delete(projects).where(eq(projects.id, id));
  }

  // Task operations
  async createTask(task: InsertTask): Promise<Task> {
    const [newTask] = await db.insert(tasks).values(task).returning();
    return newTask;
  }

  async getTask(id: number): Promise<Task | undefined> {
    const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
    return task;
  }

  async getTasksByProject(projectId: number): Promise<Task[]> {
    return db
      .select()
      .from(tasks)
      .where(eq(tasks.projectId, projectId))
      .orderBy(asc(tasks.position));
  }

  async updateTask(id: number, updates: Partial<Task>): Promise<Task | undefined> {
    const [updated] = await db
      .update(tasks)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(tasks.id, id))
      .returning();
    return updated;
  }

  async deleteTask(id: number): Promise<void> {
    await db.delete(tasks).where(eq(tasks.id, id));
  }

  async updateTaskPosition(taskId: number, newStatusId: number, newPosition: number): Promise<void> {
    await db
      .update(tasks)
      .set({ 
        statusId: newStatusId, 
        position: newPosition,
        updatedAt: new Date()
      })
      .where(eq(tasks.id, taskId));
  }

  async createTaskStatus(status: InsertTaskStatus): Promise<TaskStatus> {
    const [newStatus] = await db.insert(taskStatuses).values(status).returning();
    return newStatus;
  }

  async getTaskStatusesByProject(projectId: number): Promise<TaskStatus[]> {
    return db
      .select()
      .from(taskStatuses)
      .where(eq(taskStatuses.projectId, projectId))
      .orderBy(asc(taskStatuses.position));
  }

  async updateTaskStatus(id: number, updates: Partial<TaskStatus>): Promise<TaskStatus | undefined> {
    const [updated] = await db
      .update(taskStatuses)
      .set(updates)
      .where(eq(taskStatuses.id, id))
      .returning();
    return updated;
  }

  async deleteTaskStatus(id: number): Promise<void> {
    await db.delete(taskStatuses).where(eq(taskStatuses.id, id));
  }

  async addProjectMember(member: InsertProjectMember): Promise<ProjectMember> {
    const [newMember] = await db.insert(projectMembers).values(member).returning();
    return newMember;
  }

  async getProjectMembers(projectId: number): Promise<(ProjectMember & { user: User })[]> {
    return db
      .select({
        id: projectMembers.id,
        projectId: projectMembers.projectId,
        userId: projectMembers.userId,
        role: projectMembers.role,
        joinedAt: projectMembers.joinedAt,
        user: users,
      })
      .from(projectMembers)
      .innerJoin(users, eq(projectMembers.userId, users.id))
      .where(eq(projectMembers.projectId, projectId));
  }

  async removeProjectMember(projectId: number, userId: string): Promise<void> {
    await db
      .delete(projectMembers)
      .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId)));
  }

  async getUserProjectRole(projectId: number, userId: string): Promise<string | null> {
    const [project] = await db
      .select({ ownerId: projects.ownerId })
      .from(projects)
      .where(eq(projects.id, projectId));

    if (project?.ownerId === userId) {
      return "owner";
    }

    const [member] = await db
      .select({ role: projectMembers.role })
      .from(projectMembers)
      .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId)));

    return member?.role || null;
  }

  async createTaskComment(comment: InsertTaskComment): Promise<TaskComment> {
    const [newComment] = await db.insert(taskComments).values(comment).returning();
    return newComment;
  }

  async getTaskComments(taskId: number): Promise<(TaskComment & { user: User })[]> {
    return db
      .select({
        id: taskComments.id,
        taskId: taskComments.taskId,
        userId: taskComments.userId,
        content: taskComments.content,
        createdAt: taskComments.createdAt,
        user: users,
      })
      .from(taskComments)
      .innerJoin(users, eq(taskComments.userId, users.id))
      .where(eq(taskComments.taskId, taskId))
      .orderBy(desc(taskComments.createdAt));
  }

  async deleteTaskComment(id: number): Promise<void> {
    await db.delete(taskComments).where(eq(taskComments.id, id));
  }

  async createTaskTag(tag: InsertTaskTag): Promise<TaskTag> {
    const [newTag] = await db.insert(taskTags).values(tag).returning();
    return newTag;
  }

  async getTaskTags(taskId: number): Promise<TaskTag[]> {
    return db
      .select()
      .from(taskTags)
      .where(eq(taskTags.taskId, taskId));
  }

  async deleteTaskTag(id: number): Promise<void> {
    await db.delete(taskTags).where(eq(taskTags.id, id));
  }
}

export const storage = new DatabaseStorage();