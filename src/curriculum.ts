/** From the Code2Career brochure (hours) and the batch delivery plan (months). */
export type Subject = { name: string; hours: number };
/** `note` is a line under a short track, taken from the delivery plan. */
export type Track = { name: string; hours: number; subjects: Subject[]; note?: string };

// The brochure counts DSA, system design and DevOps inside Backend (315 hours in all); the page shows them as their own boxes
export const tracks: Track[] = [
  { name: 'Backend', hours: 195, subjects: [
    { name: 'Core Java', hours: 50 }, { name: 'Advanced Java', hours: 30 }, { name: 'Java 8', hours: 20 },
    { name: 'Spring and Spring Boot', hours: 60 }, { name: 'Spring Security', hours: 20 }, { name: 'Spring AI', hours: 15 } ] },
  { name: 'Frontend', hours: 150, subjects: [
    { name: 'HTML', hours: 13 }, { name: 'CSS', hours: 20 }, { name: 'JavaScript', hours: 35 },
    { name: 'AJAX and Fetch', hours: 15 }, { name: 'Tailwind CSS', hours: 12 }, { name: 'GSAP', hours: 10 },
    { name: 'React', hours: 45 } ] },
  { name: 'DSA', hours: 70, subjects: [{ name: 'Data structures and algorithms', hours: 70 }], note: 'More than 300 questions worked through, from month 2 on.' },
  { name: 'System design', hours: 30, subjects: [{ name: 'Low-level system design', hours: 30 }], note: 'How to structure the backends you build.' },
  { name: 'DevOps', hours: 20, subjects: [{ name: 'Docker', hours: 0 }, { name: 'CI/CD', hours: 0 }], note: 'Used in month 5 to deploy your backend for real.' },
  { name: 'Database', hours: 25, subjects: [{ name: 'RDBMS and SQL', hours: 25 }], note: 'Ends with a SQL case study in month 2.' },
];

export type Month = { focus: string; make: string };
export const months: Month[] = [
  { focus: 'Java foundation and Git', make: 'Console apps and an object-oriented project' },
  { focus: 'DSA and SQL', make: '60 to 80 solved problems and a SQL case study' },
  { focus: 'Web and React', make: 'A responsive interface wired to an API, and a mini hackathon' },
  { focus: 'Spring Boot backend', make: 'A secured, tested CRUD API, and a backend hackathon' },
  { focus: 'Production backend and DevOps', make: 'A Docker and CI/CD deployment, and a second backend hackathon' },
  { focus: 'Full stack and Spring AI', make: 'An AI project with RAG, an AI and frontend hackathon, and your role track' },
  { focus: 'Capstone and placement preparation', make: 'Three deployed projects, mock interviews and a final evaluation' },
];
