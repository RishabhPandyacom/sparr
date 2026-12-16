import { describe, expect, it } from "vitest";
import { ALL_QUESTIONS, BEHAVIOURAL, COMPETENCIES, ROLE_QUESTIONS, getQuestion, seededShuffle, signalHits, competency } from "./bank";
import { analyzeAnswer, answerMetrics, detectStar } from "./answer";
import { coverage, draftsFromResume, scoreStory, suggestCompetencies, type Story } from "./stories";
import { buildPrepPack, competenciesFromPosting } from "./prep";
import { ROLE_FAMILIES } from "@/lib/resume/roleLibrary";
import { emptyContent, makeEntry, makeSection, type ResumeContent, type Section } from "@/lib/resume/schema";

const STRONG = `Last year, during my internship at a logistics company, our weekly stock report took six hours to build by hand. My job was to get it out by Monday morning. I mapped every step, then I rewrote the spreadsheet logic in SQL and set up a scheduled query, and I tested it against three past weeks to check the numbers matched. As a result, the report now takes 40 minutes, and the operations lead uses it in her Monday meeting. I learned to check outputs against history before anyone relies on them.`;

const WEAK = `Um, so basically we just worked really hard on it as a team, like, and we kind of got it done in the end I think.`;

describe("question bank", () => {
  it("has unique ids, four questions per competency and four per role family", () => {
    expect(new Set(ALL_QUESTIONS.map((q) => q.id)).size).toBe(ALL_QUESTIONS.length);
    for (const c of COMPETENCIES) expect(BEHAVIOURAL.filter((q) => q.competency === c.id)).toHaveLength(4);
    for (const f of ROLE_FAMILIES) expect(ROLE_QUESTIONS.filter((q) => q.family === f.id), f.id).toHaveLength(4);
    expect(getQuestion("team-1")?.competency).toBe("teamwork");
  });

  it("shuffles deterministically", () => {
    const a = seededShuffle(BEHAVIOURAL, "x").map((q) => q.id);
    expect(seededShuffle(BEHAVIOURAL, "x").map((q) => q.id)).toEqual(a);
    expect(seededShuffle(BEHAVIOURAL, "y").map((q) => q.id)).not.toEqual(a);
  });

  it("matches signals at word starts only", () => {
    expect(signalHits("I wrote it down and it was well known", competency("leadership")).total).toBe(0);
    expect(signalHits("I took ownership and led the group", competency("leadership")).total).toBe(2);
  });
});

describe("answer rubric", () => {
  it("rates a complete STAR answer highly", () => {
    const r = analyzeAnswer(STRONG, { question: getQuestion("prob-1") });
    expect(r.star).toEqual({ situation: true, task: true, action: true, result: true });
    expect(r.score).toBeGreaterThanOrEqual(80);
    expect(r.band).toBe("Strong");
  });

  it("finds fillers, hedges and team-speak, and probes for the biggest gap", () => {
    const r = analyzeAnswer(WEAK, { question: getQuestion("team-1") });
    expect(r.metrics.fillerCount).toBeGreaterThanOrEqual(3);
    expect(r.metrics.hedgeCount).toBeGreaterThanOrEqual(2);
    expect(r.score).toBeLessThan(40);
    expect(r.probe).toBe("What did you personally do, step by step?");
  });

  it("reports pace only when a duration is known", () => {
    expect(answerMetrics(STRONG).wpm).toBeNull();
    const m = answerMetrics(STRONG, 40);
    expect(m.wpm).toBeGreaterThan(100);
    expect(analyzeAnswer(STRONG, { durationSec: 40 }).checks.some((c) => c.id === "pace")).toBe(true);
  });

  it("scores role questions on relevance and reasoning, not STAR", () => {
    const q = getQuestion("data-analyst-3")!;
    const r = analyzeAnswer(
      "First I'd check the data itself, because a broken pipeline is the most common cause. Then I'd confirm the definitions haven't changed and split it by segments to see where the drop is. I'd communicate early rather than wait, so nobody acts on a wrong number. For example, when I worked on a sales dashboard, a 30% drop turned out to be one region's missing upload.",
      { question: q },
    );
    expect(r.checks.map((c) => c.id)).toContain("relevance");
    expect(r.checks.find((c) => c.id === "relevance")!.status).toBe("pass");
    expect(r.checks.find((c) => c.id === "reasoning")!.status).toBe("pass");
    expect(r.checks.some((c) => c.id === "situation")).toBe(false);
  });

  it("detects STAR parts independently", () => {
    expect(detectStar("I built a dashboard.")).toEqual({ situation: false, task: false, action: true, result: false });
  });
});

