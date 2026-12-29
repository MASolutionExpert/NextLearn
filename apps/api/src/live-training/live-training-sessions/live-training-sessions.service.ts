import {
  BadGatewayException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  SYSTEM_ROLE_SLUGS,
  LIVE_TRAINING_DELIVERY_TYPES,
  LIVE_TRAINING_PARTICIPANT_ROLES,
  LIVE_TRAINING_SESSION_STATUSES,
  LIVE_TRAINING_STATUSES,
  PERMISSIONS,
  SUPPORTED_LANGUAGES,
  type LiveTrainingDeliveryType,
  type LiveTrainingParticipantRole,
  type SupportedLanguages,
} from "@repo/shared";
import { randomUUID } from "node:crypto";
import * as hosted from "src/env/hosted";
import { Interval } from "@nestjs/schedule";
import { EnvService } from "src/env/services/env.service";
import {
  call,
  roomPayload,
  joinPayload,
  verifyHook,
  providerFiles,
  fileLink,
} from "src/env/conference";
import {
  liveTrainingSessions,
  liveTrainingSessionParticipants,
  liveTrainings,
} from "src/storage/schema";
import { and, eq, sql } from "drizzle-orm";

import { DatabasePg } from "src/common";
import { shouldApplyGroupManagerScope } from "src/common/permissions/group-manager-scope.utils";
import { courseLearningContext } from "src/course-repetition/course-learning-context";
import { CourseRepetitionService } from "src/course-repetition/course-repetition.service";
import {
  EndLiveTrainingSessionEvent,
  FailLiveTrainingSessionEvent,
  StartLiveTrainingSessionEvent,
} from "src/events";
import { FileService } from "src/file/file.service";
import { IMAGE_QUALITY } from "src/file/image-variants/image-variant.constants";
import { OutboxPublisher } from "src/outbox/outbox.publisher";
import { SettingsService } from "src/settings/settings.service";
import { DB } from "src/storage/db/db.providers";
import { TenantDbRunnerService } from "src/storage/db/tenant-db-runner.service";
import { courseLearningStates } from "src/storage/schema";
import { StudentLessonProgressService } from "src/studentLessonProgress/studentLessonProgress.service";
import { REALTIME_PUBLISHER, type RealtimePublisher } from "src/websocket/realtime.publisher";
import { getLiveTrainingRoomName } from "src/websocket/websocket.gateway";

import { LiveTrainingAnnouncementsService } from "../live-training-announcements.service";
import {
  LIVE_TRAINING_INVALIDATE_SOCKET_EVENT,
  LIVE_TRAINING_SESSION_SOCKET_EVENT,
} from "../live-training-session-realtime.constants";
import { LiveTrainingService } from "../live-training.service";
import { LiveKitService } from "../livekit/livekit.service";

import { LiveTrainingSessionsRepository } from "./live-training-sessions.repository";

import type {
  LiveTrainingLessonCompletionRow,
  LiveTrainingSessionRow,
} from "./live-training-sessions.repository.types";
import type {
  HandleLiveKitWebhookInput,
  JoinLiveTrainingSessionResponse,
  LiveTrainingSessionDetails,
  LiveTrainingSessionSummary,
} from "./live-training-sessions.types";
import type { WebhookEvent } from "livekit-server-sdk";
import type { LiveTrainingActivityLogSnapshot } from "src/activity-logs/types";
import type { UUIDType } from "src/common";
import type { ActorUserType } from "src/common/types/actor-user.type";
import type { CurrentUserType } from "src/common/types/current-user.type";

const LIVEKIT_WEBHOOK_EVENTS = {
  PARTICIPANT_JOINED: "participant_joined",
  PARTICIPANT_LEFT: "participant_left",
  PARTICIPANT_CONNECTION_ABORTED: "participant_connection_aborted",
  ROOM_FINISHED: "room_finished",
} as const;

const LIVEKIT_IDENTITY_SEPARATOR = ":";
const UNEXPECTED_ROOM_FINISHED_REASON = "livekit_room_finished_unexpectedly";
const LIVE_TRAINING_PARTICIPANT_ROLE_VALUES = Object.values(LIVE_TRAINING_PARTICIPANT_ROLES);
const INVALIDATING_SESSION_STATUSES = new Set<string>([
  LIVE_TRAINING_SESSION_STATUSES.WAITING,
  LIVE_TRAINING_SESSION_STATUSES.ACTIVE,
  LIVE_TRAINING_SESSION_STATUSES.ENDED,
  LIVE_TRAINING_SESSION_STATUSES.FAILED,
]);

@Injectable()
export class LiveTrainingSessionsService {
  private readonly logger = new Logger(LiveTrainingSessionsService.name);

  constructor(
    @Inject(DB) private readonly db: DatabasePg,
    private readonly courseRepetitionService: CourseRepetitionService,
    private readonly liveTrainingSessionsRepository: LiveTrainingSessionsRepository,
    private readonly liveKitService: LiveKitService,
    private readonly liveTrainingService: LiveTrainingService,
    private readonly tenantDbRunner: TenantDbRunnerService,
    private readonly outboxPublisher: OutboxPublisher,
    private readonly fileService: FileService,
    private readonly studentLessonProgressService: StudentLessonProgressService,
    private readonly settingsService: SettingsService,
    private readonly liveTrainingAnnouncementsService: LiveTrainingAnnouncementsService,
    private readonly env: EnvService,
    @Inject(REALTIME_PUBLISHER) private readonly realtimePublisher: RealtimePublisher,
  ) {}

  async getSessions(
    liveTrainingId: UUIDType,
    language: SupportedLanguages | undefined,
    currentUser: CurrentUserType,
  ): Promise<LiveTrainingSessionSummary[]> {
    const liveTraining = await this.liveTrainingService.getLiveTraining(
      liveTrainingId,
      language ?? SUPPORTED_LANGUAGES.EN,
      currentUser,
    );
    this.assertCanViewSessionData(liveTraining, currentUser);

    const rows = await this.liveTrainingSessionsRepository.getSessionRows(liveTrainingId);
    if (this.isGroupManagerScoped(currentUser)) {
      const scopedCounts =
        await this.liveTrainingSessionsRepository.getManagedParticipantCountsBySession(
          liveTrainingId,
          currentUser.userId,
        );
      const scopedCountsBySessionId = new Map(
        scopedCounts.map((counts) => [counts.sessionId, counts]),
      );

      return Promise.all(
        rows.map((row) => {
          const counts = scopedCountsBySessionId.get(row.id);
          const uniqueParticipantCount = counts?.uniqueParticipantCount ?? 0;

          return this.mapSessionSummary({
            ...row,
            activeParticipantCount: counts?.activeParticipantCount ?? 0,
            uniqueParticipantCount,
            peakParticipantCount: Math.min(row.peakParticipantCount, uniqueParticipantCount),
          });
        }),
      );
    }

    return Promise.all(rows.map((row) => this.mapSessionSummary(row)));
  }

