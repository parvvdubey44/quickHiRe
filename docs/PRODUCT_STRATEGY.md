# quickHiRe: Product Strategy Review

*Written 13 Dec 2026. Prices come from vendor pricing pages and Dec 2026 comparison sites. Recheck them before quoting them to anyone.*

---

## 0. The short version

- **Don't build what you set out to build.** "Combine GitHub, LeetCode and the resume, then score the candidate" is already a feature inside products people pay for. Ashby has AI application review, Workable has a Screening Agent, HackerRank has its Chakra AI interviewer, and CodeSignal has agentic assessments. You would ship it later, with no data, distribution or integrations, and the score would be one you can't defend.
- **The real pain changed in 2025–26. It's trust now, not volume.** Candidates use AI to write resumes, answer interview questions, and send proxies to interviews. In Checkr's 2026 survey of 3,000 US hiring managers, 40% had interviewed someone later found to be using a fake identity. CodeSignal reports that cheating attempts on proctored assessments rose from 16% to 35% in one year. Recruiters don't need another summary. They need to know: **is this claim true, and can this person explain their own work?**
- **What I'd build:** a **claim-verification and interview-brief tool** for recruiters who aren't engineers but have to screen engineers. Take a resume plus whatever evidence the candidate shares. Map each claim to evidence (supported, partly supported, no evidence, contradicted). Then produce a 15-minute screening script with **questions about the candidate's own projects and code**, and an answer guide a non-technical recruiter can follow.
- **First customer:** Indian IT staffing agencies and RPOs that send developers to clients, especially US-facing ones. Their pain is measurable: clients reject submissions, proxy candidates damage their name with clients, and their recruiters can't judge technical depth. Product startups with high inbound volume come second.
- **Remove:** LeetCode (its terms ban scraping and there is no public API), the single 0–100 score, the "consistency score", stars and followers as signals, automated ranking or rejection, your own coding-test IDE, and anything that looks like an ATS.
- **Verdict:** It's worth a **4–6 week validation sprint, not a build.** It becomes a real business only if agencies pay for a manual (concierge) version before the software exists. A ₹1 crore ARR business is plausible: about 35–60 customers at ₹15–25k per month. A big venture outcome is not likely.

---

## 1. Your existing code: an honest audit

You asked for a ruthless reviewer, so this comes first. Nothing in it decides the strategy, but it does tell you what to keep.

| Issue | Where | Severity |
|---|---|---|
| **Your GitHub token and Gemini key are sent to the browser.** Vite builds every `VITE_*` variable into the client bundle, so anyone who opens dev tools gets them. The Gemini key is also printed with `console.log`. | `services/geminiService.ts`, `services/githubService.ts`, `.env` | **Critical. Rotate both keys now.** |
| **There's no `.gitignore`.** `.env` and `node_modules` aren't tracked yet, but the next `git add .` will commit your secrets. | repo root | Critical |
| **The consistency score is always 10.** Since 7 Oct 2025, GitHub's Events API no longer includes commit lists in `PushEvent` payloads ([changelog](https://github.blog/changelog/2025-08-08-upcoming-changes-to-github-events-api-payloads)). So `payload.commits` is undefined, `commitsLast30Days` is 0, and every candidate gets 10. The Events API also only covers public activity from the last 90 days. | `githubService.ts` | High: the signal is broken |
| Only the first 30 repos are fetched (no `per_page` and no pagination). Forks are counted as the candidate's own work. | `githubService.ts` | High |
| GitHub data is fetched twice per candidate: once in `rankCandidates` and again inside `scoreCandidate`. | `rankCandidates.ts`, `geminiService.ts` | Medium |
| The score is an LLM's opinion of stars, followers and the top languages. It can't be explained, it changes from run to run, and it rewards popularity rather than ability. If a parse fails, the candidate silently gets **0**, which ranks a real person last because of a bug. | `geminiService.ts` | High (fairness and trust) |
| "How consistent **he** is" is in the prompt. It assumes a gender and teaches the model to do the same. | prompt | Medium (fairness) |
| The README is still the React Router template. The Express server lives in a folder whose name starts with a space (`" config"`). | repo | Low |

**What to keep:** the Prisma schema's general shape (JobDescription, Application, EvaluationResult) and the PDF parsing. The rest is about 200 lines and cheaper to rewrite than to fix.

---

## 2. Market and problem research

### 2.1 How developer screening actually works today

1. A job is posted on LinkedIn, Naukri, or a careers site, and **hundreds of applicants per role** come in. Because of AI-written applications, the volume keeps rising while the average quality falls.
2. Applications land in an ATS (Greenhouse, Lever, Ashby, Workable, Zoho Recruit, Naukri RMS, Keka, Darwinbox).
3. A **recruiter who usually isn't technical** skims each resume in seconds, filters by keywords, years of experience, notice period and CTC, and decides whether to call.
4. A phone screen covers logistics and motivation. The technical judgement is shallow ("Have you worked with Kafka?").
5. The candidate gets an online assessment (HackerRank, CodeSignal, HackerEarth, Codility, TestGorilla), a take-home, or a live technical round with an engineer.
6. Then a panel, an offer, and a background check.

**Where the time and money go:**
- **Engineers' interview hours spent on candidates who should have been screened out earlier.** This is the most expensive waste, because an engineer's time costs 3–5 times a recruiter's.
- Recruiters reading resumes they can't judge technically.
- In agencies: **submissions the client rejects**, and the reputational damage when a submitted candidate turns out to be a proxy or a fraud. In US IT staffing, proxy interviewing involving Indian vendors is a well-known problem.

### 2.2 Problems with the current tools

| Problem | Reality check |
|---|---|
| **ATS keyword filtering** | It's real but overstated. Most ATSs don't auto-reject on keywords; recruiters filter manually. The real failure is that keywords can't tell "used React in a tutorial" from "led a React migration". |
| **Resume inflation** | It's getting worse. In Stepstone's Nov 2026 survey (Germany), 1 in 6 candidates admitted using AI to exaggerate their skills, and 73% of recruiters said they've become more sceptical. Checkr (US, 2026): 65% of managers found candidates who misrepresented skills or experience. |
| **Evaluating GitHub** | Most professional code is private. Many strong engineers have empty public profiles. Contribution graphs can be faked with scripts. Stars measure marketing. Recruiters can't read code. **Public GitHub is weak evidence when it's missing and medium evidence when it's there.** |
| **Competitive programming** | It strongly predicts algorithmic problem-solving in juniors, and only weakly predicts day-to-day engineering. It matters mostly in Indian campus and fresher hiring. Ratings and accounts can be bought or shared. |
| **Assessments** | They are a commodity priced at about $14–20 per candidate. In the AI era they're losing credibility: CodeSignal reports 35% cheating attempts on proctored tests, rising to 40% for entry-level roles. Candidates dislike long take-homes, and senior people drop out. |
| **Good candidates overlooked** | Non-traditional backgrounds, career gaps, no public profile, resumes that aren't keyword-optimised, and strict years-of-experience filters. |

