import type {
  AiProvider,
  GenerateStructuredInput,
  GenerateTextInput,
  GenerateTextResult,
} from "../types";
import { composeCoverLetter } from "@/lib/cover-letter/compose";
import { normalizeContent, type ResumeContent } from "@/lib/resume/schema";

/**
 * Deterministic, offline provider. Returns realistic canned responses so the
 * entire app is demoable with no API key. Output is intentionally templated
 * from the caller's context (company, role, etc.) so it feels tailored — but
 * it is NOT a real LLM. Swap in a real provider via AI_PROVIDER=anthropic|openai.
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
        return mockInterviewQuestion(ctx);
      case "interview_feedback":
        return mockInterviewFeedback(ctx);
      case "salary_negotiation":
        return mockSalaryScript(ctx);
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
        return mockCodeReview();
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

function mockInterviewQuestion(ctx: Record<string, string | undefined>) {
  const topic = ctx.topic || "your background";
  return `Thanks for that. Let's go a level deeper on ${topic}. Can you walk me through a specific situation where you faced a real constraint — time, resources, or ambiguity — and describe how you approached it, what tradeoffs you weighed, and what the outcome was?`;
}

function mockInterviewFeedback(ctx: Record<string, string | undefined>) {
  const topic = ctx.topic || "this interview";
  return `Here's your feedback for ${topic}:

**Strengths**
- You engaged directly with each question and stayed structured.
- You gave concrete examples rather than staying abstract.

**Areas to improve**
- Quantify impact where you can ("cut load time by 40%") — numbers land harder than adjectives.
- Tighten your openings; lead with the outcome, then the detail.

**Overall**
A solid, hireable performance with clear room to sharpen. Practice the STAR structure (Situation, Task, Action, Result) and you'll come across as even more senior.

— (Mock feedback. Connect a real LLM key for analysis tuned to your actual answers.)`;
}

function mockSalaryScript(ctx: Record<string, string | undefined>) {
  const role = ctx.role || "this role";
  const target = ctx.target || "your target number";
  return `Here's a negotiation script for ${role}:

"Thank you so much for the offer — I'm genuinely excited about the team and the work. Based on my research into market rates for ${role}, and the value I'm confident I can bring, I was hoping we could land closer to ${target}. Is there flexibility on the base?"

Tips:
- Anchor with data, not emotion. Cite a range, not a single point.
- Negotiate the whole package: base, signing bonus, equity, start date, learning budget.
- Stay warm and collaborative — you're solving a problem together, not fighting.
- Get the final offer in writing before you accept.

— (Mock script. Connect a real LLM key for advice tuned to your specific offer.)`;
}

function mockMcqQuestions(ctx: Record<string, string | undefined>) {
  const topic = ctx.topic || "General";
  return [
    {
      prompt: `[${topic}] Which of these best describes idempotency in an API?`,
      options: [
        { key: "a", text: "The request always returns JSON" },
        {
          key: "b",
          text: "Making the same request multiple times has the same effect as making it once",
        },
        { key: "c", text: "The request is encrypted end to end" },
        { key: "d", text: "The endpoint requires authentication" },
      ],
      correct_option_key: "b",
    },
    {
      prompt: `[${topic}] What is the time complexity of binary search on a sorted array of n items?`,
      options: [
        { key: "a", text: "O(n)" },
        { key: "b", text: "O(n log n)" },
        { key: "c", text: "O(log n)" },
        { key: "d", text: "O(1)" },
      ],
      correct_option_key: "c",
    },
    {
      prompt: `[${topic}] In behavioral interviews, the "R" in the STAR method stands for:`,
      options: [
        { key: "a", text: "Reason" },
        { key: "b", text: "Result" },
        { key: "c", text: "Reflection" },
        { key: "d", text: "Recommendation" },
      ],
      correct_option_key: "b",
    },
  ];
}

function mockCodeReview() {
  return {
    ai_review:
      "Your solution is correct for the common case and readable. Consider edge cases (empty input, very large input) and add a brief comment explaining the core idea. Naming is clear; the main loop could be simplified with a built-in.",
    ai_score: 7.5,
    ai_strengths: [
      "Correct handling of the primary case",
      "Readable, consistent naming",
    ],
    ai_issues: [
      "No handling for empty / null input",
      "Could reduce nesting for clarity",
    ],
  };
}
