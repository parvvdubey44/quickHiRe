# Concierge playbook (weeks 1–4)

The goal: make screening briefs **by hand** for 3–5 agencies, learn which checks catch
real problems, and get 2 agencies to pay before writing product code.

Files:
- `brief-prompt.md`: the prompt that writes the brief.
- `feedback-log.csv`: one row per candidate. This log is your first proprietary data.
- `candidates/`: put resumes and briefs here. It is git-ignored. **Never commit it.**

---

## 1. Outreach

### First message (LinkedIn / WhatsApp, to agency owners and delivery heads)

> Hi [Name], I'm building a tool for IT staffing teams that checks developer resumes
> before they go to the client: which claims hold up, what's inconsistent, and a
> 15-minute call script so your recruiters can test whether the candidate can explain
> their own work.
>
> I'm doing the first ones by hand. Would you send me 5–10 resumes you're about to
> submit (with the JD)? I'll send back a brief for each within 24 hours, free. If it
> catches nothing useful, you've lost nothing.

### Follow-up (3 days later, once)

> Hi [Name], following up. Even 3 resumes for a role you're working on right now is
> enough to see if this is useful. Happy to sign an NDA.

### After delivering briefs

> Did any brief change what you did with a candidate? Any flag that turned out to be a
> real issue, or one that was wrong? (Their answers go straight into the feedback log.)

### Asking for money (after ~2 weeks of free briefs)

> For the next 100 candidates I'd charge ₹[5,000–10,000], same 24-hour turnaround.
> If that works, I'll send an invoice today.

A yes without payment is not a yes. Send the invoice.

---

## 2. Per-candidate process (target: 20–30 min each)

1. **Get consent sorted.** The agency must have the candidate's permission to share the
   resume for screening. Ask them to confirm this. Remove phone, email and address
   before pasting anything into an AI tool. Use an ID (e.g. `AGY1-007`) instead of the
   name in your files.
2. **Copy the resume text.** Check for hidden text yourself: select all in the PDF
   (Cmd+A) and paste into a plain text editor. White or tiny text shows up there.
3. **Run the quick checks** in section 3. Write the findings into the
   `<code_evidence>` block or as notes.
4. **Run the prompt** in `brief-prompt.md`.
5. **Read the brief before sending.** Delete any question you couldn't defend to an
   engineer. Fix anything wrong. You are the quality control.
6. **Send it, then log the row** in `feedback-log.csv`.
7. **Two weeks later, ask what happened** (submitted? client interview? offer?) and
   update the row.

---

## 3. Quick checks, and how far you can trust each one

**Be honest with agencies about this:** most resume claims cannot be proven true from
the outside. What you can do is (a) catch contradictions and impossible claims with
high confidence, (b) confirm some claims with evidence, and (c) turn the rest into
questions. The call script is the main product; the checks are the supporting part.

| Check | How | Confidence when it flags something |
|---|---|---|
| Overlapping dates, gaps, future dates | Read the resume (the prompt also does it) | **High.** It's on the page. Can still have an innocent reason (freelance overlap), so it's a question, not a verdict. |
| Tech claimed longer than it has existed | Look up the release date | **High**, if you checked the date |
| Company exists and existed when they joined | Search the company on the MCA portal (mca.gov.in → Master Data) for incorporation date and status. Check the company website and LinkedIn page manually. | **Medium–High.** Watch for renamed companies and foreign parents. A company that doesn't show up is a question, not proof. |
| GitHub account is really theirs | Ask the candidate to put a code word (e.g. `qh-7319`) in their GitHub profile bio for a day, or create a public gist with that name | **High** |
| Repo is their own work | Commands below | **Medium.** Commit author names can be faked, but a fork, a single huge first commit, or someone else making 90% of the commits is a strong signal to ask about. |
| Employer and dates (India, salaried) | With explicit consent, the candidate can share their EPFO service history (via UMANG / EPFO portal) showing employer names and dates. Look, don't store. | **High** for employers that pay PF. Small firms and contract roles may not appear, or appear under the vendor's name. Optional; never pressure the candidate. |
| Metrics claims ("cut latency 40%") | Can't be checked from outside | **None.** Ask about it in the call. |
| Team leadership, ownership claims | Can't be checked from outside | **None.** Ask about it in the call. |

Don't scrape LinkedIn or LeetCode. Look at public profiles manually if you need to.

### GitHub commands

Clone without running anything from the repo:

```bash
git clone --filter=blob:none https://github.com/OWNER/REPO /private/tmp/qh-repos/REPO
```

Who made the commits:

```bash
git -C /private/tmp/qh-repos/REPO shortlog -sne --all
```

When it started, and whether the first commit dumped a whole project:

```bash
git -C /private/tmp/qh-repos/REPO log --reverse --format='%ad %an' --date=short --shortstat | head -20
```

Is it a fork, and when was it created:

```bash
gh api repos/OWNER/REPO --jq '{fork, parent: .parent.full_name, created_at, pushed_at}'
```

File tree (to choose which 3–6 files to paste into the prompt):

```bash
git -C /private/tmp/qh-repos/REPO ls-files | head -100
```

Delete the clones when you're done.

---

## 4. What to learn by the end of week 4

- Which checks **actually caught real problems** (confirmed by the recruiter)?
- Which questions did recruiters **actually use** on calls, and which did they skip?
- What share of candidates had **any useful public code**?
- Did any brief **change a decision**?
- **Did anyone pay?**

Only the checks and question types that kept proving useful get turned into software.
