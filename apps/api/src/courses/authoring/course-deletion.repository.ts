import { hasPermission } from "src/common/permissions/permission.utils";
import type { CurrentUserType } from "src/common/types/current-user.type";
import { Inject, Injectable } from "@nestjs/common";
import {
  CALENDAR_EVENT_STATUSES,
  LIVE_TRAINING_DELIVERY_TYPES,
  LIVE_TRAINING_LINK_ENTITY_TYPES,
  LIVE_TRAINING_SESSION_STATUSES,
  LIVE_TRAINING_STATUSES,
  LIVE_TRAINING_VISIBILITY_SCOPES,
  PERMISSIONS,
  SCORM_PACKAGE_ENTITY_TYPE,
} from "@repo/shared";
import { isNull, notExists, sql, and, eq, getTableColumns, inArray, or } from "drizzle-orm";

import { DatabasePg, type UUIDType } from "src/common";
import { LocalizationService } from "src/localization/localization.service";
import { DB } from "src/storage/db/db.providers";
import {
  calendarEvents,
  liveLessons,
  liveTrainingLinks,
  liveTrainingSessions,
  liveTrainings,
  chapters,
  courses,
  coursesSummaryStats,
  lessons,
  scormPackages,
  studentChapterProgress,
  studentCourses,
} from "src/storage/schema";

@Injectable()
export class CourseDeletionRepository {
  constructor(
    @Inject(DB) private readonly db: DatabasePg,
    private readonly localizationService: LocalizationService,
  ) {}

  async runInTransaction<T>(callback: (trx: DatabasePg) => Promise<T>) {
    return this.db.transaction(callback);
  }

  async findCoursesWithTitle(courseIds: UUIDType[]) {
    return this.db
      .select({
        ...getTableColumns(courses),
        courseTitle: this.localizationService.getLocalizedSqlField(courses.title),
      })
      .from(courses)
      .where(inArray(courses.id, courseIds));
  }

  /** Deletes SCORM packages attached to the courses or to any of their lessons. */
  async deleteScormPackagesForCourses(courseIds: UUIDType[], db: DatabasePg) {
    const courseLessonIds = db
      .select({ id: lessons.id })
      .from(lessons)
      .innerJoin(chapters, eq(chapters.id, lessons.chapterId))
      .where(inArray(chapters.courseId, courseIds));

    const deleted = await db
      .delete(scormPackages)
      .where(
        or(
          and(
            eq(scormPackages.entityType, SCORM_PACKAGE_ENTITY_TYPE.COURSE),
            inArray(scormPackages.entityId, courseIds),
          ),
          and(
            eq(scormPackages.entityType, SCORM_PACKAGE_ENTITY_TYPE.LESSON),
            inArray(scormPackages.entityId, courseLessonIds),
          ),
        ),
      )
      .returning({ id: scormPackages.id });

    return deleted.map(({ id }) => id);
  }

  async deleteStudentCourses(courseIds: UUIDType[], db: DatabasePg) {
    await db.delete(studentCourses).where(inArray(studentCourses.courseId, courseIds));
  }

  async deleteStudentChapterProgress(courseIds: UUIDType[], db: DatabasePg) {
    await db
      .delete(studentChapterProgress)
      .where(inArray(studentChapterProgress.courseId, courseIds));
  }

  async deleteCoursesSummaryStats(courseIds: UUIDType[], db: DatabasePg) {
    await db.delete(coursesSummaryStats).where(inArray(coursesSummaryStats.courseId, courseIds));
  }

  // Course links use a polymorphic entity ID without a course FK. Remove them even
  // when the user explicitly keeps the class. Serialize concurrent course removals.
  async detachCourseClasses(
    ids: UUIDType[],
    actor: CurrentUserType,
    cancel: boolean,
    db: DatabasePg,
  ) {
    const target = and(
      eq(liveTrainingLinks.tenantId, actor.tenantId),
      eq(liveTrainingLinks.entityType, LIVE_TRAINING_LINK_ENTITY_TYPES.COURSE),
      inArray(liveTrainingLinks.entityId, ids),
    );
    const affected = db
      .select({ id: liveTrainingLinks.liveTrainingId })
      .from(liveTrainingLinks)
      .where(target);
    const locked = await db
      .select({ id: liveTrainings.id })
      .from(liveTrainings)
      .where(and(eq(liveTrainings.tenantId, actor.tenantId), inArray(liveTrainings.id, affected)))
      .orderBy(liveTrainings.id)
      .for("update");
    if (!locked.length) return [];
    await db.delete(liveTrainingLinks).where(target);
    const any = hasPermission(actor.permissions, PERMISSIONS.LIVE_TRAINING_DELETE);
    if (
      !cancel ||
      (!any && !hasPermission(actor.permissions, PERMISSIONS.LIVE_TRAINING_DELETE_OWN))
    )
      return [];
    const deletedAt = new Date().toISOString();
    const rows = await db
      .update(liveTrainings)
      .set({ deletedAt, status: LIVE_TRAINING_STATUSES.CANCELLED })
      .where(
        and(
          inArray(
            liveTrainings.id,
            locked.map((row) => row.id),
          ),
          eq(liveTrainings.tenantId, actor.tenantId),
          any ? undefined : eq(liveTrainings.authorId, actor.userId),
          isNull(liveTrainings.deletedAt),
          eq(liveTrainings.status, LIVE_TRAINING_STATUSES.SCHEDULED),
          eq(liveTrainings.deliveryType, LIVE_TRAINING_DELIVERY_TYPES.ONLINE),
          eq(liveTrainings.visibilityScope, LIVE_TRAINING_VISIBILITY_SCOPES.LINKED_COURSES),
          notExists(
            db
              .select({ id: liveTrainingLinks.id })
              .from(liveTrainingLinks)
              .where(eq(liveTrainingLinks.liveTrainingId, liveTrainings.id)),
          ),
          notExists(
            db
              .select({ id: liveLessons.id })
              .from(liveLessons)
              .where(eq(liveLessons.liveTrainingId, liveTrainings.id)),
          ),
          notExists(
            db
              .select({ id: liveTrainingSessions.id })
              .from(liveTrainingSessions)
              .where(
                and(
                  eq(liveTrainingSessions.liveTrainingId, liveTrainings.id),
                  inArray(liveTrainingSessions.status, [
                    LIVE_TRAINING_SESSION_STATUSES.ACTIVE,
                    LIVE_TRAINING_SESSION_STATUSES.WAITING,
                  ]),
                ),
              ),
          ),
        ),
      )
      .returning({
        id: liveTrainings.id,
        calendarEventId: liveTrainings.calendarEventId,
        baseLanguage: liveTrainings.baseLanguage,
      });
    if (rows.length)
      await db
        .update(calendarEvents)
        .set({
          deletedAt,
          status: CALENDAR_EVENT_STATUSES.CANCELLED,
          sequence: sql`${calendarEvents.sequence} + 1`,
        })
        .where(
          and(
            eq(calendarEvents.tenantId, actor.tenantId),
            inArray(
              calendarEvents.id,
              rows.map((row) => row.calendarEventId),
            ),
          ),
        );
    return rows;
  }

  async deleteCourses(courseIds: UUIDType[], db: DatabasePg) {
    return db.delete(courses).where(inArray(courses.id, courseIds)).returning();
  }
}