### 2.3 Where AI genuinely helps (and where it doesn't)

**It genuinely helps with:** extracting structured claims from messy resumes; reading a codebase and explaining what it does to someone who isn't an engineer; **writing questions tailored to a specific candidate** (very hard to do by hand at scale); summarising interview notes against a rubric; and finding inconsistencies such as overlapping dates, tech that didn't exist yet ("5 years of Next.js App Router"), or role scope that doesn't fit the title.

**It's weak or risky at:** deciding who to hire, scoring "culture fit", detecting AI-written text (detectors are unreliable, and everyone now uses AI to write), and inferring seniority from public activity. Under the EU AI Act, ranking and filtering candidates is **high-risk**, with obligations applying from 2 Dec 2027. The EDPB has made automated decisions in recruitment its 2027 coordinated enforcement topic. India's DPDP Rules apply their core duties from **13 May 2027**, with penalties up to ₹250 crore.

### 2.4 What people pay (published prices, Dec 2026)

| Category | Product | Price |
|---|---|---|
| ATS | Workable | $299–719/month (by headcount band) |
| ATS | Ashby | ~$400/month for under 100 employees; custom above |
| ATS | Greenhouse, Lever | Quote only; typically $6k–25k+/year in the mid-market |
| ATS (India) | Zoho Recruit | ₹1,250–3,750 per recruiter per month |
| ATS (India) | Keka Hire / HireXL | from ₹999/month / ₹4,999–14,999/month per team |
| Assessments | HackerRank | $948/yr for 60 attempts; $5,028/yr for 360; $20 per extra |
| Assessments | CodeSignal | $948/yr for 60 credits; $5,748/yr for 420 |
| Assessments | HackerEarth | $990/yr for 120 credits; $3,990/yr for 300 |
| Assessments | TestGorilla | Free tier; Core from $215/month |
| Assessments | Codility | from $4,800/yr |
| Enterprise AI | Eightfold, HireVue | Custom; six-figure enterprise contracts |

**The benchmark buyers will use:** about **$15–20 (₹1,300–1,700) per technical evaluation**. Price below or near that per candidate, or justify more by tying it to an outcome (fewer wasted engineer hours, fewer client rejections).

### 2.5 Competitors

| Product | Positioning / audience | Strengths | Weaknesses and gaps |
|---|---|---|---|
| **Greenhouse** | Structured hiring ATS for mid-market and enterprise | Scorecards, integrations ecosystem, brand | Not technical; AI features are general-purpose; expensive |
| **Lever** | ATS plus CRM (Employ group) | Sourcing and nurture | Slower innovation; no technical judgement |
| **Ashby** | All-in-one ATS for startups and scale-ups | Analytics; AI application review **and candidate fraud detection already included** | Generic across roles; doesn't read code |
| **Workable** | SMB ATS | Cheap, fast; Screening and Sourcing agents | Shallow technical evaluation |
| **Eightfold AI** | Enterprise talent intelligence (skills graph) | Huge data, internal mobility | Enterprise-only, black-box concerns, long sales cycles |
| **HireVue** | Enterprise video interviews and assessments | Scale, compliance team | Candidates dislike it; history of bias controversy; not deep on code |
| **HackerRank** | Developer assessments plus the Chakra AI interviewer | Question library, brand, integrity tooling | Generic questions; test-taking is a skill of its own; cheating arms race |
| **CodeSignal** | Skills assessments plus AI interviewers | Agentic assessments, proctoring, ID verification | Same as HackerRank; candidates dislike long tests |
| **HackerEarth** | Assessments plus hackathons; strong in India | Indian presence, price | Same category |
| **TestGorilla** | Multi-role skills tests for SMBs | Free tier, breadth | Thin on coding |
| **Karat** | Outsourced live technical interviews by human engineers | Quality, replaces engineer time | Expensive (hundreds of dollars per interview); enterprise |
| **Emerging AI interviewers** (Mercor, micro1, Apriora, many YC startups) | AI conducts the screening call | Speed | Crowded, being commoditised fast; deepfake and AI-answer arms race |
| **Fraud and identity** (Checkr, ID verification vendors, Ashby fraud detection) | Identity verification | Real traction from fear | Verify identity, not skills or claims |

**Gaps, and whether anyone cares:**
- *"Nobody combines GitHub, LeetCode and the resume."* **Customers don't care.** No recruiter is asking for a LeetCode feed. This gap exists because demand is low.
- *"Assessments ask generic questions, not about the candidate's own claimed work."* **Probably cared about**, because it's a direct counter to resume inflation and to AI help on generic questions. Validate it (Section 8).
- *"Non-technical recruiters can't run a credible technical screen."* **Cared about**, especially in agencies. It's the reason Karat exists at a high price.
- *"Evidence that holds up when a client or hiring manager asks why we shortlisted someone."* **Cared about** by agencies, whose client trust is their revenue.

### 2.6 Customer segments

| Segment | Pain | Willingness to pay | Speed of sale | Verdict |
|---|---|---|---|---|
| **IT staffing and RPO agencies (India, US-facing)** | Client rejections, proxy and fraud damage to reputation, non-technical recruiters | Medium; fees per placement are high, but they're price-sensitive on tools | Fast (owner decides) | **Start here** |
| Startups and scale-ups hiring 10–100 engineers a year | Engineer time spent on bad screens | Medium | Medium | Second |
| Enterprises / GCCs | Volume and compliance | High | 6–12 months, security reviews | Later, if ever |
| Campus hiring (freshers) | Thousands of near-identical resumes; CP signals do matter here | Low per candidate | Seasonal | Maybe as a niche |
| Candidates (self-verification profile) | Standing out | Very low | n/a | No: becomes a two-sided marketplace too early |

### 2.7 Why this could fail

