import { Injectable } from "@nestjs/common";
import { ANNOUNCEMENT_SOURCE_TYPES, getCourseDiscussionThreadPath } from "@repo/shared";

import { getLocalizedUserMentionContentAnnouncement } from "src/course-chat/chat-mention-localizations/chat-mention-content-localization";
import { CourseChatRepository } from "src/course-chat/course-chat.repository";
import { DiscussionReplyNotificationService } from "src/discussion-notifications/discussion-reply-notification.service";
import { CourseChatReplyCreatedEvent } from "src/events/course-chat/course-chat-reply-created.event";
import { OutboxEventsHandler } from "src/outbox/outbox.decorators";

import type { CourseChatReplyCreatedData } from "src/events/course-chat/course-chat-reply-created.event";
import type { OutboxEventsHandlerOf } from "src/outbox/outbox.types";


@Injectable()
@OutboxEventsHandler(CourseChatReplyCreatedEvent)
export class DiscussionReplyNotificationHandler
  implements OutboxEventsHandlerOf<CourseChatReplyCreatedEvent>
{
  constructor(
    private readonly courseChatRepository: CourseChatRepository,
    private readonly discussionReplyNotificationService: DiscussionReplyNotificationService,
  ) {}

  async handleOutboxEvent(event: CourseChatReplyCreatedEvent) {
    await this.notifyAboutCourseReply(event.courseChatReplyCreatedData);
  }

  private async notifyAboutCourseReply(reply: CourseChatReplyCreatedData) {
    const { courseId, parentMessageId } = reply;
    const [thread, courseTitles] = await Promise.all([
      this.courseChatRepository.getMessageContext(parentMessageId),
      this.courseChatRepository.getLocalizedCourseTitles(courseId),
    ]);

    if (!thread || !courseTitles) return;

    await this.discussionReplyNotificationService.notifyParticipants(
      {
        threadId: thread.threadId,
        replyId: reply.messageId,
        actorUserId: reply.actorUserId,
        mentionedUserIds: reply.mentionedUserIds ?? [],
        content: getLocalizedUserMentionContentAnnouncement(courseTitles),
        sourceType: ANNOUNCEMENT_SOURCE_TYPES.COURSE_CHAT,
        sourceId: courseId,
        linkPath: getCourseDiscussionThreadPath(courseId, parentMessageId),
      },
      (userIds) => this.courseChatRepository.getDiscussionReaderIds(courseId, userIds),
    );
  }

}
