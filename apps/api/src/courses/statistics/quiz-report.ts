import { NotFoundException } from "@nestjs/common";
import { load } from "cheerio";
import { sql } from "drizzle-orm";
import { getRestrictedIdsSqlFragment } from "src/common/utils/restrictedIds";
import { currentLearningState } from "src/course-repetition/course-learning-state.sql";
import type { DatabasePg } from "src/common";
import type { CourseStatisticsLearnerScope } from "./course-statistics.types";

export type ReportOptions = {
  courseId: string;
  lessonId: string;
  groupId?: string;
  language: string;
  search?: string;
};
type Person = { id: string; name: string; legacy: number | null };
type Attempt = {
  id: string;
  learner: string;
  num: number;
  status: string;
  grading: string;
  result: string;
  percent: number | null;
  started: string;
  submitted: string | null;
  corrected: number | null;
};
type Question = { id: string; prompt: string; maximum: number };
type Answer = { attempt: string; question: string; answer: string | null; points: number | null };
type Change = {
  attempt: string;
  revision: number;
  editor: string;
  previous: number;
  original: number;
  grade: number;
  total: number;
  reason: string | null;
  changed: string;
};
type Meta = { title: string; total: number; language: string };
export type ReportSection = { title: string; columns: string[]; rows: (string | number)[][] };
const plain = (text: string) =>
  text.includes("<") || text.includes("&") ? load(text, null, false).text().trim() : text;

export async function readQuizReport(
  db: DatabasePg,
  tenant: string,
  scope: CourseStatisticsLearnerScope,
  opts: ReportOptions,
) {
  const { courseId, lessonId, language, search } = opts;
  const [meta] = await db.execute<Meta>(
    sql`select concat_ws(' / ',coalesce(c.title->>${language}::text,c.title->>c.base_language),coalesce(l.title->>${language}::text,l.title->>c.base_language)) title,a.total_grade total,a.base_language language from lessons l join chapters h on h.id=l.chapter_id join courses c on c.id=h.course_id join assessments a on a.lesson_id=l.id where c.id=${courseId} and l.id=${lessonId} and c.tenant_id=${tenant} and a.tenant_id=${tenant} and l.type='quiz'`,
  );
  if (!meta) throw new NotFoundException("adminCourseView.errors.notFound.lesson");
  const people = sql`select u.id,concat_ws(' ',u.first_name,u.last_name) as name from student_courses sc join users u on u.id=sc.student_id where sc.course_id=${courseId} and sc.tenant_id=${tenant} and sc.status='enrolled' and u.deleted_at is null ${getRestrictedIdsSqlFragment(scope.restricted, scope.userIds, sql`u.id`)} ${search?.trim() ? sql`and strpos(lower(concat_ws(' ',u.first_name,u.last_name)),lower(${search.trim()}::text))>0` : sql``}`;
  const attempts = sql`select t.id,t.learner_id learner,t.attempt_number num,t.submission_status status,t.grading_status grading,t.result,t.score_percentage::float percent,t.started_at started,t.submitted_at submitted,
(select r.grade::float from quiz_grade_revisions r where r.attempt_id=t.id and r.total_grade=a.total_grade order by revision desc limit 1) corrected
from assessment_attempts t join assessments a on a.id=t.assessment_id join roster p on p.id=t.learner_id where a.lesson_id=${lessonId} and t.tenant_id=${tenant} and ${currentLearningState(sql`t.learning_state_id`)}`;
  // One snapshot for counts, answers, and changes. Never select live drafts or answer keys.
  const [data] = await db.execute<{
    people: Person[] | null;
    attempts: Attempt[] | null;
    questions: Question[] | null;
    answers: Answer[] | null;
    changes: Change[] | null;
  }>(sql`
with roster as (${people}), tries as (${attempts}), questions as (
select q.id,q.display_order,coalesce(nullif(q.prompt->>${language}::text,''),nullif(q.prompt->>a.base_language,''),q.title->>a.base_language,'') prompt,q.maximum_points::float maximum from assessment_questions q join assessments a on a.id=q.assessment_id where a.lesson_id=${lessonId} and a.tenant_id=${tenant})
select
(select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'legacy',s.quiz_score) order by p.name,p.id) from roster p left join student_lesson_progress s on s.student_id=p.id and s.lesson_id=${lessonId} and s.completed_at is not null and ${currentLearningState(sql`s.learning_state_id`)}) people,
(select jsonb_agg(t order by t.learner,t.num) from tries t) attempts,
(select jsonb_agg(q order by q.display_order) from questions q) questions,
(select jsonb_agg(jsonb_build_object('attempt',x.attempt_id,'question',x.question_id,'points',x.awarded_points,'answer',(
select string_agg(v,' · ' order by pos) from (
select o.display_order pos,o.label v from assessment_attempt_choice_selections b join assessment_question_choice_options o on o.id=b.selected_option_id where b.question_answer_id=x.id
union all select o.display_order,concat(o.statement,': ',case when b.submitted_value then ${language === "fa" ? "درست" : "True"}::text else ${language === "fa" ? "نادرست" : "False"}::text end) from assessment_attempt_statement_answers b join assessment_question_true_false_statements o on o.id=b.statement_id where b.question_answer_id=x.id
union all select o.display_order,concat(o.prompt,' → ',b.submitted_match) from assessment_attempt_matching_answers b join assessment_question_matching_pairs o on o.id=b.pair_id where b.question_answer_id=x.id
union all select 1,b.submitted_text from assessment_attempt_open_text_answers b where b.question_answer_id=x.id
union all select coalesce(o.display_order,1),coalesce(b.submitted_text,o.label) from assessment_attempt_blank_answers b left join assessment_question_drag_and_drop_options o on o.id=b.selected_drag_option_id where b.question_answer_id=x.id
union all select o.display_order,coalesce(o.label->>${language}::text,o.label->>${meta.language}::text,o.scale_value::text) from assessment_attempt_scale_selections b join assessment_question_scale_options o on o.id=b.selected_scale_option_id where b.question_answer_id=x.id
) responses)) order by t.learner,t.num,q.display_order)
from assessment_attempt_question_answers x join tries t on t.id=x.attempt_id join questions q on q.id=x.question_id where t.status='submitted') answers,
(select jsonb_agg(jsonb_build_object('attempt',r.attempt_id,'revision',r.revision,'editor',r.editor_name,'previous',r.previous_percentage,'original',r.original_percentage,'grade',r.grade,'total',r.total_grade,'reason',r.reason,'changed',r.created_at) order by r.created_at desc) from quiz_grade_revisions r join tries t on t.id=r.attempt_id where r.tenant_id=${tenant}) changes`);
  return buildQuizReport(
    meta,
    language === "fa",
    data.people ?? [],
    data.attempts ?? [],
    data.questions ?? [],
    data.answers ?? [],
    data.changes ?? [],
  );
}

