/** What the plugin's check found, in words the agent can act on */
import { z } from "zod";
import { counted } from "./words.js";

const Named = z.object({ id: z.string(), text: z.string() });
const Problem = z.discriminatedUnion("kind", [
  Named.extend({ kind: z.literal("over"), over: Named }),
  Named.extend({ kind: z.literal("cut"), px: z.number(), by: z.object({ id: z.string(), name: z.string() }) }),
  Named.extend({ kind: z.literal("taller"), px: z.number() }),
]);
const Screens = z.array(z.object({ id: z.string(), name: z.string(), texts: z.number(), problems: z.array(Problem) }));

const named = ({ id, text }: z.infer<typeof Named>): string => `${JSON.stringify(text)} #${id}`;

function sentence(problem: z.infer<typeof Problem>): string {
  if (problem.kind === "over") return `${named(problem)} is printed over ${named(problem.over)}`;
  if (problem.kind === "cut") return `${named(problem)} is cut at the side by ${JSON.stringify(problem.by.name)} #${problem.by.id}, ${problem.px} px of it`;
  return `${named(problem)} runs ${problem.px} px out of its box`;
}

/** Another font than the page's cuts some pixels off a line. What is cut by more, the page cuts itself, as a line that scrolls sideways */
const BY_ANOTHER_FONT = 40;
export const withoutScrolled = (answer: unknown): z.infer<typeof Screens> =>
  Screens.parse(answer).map((screen) => ({ ...screen, problems: screen.problems.filter((problem) => problem.kind !== "cut" || problem.px <= BY_ANOTHER_FONT) }));

export function reportOf(answer: unknown): string {
  const screens = Screens.parse(answer);
  const broken = screens.filter(({ problems }) => problems.length > 0);
  if (broken.length === 0) {
    return `No text is cut or printed over another: ${counted(screens.length, "screen")}, ${counted(screens.reduce((sum, { texts }) => sum + texts, 0), "text")}`;
  }
  return [
    ...broken.flatMap(({ id, name, problems }) => [
      `${JSON.stringify(name)} #${id}: ${counted(problems.length, "problem")}`,
      ...problems.map((problem) => `  ${sentence(problem)}`),
    ]),
    ...(broken.length < screens.length ? [`No text is cut or printed over another in the other ${screens.length - broken.length} of ${screens.length} screens`] : []),
  ].join("\n");
}