function resume(): ResumeContent {
  const c = emptyContent();
  c.sections = [
    makeSection("experience", {
      entries: [
        makeEntry({
          title: "Data Analyst Intern",
          subtitle: "Kite Analytics",
          bullets: ["Automated a 6-hour weekly report with SQL, cutting it to 40 minutes", "Helped with data cleaning", "Led a team of 3 interns to rebuild the churn model used by 4 managers"],
        }),
      ],
    } as Partial<Section>),
  ];
  return c;
}

const story = (over: Partial<Story>): Story => ({ id: "s1", title: "Report", situation: "", task: "", action: "", result: "", competencies: [], ...over });

describe("story bank", () => {
  it("drafts only from bullets with a result, copying the user's words", () => {
    const d = draftsFromResume(resume());
    expect(d).toHaveLength(2);
    expect(d[0].action.startsWith("I automated a 6-hour weekly report with SQL, cutting it to 40 minutes.")).toBe(true);
    expect(d[0].situation).toMatch(/^\[/);
    expect(d[1].competencies).toContain("leadership");
    expect(draftsFromResume(resume(), [story({ action: d[0].action.split(" [")[0] })])).toHaveLength(1);
  });

  it("scores completeness and counts prompts", () => {
    const draft = draftsFromResume(resume())[0];
    const r = scoreStory(draft);
    expect(r.prompts).toBe(4);
    expect(r.score).toBeLessThan(60);
    const full = scoreStory({ ...story({}), title: "x", situation: "During my internship the weekly stock report took six hours by hand.", task: "I had to get it out by Monday.", action: "I mapped every step, then I rewrote the logic in SQL and I tested it against three past weeks.", result: "The report now takes 40 minutes and is used every Monday.", competencies: ["problem-solving"] });
    expect(full.score).toBe(100);
  });

  it("suggests competencies and reports coverage", () => {
    expect(suggestCompetencies("I resolved a disagreement with a stakeholder about the deadline")).toContain("conflict");
    const cov = coverage([story({ competencies: ["teamwork"] })]);
    expect(cov.find((c) => c.id === "teamwork")!.count).toBe(1);
    expect(cov.find((c) => c.id === "failure")!.count).toBe(0);
    expect(cov.some((c) => c.id === "motivation")).toBe(false);
  });
});

describe("prep pack", () => {
  const JD = "Graduate Data Analyst. You'll work with stakeholders across the business, present findings, and manage competing deadlines in a fast-paced team. SQL and Tableau required.";

  it("reads competencies from the posting, with defaults", () => {
    const c = competenciesFromPosting(JD).map((x) => x.id);
    expect(c).toContain("communication");
    expect(c).toContain("prioritisation");
    expect(competenciesFromPosting("Short ad.").map((x) => x.id)).toEqual(["teamwork", "problem-solving", "failure"]);
  });

  it("pairs questions with stories and lists the gaps", () => {
    const s = story({ competencies: ["communication"], situation: "x".repeat(30) });
    const pack = buildPrepPack({ jobId: "j1", role: "Data Analyst", jobDescription: JD, stories: [s] });
    expect(pack.family.id).toBe("data-analyst");
    expect(pack.items[0].competency).toBe("motivation");
    expect(pack.items.find((i) => i.competency === "communication")!.story?.id).toBe("s1");
    expect(pack.gaps.map((g) => g.id)).not.toContain("communication");
    expect(pack.gaps.length).toBeGreaterThan(0);
    expect(pack.roleQuestions).toHaveLength(3);
    expect(pack.toolQuestions.map((q) => q.text).join(" ")).toMatch(/sql|tableau/i);
    expect(buildPrepPack({ jobId: "j1", role: "Data Analyst", jobDescription: JD, stories: [s] })).toEqual(pack);
  });
});