  async getSession(
    liveTrainingId: UUIDType,
    sessionId: UUIDType,
    language: SupportedLanguages | undefined,
    currentUser: CurrentUserType,
  ): Promise<LiveTrainingSessionDetails> {
    const liveTraining = await this.liveTrainingService.getLiveTraining(
      liveTrainingId,
      language ?? SUPPORTED_LANGUAGES.EN,
      currentUser,
    );
    this.assertCanViewSessionData(liveTraining, currentUser);

    const [sessionRow, participantRows, attendanceRows] = await Promise.all([
      this.liveTrainingSessionsRepository.getSessionRow(liveTrainingId, sessionId),
      this.liveTrainingSessionsRepository.getParticipantRows(
        liveTrainingId,
        sessionId,
        this.isGroupManagerScoped(currentUser) ? currentUser.userId : undefined,
      ),
      this.liveTrainingSessionsRepository.getAttendanceRows(liveTrainingId, sessionId),
    ]);

    if (!sessionRow) {
      throw new NotFoundException("liveTraining.errors.sessionNotFound");
    }

    const scopedSessionRow = this.isGroupManagerScoped(currentUser)
      ? {
          ...sessionRow,
          activeParticipantCount: participantRows.filter((participant) => !participant.lastLeftAt)
            .length,
          uniqueParticipantCount: participantRows.length,
          peakParticipantCount: Math.min(sessionRow.peakParticipantCount, participantRows.length),
        }
      : sessionRow;

    const session = await this.mapSessionSummary(scopedSessionRow);
    const intervalsByParticipantId = new Map<UUIDType, typeof attendanceRows>();

    for (const interval of attendanceRows) {
      const current = intervalsByParticipantId.get(interval.participantId) ?? [];
      current.push(interval);
      intervalsByParticipantId.set(interval.participantId, current);
    }

    const participants = await Promise.all(
      participantRows.map(async (participant) => ({
        id: participant.id,
        user: {
          id: participant.userId,
          fullName: participant.fullName,
          profilePictureUrl: await this.getProfilePictureUrl(participant.avatarReference),
        },
        role: participant.role,
        firstJoinedAt: participant.firstJoinedAt,
        lastLeftAt: participant.lastLeftAt,
        totalSeconds: participant.totalSeconds,
        joinCount: participant.joinCount,
        intervals: (intervalsByParticipantId.get(participant.id) ?? []).map((interval) => ({
          id: interval.id,
          joinedAt: interval.joinedAt,
          leftAt: interval.leftAt,
          disconnectReason: interval.disconnectReason,
        })),
      })),
    );

    return { ...session, participants };
  }

  async startSession(
    liveTrainingId: UUIDType,
    language: SupportedLanguages | undefined,
    currentUser: CurrentUserType,
  ): Promise<LiveTrainingSessionSummary> {
    const liveTraining = await this.liveTrainingService.getLiveTraining(
      liveTrainingId,
      language ?? SUPPORTED_LANGUAGES.EN,
      currentUser,
    );

    this.assertCanManageSession(liveTraining, currentUser);

    const canStartNewSession =
      liveTraining.status === LIVE_TRAINING_STATUSES.SCHEDULED ||
      liveTraining.status === LIVE_TRAINING_STATUSES.ENDED;

    if (!canStartNewSession) {
      throw new BadRequestException("liveTraining.errors.onlyScheduledCanBeStarted");
    }

    await this.assertMaxParallelSessionsAvailable();

    const existingCurrentSession =
      await this.liveTrainingSessionsRepository.getCurrentSessionRow(liveTrainingId);

    if (existingCurrentSession) {
      throw new BadRequestException("liveTraining.errors.sessionAlreadyActive");
    }

    if (liveTraining.deliveryType === LIVE_TRAINING_DELIVERY_TYPES.OFFLINE) {
      return this.startOfflineSession(
        liveTrainingId,
        language ?? SUPPORTED_LANGUAGES.EN,
        currentUser,
        liveTraining.calendarEventId,
      );
    }

    const { config, provider } = await this.env.selectedConference();
    const mode = (liveTraining.metadata as Record<string, unknown> | undefined)?.webinar;
    if (typeof mode === "boolean") config.webinar = mode;
    if (!provider) throw new BadRequestException("conference.disabled");
    if (provider === "livekit") await this.liveKitService.assertConfigured();
    const session = await this.liveTrainingSessionsRepository.createWaitingSession({
      liveTrainingId,
      startedByUserId: currentUser.userId,
    });
    const base = {
      liveTrainingId,
      sessionId: session.id,
      calendarEventId: liveTraining.calendarEventId,
    };
    try {
      if (provider === "bbb" || provider === "adobe") {
        const invites = await this.db.execute(
          sql`select 1 from meeting_invites where training_id=${liveTrainingId}`,
        );
        const conference = await hosted.provision(
          config,
          provider,
          session.id,
          liveTraining.title,
          liveTraining.maxParticipants,
          liveTraining.settings.viewerPermissions,
          liveTraining.visibilityScope === "all" && !!invites.length,
        );
        await this.liveTrainingSessionsRepository.activateLiveTrainingSession({
          ...base,
          roomName: null,
          roomSid: null,
          conference,
        });
        await this.liveTrainingSessionsRepository.markSessionActive(session.id);
      } else if (provider === "plugnmeet") {
        const room = "nl-" + session.id;
        const callback = await this.liveTrainingSessionsRepository.callback(currentUser.tenantId);
        const info = (
          await call(
            config,
            "room/create",
            roomPayload(
              config,
              room,
              liveTraining.linkedCourses?.length === 1
                ? liveTraining.linkedCourses[0].title
                : liveTraining.title,
              liveTraining.maxParticipants,
              callback,
            ),
          )
        ).room_info;
        if (!info?.sid || info.room_id !== room)
          throw new BadGatewayException("conference.unavailable");
        await this.liveTrainingSessionsRepository.activateLiveTrainingSession({
          ...base,
          roomName: null,
          roomSid: null,
          conference: { room, origin: config.origin, sid: info.sid, webinar: config.webinar },
        });
      } else {
        const roomName = this.liveKitService.buildRoomName(liveTrainingId, session.id);
        const room = await this.liveKitService.createRoom({
          roomName,
          maxParticipants: liveTraining.maxParticipants,
          metadata: {
            ...(liveTraining.linkedCourses?.length === 1
              ? { title: liveTraining.linkedCourses[0].title }
              : {}),
            tenantId: currentUser.tenantId,
            liveTrainingId,
            sessionId: session.id,
          },
        });
        await this.liveTrainingSessionsRepository.activateLiveTrainingSession({
          ...base,
          roomName,
          roomSid: room.room.sid,
        });
      }
    } catch (error) {
      await this.liveTrainingSessionsRepository.failSessionAndEndLiveTraining({
        liveTrainingId,
        sessionId: session.id,
        reason: "room_creation_failed",
      });
      throw error;
    }
    await this.publishSessionEvent(LIVE_TRAINING_SESSION_STATUSES.WAITING, {
      id: session.id,
      liveTrainingId,
      tenantId: currentUser.tenantId,
    });

    const sessionRow = await this.liveTrainingSessionsRepository.getSessionRow(
      liveTrainingId,
      session.id,
    );

    if (!sessionRow) {
      throw new NotFoundException("liveTraining.errors.sessionNotFound");
    }

    await this.publishSessionStartActivity({
      liveTrainingId,
      sessionId: session.id,
      language: language ?? SUPPORTED_LANGUAGES.EN,
      currentUser,
      deliveryType: liveTraining.deliveryType,
      startedAt: sessionRow.startedAt ?? new Date().toISOString(),
    });
    await this.liveTrainingAnnouncementsService.publishStartedNotification(
      liveTrainingId,
      currentUser,
    );

    return this.mapSessionSummary(sessionRow);
  }

  async setGuestPolicy(id: string, allow: boolean) {
    const active = await this.liveTrainingSessionsRepository.getCurrentSessionRow(id);
    if (!active) return;
    const info = (await this.liveTrainingSessionsRepository.getSessionRoomRow(id, active.id))
      ?.conference;
    if (info?.provider === "adobe")
      await hosted.publicAccess(await this.env.conference(), info, allow);
  }

  private syncing = false;
  @Interval(30000)
  async pollHosted() {
    if (this.syncing) return;
    this.syncing = true;
    try {
      await this.tenantDbRunner.runForEachTenant(async () => {
        const sessions = await this.db.execute<{ id: string; training: string }>(
          sql`select id,live_training_id training from live_training_sessions where metadata->'conference'->>'provider' in ('bbb','adobe') and (status='active' or (metadata->'conference'->>'provider'='adobe' and ended_at>now()-interval '10 minutes'))`,
        );
        for (const session of sessions) {
          try {
            const info = (
              await this.liveTrainingSessionsRepository.getSessionRoomRow(
                session.training,
                session.id,
              )
            )?.conference;
            if (info) await this.syncHosted(session.training, session.id, info);
          } catch {
            this.logger.warn("Hosted attendance refresh failed for session " + session.id);
          }
        }
      });
    } finally {
      this.syncing = false;
    }
  }

