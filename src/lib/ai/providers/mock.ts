import type {
  AiProvider,
  GenerateStructuredInput,
  GenerateTextInput,
  GenerateTextResult,
} from "../types";
import { composeCoverLetter } from "@/lib/cover-letter/compose";
import { chatReport, nextChatQuestion, type ChatTurn } from "@/lib/interview/interviewer";
import { pickMcq } from "@/lib/interview/mcq";
import { reviewSubmission, type Outcome } from "@/lib/coding/grade";
import { getProblem } from "@/lib/coding/problems";
import { toTurns } from "../prompts/interview";
import { normalizeContent, type ResumeContent } from "@/lib/resume/schema";

/**
 * Deterministic, offline provider. Each hint delegates to a rule-based engine
 * that runs on the user's own data: the cover-letter composer, the interviewer
 * (src/lib/interview/interviewer.ts), the MCQ bank and the code reviewer
 * (src/lib/coding/grade.ts). Nothing here calls a network service. A real provider can be
 * swapped in via AI_PROVIDER=anthropic|openai behind the same interface.
 */
export class MockAiProvider implements AiProvider {
  readonly name = "mock";
  private readonly model = "mock-1";

  async generateText(input: GenerateTextInput): Promise<GenerateTextResult> {
    // Tiny delay so loading states are visible in the UI.
    await delay(500);
    const content = this.render(input);
    return { content, provider: this.name, model: this.model };
  }

  async generateStructured<T>(input: GenerateStructuredInput): Promise<T> {
    await delay(500);
    return this.renderStructured(input) as T;
  }

  private lastUserMessage(input: GenerateTextInput): string {
    const users = input.messages.filter((m) => m.role === "user");
    return users.length ? users[users.length - 1].content : "";
  }

  private render(input: GenerateTextInput): string {
    const ctx = input.mockContext ?? {};
    switch (input.mockHint) {
      case "cover_letter":
        return mockCoverLetter(ctx);
      case "interview_question":
        return (
          nextChatQuestion(
            { topic: ctx.topic, difficulty: ctx.difficulty, seed: ctx.seed ?? "session" },
            toTurns(input.messages),
          ) ?? "That's all my questions. Thank you."
        );
      case "interview_feedback":
        return chatReport(parseTurns(ctx.turns)).text;
      default:
        return (
          "This is a mock AI response. Configure a real provider " +
          "(AI_PROVIDER=anthropic or openai) to get live output.\n\n" +
          `You asked: ${truncate(this.lastUserMessage(input), 200)}`
        );
    }
  }

  private renderStructured(input: GenerateStructuredInput): unknown {
    switch (input.mockHint) {
      case "mcq_questions":
        return { questions: mockMcqQuestions(input.mockContext ?? {}) };
      case "code_review":
        return mockCodeReview(input.mockContext ?? {});
      default:
        return {};
    }
  }
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n)}…` : s;
}

// ── Canned generators ───────────────────────────────────────────────────────

/** The rule-based composer: quotes the user's own résumé lines, prompts for the rest. */
function mockCoverLetter(ctx: Record<string, string | undefined>) {
  let resume: ResumeContent | null = null;
  if (ctx.resume) {
    try {
      resume = normalizeContent(JSON.parse(ctx.resume));
    } catch {
      resume = null;
    }
  }
  return composeCoverLetter({
    jobDescription: ctx.jobDescription ?? "",
    company: ctx.company,
    role: ctx.role,
    name: ctx.name,
    resume,
  }).text;
}

function parseTurns(raw: string | undefined): ChatTurn[] {
  try {
    const v = JSON.parse(raw ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** The MCQ bank, dealt for this session's topic and difficulty. */
function mockMcqQuestions(ctx: Record<string, string | undefined>) {
  return pickMcq({ topic: ctx.topic, difficulty: ctx.difficulty, seed: ctx.seed ?? "session", count: Number(ctx.count) || 5 }).map(
    ({ prompt, options, correct_option_key }) => ({ prompt, options, correct_option_key }),
  );
}

/** The rule-based review: test outcomes plus a read of the code. */
function mockCodeReview(ctx: Record<string, string | undefined>) {
  const problem = ctx.problemId ? getProblem(ctx.problemId) : undefined;
  if (!problem) {
    return { ai_review: "This submission couldn't be matched to a problem with tests, so it wasn't scored.", ai_score: 0, ai_strengths: [], ai_issues: [] };
  }
  let outcomes: Outcome[] = [];
  try {
    outcomes = JSON.parse(ctx.results ?? "[]");
  } catch {
    outcomes = [];
  }
  const r = reviewSubmission(problem, ctx.code ?? "", ctx.language === "python" ? "python" : "javascript", outcomes);
  return { ai_review: r.summary, ai_score: r.score, ai_strengths: r.strengths, ai_issues: r.issues };
}