1. **Incumbents add the feature.** Ashby, HackerRank and CodeSignal are each one release away from "questions based on your resume". *Mitigation:* go deep on one segment (agencies) and its workflow (client-facing evidence reports), which incumbents don't serve well.
2. **The evidence often doesn't exist.** Many candidates have no public code, so verification falls back to "no evidence" for most of them. If over 70% of candidates come back with "no evidence", the product feels empty. *Mitigation:* the main value must be the **candidate-specific screening script**, which works from the resume alone. Evidence mapping is a bonus.
3. **Agencies won't pay** beyond a WhatsApp group and ChatGPT. A recruiter can paste a resume into ChatGPT and ask for screening questions for free. **This is the biggest risk.** Your product has to beat a free ChatGPT prompt clearly: code reading, structure, an audit trail, consistency, and workflow.
4. **Legal and fairness exposure.** Scores that affect hiring decisions fall under the EU AI Act (high-risk), DPDP and NYC Local Law 144. A ranking product without consent flows becomes a liability.
5. **Founder–market fit.** Selling to recruiters is a relationship business. If you won't do 50 sales calls, the product won't matter.

---

## 3. Product definition

### 3.1 Options considered

| Option | Verdict |
|---|---|
| AI recruitment intelligence platform | Too vague, and Eightfold's turf. **No.** |
| Technical candidate evaluation platform (scoring) | A commodity, and a fairness liability. **No.** |
| ATS | A graveyard of startups; switching costs protect incumbents. **No.** |
| Technical assessment platform | Crowded, about $15 per candidate, cheating arms race, needs a sandbox and a question library. **No.** |
| **Claim verification and technical screening co-pilot (an ATS add-on)** | **Yes.** It sits between "resume received" and "engineer's time spent". It's a narrow wedge with an outcome you can measure. |

### 3.2 Positioning