  private async syncHosted(training: string, id: string, remote: hosted.Remote) {
    const rows = await hosted.presence(await this.env.conference(), remote);
    const time = new Date().toISOString();
    await this.tenantDbRunner.transaction(async () => {
      const session = await this.lockSession(id);
      if (!session || session.liveTrainingId !== training) return;
      if (remote.provider === "bbb" && session.endedAt) return;
      const repo = this.liveTrainingSessionsRepository;
      const users = await this.db.execute<{
        user_id: string;
        id: string;
        livekit_identity: string;
      }>(
        sql`select id,user_id,livekit_identity from live_training_session_participants where live_training_session_id=${id}`,
      );
      if (remote.provider === "bbb") {
        const present = new Set(rows.map((r) => r.id));
        for (const user of users) {
          const open = await repo.findOpenAttendanceInterval(id, user.user_id);
          if (present.has(user.livekit_identity) && !open) {
            await repo.insertAttendanceInterval({
              liveTrainingSessionParticipantId: user.id,
              liveTrainingSessionId: id,
              liveTrainingId: training,
              userId: user.user_id,
              joinedAt: time,
              livekitParticipantSid: null,
            });
            await repo.updateParticipantAfterJoin(user.id, time);
          } else if (!present.has(user.livekit_identity) && open) {
            const ended = await repo.closeOpenAttendanceInterval({
              liveTrainingSessionId: id,
              userId: user.user_id,
              leftAt: time,
              disconnectReason: "provider",
            });
            if (ended)
              await repo.updateParticipantAfterLeave(
                user.id,
                this.getAttendedSeconds(ended.joinedAt, time),
                time,
              );
          }
        }
        const guests = await this.db.execute<{
          identity: string;
          joined: string | null;
          departed: string | null;
        }>(sql`select identity,joined,departed from meeting_visits where session_id=${id}`);
        for (const guest of guests) {
          const seen = present.has(guest.identity);
          if ((seen && !guest.joined) || (!seen && guest.joined && !guest.departed))
            await this.visit(id, guest.identity, seen, time);
        }
      } else {
        for (const row of rows) {
          if (
            !row.id ||
            !Number.isFinite(Date.parse(row.start)) ||
            !Number.isFinite(Date.parse(row.end)) ||
            Date.parse(row.end) < Date.parse(row.start)
          )
            continue;
          const user = users.find((u) => u.livekit_identity === row.id);
          if (!user) {
            await this.db.execute(
              sql`insert into meeting_visits(session_id,identity,name,joined,departed) values(${id},${"adobe-" + row.id + "-" + row.start},${row.name || "Guest"},${row.start},${row.end}) on conflict do nothing`,
            );
            continue;
          }
          const saved = await this.db.execute(
            sql`insert into live_training_attendance(live_training_session_participant_id,live_training_session_id,live_training_id,user_id,joined_at,left_at) select ${user.id},${id},${training},${user.user_id},${row.start},${row.end} where not exists(select 1 from live_training_attendance where live_training_session_id=${id} and user_id=${user.user_id} and joined_at=${row.start}) returning id`,
          );
          if (saved.length) {
            await repo.updateParticipantAfterJoin(user.id, row.start);
            await repo.updateParticipantAfterLeave(
              user.id,
              this.getAttendedSeconds(row.start, row.end),
              row.end,
            );
          }
        }
      }
      await repo.updateSessionCounters(id);
    });
  }
  async guest(token: string, raw: unknown) {
    if (
      typeof raw !== "string" ||
      !raw.trim() ||
      raw.length > 64 ||
      /[\p{C}<>]/u.test(raw.replaceAll("‌", "")) ||
      !(await this.settingsService.getGlobalSettings()).liveTrainingEnabled
    )
      throw new BadRequestException();
    const [row] = await this.db.execute<{
      id: string;
      max: number;
      webinar: boolean;
      settings: { viewerPermissions: { cameraEnabled: boolean; microphoneEnabled: boolean } };
    }>(
      sql`select t.id,t.max_participants as max,t.settings,t.metadata->'webinar' as webinar from meeting_invites i join live_trainings t on t.id=i.training_id and t.tenant_id=i.tenant_id where i.token=${token} and t.deleted_at is null and t.delivery_type='online' and t.visibility_scope='all' and t.status='active' and not exists(select 1 from live_training_links l where l.live_training_id=t.id) and not exists(select 1 from live_lessons where live_training_id=t.id)`,
    );
    if (!row) throw new NotFoundException();
    const current = await this.liveTrainingSessionsRepository.getCurrentSessionRow(row.id);
    if (!current || current.status !== "active") throw new NotFoundException();
    const room = await this.liveTrainingSessionsRepository.getSessionRoomRow(row.id, current.id);
    if (!room) throw new NotFoundException();
    const identity = "guest-" + randomUUID(),
      name = raw.trim(),
      displayName = name + " (مهمان)";
    const config = await this.env.conference();
    const external = room.conference;
    const permissions = row.webinar
      ? { microphoneEnabled: false, cameraEnabled: false }
      : row.settings.viewerPermissions;
    const save = () =>
      this.db.execute(
        sql`insert into meeting_visits(session_id,identity,name) values(${current.id},${identity},${name})`,
      );
    if (external?.provider) {
      const link = await hosted.enter(config, external, identity, displayName, false);
      await save();
      return { provider: external.provider, url: link.url, token: "" };
    }
    if (external && config.plugnmeet && external.origin === config.origin) {
      const result = await call(
        config,
        "room/getJoinToken",
        joinPayload(external.room, identity, displayName, false, external.webinar, permissions),
      );
      if (!result.token) throw new BadGatewayException();
      await save();
      return { provider: "plugnmeet", url: external.origin, token: result.token };
    }
    if (external || !config.livekit || !room.livekitRoomName) throw new NotFoundException();
    await this.assertRoomHasCapacity(room.livekitRoomName, row.max);
    const result = await this.liveKitService.createParticipantToken({
      roomName: room.livekitRoomName,
      identity,
      displayName,
      ttlSeconds: 120,
      canPublishAudio: permissions.microphoneEnabled,
      canPublishVideo: permissions.cameraEnabled,
      canPublishScreenShare: false,
    });
    await save();
    return { provider: "livekit", url: result.url, token: result.token };
  }

  private async visit(session: string, id: string, joining: boolean, at: string) {
    await this.db.execute(
      sql`update meeting_visits set ${joining ? sql`joined=least(joined,${at}::timestamptz),departed=case when departed>${at}::timestamptz then departed end` : sql`departed=greatest(departed,${at}::timestamptz)`} where session_id=${session} and identity=${id}`,
    );
  }

