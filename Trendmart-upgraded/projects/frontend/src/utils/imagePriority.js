// React 18 only understands the lowercase `fetchpriority` attribute (React 19 renamed it to fetchPriority).
// Passing it through a spread keeps both React 18 and the ESLint React rules happy.
export const HIGH_PRIORITY = { fetchpriority: "high" };
export const priorityProps = (high) => (high ? HIGH_PRIORITY : {});