- **Ideal customer:** Indian IT staffing agencies and RPOs with 5–50 recruiters that place software engineers (mainly mid-level, 2–8 years' experience) with clients, where clients reject or ghost submissions and recruiters aren't engineers.
- **Primary user:** the recruiter or account manager. **Buyer:** the agency owner or delivery head.
- **Core problem:** "My recruiters can't tell whether a developer is real and competent before we spend our credibility submitting them."
- **Value proposition:** "In 2 minutes, see which resume claims hold up, and get a 15-minute technical screening script about **this candidate's own work**, with answer guides your recruiters can actually use."
- **Differentiator:** questions tailored to the individual candidate, plus claim-by-claim evidence with citations (a link to the repo file or the resume line). No black-box score.
- **Initial use case:** the pre-submission screen in agencies; the pre-engineer-interview screen at startups.
- **Possible long-term moat** (be honest, it's thin at first):
  1. **Outcome data:** for each question, which answers predicted a client interview or a hire. This takes a year or more of usage to build.
  2. **Workflow lock-in:** client-facing verification reports become part of how the agency sells. Clients start to expect them.
  3. **A calibrated question and rubric bank** per tech stack and seniority, tuned by real interviewer feedback.
  None of these exists on day one. **The LLM is not a moat. Neither is aggregating public data.**

### 3.3 Why "GitHub + LeetCode + resume" alone isn't defensible

- The data is public or comes from the candidate. Anyone can fetch it, and GitHub's API is free.
- The intelligence comes from someone else's LLM. A competitor reproduces it in a weekend.
- The signals are weak and biased: most code is private, CP measures one narrow skill, and stars measure popularity. A score built from them penalises people who have jobs, caring duties, or private employers. Expect complaints and, in the EU, regulators.
- LeetCode's terms ban scraping ("crawling, scraping, or spidering … strictly forbidden") and LeetCode has no official API. A core data source you aren't allowed to use isn't a business.
- It creates no data you own and no workflow lock-in.

---

## 4. Feature discovery and prioritisation

Legend. **Cx** = technical complexity, from L (low) to H (high). **BV** = business value, from L (low) to H (high). **Stage:** MVP / v1 (first commercial release) / v2 (advanced) / Never.

### 4.1 Resume intelligence

| Feature | Problem → who | How it works | Cx | BV | Stage |
|---|---|---|---|---|---|
| PDF/DOCX parsing | Input → everyone | `pdfjs` (you have it) or `unpdf`; `mammoth` for DOCX; LLM to a structured JSON schema | L | Required | **MVP** |
| Skill, experience and project extraction | Structure → recruiter | LLM with a JSON schema (structured output); store each claim with a pointer to its source line | L | Required | **MVP** |
| **Claim extraction** ("reduced latency 40%", "led team of 5") | Inflation → recruiter | LLM pulls quantitative and ownership claims into their own rows | M | **H** | **MVP** |
| **Inconsistency detection** | Fraud → recruiter | Deterministic checks (overlapping dates, a technology older on the resume than it exists in reality, from a hand-maintained table of release dates) plus LLM checks on scope against title | M | H | **MVP** (the deterministic part) |
| Job description matching | Fit → recruiter | Requirements list compared with claims; show "covered / not covered" per requirement, **no total score** | L | M | **MVP** |
| Keyword matching | Legacy habit | Covered by the item above | – | L | Never (as its own feature) |
| Skill-to-evidence mapping | Trust → recruiter, client | Link each claim to repo, file or commit evidence, or mark "no evidence" | M–H | H | **MVP** (GitHub only) |
| "Unsupported claim" flag | Trust | Wording: "No public evidence found". **Never "false"**: having no evidence isn't proof of lying | L | H | **MVP** |

### 4.2 GitHub intelligence

**Integration:** use the official REST and GraphQL APIs through a **GitHub App or a token**. Limits are 5,000 requests/hour per token and 60/hour without authentication; budget about 20–80 requests per candidate. Even better: **ask the candidate to connect GitHub with OAuth**. That gives consent, verifies they own the account (which stops "this is my friend's GitHub"), and can include private repos they choose to share. That ownership check alone counters a common fraud.

| Feature | Value / notes | Cx | BV | Stage |
|---|---|---|---|---|
| Language and framework identification | From manifests (`package.json`, `requirements.txt`, `pom.xml`, `go.mod`), not GitHub's language byte counts | L | M | **MVP** |
| **Authorship analysis** | Which commits in a repo are actually the candidate's (`/repos/{o}/{r}/commits?author=`), the share of lines they wrote, whether it's a fork, and whether there are commits after the fork | M | **H** | **MVP** |
| **Repo walkthrough for recruiters** | The LLM reads the README, the file tree and 5–15 key files, then explains what was built in plain English | M | H | **MVP** |
| **Questions from the code** | "In `src/queue.ts` you retry with a fixed delay. What happens under load? How would you change it?" Include the expected answer points. | M | **H (the core feature)** | **MVP** |
| Testing practices | Do test files and CI configs exist; ratio of tests to source | L | M | v1 |
| Documentation quality | README sections, setup instructions | L | L | v1 |
| Complexity / architecture | Module count, layering, external integrations; the LLM summarises the architecture | M | M | v1 |
| Code quality evaluation | Linters give noisy signals; LLM "quality grades" are unreliable. Show observations ("no error handling around DB calls"), not grades | M | M | v1 (as observations) |
| Commit history analysis | Real dates through the commits API (not Events); spread over time vs. a single dump; signs of backdated or scripted commits | M | M | v1 |
| Contribution analysis (open source PRs) | Merged PRs to other people's repos are strong evidence when present | M | M | v1 |
| **Tutorial and clone detection** | Match against known tutorial repo names and structures, check for an initial commit containing a large codebase, compare READMEs against known templates. Report it as **evidence with links, never as a verdict** | M–H | M | v1 |
| Stars, followers, contribution streaks | Popularity and gameable. **Remove** | – | Negative | Never |

### 4.3 Competitive programming

| Platform | Access | Verdict |
|---|---|---|
| **Codeforces** | Official public API, at most 1 request every 2 seconds, no key needed for public data (`user.info`, `user.rating`, `user.status`) | Allowed. **v1, campus or fresher segment only.** Show rating history, contest count, and difficulty distribution of solved problems. Verify ownership by asking the candidate to put a token in their profile's "organization" field. |
| **LeetCode** | No official API. The terms ban scraping and "directly compet[ing]". The unofficial GraphQL endpoint is out of bounds. | **Never scrape.** At most, the candidate uploads a screenshot or self-reports, labelled "self-reported". In practice: drop it. |
| CodeChef, AtCoder | Check each platform's terms; AtCoder has no official API | Later, only if campus becomes a segment |

Honest view: CP matters for **freshers and algorithm-heavy roles**. For a mid-level backend role at an agency, nobody will pay for it. It's out of the MVP.

### 4.4 Technical assessments

| Feature | Verdict |
|---|---|
| **Personalised screening script (live, run by the recruiter)** | **MVP core.** 6–10 questions: claim-probing ("Walk me through how you measured the 40% latency improvement"), code-probing (from the repo), and stack fundamentals matched to the claimed seniority. Each comes with an "a good answer mentions…" guide and red flags. The recruiter ticks rubric boxes. This works **without public code**, from the resume alone. |
| **Async "explain your project" interview** | **v1.** The candidate gets 3–5 questions about *their own* repo or resume and answers by voice or video in a timed window. It's hard to fake with AI because the questions are specific, it's spoken, and it's timed. Transcribe it and assess it against the rubric. Candidates also prefer talking about their own work to solving puzzles. |
| Coding assessments in a sandbox | **Never (build), or integrate later.** HackerRank, CodeSignal and HackerEarth already do this at $15. Building a secure code-execution sandbox (Judge0, Firecracker) takes months and is a commodity. Offer "send a HackerRank test" by integration if customers ask. |
| System design questions | v1, as part of the script for seniors |
| Evaluation rubrics | MVP (part of the script) |
| Plagiarism and AI-assistance detection | **Don't promise detection.** Design around it: questions about the candidate's own work, live or timed spoken answers, and follow-ups. CoderPad's own advice is to test understanding rather than police the source of the code. |
| Candidate experience | MVP requirement: a clear consent page, an explanation of what's analysed, and the candidate can add context ("my professional work is private; here's a portfolio"). |

### 4.5 Recruiter dashboard

| Feature | Stage |
|---|---|
| Candidate list per job, with status and a claim-verification summary (counts of supported / no evidence / inconsistent) | **MVP** |
| Candidate detail: claims table, evidence links, screening script, rubric entry | **MVP** |
| **Shareable client report** (a PDF or link a recruiter can attach to the submission) | **MVP for agencies: this is the thing they show clients** |
| Shortlist with recruiter-entered reasons | MVP (just a status field plus notes) |
| Side-by-side comparison | v1 |
| Ranking with explainable criteria | v1, **manual sort by criteria the recruiter picks**, never an auto-generated "AI rank" |
| Search and filter | v1 |
| Team collaboration (comments, assignment) | v1 |
| Outcome tracking (submitted → client interview → offer → joined) | **MVP: a single dropdown. This is your future moat, so collect it from day one.** |
| Reports and analytics | v2 |

### 4.6 Advanced features worth considering

| Feature | Why | Stage |
|---|---|---|
| **Identity and ownership continuity** | Link the GitHub OAuth identity, the email and the async interview voice to the same person, so a proxy is less likely to slip through. Fraud is today's biggest fear. | v1 (OAuth ownership), v2 (more) |
| **ATS integrations** (Zoho Recruit, Greenhouse, Ashby, Lever; or a unified API such as Merge or Kombo) | Recruiters live in their ATS. Without integration, retention suffers. | v1 (Chrome extension or upload first; API integrations later) |
| **Outcome feedback loop** | Which questions and answers predict a client interview or a hire. This is the only real data moat. | Collect from MVP; use in v2 |
| **Client-side portal** (the agency's client sees the evidence reports) | Builds network effects: clients start requiring "quickHiRe-verified" submissions from all their vendors | v2 |
| **Reference-check automation** | Fabricated references are common (Stepstone: 43% of confirmed fraud cases) | v2, if customers pull for it |
| Candidate portable verification profile | Two-sided network | Not before ₹1 crore ARR |

---

## 5. The differentiator: what's actually hard to copy

| Idea | Hard to copy? | Why |
|---|---|---|
| Evidence-backed skill verification | **Medium.** The logic is copyable; the *quality* of code reading and the evidence UX take months to get right | It's the product, not a moat |
| Resume claim verification | Low–medium | A ChatGPT prompt gets 60% of the way. Your edge: structure, links, consistency, the deterministic checks |
| **Candidate-specific questioning, with rubrics calibrated by outcomes** | **Highest, over time** | Questions alone are copyable. *Knowing which questions separate good from bad candidates for a React role at 4 years' experience*, from thousands of recorded results, is not |
| Repository-level engineering analysis | Medium | Hard to do well (context selection, attributing authorship). Incumbents haven't, because their business is question banks |
| Hiring outcome feedback loops | **High, but slow** | Needs volume and customers who log outcomes. Design the "submitted → interviewed → hired" capture to take one click |
| Candidate intelligence graph | Low value early | Storing candidate data across customers raises DPDP and GDPR problems (purpose limitation). **Don't pool candidate data across tenants without explicit consent** |
| Company-specific hiring criteria | Medium (workflow lock-in) | Once an agency encodes each client's bar ("Client X rejects anyone who can't explain their indexing strategy"), switching away hurts |
| Historical candidate performance | High, legally delicate | Same as the outcome loop; aggregate and anonymise |

**The moat strategy, plainly:** win on *workflow fit and evaluation quality* in one niche, and capture outcomes from the first customer. The outcome-calibrated question and rubric bank is the only thing that compounds. It's worthless until you have about 1,000+ candidates with outcomes. Before then you're a well-executed tool, and that's fine for ₹1 crore ARR.

---

## 6. Technical architecture

Principle: **one deployable app, one database, one queue.** A small team. No microservices, Kubernetes, or vector database until there's a measured need.

### 6.1 Stack recommendation

| Layer | Choice | Why / alternatives |
|---|---|---|
| App | **Next.js (or keep React Router 7) + TypeScript, server-rendered**, API routes on the same server | You already know React and TS. Keep keys on the server. Alternative: separate Express API. Not needed yet. |
| DB | **Postgres** (Neon, Supabase, or RDS) + Prisma | You have Prisma. JSONB for LLM outputs. |
| Auth | **Better Auth or Clerk**, with organisations | Clerk is fastest for organisations and roles; Better Auth is self-hosted and cheaper at scale |
| Multi-tenancy | Shared DB, `org_id` on every table, **Postgres row-level security** as a second line of defence | Separate schema per tenant isn't needed until enterprise customers demand it |
| Files | S3 or Cloudflare R2, private buckets, presigned URLs | R2 has no egress fees |
| Jobs / queue | **pg-boss** (queue in Postgres) or **Inngest / Trigger.dev** | Avoid Redis plus BullMQ until you need it; pg-boss means one less service |
| LLM | Provider-agnostic thin wrapper; **cheap model** (Claude Haiku 5.5 / Gemini Flash-class) for extraction, a **strong model** (Claude Sonnet 5.5) for code reading and question writing. Structured outputs (JSON schema), and **store prompt version + model + inputs hash** per output | Reproducibility and auditability are compliance requirements, not extras |
| Embeddings / vector search | **Not in the MVP.** Postgres `pgvector` later for "find similar past candidates" search | No retrieval problem exists yet |
| GitHub | GitHub App or OAuth app (the candidate connects their account); REST + GraphQL; ETag caching | Respect rate limits; cache per repo SHA |
| Codeforces | Official API, throttled to 1 request every 2 s with a global limiter | v1 only |
| Transcription (v1 async interview) | Whisper-class API or Deepgram | ~$0.004–0.006/min |
| Billing | **Razorpay** (India, GST invoices) + Stripe (international) | Agencies want GST invoices |
| Observability | Sentry + structured logs (Axiom or Better Stack) + an LLM trace store (Langfuse, self-hostable) | Langfuse to debug prompts and track cost per candidate |
| Hosting | Vercel or Railway or Render for the app, plus a worker process; or one small VM with Docker Compose | Avoid AWS complexity until a customer needs a VPC |

### 6.2 System diagram

```
 Recruiter (browser) ──► Web app (SSR + API) ──► Postgres (RLS, org_id)
                               │   ▲                 ▲
                 enqueue job   ▼   │ results         │
                         Job queue (pg-boss) ──► Worker(s)
                                                  ├─ Resume parser (pdf/docx → text → LLM extract)
                                                  ├─ GitHub fetcher (App/OAuth, cache by SHA)
                                                  ├─ Evidence mapper (claims ↔ repos/files)
                                                  ├─ Question generator (LLM, rubric)
                                                  └─ Report renderer (HTML → PDF)
 Candidate (browser) ──► Consent + GitHub OAuth page (magic link)
 Object storage (R2/S3): resumes, reports      LLM APIs      Langfuse/Sentry
```

### 6.3 Data flow (MVP)

1. The recruiter creates a **Job** (pastes the JD); an LLM extracts the requirements, and the recruiter edits them.
2. The recruiter uploads a resume, creating a **Candidate** and an **Application**. A parse job runs: text, then **Claims** (each with its source span and type: skill, experience, achievement, project).
3. Optionally, the candidate gets a **consent link**, reads what will be analysed, and connects GitHub (OAuth) or pastes repo URLs; consent is logged.
4. A GitHub job runs: select relevant repos (match them to claims and the JD; top 3–5) → fetch the tree and key files (cap about 60k tokens per repo) → authorship stats → **Evidence** rows linked to claims.
5. A question job runs: claims + evidence + JD + seniority → **ScreeningScript** (questions, expected answer points, red flags).
6. The recruiter runs the call, ticks the rubric and adds notes, then sets a decision and shares the **client report**.
7. Later, the recruiter logs the **outcome** (client interview, offer, joined). This is the data moat.

### 6.4 Database schema (core)

```sql
organizations(id, name, plan, created_at)
users(id, org_id, email, role[owner|admin|recruiter|viewer])
jobs(id, org_id, title, jd_text, requirements jsonb, seniority, client_name, status)
candidates(id, org_id, name, email, phone, github_login, consent_status, consent_at, deleted_at)
applications(id, org_id, job_id, candidate_id, status, outcome[none|submitted|client_interview|offer|joined|rejected], outcome_at)
documents(id, org_id, candidate_id, kind[resume], storage_key, sha256, parsed_text)
claims(id, org_id, application_id, type, text, source_span, normalized jsonb)
evidence(id, org_id, claim_id, source[github|resume|candidate_note], url, ref_sha, summary,
         verdict[supported|partial|no_evidence|inconsistent], details jsonb)
repo_snapshots(id, github_repo_id, sha, analysis jsonb, fetched_at)      -- shared cache, no PII beyond public repo
screening_scripts(id, org_id, application_id, questions jsonb, model, prompt_version, created_at)
rubric_results(id, org_id, script_id, question_id, rating, notes, rated_by)
reports(id, org_id, application_id, storage_key, share_token, expires_at)
llm_runs(id, org_id, purpose, model, prompt_version, input_hash, tokens_in, tokens_out, cost_usd, latency_ms)
audit_log(id, org_id, actor_id, action, entity, entity_id, at)
usage_counters(org_id, period, candidates_processed)
```

### 6.5 API design (REST, org-scoped from the session)

```
POST   /api/jobs                       GET /api/jobs/:id
POST   /api/jobs/:id/applications      (multipart resume) → 202 {applicationId}
GET    /api/applications/:id           (claims, evidence, script, status)
POST   /api/applications/:id/consent-link → {url}
GET    /c/:token                       (candidate consent page; GitHub OAuth callback)
POST   /api/applications/:id/rubric    PATCH /api/applications/:id {status, outcome}
POST   /api/applications/:id/report    → {shareUrl}
GET    /r/:shareToken                  (client-facing report, expiring)
DELETE /api/candidates/:id             (DPDP/GDPR erasure)
POST   /api/webhooks/razorpay
```

Processing is async: a 202 response, then polling or SSE for status. Simple first.

### 6.6 Security and privacy (not optional: this is candidate personal data)

- **All API keys stay on the server.** (This is your current code's critical bug.)
- RLS by `org_id`, per-tenant authorisation checks in one shared helper, and tests that try to read another tenant's data.
- Encryption at rest (provider default) and TLS. Resumes in a private bucket; reports shared through expiring tokens.
- **Consent and notice before analysing GitHub.** Only public, job-relevant data. Retention limit, for example delete after 12 months or on request. A DPDP-compliant notice (core duties from 13 May 2027) and an erasure endpoint.
- **Prompt-injection defence:** resumes and READMEs can contain hidden instructions (Stepstone: 26% of recruiters with confirmed fraud cases saw prompt injection in application documents). Treat candidate text as data, wrap it in delimiters, constrain outputs with JSON schema, never let the model's output trigger actions, and flag "instructions detected in resume" to the recruiter. That flag is itself a useful fraud signal.
- **No automated rejection.** Every decision is human. Log which version of the AI output was shown.
- Bias hygiene: strip name, photo, gender, age and college prestige before LLM evaluation prompts; review question outputs for protected attributes; run periodic sample audits.
- LLM provider settings: zero data retention or no training on your data (available on major APIs).

### 6.7 Infrastructure cost estimates (monthly, in USD; ₹ at about 85/$)

LLM cost per candidate (estimate): resume extraction ~5k tokens on a cheap model (≈$0.01); repo reading 3 repos × ~40k input tokens on a mid-tier model (≈$0.30–0.50); question generation ~15k tokens (≈$0.05–0.10). **Total about $0.40–0.70 per candidate with GitHub, about $0.10 without.** Caching by repo SHA and using a cheaper model for repo summaries could halve this.

| Scale | Candidates/month | App + DB + storage + monitoring | LLM | Total | ≈ ₹ |
|---|---|---|---|---|---|
| Pilot | 500 | $50–80 (Railway/Vercel hobby, Neon free/launch, R2) | $150–300 | **~$200–380** | ₹17–32k |
| 20 customers | 5,000 | $150–300 | $1.5k–3k | **~$1.7–3.3k** | ₹1.4–2.8 lakh |
| 100 customers | 30,000 | $600–1,200 | $8k–18k | **~$9–19k** | ₹7.5–16 lakh |

**Implication:** LLM cost is your main cost of goods sold. Price per candidate processed (or as plans with candidate caps). Never offer unlimited.

---

## 7. MVP and execution

### 7.1 Phases

| Phase | Scope | Gate to move on |
|---|---|---|
| **0. Validation (weeks 1–4)** | Interviews + **a manual "concierge" service**: you run the analysis by hand (with your own scripts or ChatGPT) and deliver PDF briefs to 3–5 agencies | ≥2 agencies **pay** (even ₹5–10k) or sign a paid pilot LOI |
| **1. MVP (weeks 5–12)** | Section 7.2 below | 3 paying pilots use it weekly; ≥30% of screened candidates have an outcome logged |
| **2. First commercial release (months 4–6)** | Async "explain your project" interview, Zoho Recruit / Naukri RMS / Chrome extension, comparison, team features, Razorpay billing, Codeforces (if campus demand exists) | 15–20 paying customers, logo churn under 5% per month |
| **3. Advanced (months 7–12)** | Outcome-calibrated question bank, client portal, more ATS integrations (via a unified API), fraud and identity continuity, analytics | ₹50 lakh+ ARR run-rate |
| **4. Long-term** | "Verified technical screening" becomes a standard that agencies' *clients* require; an anonymised benchmark dataset | Network effect between agencies and clients |

### 7.2 MVP scope

**In:**
1. Organisation sign-up; recruiter login (owner + recruiter roles only).
2. Create a job from a pasted JD; the requirements can be edited.
3. Upload a resume (PDF/DOCX), one or many at a time.
4. A claims table: each claim's type, its source line, and a verdict (supported / partial / no evidence / inconsistent), with links to evidence.
5. GitHub evidence: from a GitHub username or repo URLs the candidate supplied, plus an **optional candidate OAuth consent link**. Covers repo selection, authorship stats, a plain-English walkthrough, and evidence linked to claims.
6. A **screening script**: 6–10 questions (claim probes, code probes, fundamentals) with answer guides, red flags, and rubric tick-boxes.
7. Record the rubric and set a decision (advance / hold / reject, **made by a human**).
8. A shareable client report (an expiring link plus a PDF).
9. Outcome dropdown on each application.
10. Usage metering (count candidates processed); manual invoicing is fine.

**Out (on purpose):** LeetCode (never), Codeforces, any 0–100 score or AI ranking, coding sandbox, video interviews, ATS integrations, comparison view, analytics, SSO, a candidate-facing profile, embeddings, mobile, multiple languages, Stripe/Razorpay automation (invoice by hand).

### 7.3 User workflow (agency recruiter)

1. Log in, then create a job: "Senior Node.js dev – Client X" (paste the JD).
2. Drag in 10 resumes. Within about 2 minutes each, a status shows: *8 claims · 3 supported · 4 no evidence · 1 inconsistency*.
3. Open a candidate, read the "Inconsistency: claims 5 years of Bun (released 2022)" flag and the "No public evidence for Kafka" note.
4. Optionally click "Request GitHub verification" and send the link to the candidate on WhatsApp. They consent and connect, and evidence updates.
5. Call the candidate with the script open, tick the rubric, add notes, and mark them as advancing.
6. Click "Share report" and attach the link to the client submission email.
7. Two weeks later, set the outcome to "Client interview".

### 7.4 Acceptance criteria (selected)

- Parsing a resume and extracting claims finishes in under 60 s at p95; GitHub analysis of 3 repos in under 3 minutes at p95.
- Every claim shows the resume text it came from; every "supported" verdict links to a specific repo, file or commit.
- Each script question cites the claim or file it targets; it never asks about protected attributes. A test set of 30 resumes is reviewed by hand before each prompt change.
- A missing GitHub profile produces "no public evidence", never a penalty or a lower status. A parse failure shows an error state and **never a default score**.
- The candidate consent page lists the data used, how long it's kept, and how to have it deleted. Deletion removes the documents, claims, evidence and reports within 7 days.
- No secrets in the client bundle (CI check: grep the build output for key patterns). Tenant isolation test passes.
- Every LLM output stores the model, prompt version, input hash and cost.

### 7.5 Milestones (one developer, ~8 weeks after validation)

| Week | Deliverable |
|---|---|
| 1 | Clean repo: server-only keys, `.gitignore`, auth + orgs, schema, deploy pipeline |
| 2 | Resume upload → parse → claims (structured output) + deterministic inconsistency checks |
| 3 | JD requirements + coverage view; claims UI |
| 4–5 | GitHub: repo selection, authorship, file sampling, walkthrough, evidence mapping; consent/OAuth page |
| 6 | Screening script generation + rubric capture |
| 7 | Client report (HTML → PDF, share link), outcome field, usage counter, Langfuse/Sentry |
| 8 | Hardening: evaluation set of 30 resumes, prompt-injection tests, deletion flow, pilot onboarding |

**Dependencies:** a GitHub App/OAuth app registration; LLM API with zero data retention; Postgres; object storage; a domain + email (for magic links); a DPDP-style privacy notice (have a lawyer review it before charging).

### 7.6 Success metrics

- **Activation:** ≥10 candidates processed in a pilot's first week.
- **Weekly usage:** ≥60% of pilot recruiters use it every week by week 4.
- **Script use:** ≥50% of generated scripts have rubric entries (proof they're used on real calls).
- **Outcome metric (the one that sells):** client interview rate of submissions (submission-to-interview ratio) for screened vs. unscreened candidates. Target: a **+20% relative** lift. Also: proxy or fraud cases caught.
- **Time:** recruiter screening prep time per candidate drops from about 15 minutes to under 3.
- **Commercial:** pilot → paid conversion ≥60%; net revenue retention >100% in year one.

---

## 8. Business model

### 8.1 Pricing options considered

| Model | Fit |
|---|---|
| Per-seat subscription | Indian agencies are used to ₹1,250–3,750 per recruiter per month for an ATS. Seats don't track your LLM costs. |
| **Per candidate processed (credits)** | Matches costs and value; buyers already know it from HackerRank and CodeSignal (~$15). **Primary.** |
| Per assessment | The same as credits for async interviews in v1. |
| Enterprise | Annual contract, custom credits, SSO, DPA. Later. |
| Agency pricing | Credits plus a per-client branded report. |
| API | For ATS vendors or HR-tech partners wanting embedded verification. v2+; it can be a strong channel. |

### 8.2 Proposed pricing (to be tested, not decided)

| Plan | Price | Includes |
|---|---|---|
| Pilot | ₹0 for 2 weeks, then must convert | 50 candidates |
| **Starter** | ₹9,999/month | 150 candidates (~₹67 each), 3 users |
| **Growth** | ₹24,999/month | 500 candidates (~₹50 each), 10 users, branded client reports |
| Scale / Enterprise | ₹60k+/month or annual | Custom volume, ATS integration, DPA, SSO |
| Overage | ₹80 per candidate | – |

Gross margin: at ₹50 per candidate against roughly ₹35–60 (about $0.40–0.70) in LLM cost with GitHub, **the margin is thin**. Most candidates won't have GitHub (about ₹10 cost), so the blended margin should be 70–80%. Watch this; it's why "unlimited" is forbidden. If costs run hot, switch repo summaries to cheaper models and cache harder.

**₹1 crore ARR = ₹8.33 lakh MRR.** That means roughly **35 Growth customers + 10 Scale customers**, or about 55 customers at a ₹15k blended rate. In India's agency market that's reachable within 18–30 months *if* the outcome metric holds. To go well beyond it, sell in USD to US staffing firms and startups, where the same product sells at 3–5 times the price.

### 8.3 Acquisition channels

1. **Founder-led outbound** to agency owners on LinkedIn (IT staffing, Bengaluru, Hyderabad, Pune, Noida, Chennai). Your opener is the fraud and client-rejection pain, not "AI".
2. **Content specific to the niche:** "How we caught 3 proxy candidates this month", a free "resume claim checker" tool that also captures leads (rate-limited, no data kept).
3. **Communities:** recruiter WhatsApp and LinkedIn groups, NASSCOM/ISF staffing events, and Indian HR-tech meetups.
4. **Partnerships:** Zoho Recruit Marketplace listing, ATS resellers, and freelance technical interviewers who could white-label it.
5. Later: a referral credit (one month free per referred agency).

### 8.4 Sales strategy, pilots and retention

- **Pilot design:** 2 weeks, 50 candidates, one job per client. Success criteria agreed **in writing up front** (e.g. submission-to-interview ratio up, or ≥1 fraud case caught). Convert to paid at the end, or walk away.
- **Retention mechanisms:** client reports become part of how they sell; history of candidate evidence; each client's specific hiring bar is encoded; outcome analytics ("your submission-to-interview ratio improved from 22% to 31%").
- **Commercial risks:** price sensitivity, a ChatGPT do-it-yourself substitute, incumbents adding the feature, slow outcome data, compliance cost for EU or US customers.

### 8.5 The first 5 paying customers

1. **Make a list of 60 agency owners and delivery heads** placing software developers (LinkedIn search: "IT staffing" + "founder", 10–100 employees).
2. **Send 15 messages a day** offering: "Send me 10 developer resumes you're about to submit. Within 24 hours I'll send back which claims don't hold up and a screening script for each one. Free."
3. Deliver **by hand** (your own scripts + careful prompting, checked yourself). Ask: "Did this change a submission decision? Would you pay ₹X for this every month?"
4. For the ones who say yes: **send a paid pilot invoice** (₹5–10k for the next 100 candidates, still mostly manual). Payment, not praise, is the signal.
5. Build only what those paying pilots used repeatedly. Ask each paying pilot for **two introductions** to other agency owners.

Expect about 60 contacts → 15 conversations → 6 free trials → 2–3 paid. Repeat twice to reach 5.

---

## 9. Validation plan (before substantial development)

### 9.1 Interview questions (agency owners, recruiters, engineering managers)

Ask about the past, not hypotheticals. No pitching in the first 20 minutes.

1. Walk me through the last developer you submitted or hired, from resume to decision. Where did time go?
2. Of your last 20 submissions, how many did the client reject before interviewing, and why? (Get numbers.)
3. Tell me about the last time a candidate wasn't who or what their resume said. How did you find out, and what did it cost you?
4. How do your recruiters judge technical depth today? Who do you ask when unsure?
5. What tools do you pay for now? What did you last cancel, and why?
6. Have you tried using ChatGPT for screening? What happened?
7. If a candidate's GitHub were available, would your recruiters look at it? Do they now?
8. Who decides on buying tools here? What did your last tool purchase cost, and how long did it take?
9. What would have to be true for you to pay ₹10k/month for something in this area?
10. Can I see (anonymised) your last 10 rejected submissions?

**Signals of real intent:** they share real data, introduce you to colleagues, agree to a paid pilot, or give a specific price and date. **False signals:** "great idea", "send me the link when it's ready", "we'd definitely use it".

### 9.2 Process

| Week | Activity |
|---|---|
| 1 | 15 interviews (10 agencies, 5 startup engineering managers or recruiters). Write up the pain in each interviewee's own words. |
| 2 | Concierge: hand-made briefs for 5 interested parties (10 candidates each). Measure whether the briefs changed decisions. |
| 3 | Clickable prototype (Figma, or a screen made from the briefs): recruiters try to use a script in a real call. Watch them; note where they stall. |
| 4 | Pricing conversations with a real invoice. Target: 2 paid pilots. |

### 9.3 Metrics to measure in validation

- The share of candidates with any useful public evidence (if under 20%, lean fully on resume-only scripts).
- Recruiter-rated usefulness of scripts (would use / used on a call / changed a decision).
- Claims flagged per resume; share confirmed by the recruiter as genuinely suspect.
- Time to produce a brief by hand (tells you what to automate first).
- Conversion: interview → concierge trial → paid.

### 9.4 Willingness to pay

- Use **Van Westendorp-style** questions only *after* they've seen a real brief ("At what price is this too expensive to consider? A bargain?").
- The real test: **send an invoice**. A pre-payment or a signed pilot with a price.

### 9.5 What would invalidate the idea (decide these thresholds now)

- Fewer than **2 of 10** concierge users pay anything after 4 weeks.
- Recruiters don't use the scripts on real calls (they say it's useful but rubric use stays under 30%).
- Agencies say client rejections come from **CTC, notice period or availability**, not technical fit or fraud. If so, this solves the wrong problem.
- A free ChatGPT prompt gives "about the same" briefs in a blind comparison by recruiters.
- Public evidence exists for under 10% of candidates **and** resume-only scripts are rated "generic".

If invalidated, the best pivot is to keep the code-reading engine and sell **"explain your own project" async interviews** to startups (v1 feature, built as a standalone product), or stop.

---

## 10. Commercial risks (summary)

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| A free ChatGPT prompt is "good enough" | High | Fatal | Deeper code reading, evidence links, client reports, outcome data; blind tests in validation |
| Incumbent ships "resume-based questions" | High | Severe | Own the agency niche and its client-facing workflow; move fast on integrations |
| Agencies too price-sensitive | Medium | Severe | Price per candidate; sell on placement economics (one extra placement ≈ ₹50k–1.5 lakh fee) |
| Thin public evidence | High | Medium | Script works from the resume alone; GitHub OAuth for depth |
| Regulation (DPDP May 2027, EU AI Act Dec 2027, NYC LL144) | Certain | Medium | Consent, no automated decisions, logs, deletion, bias reviews from day one; avoid EU until the product is mature |
| LLM cost spikes | Medium | Medium | Per-candidate pricing, caching, cheaper models for summaries |
| Founder doesn't sell | ? | Fatal | Commit to 50 conversations before writing MVP code |

---

## 11. Honest verdict

**Is it worth building as a commercial SaaS?**
As originally conceived (a GitHub + LeetCode + resume aggregator with an AI score): **no.** It's a feature, it's legally fragile, and part of it breaks LeetCode's terms. As a **claim-verification and candidate-specific technical screening tool for agencies**: **maybe. It's worth 4 weeks of validation and a small amount of money.** The trust and fraud problem is real, growing, and documented. Whether *agencies will pay you* rather than use ChatGPT is unproven. Find out before writing code.

**What I'd build first:**
Nothing, for 4 weeks. Do the concierge service by hand. Then the MVP: resume → claims with evidence → screening script tailored to the candidate → client report → outcome capture. GitHub evidence is in, with candidate OAuth.

**What I'd remove completely:**
LeetCode, the 0–100 score and auto-ranking, the consistency score, stars and followers, "tutorial clone" verdicts (keep them as evidence notes), your own coding sandbox, AI-text detection, anything that looks like an ATS, and the candidate-profile marketplace.

**What could make it a ₹1 crore ARR business:**
About 40–55 agencies or startups paying ₹15–25k/month, won through a measurable outcome. "Your submission-to-interview ratio rose 25%" or "we caught 4 proxies this quarter" is the line that sells. Client-facing reports turn customers into a channel (their clients see the brand). A later push into US staffing firms in USD gets you past ₹1 crore.

**What could kill it:**
(1) "ChatGPT does this for free." (2) Ashby or HackerRank ships the same thing as a free feature for their installed base. (3) You build for 6 months before anyone pays. (4) A fairness or privacy incident from scoring people on public data without consent. (5) Not doing the sales calls.

**The very next step:** rotate the leaked keys, add a `.gitignore`, and book 15 interviews this week.