export function buildQuizReport(
  meta: Meta,
  fa: boolean,
  people: Person[],
  attempts: Attempt[],
  questions: Question[],
  answers: Answer[],
  changes: Change[],
) {
  const tr = (a: string, b: string) => (fa ? a : b);
  const date = (v: string | null) =>
    v ? new Date(v).toLocaleString(fa ? "fa-IR" : "en-GB", { timeZone: "Asia/Tehran" }) : "—";
  const grade = (percent: number | null, total = meta.total) =>
    percent == null ? "—" : Number(((percent * total) / 100).toFixed(2));
  const names = new Map(people.map((p, i) => [p.id, i + 1 + ". " + p.name]));
  const byId = new Map(attempts.map((t) => [t.id, t]));
  const byPerson = new Map<string, Attempt[]>();
  for (const t of attempts) {
    const list = byPerson.get(t.learner) ?? [];
    list.push(t);
    byPerson.set(t.learner, list);
  }
  const title = (t: Attempt) => names.get(t.learner)!;
  const state = (t: Attempt) =>
    t.status === "cancelled"
      ? tr("لغوشده", "Cancelled")
      : t.status === "in_progress"
        ? tr("در حال پاسخ", "In progress")
        : t.grading !== "graded"
          ? tr("در انتظار تصحیح", "Pending")
          : t.result === "passed"
            ? tr("قبول", "Passed")
            : tr("مردود", "Failed");
  const mark = (t: Attempt) => t.corrected ?? grade(t.percent);
  const student = tr("دانشجو", "Learner"),
    num = tr("تلاش", "Attempt"),
    score = tr("نمره از ", "Grade out of ") + meta.total,
    status = tr("وضعیت", "Status"),
    question = tr("سؤال", "Question");
  const sections: ReportSection[] = [];
  const add = (title: string, columns: string[], rows: ReportSection["rows"]) =>
    sections.push({ title, columns, rows });
  const absent: string[][] = [],
    bins = [0, 0, 0, 0, 0];
  let submitted = 0;
  const roster = people.map((p) => {
    const list = (byPerson.get(p.id) ?? []).filter((t) => t.status !== "cancelled");
    const last = list.at(-1),
      final = list
        .filter((t) => t.status === "submitted" && t.grading === "graded" && t.percent != null)
        .at(-1);
    const percent = final?.percent ?? (!last ? p.legacy : null);
    if (!last && p.legacy == null) absent.push([names.get(p.id)!]);
    if (p.legacy != null || list.some((t) => t.status === "submitted")) submitted++;
    if (percent != null) bins[Math.min(4, Math.floor(percent / 20))]++;
    return [
      names.get(p.id)!,
      last ? state(last) : p.legacy != null ? tr("نتیجه قدیمی", "Legacy") : tr("غایب", "Absent"),
      list.length,
      final ? mark(final) : grade(percent),
      percent ?? "—",
    ];
  });
  add(
    tr("مشارکت", "Participation"),
    [
      tr("ثبت‌نام", "Enrolled"),
      tr("شرکت‌کننده", "Participated"),
      tr("ارسال‌شده", "Submitted"),
      tr("غایب", "Absent"),
    ],
    [[people.length, people.length - absent.length, submitted, absent.length]],
  );
  add(
    tr("دانشجویان", "Learners"),
    [student, status, tr("تعداد تلاش", "Attempts"), score, "%"],
    roster,
  );
  add(tr("غایبان", "Absences"), [student], absent);
  add(
    tr("توزیع نمرات", "Distribution"),
    [tr("بازه درصد", "Percentage"), tr("تعداد", "Count")],
    bins.map((count, i) => [i === 4 ? "80–100" : i * 20 + " – <" + (i * 20 + 20), count]),
  );
  const stats = new Map(
    questions.map((q, i) => [
      q.id,
      {
        label: i + 1 + ". " + plain(q.prompt),
        maximum: q.maximum,
        answered: 0,
        full: 0,
        sum: 0,
        graded: 0,
      },
    ]),
  );
  const details = answers.map((a) => {
    const t = byId.get(a.attempt)!,
      q = stats.get(a.question)!;
    if (a.answer?.trim()) q.answered++;
    if (a.points != null) {
      q.graded++;
      q.sum += a.points;
      if (a.points === q.maximum) q.full++;
    }
    return [title(t), t.num, q.label, a.answer ?? "—", a.points ?? "—", q.maximum];
  });
  add(
    tr("تحلیل سؤال‌ها", "Question analysis"),
    [
      question,
      tr("پاسخ‌دار", "Answered"),
      tr("تصحیح‌شده", "Graded"),
      tr("امتیاز کامل", "Full credit"),
      tr("میانگین امتیاز", "Mean points"),
      tr("سقف", "Maximum"),
    ],
    Array.from(stats.values(), (s) => [
      s.label,
      s.answered,
      s.graded,
      s.full,
      s.graded ? Number((s.sum / s.graded).toFixed(2)) : "—",
      s.maximum,
    ]),
  );
  add(
    tr("پاسخ‌ها", "Answers"),
    [
      student,
      num,
      question,
      tr("پاسخ ثبت‌شده", "Response"),
      tr("امتیاز", "Points"),
      tr("سقف", "Maximum"),
    ],
    details,
  );
  add(
    tr("تلاش‌ها", "Attempts"),
    [student, num, status, tr("شروع", "Started"), tr("ارسال", "Submitted"), score],
    attempts.map((t) => [title(t), t.num, state(t), date(t.started), date(t.submitted), mark(t)]),
  );
  add(
    tr("اصلاحات", "Corrections"),
    [
      student,
      num,
      tr("نسخه", "Revision"),
      tr("اولیه", "Original"),
      tr("قبلی", "Previous"),
      tr("جدید", "New"),
      tr("سقف", "Maximum"),
      tr("ویرایشگر", "Editor"),
      tr("زمان", "Time"),
      tr("دلیل", "Reason"),
    ],
    changes.map((r) => {
      const t = byId.get(r.attempt)!;
      return [
        title(t),
        t.num,
        r.revision,
        grade(r.original, r.total),
        grade(r.previous, r.total),
        r.grade,
        r.total,
        r.editor,
        date(r.changed),
        r.reason ?? "—",
      ];
    }),
  );
  return { title: meta.title, fa, sections };
}
