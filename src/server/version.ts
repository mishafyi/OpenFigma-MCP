/** Whether a version such as "0.8.10" comes before another */
export const isOlder = (version: string, than: string): boolean => version.localeCompare(than, "en", { numeric: true }) < 0;