  async joinCurrentSession(
    liveTrainingId: UUIDType,
    language: SupportedLanguages | undefined,
    currentUser: CurrentUserType,
  ): Promise<JoinLiveTrainingSessionResponse> {
    const liveTraining = await this.liveTrainingService.getLiveTraining(
      liveTrainingId,
      language ?? SUPPORTED_LANGUAGES.EN,
      currentUser,
    );
    const currentSession =
      await this.liveTrainingSessionsRepository.getCurrentSessionRow(liveTrainingId);

    if (!currentSession) {
      throw new NotFoundException("liveTraining.errors.sessionNotFound");
    }

    if (liveTraining.deliveryType !== LIVE_TRAINING_DELIVERY_TYPES.ONLINE) {
      throw new BadRequestException("liveTraining.errors.onlineSessionRequired");
    }

    const session = await this.liveTrainingSessionsRepository.getSessionRoomRow(
      liveTrainingId,
      currentSession.id,
    );

    if (!session?.livekitRoomName && !session?.conference) {
      throw new BadRequestException("liveTraining.errors.liveKitRoomNotAvailable");
    }

    const config = await this.env.conference();
    const external = session.conference;
    if (
      !external?.provider &&
      (external ? !config.plugnmeet || external.origin !== config.origin : !config.livekit)
    )
      throw new BadRequestException("conference.disabled");
    if (session.livekitRoomName)
      await this.assertRoomHasCapacity(session.livekitRoomName, liveTraining.maxParticipants);

    const user = await this.liveTrainingSessionsRepository.getUserDisplayRow(currentUser.userId);

    if (!user) {
      throw new NotFoundException("liveTraining.errors.userNotFound");
    }

    const role = this.getParticipantRole(liveTraining, currentUser);
    const teacher =
      role === LIVE_TRAINING_PARTICIPANT_ROLES.HOST &&
      currentUser.roleSlugs.includes(SYSTEM_ROLE_SLUGS.TRAINER);
    const label = currentUser.roleSlugs.includes(SYSTEM_ROLE_SLUGS.ADMIN)
      ? "مدیر"
      : teacher
        ? "استاد"
        : currentUser.roleSlugs.includes(SYSTEM_ROLE_SLUGS.CONTENT_CREATOR)
          ? "اپراتور"
          : role === LIVE_TRAINING_PARTICIPANT_ROLES.HOST
            ? "میزبان"
            : currentUser.roleSlugs.includes(SYSTEM_ROLE_SLUGS.STUDENT)
              ? "دانشجو"
              : "ناظر";
    const displayName = [user.fullName, "(" + label + ")"].filter(Boolean).join(" ");
    if (external) {
      const moderator =
        role === LIVE_TRAINING_PARTICIPANT_ROLES.HOST ||
        role === LIVE_TRAINING_PARTICIPANT_ROLES.ADMIN;
      if (external.provider) {
        const link = await hosted.enter(
          config,
          external,
          user.id,
          displayName,
          moderator,
          currentUser.email,
        );
        await this.liveTrainingSessionsRepository.upsertParticipant({
          liveTrainingSessionId: currentSession.id,
          liveTrainingId,
          userId: user.id,
          role,
          livekitIdentity: link.identity,
        });
        return {
          provider: external.provider,
          sessionId: currentSession.id,
          token: "",
          livekitUrl: link.url,
          identity: user.id,
          role,
          viewerPermissions: liveTraining.settings.viewerPermissions,
        };
      }
      const result = await call(
        config,
        "room/getJoinToken",
        joinPayload(
          external.room,
          user.id,
          displayName || user.id,
          moderator,
          external.webinar,
          liveTraining.settings.viewerPermissions,
        ),
      );
      if (!result.token) throw new BadGatewayException("conference.unavailable");
      await this.liveTrainingSessionsRepository.upsertParticipant({
        liveTrainingSessionId: currentSession.id,
        liveTrainingId,
        userId: user.id,
        role,
        livekitIdentity: user.id,
      });
      return {
        provider: "plugnmeet",
        sessionId: currentSession.id,
        token: result.token,
        livekitUrl: external.origin,
        identity: user.id,
        role,
        viewerPermissions: liveTraining.settings.viewerPermissions,
      };
    }
    if (!session.livekitRoomName) throw new BadRequestException("conference.disabled");
    const identity = this.liveKitService.buildParticipantIdentity(currentSession.id, user.id);
    const canManageSession = this.canManageSession(liveTraining, currentUser);
    const webinar =
      (liveTraining.metadata as Record<string, unknown> | undefined)?.webinar === true;
    const token = await this.liveKitService.createParticipantToken({
      roomName: session.livekitRoomName,
      identity,
      displayName,
      metadata: {
        liveTrainingId,
        sessionId: currentSession.id,
        userId: user.id,
        role,
      },
      attributes: { userId: user.id, ...(teacher ? { teachingRole: "trainer" } : {}) },
      canPublishAudio:
        canManageSession || (!webinar && liveTraining.settings.viewerPermissions.microphoneEnabled),
      canPublishVideo:
        canManageSession || (!webinar && liveTraining.settings.viewerPermissions.cameraEnabled),
      canPublishScreenShare: canManageSession,
    });

    await this.liveTrainingSessionsRepository.upsertParticipant({
      liveTrainingSessionId: currentSession.id,
      liveTrainingId,
      userId: currentUser.userId,
      role,
      livekitIdentity: identity,
    });

    return {
      sessionId: currentSession.id,
      livekitUrl: token.url,
      token: token.token,
      identity: token.identity,
      role,
      viewerPermissions: liveTraining.settings.viewerPermissions,
    };
  }

  async getParticipantProfilePictures(
    liveTrainingId: UUIDType,
    language: SupportedLanguages | undefined,
    currentUser: CurrentUserType,
  ) {
    await this.liveTrainingService.getLiveTraining(
      liveTrainingId,
      language ?? SUPPORTED_LANGUAGES.EN,
      currentUser,
    );
    const currentSession =
      await this.liveTrainingSessionsRepository.getCurrentSessionRow(liveTrainingId);

    if (!currentSession) {
      return [];
    }

    const participants = await this.liveTrainingSessionsRepository.getParticipantRows(
      liveTrainingId,
      currentSession.id,
      this.isGroupManagerScoped(currentUser) ? currentUser.userId : undefined,
    );

    return Promise.all(
      participants.map(async (participant) => ({
        userId: participant.userId,
        profilePictureUrl: await this.getProfilePictureUrl(participant.avatarReference),
      })),
    );
  }

  private async startOfflineSession(
    liveTrainingId: UUIDType,
    language: SupportedLanguages,
    currentUser: CurrentUserType,
    calendarEventId: UUIDType,
  ) {
    const session = await this.liveTrainingSessionsRepository.createWaitingSession({
      liveTrainingId,
      startedByUserId: currentUser.userId,
    });

    await this.liveTrainingSessionsRepository.activateLiveTrainingSession({
      liveTrainingId,
      sessionId: session.id,
      calendarEventId,
      roomName: null,
      roomSid: null,
    });
    await this.liveTrainingSessionsRepository.markSessionActive(session.id);
    await this.publishSessionEvent(LIVE_TRAINING_SESSION_STATUSES.ACTIVE, {
      id: session.id,
      liveTrainingId,
      tenantId: currentUser.tenantId,
    });

    const sessionRow = await this.liveTrainingSessionsRepository.getSessionRow(
      liveTrainingId,
      session.id,
    );

    if (!sessionRow) {
      throw new NotFoundException("liveTraining.errors.sessionNotFound");
    }

    await this.publishSessionStartActivity({
      liveTrainingId,
      sessionId: session.id,
      language,
      currentUser,
      deliveryType: LIVE_TRAINING_DELIVERY_TYPES.OFFLINE,
      startedAt: sessionRow.startedAt ?? new Date().toISOString(),
    });
    await this.liveTrainingAnnouncementsService.publishStartedNotification(
      liveTrainingId,
      currentUser,
    );

    return this.mapSessionSummary(sessionRow);
  }

  private async assertRoomHasCapacity(roomName: string, maxParticipants: number) {
    const participantCount = await this.liveKitService.getParticipantCount(roomName);

    if (participantCount >= maxParticipants) {
      throw new BadRequestException("liveTraining.errors.maxParticipantsReached");
    }
  }

  private async assertMaxParallelSessionsAvailable() {
    const [maxParallelSessions, currentSessionCount] = await Promise.all([
      this.settingsService.getLiveTrainingMaxParallelSessions(),
      this.liveTrainingSessionsRepository.countCurrentSessions(),
    ]);

    if (currentSessionCount >= maxParallelSessions) {
      throw new BadRequestException("liveTraining.errors.maxParallelSessionsReached");
    }
  }

