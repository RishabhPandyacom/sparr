/**
 * Coding problems for the coding round. Each one has a signature, a starter
 * in JavaScript and Python, and test cases that the in-browser runner
 * executes. The first two tests are shown as examples; the rest are hidden
 * until you submit. Values are plain JSON so both languages share the tests.
 */

export type Language = "javascript" | "python";
export const LANGUAGES: { id: Language; label: string; file: string }[] = [
  { id: "javascript", label: "JavaScript", file: "solution.js" },
  { id: "python", label: "Python", file: "solution.py" },
];

export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
export type TestCase = { args: Json[]; expected: Json };
export type Compare = "exact" | "sorted";

export type Problem = {
  id: string;
  title: string;
  level: "easy" | "medium" | "hard";
  topics: string[];
  prompt: string;
  /** JS function name; Python uses the snake_case form. */
  fn: string;
  params: { name: string; type: string }[];
  returns: string;
  compare: Compare;
  /** The time complexity a strong answer reaches, for the review. */
  target: "O(1)" | "O(log n)" | "O(n)" | "O(n log n)" | "O(n²)";
  hint: string;
  tests: TestCase[];
};

export const snake = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
export const fnName = (p: Problem, lang: Language) => (lang === "python" ? snake(p.fn) : p.fn);

const t = (args: Json[], expected: Json): TestCase => ({ args, expected });

