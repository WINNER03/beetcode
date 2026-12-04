export type Lesson = {
  slug: string;
  title: string;
  /** One line shown on the index card */
  summary: string;
  /** Flagged as a must-know interview topic */
  important?: boolean;
  /** How it works: markdown paragraphs */
  idea: string[];
  /** When to reach for it */
  when: string[];
  /** [operation, time, space] */
  complexity: [string, string, string][];
  python: string;
  js: string;
  pitfalls?: string[];
  /** Problem tags to practise on /problems?topic=... */
  practice?: string[];
};

export type Category = {
  id: string;
  title: string;
  blurb: string;
  lessons: Lesson[];
};