  async emergencyEnd(liveTrainingId: UUIDType, sessionId: UUIDType, actor: CurrentUserType) {
    if (!actor.roleSlugs.includes(SYSTEM_ROLE_SLUGS.ADMIN)) throw new ForbiddenException();
    const training = await this.liveTrainingService.getLiveTraining(
      liveTrainingId,
      SUPPORTED_LANGUAGES.EN,
      actor,
    );
    return this.tenantDbRunner.transaction(async () => {
      const current = await this.lockSession(sessionId);
      if (!current || current.liveTrainingId !== liveTrainingId || current.endedAt)
        throw new NotFoundException();
      const result = await this.finishSession({
        liveTrainingId,
        sessionId,
        liveTraining: training,
        language: SUPPORTED_LANGUAGES.EN,
        currentUser: actor,
        remoteEndedAt: new Date().toISOString(),
        emergency: true,
      });
      await this.db.execute(
        sql`update live_training_sessions set end_reason='emergency' where id=${sessionId}`,
      );
      return result;
    });
  }
  async endSession(
    liveTrainingId: UUIDType,
    sessionId: UUIDType,
    language: SupportedLanguages | undefined,
    currentUser: CurrentUserType,
  ): Promise<LiveTrainingSessionSummary> {
    const liveTraining = await this.liveTrainingService.getLiveTraining(
      liveTrainingId,
      language ?? SUPPORTED_LANGUAGES.EN,
      currentUser,
    );

    this.assertCanManageSession(liveTraining, currentUser);

    return this.finishSession({
      liveTrainingId,
      sessionId,
      language: language ?? SUPPORTED_LANGUAGES.EN,
      currentUser,
      liveTraining,
    });
  }

  private async finishSession(input: {
    emergency?: boolean;
    remoteEndedAt?: string;
    liveTrainingId: UUIDType;
    sessionId: UUIDType;
    language: SupportedLanguages;
    currentUser: CurrentUserType;
    liveTraining: {
      calendarEventId: UUIDType;
      deliveryType: LiveTrainingDeliveryType;
    };
  }): Promise<LiveTrainingSessionSummary> {
    const { currentUser, language, liveTraining, liveTrainingId, sessionId } = input;
    const session = await this.liveTrainingSessionsRepository.getSessionRoomRow(
      liveTrainingId,
      sessionId,
    );

    if (!session) {
      throw new NotFoundException("liveTraining.errors.sessionNotFound");
    }

    if (session.status === LIVE_TRAINING_SESSION_STATUSES.ENDED) {
      const endedSession = await this.liveTrainingSessionsRepository.getSessionRow(
        liveTrainingId,
        sessionId,
      );

      if (!endedSession) {
        throw new NotFoundException("liveTraining.errors.sessionNotFound");
      }

      return this.mapSessionSummary(endedSession);
    }

    if (session.status === LIVE_TRAINING_SESSION_STATUSES.FAILED) {
      throw new BadRequestException("liveTraining.errors.sessionAlreadyFinished");
    }

    if (session.conference && !input.remoteEndedAt) {
      const config = await this.env.conference();
      if (session.conference.provider) {
        await this.syncHosted(liveTrainingId, sessionId, session.conference).catch(() => undefined);
        await hosted.stop(config, session.conference);
      } else {
        if (config.origin !== session.conference.origin)
          throw new BadRequestException("conference.disabled");
        await call(config, "room/endRoom", { room_id: session.conference.room });
      }
      return this.tenantDbRunner.transaction(async () => {
        await this.lockSession(sessionId);
        return this.finishSession({ ...input, remoteEndedAt: new Date().toISOString() });
      });
    }
    const endedAt = input.remoteEndedAt ?? new Date().toISOString();
    const closedIntervals =
      await this.liveTrainingSessionsRepository.closeAllOpenAttendanceIntervals(
        sessionId,
        endedAt,
        LIVE_TRAINING_SESSION_STATUSES.ENDED,
      );

    for (const interval of closedIntervals) {
      await this.liveTrainingSessionsRepository.updateParticipantAfterLeave(
        interval.participantId,
        this.getAttendedSeconds(interval.joinedAt, endedAt),
        endedAt,
      );
    }

    if (session.livekitRoomName && !input.emergency) {
      await this.liveKitService.deleteRoom(session.livekitRoomName);
    }

    await this.liveTrainingSessionsRepository.finishSessionAndLiveTraining({
      liveTrainingId,
      sessionId,
      calendarEventId: liveTraining.calendarEventId,
      endedByUserId: currentUser.userId,
      endedAt,
    });
    await this.liveTrainingSessionsRepository.updateSessionCounters(sessionId);
    if (!input.emergency)
      await this.markLinkedLiveLessonsCompleted({
        liveTrainingId,
        deliveryType: liveTraining.deliveryType,
        completedAt: endedAt,
        currentUser,
      });
    await this.publishSessionEvent(LIVE_TRAINING_SESSION_STATUSES.ENDED, {
      id: sessionId,
      liveTrainingId,
      tenantId: currentUser.tenantId,
    });
    await this.publishSessionEndActivity({
      liveTrainingId,
      sessionId,
      language,
      currentUser,
      deliveryType: liveTraining.deliveryType,
      endedAt,
      endReason: LIVE_TRAINING_SESSION_STATUSES.ENDED,
    });
    await this.liveTrainingAnnouncementsService.publishEndedNotification(
      liveTrainingId,
      currentUser,
    );

    const endedSession = await this.liveTrainingSessionsRepository.getSessionRow(
      liveTrainingId,
      sessionId,
    );

    if (!endedSession) {
      throw new NotFoundException("liveTraining.errors.sessionNotFound");
    }

    return this.mapSessionSummary(endedSession);
  }

  private async lockSession(id: UUIDType) {
    return (
      await this.db
        .select()
        .from(liveTrainingSessions)
        .where(eq(liveTrainingSessions.id, id))
        .for("update")
    )[0];
  }

