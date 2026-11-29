// Job sites without an open API: users are sent to the site's own search.
import type { JobOption } from "./search";

export interface JobSite {
  name: string;
  description: string;
  options: JobOption[];
  /** Opens the site's results for a keyword. Sites without it ignore links with a keyword. */
  search?: (keyword: string) => string;
  home: string;
}

const enc = encodeURIComponent;

const linkedIn = (params: string) => (keyword: string) =>
  `https://www.linkedin.com/jobs/search/?keywords=${enc(keyword)}&${params}`;

export const JOB_SITES: JobSite[] = [
  {
    name: "Staff.am",
    description: "Jobs in Armenia",
    options: ["armenia", "onsite"],
    search: (k) => `https://staff.am/en/jobs?key_word=${enc(k)}`,
    home: "https://staff.am/en/jobs",
  },
  {
    name: "Job.am",
    description: "Jobs in Armenia",
    options: ["armenia", "onsite"],
    search: (k) => `https://job.am/en/jobs?q=${enc(k)}`,
    home: "https://job.am/en/jobs",
  },
  {
    name: "HeadHunter Armenia",
    description: "Jobs in Armenia (Russian-language site)",
    options: ["armenia", "onsite"],
    search: (k) => `https://hh.ru/search/vacancy?text=${enc(k)}&area=13`,
    home: "https://armenia.hh.ru/",
  },
  {
    name: "iJob.am",
    description: "Jobs in Armenia",
    options: ["armenia", "onsite"],
    search: (k) => `https://ijob.am/?s=${enc(k)}`,
    home: "https://ijob.am/",
  },
  {
    name: "CareerCenter.am",
    description: "Jobs in Armenia",
    options: ["armenia", "onsite"],
    search: (k) => `https://careercenter.am/en?s=${enc(k)}`,
    home: "https://careercenter.am/en",
  },
  {
    name: "LinkedIn Armenia",
    description: "All jobs in Armenia",
    options: ["armenia"],
    search: linkedIn("location=Armenia"),
    home: "https://www.linkedin.com/jobs/",
  },
  {
    name: "LinkedIn Armenia on-site",
    description: "Office jobs in Armenia",
    options: ["onsite"],
    search: linkedIn("location=Armenia&f_WT=1"),
    home: "https://www.linkedin.com/jobs/",
  },
  {
    name: "JobFinder.am",
    description: "Jobs in Armenia",
    options: ["armenia", "onsite"],
    home: "https://jobfinder.am/jobs",
  },
  {
    name: "Worknet.am",
    description: "Jobs in Armenia",
    options: ["armenia", "onsite"],
    home: "https://worknet.am/en/jobs",
  },
  {
    name: "MyJob.am",
    description: "Jobs in Armenia",
    options: ["armenia", "onsite"],
    home: "https://www.myjob.am/",
  },
  {
    name: "LinkedIn remote",
    description: "Remote jobs worldwide",
    options: ["remote", "worldwide"],
    search: linkedIn("location=Worldwide&f_WT=2"),
    home: "https://www.linkedin.com/jobs/",
  },
  {
    name: "We Work Remotely",
    description: "Remote jobs worldwide",
    options: ["remote", "worldwide"],
    search: (k) => `https://weworkremotely.com/remote-jobs/search?term=${enc(k)}`,
    home: "https://weworkremotely.com/",
  },
  {
    name: "Remotive",
    description: "Remote jobs worldwide",
    options: ["remote", "worldwide"],
    home: "https://remotive.com/remote-jobs",
  },
  {
    name: "Wellfound",
    description: "Startup and remote jobs",
    options: ["remote", "worldwide"],
    home: "https://wellfound.com/jobs",
  },
  {
    name: "Indeed",
    description: "Jobs worldwide",
    options: ["onsite", "remote", "worldwide"],
    home: "https://www.indeed.com/",
  },
];
