/** A system design lesson. Every section is optional so fundamentals and case studies share one page layout. */
export type DesignLesson = {
  slug: string;
  title: string;
  /** One line shown on the index card */
  summary: string;
  kind: "fundamentals" | "case-study";
  important?: boolean;
  /** Which architecture diagram to draw, if any */
  diagram?: "chat";
  /** Opening paragraphs (markdown) */
  overview: string[];
  requirements?: { functional: string[]; nonFunctional: string[]; outOfScope?: string[] };
  /** [quantity, value, how we got it] */
  estimates?: [string, string, string][];
  components?: { name: string; role: string }[];
  /** Step-by-step flows, e.g. "Sending a message" */
  flows?: { title: string; steps: string[] }[];
  dataModel?: { name: string; store: string; key: string; fields: string }[];
  api?: { method: string; path: string; purpose: string }[];
  /** Topics the interviewer will dig into */
  deepDives?: { title: string; body: string[] }[];
  tradeoffs?: string[];
  pitfalls?: string[];
  followUps?: string[];
};