  async externalEvent(body: string, token: string) {
    let event: {
      event: string;
      createdAt: number;
      room?: { room_id: string; sid: string };
      participant?: { identity?: string; user_id?: string; sid?: string };
    };
    try {
      event = JSON.parse(body);
    } catch {
      throw new BadRequestException();
    }
    const id = event?.room?.room_id?.match(
      /^nl-([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/i,
    )?.[1];
    if (!id) throw new BadRequestException();
    const context = await this.liveTrainingSessionsRepository.externalTenant(id);
    if (!context) throw new ForbiddenException();
    await this.tenantDbRunner.runWithTenantTransaction(context.tenantId, async () => {
      const config = await this.env.conference();
      verifyHook(config, body, token);
      const session = await this.lockSession(id);
      if (!session || session.endedAt) return;
      const external = (
        await this.liveTrainingSessionsRepository.getSessionRoomRow(context.liveTrainingId, id)
      )?.conference;
      if (
        !external ||
        external.origin !== config.origin ||
        external.room !== event.room?.room_id ||
        external.sid !== event.room.sid
      )
        throw new ForbiddenException();
      const timestamp = Number(event.createdAt) * 1000;
      if (
        !Number.isFinite(timestamp) ||
        timestamp > Date.now() + 60000 ||
        timestamp < Date.parse(session.startedAt ?? "") - 60000
      )
        throw new BadRequestException();
      const at = new Date(timestamp).toISOString();
      if (event.event === "session_ended") {
        const actor =
          session.startedByUserId &&
          (await this.liveTrainingSessionsRepository.getActorUserRow(session.startedByUserId));
        const [training] = await this.db
          .select({
            calendarEventId: liveTrainings.calendarEventId,
            deliveryType: liveTrainings.deliveryType,
          })
          .from(liveTrainings)
          .where(eq(liveTrainings.id, session.liveTrainingId));
        if (actor && training)
          await this.finishSession({
            liveTrainingId: session.liveTrainingId,
            sessionId: id,
            currentUser: actor,
            language: SUPPORTED_LANGUAGES.EN,
            liveTraining: training,
            remoteEndedAt: at,
          });
        return;
      }
      if (!["participant_joined", "participant_left"].includes(event.event)) return;
      const uid = event.participant?.user_id ?? event.participant?.identity;
      if (uid?.startsWith("guest-"))
        return this.visit(
          id,
          uid,
          event.event === "participant_joined",
          new Date(timestamp).toISOString(),
        );
      if (!uid || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(uid)) return;
      const [person] = await this.db
        .select()
        .from(liveTrainingSessionParticipants)
        .where(
          and(
            eq(liveTrainingSessionParticipants.liveTrainingSessionId, id),
            eq(liveTrainingSessionParticipants.userId, uid),
          ),
        );
      if (!person) return;
      const last = (
        session.metadata as {
          timeline?: Record<string, { time: number; sid?: string; joined: boolean }>;
        }
      ).timeline?.[uid];
      const joining = event.event === "participant_joined",
        sid = event.participant?.sid;
      if (
        last &&
        (timestamp < last.time ||
          (last.time === timestamp && (!last.joined || joining)) ||
          (!joining && last.sid && sid && last.sid !== sid))
      )
        return;
      const repo = this.liveTrainingSessionsRepository;
      const open = await repo.findOpenAttendanceInterval(id, uid);
      if (joining && !open) {
        await repo.markSessionActive(id);
        await repo.insertAttendanceInterval({
          liveTrainingSessionParticipantId: person.id,
          liveTrainingSessionId: id,
          liveTrainingId: session.liveTrainingId,
          userId: uid,
          joinedAt: at,
          livekitParticipantSid: sid ?? null,
        });
        await repo.updateParticipantAfterJoin(person.id, at);
      } else if (!joining && open) {
        const closed = await repo.closeOpenAttendanceInterval({
          liveTrainingSessionId: id,
          userId: uid,
          leftAt: at,
          disconnectReason: event.event,
        });
        if (closed)
          await repo.updateParticipantAfterLeave(
            person.id,
            this.getAttendedSeconds(closed.joinedAt, at),
            at,
          );
      }
      await this.db
        .update(liveTrainingSessions)
        .set({
          metadata: sql`jsonb_set(${liveTrainingSessions.metadata},'{timeline}',coalesce(${liveTrainingSessions.metadata}->'timeline','{}'::jsonb)||${JSON.stringify({ [uid]: { time: timestamp, sid, joined: joining } })}::text::jsonb)`,
        })
        .where(eq(liveTrainingSessions.id, id));
      await repo.updateSessionCounters(id);
      await this.publishSessionEvent(event.event, context, uid);
    });
  }

  async conferenceFiles(
    trainingId: UUIDType,
    sessionId: UUIDType,
    actor: CurrentUserType,
    input: { kind: "recording" | "artifact"; offset: number; id?: string },
  ) {
    const training = await this.liveTrainingService.getLiveTraining(
      trainingId,
      SUPPORTED_LANGUAGES.EN,
      actor,
    );
    if (
      this.isGroupManagerScoped(actor) ||
      this.getParticipantRole(training, actor) === LIVE_TRAINING_PARTICIPANT_ROLES.OBSERVER
    )
      throw new ForbiddenException();
    const info = (
      await this.liveTrainingSessionsRepository.getSessionRoomRow(trainingId, sessionId)
    )?.conference;
    const c = await this.env.conference();
    if (info?.provider) return hosted.materials(c, info, input.kind, input.offset, input.id);
    if (!info || c.origin !== info.origin) throw new BadRequestException("conference.disabled");
    if (input.id)
      return {
        files: [],
        url: await fileLink(c, info.room, info.sid, input.kind, input.offset, input.id),
      };
    return { files: await providerFiles(c, info.room, info.sid, input.kind, input.offset) };
  }

  async handleLiveKitWebhook(input: HandleLiveKitWebhookInput) {
    const event = await this.receiveLiveKitWebhook(input);
    const roomName = this.getWebhookRoomName(event);

    if (!roomName) return event;

    const sessionTenant =
      await this.liveTrainingSessionsRepository.getSessionTenantByRoomName(roomName);

    if (!sessionTenant) return event;

    if (input.requestTenantId && sessionTenant.tenantId !== input.requestTenantId) {
      this.logger.warn(
        `LiveKit webhook tenant mismatch: ${JSON.stringify({
          requestTenantId: input.requestTenantId,
          sessionTenantId: sessionTenant.tenantId,
          roomName,
          event: event.event,
        })}`,
      );

      return event;
    }

    await this.tenantDbRunner.runWithTenant(sessionTenant.tenantId, async () => {
      await this.processLiveKitWebhookEvent(event, sessionTenant);
    });

    return event;
  }

  private async receiveLiveKitWebhook(input: HandleLiveKitWebhookInput) {
    if (!input.requestTenantId) {
      return this.liveKitService.receiveWebhook(input.body, input.authorizationHeader);
    }

    return this.tenantDbRunner.runWithTenant(input.requestTenantId, () =>
      this.liveKitService.receiveWebhook(input.body, input.authorizationHeader),
    );
  }

  private async processLiveKitWebhookEvent(
    event: WebhookEvent,
    sessionTenant: { id: UUIDType; liveTrainingId: UUIDType; tenantId: UUIDType },
  ) {
    const eventName = event.event;
    const guest = event.participant?.identity;
    if (
      guest?.startsWith("guest-") &&
      (eventName === "participant_joined" || eventName === "participant_left")
    )
      return this.visit(
        sessionTenant.id,
        guest,
        eventName === "participant_joined",
        this.getWebhookTimestamp(event),
      );

    if (eventName === LIVEKIT_WEBHOOK_EVENTS.PARTICIPANT_JOINED) {
      await this.handleParticipantJoined(event, sessionTenant);
      return;
    }

    if (
      eventName === LIVEKIT_WEBHOOK_EVENTS.PARTICIPANT_LEFT ||
      eventName === LIVEKIT_WEBHOOK_EVENTS.PARTICIPANT_CONNECTION_ABORTED
    ) {
      await this.handleParticipantLeft(event, sessionTenant);
      return;
    }

    if (eventName === LIVEKIT_WEBHOOK_EVENTS.ROOM_FINISHED) {
      await this.handleRoomFinished(event, sessionTenant);
    }
  }

  private async handleParticipantJoined(
    event: WebhookEvent,
    sessionTenant: { id: UUIDType; liveTrainingId: UUIDType; tenantId: UUIDType },
  ) {
    const participant = this.getWebhookParticipant(event);
    const identity = participant?.identity;
    const userId = this.getUserIdFromIdentity(identity);

    if (!identity || !userId) return;

    const participantRow = await this.liveTrainingSessionsRepository.upsertWebhookParticipant({
      liveTrainingSessionId: sessionTenant.id,
      liveTrainingId: sessionTenant.liveTrainingId,
      userId,
      role: this.getWebhookParticipantRole(participant?.metadata),
      livekitIdentity: identity,
    });

    if (!participantRow) return;

    const joinedAt = this.getWebhookTimestamp(event);
    const openAttendanceInterval =
      await this.liveTrainingSessionsRepository.findOpenAttendanceInterval(
        sessionTenant.id,
        userId,
      );

    await this.liveTrainingSessionsRepository.markSessionActive(sessionTenant.id);

    if (!openAttendanceInterval) {
      await this.liveTrainingSessionsRepository.insertAttendanceInterval({
        liveTrainingSessionParticipantId: participantRow.id,
        liveTrainingSessionId: sessionTenant.id,
        liveTrainingId: sessionTenant.liveTrainingId,
        userId,
        joinedAt,
        livekitParticipantSid: participant.sid ?? null,
      });
      await this.liveTrainingSessionsRepository.updateParticipantAfterJoin(
        participantRow.id,
        joinedAt,
      );
    }

    await this.liveTrainingSessionsRepository.updateSessionCounters(sessionTenant.id);
    await this.publishSessionEvent(event.event, sessionTenant, userId);
  }

  private async handleParticipantLeft(
    event: WebhookEvent,
    sessionTenant: { id: UUIDType; liveTrainingId: UUIDType; tenantId: UUIDType },
  ) {
    const participant = this.getWebhookParticipant(event);
    const userId = this.getUserIdFromIdentity(participant?.identity);

    if (!userId) return;

    const leftAt = this.getWebhookTimestamp(event);
    const closedInterval = await this.liveTrainingSessionsRepository.closeOpenAttendanceInterval({
      liveTrainingSessionId: sessionTenant.id,
      userId,
      leftAt,
      disconnectReason: event.event,
    });

    if (closedInterval) {
      await this.liveTrainingSessionsRepository.updateParticipantAfterLeave(
        closedInterval.participantId,
        this.getAttendedSeconds(closedInterval.joinedAt, leftAt),
        leftAt,
      );
    }

    await this.liveTrainingSessionsRepository.updateSessionCounters(sessionTenant.id);
    const participantRole = await this.liveTrainingSessionsRepository.getParticipantRole(
      sessionTenant.id,
      userId,
    );
    const openHostCount =
      participantRole === LIVE_TRAINING_PARTICIPANT_ROLES.HOST ||
      participantRole === LIVE_TRAINING_PARTICIPANT_ROLES.ADMIN
        ? await this.liveTrainingSessionsRepository.countOpenHostAttendanceIntervals(
            sessionTenant.id,
          )
        : 1;

    await this.publishSessionEvent(event.event, sessionTenant, userId);

    if (
      (participantRole === LIVE_TRAINING_PARTICIPANT_ROLES.HOST ||
        participantRole === LIVE_TRAINING_PARTICIPANT_ROLES.ADMIN) &&
      openHostCount === 0
    ) {
      await this.finishSessionAfterLastHostLeft(sessionTenant, userId);
    }
  }

  private async finishSessionAfterLastHostLeft(
    sessionTenant: { id: UUIDType; liveTrainingId: UUIDType; tenantId: UUIDType },
    userId: UUIDType,
  ) {
    const actor = await this.liveTrainingSessionsRepository.getActorUserRow(userId);

    if (!actor) return;

    const liveTraining = await this.liveTrainingService.getLiveTraining(
      sessionTenant.liveTrainingId,
      SUPPORTED_LANGUAGES.EN,
      actor,
    );

    await this.finishSession({
      liveTrainingId: sessionTenant.liveTrainingId,
      sessionId: sessionTenant.id,
      language: SUPPORTED_LANGUAGES.EN,
      currentUser: actor,
      liveTraining,
    });
  }

  private async handleRoomFinished(
    event: WebhookEvent,
    sessionTenant: { id: UUIDType; liveTrainingId: UUIDType; tenantId: UUIDType },
  ) {
    const currentSession = await this.liveTrainingSessionsRepository.getSessionRow(
      sessionTenant.liveTrainingId,
      sessionTenant.id,
    );

    if (currentSession?.status === LIVE_TRAINING_SESSION_STATUSES.ENDED) {
      return;
    }

    const endedAt = this.getWebhookTimestamp(event);
    const closedIntervals =
      await this.liveTrainingSessionsRepository.closeAllOpenAttendanceIntervals(
        sessionTenant.id,
        endedAt,
        UNEXPECTED_ROOM_FINISHED_REASON,
      );

    for (const interval of closedIntervals) {
      await this.liveTrainingSessionsRepository.updateParticipantAfterLeave(
        interval.participantId,
        this.getAttendedSeconds(interval.joinedAt, endedAt),
        endedAt,
      );
    }

    await this.liveTrainingSessionsRepository.failSessionAndEndLiveTraining({
      liveTrainingId: sessionTenant.liveTrainingId,
      sessionId: sessionTenant.id,
      reason: UNEXPECTED_ROOM_FINISHED_REASON,
    });
    await this.liveTrainingSessionsRepository.updateSessionCounters(sessionTenant.id);
    await this.publishSessionEvent(event.event, sessionTenant);

    const failedSession = await this.liveTrainingSessionsRepository.getSessionRow(
      sessionTenant.liveTrainingId,
      sessionTenant.id,
    );

    if (failedSession?.startedByUserId) {
      const actor = await this.liveTrainingSessionsRepository.getActorUserRow(
        failedSession.startedByUserId,
      );

      if (actor) {
        await this.publishSessionFailActivity({
          liveTrainingId: sessionTenant.liveTrainingId,
          sessionId: sessionTenant.id,
          actor,
          endedAt,
          endReason: UNEXPECTED_ROOM_FINISHED_REASON,
        });
      }
    }
  }

  private async publishSessionStartActivity(input: {
    liveTrainingId: UUIDType;
    sessionId: UUIDType;
    language: SupportedLanguages;
    currentUser: CurrentUserType;
    deliveryType: LiveTrainingDeliveryType;
    startedAt: string;
  }) {
    const liveTraining = await this.liveTrainingService.buildLiveTrainingActivitySnapshot(
      input.liveTrainingId,
      input.language,
    );

    await this.outboxPublisher.publish(
      new StartLiveTrainingSessionEvent({
        liveTrainingId: input.liveTrainingId,
        sessionId: input.sessionId,
        actor: input.currentUser,
        liveTraining,
        context: {
          sessionAction: "started",
          deliveryType: input.deliveryType,
          startedAt: input.startedAt,
        },
      }),
    );
  }

  private async publishSessionEndActivity(input: {
    liveTrainingId: UUIDType;
    sessionId: UUIDType;
    language: SupportedLanguages;
    currentUser: CurrentUserType;
    deliveryType: LiveTrainingDeliveryType;
    endedAt: string;
    endReason: string;
  }) {
    const liveTraining = await this.liveTrainingService.buildLiveTrainingActivitySnapshot(
      input.liveTrainingId,
      input.language,
    );

    await this.outboxPublisher.publish(
      new EndLiveTrainingSessionEvent({
        liveTrainingId: input.liveTrainingId,
        sessionId: input.sessionId,
        actor: input.currentUser,
        liveTraining,
        context: {
          sessionAction: "ended",
          deliveryType: input.deliveryType,
          endedAt: input.endedAt,
          endReason: input.endReason,
        },
      }),
    );
  }

  private async publishSessionFailActivity(input: {
    liveTrainingId: UUIDType;
    sessionId: UUIDType;
    actor: ActorUserType;
    endedAt: string;
    endReason: string;
  }) {
    const liveTraining = await this.getActivitySnapshotOrNull(
      input.liveTrainingId,
      SUPPORTED_LANGUAGES.EN,
    );

    await this.outboxPublisher.publish(
      new FailLiveTrainingSessionEvent({
        liveTrainingId: input.liveTrainingId,
        sessionId: input.sessionId,
        actor: input.actor,
        liveTraining,
        context: {
          sessionAction: "failed",
          endedAt: input.endedAt,
          endReason: input.endReason,
        },
      }),
    );
  }

  private async getActivitySnapshotOrNull(
    liveTrainingId: UUIDType,
    language: SupportedLanguages,
  ): Promise<LiveTrainingActivityLogSnapshot | null> {
    try {
      return await this.liveTrainingService.buildLiveTrainingActivitySnapshot(
        liveTrainingId,
        language,
      );
    } catch {
      return null;
    }
  }

  private publishSessionEvent(
    eventName: string,
    sessionTenant: { id: UUIDType; liveTrainingId: UUIDType; tenantId: UUIDType },
    userId?: UUIDType,
  ): void {
    const payload = {
      liveTrainingId: sessionTenant.liveTrainingId,
      sessionId: sessionTenant.id,
      tenantId: sessionTenant.tenantId,
      eventName,
      userId,
    };

    this.realtimePublisher.emitToRoom(
      LIVE_TRAINING_SESSION_SOCKET_EVENT,
      getLiveTrainingRoomName(sessionTenant.liveTrainingId),
      payload,
    );

    if (INVALIDATING_SESSION_STATUSES.has(eventName)) {
      this.realtimePublisher.emitToAll(LIVE_TRAINING_INVALIDATE_SOCKET_EVENT, payload);
    }
  }

  private assertCanManageSession(
    liveTraining: {
      authorId: UUIDType;
      hostIds: UUIDType[];
    },
    currentUser: CurrentUserType,
  ) {
    if (this.canManageSession(liveTraining, currentUser)) return;

    throw new NotFoundException("liveTraining.errors.notFound");
  }

  private assertCanViewSessionData(
    liveTraining: {
      authorId: UUIDType;
      hostIds: UUIDType[];
    },
    currentUser: CurrentUserType,
  ) {
    if (
      this.canManageSession(liveTraining, currentUser) ||
      (currentUser.permissions.includes(PERMISSIONS.LIVE_TRAINING_STATISTICS) &&
        currentUser.roleSlugs.includes(SYSTEM_ROLE_SLUGS.ADMIN)) ||
      currentUser.permissions.includes(PERMISSIONS.MANAGED_GROUP_RESULTS_READ)
    ) {
      return;
    }

    throw new NotFoundException("liveTraining.errors.notFound");
  }

  private isGroupManagerScoped(currentUser: CurrentUserType) {
    return shouldApplyGroupManagerScope(currentUser, [
      PERMISSIONS.LIVE_TRAINING_READ,
      PERMISSIONS.LIVE_TRAINING_STATISTICS,
    ]);
  }

  private canManageSession(
    liveTraining: {
      authorId: UUIDType;
      hostIds: UUIDType[];
    },
    currentUser: CurrentUserType,
  ) {
    return (
      (liveTraining.authorId === currentUser.userId &&
        currentUser.permissions.includes(PERMISSIONS.LIVE_TRAINING_START)) ||
      ((currentUser.roleSlugs.includes(SYSTEM_ROLE_SLUGS.TRAINER) ||
        currentUser.roleSlugs.includes(SYSTEM_ROLE_SLUGS.CONTENT_CREATOR)) &&
        liveTraining.hostIds.includes(currentUser.userId)) ||
      currentUser.permissions.includes(PERMISSIONS.LIVE_TRAINING_UPDATE)
    );
  }

  private getParticipantRole(
    liveTraining: {
      authorId: UUIDType;
      hostIds: UUIDType[];
    },
    currentUser: CurrentUserType,
  ): LiveTrainingParticipantRole {
    if (currentUser.permissions.includes(PERMISSIONS.LIVE_TRAINING_UPDATE)) {
      return LIVE_TRAINING_PARTICIPANT_ROLES.ADMIN;
    }

    if (
      (liveTraining.authorId === currentUser.userId &&
        currentUser.permissions.includes(PERMISSIONS.LIVE_TRAINING_START)) ||
      ((currentUser.roleSlugs.includes(SYSTEM_ROLE_SLUGS.TRAINER) ||
        currentUser.roleSlugs.includes(SYSTEM_ROLE_SLUGS.CONTENT_CREATOR)) &&
        liveTraining.hostIds.includes(currentUser.userId))
    ) {
      return LIVE_TRAINING_PARTICIPANT_ROLES.HOST;
    }

    return LIVE_TRAINING_PARTICIPANT_ROLES.OBSERVER;
  }

  private async markLinkedLiveLessonsCompleted(input: {
    liveTrainingId: UUIDType;
    deliveryType: LiveTrainingDeliveryType;
    currentUser: CurrentUserType;
    completedAt: string;
  }) {
    let completionRows: LiveTrainingLessonCompletionRow[];

    if (input.deliveryType === LIVE_TRAINING_DELIVERY_TYPES.OFFLINE) {
      completionRows = await this.liveTrainingSessionsRepository.getOfflineLiveLessonCompletionRows(
        input.liveTrainingId,
      );
    } else {
      completionRows = await this.liveTrainingSessionsRepository.getOnlineLiveLessonCompletionRows(
        input.liveTrainingId,
      );
    }

    for (const row of completionRows) {
      await this.tenantDbRunner.transaction(async () => {
        await this.courseRepetitionService.lock(row.courseId, row.studentId, this.db);
        let learningStateId: string | null;
        try {
          learningStateId = await this.courseRepetitionService.resolveWritableState(
            row.courseId,
            row.studentId,
            row.learningStateId,
          );
        } catch (error) {
          if (error instanceof ConflictException) return;
          throw error;
        }
        if (learningStateId) {
          const [state] = await this.db
            .select()
            .from(courseLearningStates)
            .where(eq(courseLearningStates.id, learningStateId));
          if (state?.previousStateId && new Date(state.createdAt) > new Date(input.completedAt))
            return;
        }
        await courseLearningContext.run({ learningStateId }, () =>
          this.studentLessonProgressService.markLessonAsCompleted({
            id: row.lessonId,
            studentId: row.studentId,
            userPermissions: [PERMISSIONS.LEARNING_PROGRESS_UPDATE],
            actor: input.currentUser,
            language: row.language,
          }),
        );
      });
    }
  }

  private async mapSessionSummary(
    row: LiveTrainingSessionRow,
  ): Promise<LiveTrainingSessionSummary> {
    const [startedByProfilePictureUrl, endedByProfilePictureUrl] = await Promise.all([
      this.getProfilePictureUrl(row.startedByAvatarReference),
      this.getProfilePictureUrl(row.endedByAvatarReference),
    ]);

    return {
      id: row.id,
      provider: row.provider ?? undefined,
      status: row.status,
      startedAt: row.startedAt,
      endedAt: row.endedAt,
      startedByUserId: row.startedByUserId,
      endedByUserId: row.endedByUserId,
      startedBy: row.startedByUserId
        ? {
            id: row.startedByUserId,
            fullName: row.startedByFullName,
            profilePictureUrl: startedByProfilePictureUrl,
          }
        : null,
      endedBy: row.endedByUserId
        ? {
            id: row.endedByUserId,
            fullName: row.endedByFullName,
            profilePictureUrl: endedByProfilePictureUrl,
          }
        : null,
      activeParticipantCount:
        row.status === LIVE_TRAINING_SESSION_STATUSES.ENDED ||
        row.status === LIVE_TRAINING_SESSION_STATUSES.FAILED
          ? 0
          : row.activeParticipantCount,
      uniqueParticipantCount: row.uniqueParticipantCount,
      peakParticipantCount: row.peakParticipantCount,
      endReason: row.endReason,
    };
  }

  private async getProfilePictureUrl(avatarReference: string | null) {
    if (!avatarReference) return null;

    return this.fileService.getFileUrl(avatarReference, { quality: IMAGE_QUALITY.XXS });
  }

  private getWebhookRoomName(event: WebhookEvent) {
    return event.room?.name ?? null;
  }

  private getWebhookParticipant(event: WebhookEvent) {
    return event.participant ?? null;
  }

  private getWebhookParticipantRole(metadata: string | undefined): LiveTrainingParticipantRole {
    if (!metadata) return LIVE_TRAINING_PARTICIPANT_ROLES.OBSERVER;

    try {
      const parsed = JSON.parse(metadata) as { role?: unknown };
      const role = parsed.role;

      if (typeof role === "string" && this.isLiveTrainingParticipantRole(role)) {
        return role;
      }
    } catch {
      return LIVE_TRAINING_PARTICIPANT_ROLES.OBSERVER;
    }

    return LIVE_TRAINING_PARTICIPANT_ROLES.OBSERVER;
  }

  private isLiveTrainingParticipantRole(role: string): role is LiveTrainingParticipantRole {
    return LIVE_TRAINING_PARTICIPANT_ROLE_VALUES.includes(role as LiveTrainingParticipantRole);
  }

  private getUserIdFromIdentity(identity: string | undefined) {
    if (!identity) return null;

    const [prefix, sessionId, userId] = identity.split(LIVEKIT_IDENTITY_SEPARATOR);

    if (prefix !== "lt" || !sessionId || !userId) return null;

    return userId as UUIDType;
  }

  private getWebhookTimestamp(event: WebhookEvent) {
    const createdAt = event.createdAt;
    const numericTimestamp = Number(createdAt);
    const timestamp =
      numericTimestamp < 1_000_000_000_000 ? numericTimestamp * 1000 : numericTimestamp;

    return new Date(timestamp || Date.now()).toISOString();
  }

  private getAttendedSeconds(joinedAt: string, leftAt: string) {
    const seconds = Math.floor((new Date(leftAt).getTime() - new Date(joinedAt).getTime()) / 1000);

    return Math.max(seconds, 0);
  }
}