export const PROBLEMS: Problem[] = [
  {
    id: "fizz-buzz",
    title: "Fizz Buzz",
    level: "easy",
    topics: ["loops", "basics"],
    prompt: "Return a list of strings for the numbers 1 to n. Multiples of 3 become \"Fizz\", multiples of 5 become \"Buzz\", multiples of both become \"FizzBuzz\", and every other number is written as a string.",
    fn: "fizzBuzz",
    params: [{ name: "n", type: "number" }],
    returns: "string[]",
    compare: "exact",
    target: "O(n)",
    hint: "Check the multiple-of-15 case before 3 and 5.",
    tests: [
      t([5], ["1", "2", "Fizz", "4", "Buzz"]),
      t([15], ["1", "2", "Fizz", "4", "Buzz", "Fizz", "7", "8", "Fizz", "Buzz", "11", "Fizz", "13", "14", "FizzBuzz"]),
      t([1], ["1"]),
      t([0], []),
      t([3], ["1", "2", "Fizz"]),
    ],
  },
  {
    id: "two-sum",
    title: "Two Sum",
    level: "easy",
    topics: ["arrays", "hash maps"],
    prompt: "Given a list of integers nums and an integer target, return the indices of the two numbers that add up to target. Exactly one pair works, and you can't use the same element twice. Return the two indices in any order.",
    fn: "twoSum",
    params: [{ name: "nums", type: "number[]" }, { name: "target", type: "number" }],
    returns: "number[]",
    compare: "sorted",
    target: "O(n)",
    hint: "As you walk the list, remember each number's index in a map and look up target − current.",
    tests: [
      t([[2, 7, 11, 15], 9], [0, 1]),
      t([[3, 2, 4], 6], [1, 2]),
      t([[3, 3], 6], [0, 1]),
      t([[-1, -2, -3, -4, -5], -8], [2, 4]),
      t([[0, 4, 3, 0], 0], [0, 3]),
      t([[1, 5, 9, 14, 20], 34], [3, 4]),
    ],
  },
  {
    id: "valid-parentheses",
    title: "Valid Parentheses",
    level: "easy",
    topics: ["strings", "stacks"],
    prompt: "Given a string made only of the characters ()[]{}, return true if every bracket is closed by the same type of bracket, in the right order.",
    fn: "isValid",
    params: [{ name: "s", type: "string" }],
    returns: "boolean",
    compare: "exact",
    target: "O(n)",
    hint: "Push opening brackets onto a stack; each closing bracket must match the top.",
    tests: [
      t(["()[]{}"], true),
      t(["(]"], false),
      t(["{[]}"], true),
      t(["([)]"], false),
      t([""], true),
      t(["(("], false),
      t(["]"], false),
    ],
  },
  {
    id: "palindrome",
    title: "Valid Palindrome",
    level: "easy",
    topics: ["strings", "two pointers"],
    prompt: "Return true if the string reads the same forwards and backwards after lowercasing it and removing everything that isn't a letter or a digit.",
    fn: "isPalindrome",
    params: [{ name: "s", type: "string" }],
    returns: "boolean",
    compare: "exact",
    target: "O(n)",
    hint: "Two pointers from each end, skipping characters that aren't letters or digits.",
    tests: [
      t(["A man, a plan, a canal: Panama"], true),
      t(["race a car"], false),
      t([" "], true),
      t(["0P"], false),
      t(["No 'x' in Nixon"], true),
    ],
  },
  {
    id: "first-unique",
    title: "First Unique Character",
    level: "easy",
    topics: ["strings", "hash maps"],
    prompt: "Return the index of the first character in the string that appears only once. If there isn't one, return -1.",
    fn: "firstUniqChar",
    params: [{ name: "s", type: "string" }],
    returns: "number",
    compare: "exact",
    target: "O(n)",
    hint: "Count every character in one pass, then find the first with a count of one.",
    tests: [t(["leetcode"], 0), t(["loveleetcode"], 2), t(["aabb"], -1), t([""], -1), t(["z"], 0)],
  },
  {
    id: "binary-search",
    title: "Binary Search",
    level: "easy",
    topics: ["arrays", "searching"],
    prompt: "Given a list of distinct integers sorted in ascending order and a target, return the target's index, or -1 if it isn't there. Aim for O(log n).",
    fn: "search",
    params: [{ name: "nums", type: "number[]" }, { name: "target", type: "number" }],
    returns: "number",
    compare: "exact",
    target: "O(log n)",
    hint: "Keep low and high bounds and compare the target with the middle element.",
    tests: [
      t([[-1, 0, 3, 5, 9, 12], 9], 4),
      t([[-1, 0, 3, 5, 9, 12], 2], -1),
      t([[5], 5], 0),
      t([[], 1], -1),
      t([[1, 2, 3, 4, 5, 6, 7, 8], 1], 0),
      t([[1, 2, 3, 4, 5, 6, 7, 8], 8], 7),
    ],
  },
  {
    id: "move-zeroes",
    title: "Move Zeroes",
    level: "easy",
    topics: ["arrays", "two pointers"],
    prompt: "Return a new list with every 0 moved to the end, keeping the other numbers in their original order.",
    fn: "moveZeroes",
    params: [{ name: "nums", type: "number[]" }],
    returns: "number[]",
    compare: "exact",
    target: "O(n)",
    hint: "Collect the non-zero numbers in order, then pad with zeros.",
    tests: [t([[0, 1, 0, 3, 12]], [1, 3, 12, 0, 0]), t([[0]], [0]), t([[1, 2, 3]], [1, 2, 3]), t([[0, 0, 1]], [1, 0, 0]), t([[]], [])],
  },
  {
    id: "stock-profit",
    title: "Best Day to Sell",
    level: "easy",
    topics: ["arrays", "greedy"],
    prompt: "prices[i] is a share's price on day i. Buy on one day and sell on a later day. Return the largest profit you could make, or 0 if no trade makes money.",
    fn: "maxProfit",
    params: [{ name: "prices", type: "number[]" }],
    returns: "number",
    compare: "exact",
    target: "O(n)",
    hint: "Track the lowest price so far and the best profit selling today.",
    tests: [t([[7, 1, 5, 3, 6, 4]], 5), t([[7, 6, 4, 3, 1]], 0), t([[1, 2]], 1), t([[2]], 0), t([[3, 3, 5, 0, 0, 3, 1, 4]], 4)],
  },
  {
    id: "climbing-stairs",
    title: "Climbing Stairs",
    level: "easy",
    topics: ["dynamic programming"],
    prompt: "You climb a staircase of n steps, taking 1 or 2 steps at a time. Return how many distinct ways there are to reach the top.",
    fn: "climbStairs",
    params: [{ name: "n", type: "number" }],
    returns: "number",
    compare: "exact",
    target: "O(n)",
    hint: "The ways to reach step n are the ways to reach n−1 plus the ways to reach n−2.",
    tests: [t([2], 2), t([3], 3), t([1], 1), t([5], 8), t([10], 89), t([30], 1346269)],
  },
  {
    id: "max-subarray",
    title: "Largest Sum Run",
    level: "medium",
    topics: ["arrays", "dynamic programming"],
    prompt: "Given a non-empty list of integers, return the largest sum of any contiguous run of one or more numbers.",
    fn: "maxSubArray",
    params: [{ name: "nums", type: "number[]" }],
    returns: "number",
    compare: "exact",
    target: "O(n)",
    hint: "At each number, either extend the current run or start a new one there (Kadane's algorithm).",
    tests: [t([[-2, 1, -3, 4, -1, 2, 1, -5, 4]], 6), t([[1]], 1), t([[5, 4, -1, 7, 8]], 23), t([[-3, -1, -2]], -1), t([[2, -1, 2]], 3)],
  },
  {
    id: "longest-substring",
    title: "Longest Run Without Repeats",
    level: "medium",
    topics: ["strings", "sliding window"],
    prompt: "Return the length of the longest substring that contains no repeated characters.",
    fn: "lengthOfLongestSubstring",
    params: [{ name: "s", type: "string" }],
    returns: "number",
    compare: "exact",
    target: "O(n)",
    hint: "Slide a window and remember where each character was last seen.",
    tests: [t(["abcabcbb"], 3), t(["bbbbb"], 1), t(["pwwkew"], 3), t([""], 0), t(["dvdf"], 3), t(["abba"], 2)],
  },
  {
    id: "merge-intervals",
    title: "Merge Intervals",
    level: "medium",
    topics: ["arrays", "sorting"],
    prompt: "Given a list of [start, end] intervals, merge every overlapping pair (touching counts as overlapping) and return the result sorted by start.",
    fn: "merge",
    params: [{ name: "intervals", type: "number[][]" }],
    returns: "number[][]",
    compare: "exact",
    target: "O(n log n)",
    hint: "Sort by start, then extend the last merged interval or start a new one.",
    tests: [
      t([[[1, 3], [2, 6], [8, 10], [15, 18]]], [[1, 6], [8, 10], [15, 18]]),
      t([[[1, 4], [4, 5]]], [[1, 5]]),
      t([[[1, 4], [0, 4]]], [[0, 4]]),
      t([[[1, 4], [2, 3]]], [[1, 4]]),
      t([[[5, 6]]], [[5, 6]]),
      t([[[6, 8], [1, 9], [2, 4], [4, 7]]], [[1, 9]]),
    ],
  },
  {
    id: "product-except-self",
    title: "Product of the Others",
    level: "medium",
    topics: ["arrays", "prefix sums"],
    prompt: "Return a list where position i holds the product of every number except nums[i]. Do it without division.",
    fn: "productExceptSelf",
    params: [{ name: "nums", type: "number[]" }],
    returns: "number[]",
    compare: "exact",
    target: "O(n)",
    hint: "Multiply a running product from the left with a running product from the right.",
    tests: [t([[1, 2, 3, 4]], [24, 12, 8, 6]), t([[2, 3]], [3, 2]), t([[1, 0, 3]], [0, 3, 0]), t([[5, 1, 1]], [1, 5, 5]), t([[-1, 2, -3]], [-6, 3, -2])],
  },
  {
    id: "group-count",
    title: "Count the Islands",
    level: "hard",
    topics: ["graphs", "grids"],
    prompt: "A grid of \"1\" (land) and \"0\" (water) strings is given. Land cells connect up, down, left and right. Return the number of separate islands.",
    fn: "numIslands",
    params: [{ name: "grid", type: "string[][]" }],
    returns: "number",
    compare: "exact",
    target: "O(n)",
    hint: "Scan every cell; on unvisited land, count an island and flood-fill all of it.",
    tests: [
      t([[["1", "1", "0"], ["1", "0", "0"], ["0", "0", "1"]]], 2),
      t([[["1", "1", "1"], ["0", "1", "0"], ["1", "1", "1"]]], 1),
      t([[["0"]]], 0),
      t([[["1", "0", "1", "0", "1"]]], 3),
      t([[]], 0),
    ],
  },
];

