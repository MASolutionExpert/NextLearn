import type { RouteConfigEntry } from "@react-router/dev/routes";

export function routes(includeDevRoutes = false): RouteConfigEntry[] {
  return [
    {
      file: "modules/layout.tsx",
      children: [
        ...(includeDevRoutes
          ? [{ path: "design-system", file: "modules/DesignSystem/DesignSystem.page.tsx" }]
          : []),
        {
          path: "auth",
          file: "modules/Auth/Auth.layout.tsx",
          children: [
            { path: "login", index: true, file: "modules/Auth/Login.page.tsx" },
            { path: "register", file: "modules/Auth/Register.page.tsx" },
            { path: "create-new-password", file: "modules/Auth/CreateNewPassword.page.tsx" },
            { path: "password-recovery", file: "modules/Auth/PasswordRecovery.page.tsx" },
            { path: "magic-link", file: "modules/Auth/MagicLink.page.tsx" },
            { path: "mfa", file: "modules/Auth/MFA.page.tsx" },
            { path: "change-password", file: "modules/Auth/ForcedPasswordChange.page.tsx" },
          ],
        },
        { path: "guest", file: "modules/LiveTraining/Guest.page.tsx" },
        { path: "tenant-inactive", file: "modules/Errors/TenantInactive.page.tsx" },
        {
          path: "notifications/unsubscribe",
          file: "modules/Notifications/NotificationUnsubscribe.page.tsx",
        },
        { path: "oauth/connect", file: "modules/Auth/McpConsent.page.tsx" },
        {
          file: "modules/Navigation/NavigationWrapper.tsx",
          children: [
            {
              file: "modules/Dashboard/PublicDashboard.layout.tsx",
              children: [
                { path: "courses", file: "modules/Courses/Courses.page.tsx" },
                { path: "course/:id", file: "modules/Courses/CourseView/CourseView.page.tsx" },
                { path: "development-paths", file: "modules/LearningPaths/LearningPaths.page.tsx" },
                { path: "meetings", file: "modules/LiveTraining/Meetings.page.tsx" },
                { path: "calendar", file: "modules/Calendar/Calendar.page.tsx" },
                { path: "reports", file: "modules/Reports/Reports.page.tsx" },
                {
                  path: "live-training/:id/room",
                  id: "live-training-room",
                  file: "modules/LiveTraining/LiveTraining.page.tsx",
                },
                {
                  path: "live-training/:id",
                  id: "live-training-details",
                  file: "modules/LiveTraining/LiveTraining.page.tsx",
                },
                { path: "qa", file: "modules/QA/QA.page.tsx" },
                { path: "qa/new", file: "modules/QA/CreateQA.page.tsx" },
                { path: "qa/:id", file: "modules/QA/EditQA.page.tsx" },
                { path: "articles", file: "modules/Articles/Articles.page.tsx" },
                {
                  path: "articles/:articleId",
                  id: "article-details",
                  file: "modules/Articles/ArticleDetails.page.tsx",
                },
                {
                  path: "news/:newsId/edit",
                  id: "edit-news",
                  file: "modules/News/NewsForm.page.tsx",
                },
                { path: "news/add", id: "add-news", file: "modules/News/NewsForm.page.tsx" },
                { path: "news", file: "modules/News/News.page.tsx" },
                {
                  path: "news/:newsId",
                  id: "news-details",
                  file: "modules/News/NewsDetails.page.tsx",
                },
              ],
            },
            {
              file: "modules/Dashboard/UserDashboard.layout.tsx",
              children: [
                { index: true, file: "modules/Dashboard/IndexRedirect.page.tsx" },
                { path: "dashboard", file: "modules/Dashboard/Home/HomeDashboard.page.tsx" },
                { path: "assistant/:threadId?", file: "modules/Assistant/Assistant.page.tsx" },
                {
                  path: "helpdesk/tutorials/:key",
                  file: "modules/SelfOnboarding/SelfOnboardingTutorial.page.tsx",
                },
                {
                  path: "ai-mentor/practice/:id",
                  file: "modules/AiMentorPractice/AiMentorPractice.page.tsx",
                },
                {
                  path: "leaderboards",
                  file: "modules/Gamification/Leaderboard/Leaderboard.page.tsx",
                },
                { path: "forum", file: "modules/Forum/ForumTopics.page.tsx" },
                { path: "forum/topics/:topicId", file: "modules/Forum/ForumTopic.page.tsx" },
                { path: "forum/courses", file: "modules/Forum/ForumCourseDiscussionList.page.tsx" },
                {
                  path: "forum/courses/:courseId",
                  file: "modules/Forum/ForumCourseDiscussion.page.tsx",
                },
                { path: "quiz-grading", file: "modules/QuizGrading/QuizGradingQueue.page.tsx" },
                {
                  path: "quiz-grading/:answerId",
                  file: "modules/QuizGrading/QuizGradingAnswer.page.tsx",
                },
                { path: "notifications", file: "modules/Notifications/Notifications.page.tsx" },
                { path: "settings", file: "modules/Dashboard/Settings/Settings.page.tsx" },
                {
                  path: "provider-information",
                  file: "modules/ProviderInformation/ProviderInformation.page.tsx",
                },
                {
                  path: "articles/:articleId/edit",
                  id: "edit-article",
                  file: "modules/Articles/ArticleForm.page.tsx",
                },
                { path: "profile/:id", file: "modules/Profile/Profile.page.tsx" },
              ],
            },
            {
              path: "course/:courseId/lesson",
              file: "modules/Courses/Lesson/Lesson.layout.tsx",
              children: [{ path: ":lessonId", file: "modules/Courses/Lesson/Lesson.page.tsx" }],
            },
            {
              path: "admin",
              file: "modules/Admin/Admin.layout.tsx",
              children: [
                {
                  path: "courses",
                  index: true,
                  file: "modules/Admin/Courses/CoursesTableRedirect.page.tsx",
                },
                { path: "envs", file: "modules/Admin/Envs/LegacyEnvs.page.tsx" },
                {
                  path: "beta-courses/new",
                  file: "modules/Admin/AddCourse/CourseTypeSelector.page.tsx",
                },
                {
                  path: "beta-courses/new/standard",
                  file: "modules/Admin/AddCourse/AddCourse.tsx",
                  children: [
                    { path: "ai", file: "modules/CourseAuthoring/CourseAuthoringDraft.page.tsx" },
                  ],
                },
                {
                  path: "beta-courses/new/ai",
                  file: "modules/CourseAuthoring/CourseAuthoringDraftRedirect.page.tsx",
                },
                {
                  path: "courses/new-scorm",
                  file: "modules/Admin/Scorm/CreateNewScormCourse.page.tsx",
                },
                {
                  path: "courses/import-package",
                  file: "modules/Admin/AddCourse/NativeArchiveImport.page.tsx",
                },
                { path: "beta-courses/:id", file: "modules/Admin/EditCourse/EditCourse.tsx" },
                {
                  path: "beta-courses/:id/authoring",
                  file: "modules/CourseAuthoring/CourseAuthoring.page.tsx",
                },
                { path: "quizzes", file: "modules/Admin/Quizzes.page.tsx" },
                { path: "users", file: "modules/Admin/Users/Users.page.tsx" },
                {
                  path: "automations",
                  file: "modules/Admin/Automations/AutomationsWorkspace.page.tsx",
                },
                {
                  path: "automations/new",
                  id: "automation-new",
                  file: "modules/Admin/Automations/AutomationEditor.page.tsx",
                },
                {
                  path: "automations/:id",
                  id: "automation-editor",
                  file: "modules/Admin/Automations/AutomationEditor.page.tsx",
                },
                {
                  path: "automation-logs",
                  file: "modules/Admin/Automations/Workspace/LegacyAutomationLogs.page.tsx",
                },
                {
                  path: "email-templates",
                  file: "modules/Admin/Automations/Workspace/LegacyEmailTemplates.page.tsx",
                },
                {
                  path: "email-templates/defaults/:event",
                  id: "email-template-default",
                  file: "modules/Admin/EmailTemplates/EmailTemplateEditor.page.tsx",
                },
                {
                  path: "email-templates/:id",
                  id: "email-template-editor",
                  file: "modules/Admin/EmailTemplates/EmailTemplateEditor.page.tsx",
                },
                { path: "users/:id", file: "modules/Admin/Users/User.page.tsx" },
                { path: "users/new", file: "modules/Admin/Users/CreateNewUser.page.tsx" },
                { path: "categories", file: "modules/Admin/Categories/Categories.page.tsx" },
                { path: "categories/:id", file: "modules/Admin/Categories/Category.page.tsx" },
                {
                  path: "categories/new",
                  file: "modules/Admin/Categories/CreateNewCategory.page.tsx",
                },
                {
                  path: "gamification",
                  file: "modules/Admin/Gamification/GamificationAdmin.page.tsx",
                },
                {
                  path: "gamification/achievements/new",
                  id: "admin-achievement-new",
                  file: "modules/Admin/Gamification/AchievementForm.page.tsx",
                },
                {
                  path: "gamification/achievements/:id",
                  id: "admin-achievement-edit",
                  file: "modules/Admin/Gamification/AchievementForm.page.tsx",
                },
                { path: "groups", file: "modules/Admin/Groups/Groups.page.tsx" },
                { path: "groups/new", file: "modules/Admin/Groups/CreateGroup.page.tsx" },
                { path: "groups/:id", file: "modules/Admin/Groups/EditGroup.page.tsx" },
                {
                  path: "promotion-codes",
                  file: "modules/Admin/PromotionCodes/PromotionCodes.page.tsx",
                },
                {
                  path: "promotion-codes/new",
                  file: "modules/Admin/PromotionCodes/CreatePromotionCode.page.tsx",
                },
                {
                  path: "promotion-codes/:id",
                  file: "modules/Admin/PromotionCodes/PromotionCodeDetails.page.tsx",
                },
                { path: "activity-logs", file: "modules/ActivityLogs/ActivityLogs.page.tsx" },
                {
                  path: "ai-conversations",
                  file: "modules/Admin/AiConversations/AiConversations.page.tsx",
                },
                {
                  path: "ai-conversations/:threadId",
                  id: "admin-ai-conversation",
                  file: "modules/Admin/AiConversations/AiConversations.page.tsx",
                },
              ],
            },
            {
              path: "super-admin",
              file: "modules/SuperAdmin/SuperAdmin.layout.tsx",
              children: [
                { path: "tenants", index: true, file: "modules/SuperAdmin/Tenants.page.tsx" },
                { path: "tenants/new", file: "modules/SuperAdmin/CreateTenant.page.tsx" },
                { path: "tenants/:id", file: "modules/SuperAdmin/EditTenant.page.tsx" },
              ],
            },
          ],
        },
      ],
    },
  ];
}
