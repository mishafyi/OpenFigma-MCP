/** "1 text", "2 texts" */
export const counted = (count: number, one: string): string => `${count} ${count === 1 ? one : `${one}s`}`;