export function getProblem(id: string): Problem | undefined {
  return PROBLEMS.find((p) => p.id === id);
}

/**
 * The problem a stored question describes. Prompts start with the title;
 * older sessions are matched by the function name in their starter code.
 */
export function problemFromPrompt(prompt: string, starter?: string | null): Problem | undefined {
  const title = prompt.split("\n")[0].trim();
  return (
    PROBLEMS.find((p) => p.title === title) ??
    (starter ? PROBLEMS.find((p) => starter.includes(`function ${p.fn}(`) || starter.includes(`def ${snake(p.fn)}(`)) : undefined)
  );
}

export function starterFor(p: Problem, lang: Language): string {
  const names = p.params.map((x) => x.name);
  if (lang === "python") {
    return `def ${fnName(p, lang)}(${names.join(", ")}):\n    # Write your solution here\n    pass\n`;
  }
  const doc = [...p.params.map((x) => ` * @param {${x.type}} ${x.name}`), ` * @return {${p.returns}}`].join("\n");
  return `/**\n${doc}\n */\nfunction ${p.fn}(${names.join(", ")}) {\n  // Write your solution here\n}\n`;
}

const RANK = { easy: 0, medium: 1, hard: 2 } as const;

/** A problem for a new session: topic words first, then the difficulty. */
export function pickProblem(input: { topic?: string | null; difficulty?: string | null; seed: string }): Problem {
  const topic = (input.topic ?? "").toLowerCase();
  const level = input.difficulty === "easy" || input.difficulty === "hard" ? input.difficulty : "medium";
  const matches = topic ? PROBLEMS.filter((p) => p.topics.some((x) => topic.includes(x) || x.includes(topic)) || p.title.toLowerCase().includes(topic)) : [];
  const pool = (matches.length ? matches : PROBLEMS).slice();
  let h = 0;
  for (const c of input.seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const best = Math.min(...pool.map((p) => Math.abs(RANK[p.level] - RANK[level])));
  const near = pool.filter((p) => Math.abs(RANK[p.level] - RANK[level]) === best);
  return near[h % near.length];
}
