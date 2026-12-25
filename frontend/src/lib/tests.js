/** Splits a test file into cases. Cases are separated by one or more blank lines. */
export const splitCases = (text) =>
  text
    .replace(/\r\n/g, "\n")
    .split(/\n[ \t]*\n+/)
    .map((part) => part.replace(/^\n+|\s+$/g, ""))
    .filter(Boolean);

export const pairCases = (inputs, outputs) => inputs.map((input, i) => ({ input, output: outputs[i] ?? "" }));
