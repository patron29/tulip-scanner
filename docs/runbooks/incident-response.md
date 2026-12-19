# Incident response

What to do when Tulip Scanner is broken in production. Read the first
section now, before you need it.

The general method is in the `incident-response` skill listed in
[SKILLS.md](../../SKILLS.md). This page holds what is specific to this
project: who to tell, where to look and what has gone wrong before.

## First fifteen minutes

1. **Write down what was reported**, and the time.
2. **Tell the owner** that something is wrong and that it is being looked
   at. Do not wait until you understand it.
3. **Find out how bad it is**: what is broken, for whom, since when, and
   whether it is getting worse.
4. **Copy the recent logs and note the running version.** A rollback or a
   restart can wipe both. Take a minute, no more.
5. **Stop the damage** before finding the cause. If it started after a
   deployment, [roll back](../DEPLOY.md#rolling-back).
6. **Save the rest of the evidence**: the failing request and the state of
   the affected records.

An AI assistant investigates and proposes. It does not change production
without the owner's go-ahead (rule AC-09).

## Who to tell

| Who | For | How to reach them |
|-----|-----|-------------------|
| The repository owner | Every incident; every decision about production | Directly, never in a public issue |

## How serious is it

| Level | Means | Respond |
|-------|-------|---------|
| 1 | Money or personal data is at risk, or the system is down for everyone | Now. Stop the damage first |
| 2 | An important function is broken for some users, with no way round it | The same day |
| 3 | Something is wrong but there is a way round it | Through the normal process |

Anything that may involve leaked data or credentials is level 1 and
follows the security section of the `incident-response` skill.

## Where to look

| Question | Look in |
|----------|---------|
| Are the API and the database up? | <https://tulip-scanner.vercel.app/api/health> |
| What errors are happening? | Vercel, project `tulip-scanner`, Logs |
| Did a deployment go out? | Vercel, the same project, Deployments |
| Is the database full or paused? | The database host (MongoDB Atlas, if set up as in [DEPLOY.md](../DEPLOY.md)) |

## Things that have gone wrong before

Add an entry after every incident, so the next person starts from what was
learned.

None recorded yet. Common local problems are in [SETUP.md](../../SETUP.md).

## After the incident

Within a few days, write a review and add it to this folder as
`YYYY-MM-DD-review-short-title.md`. It covers:

- **What happened**, as a timeline in UTC.
- **Impact**: who, how many, for how long, and what it cost.
- **Cause**, and what allowed it to reach production.
- **What went well, and what slowed the response.**
- **Actions**, each with an owner and a date. At least one makes this kind
  of problem impossible or automatically caught.

The review is about the system, not about who made the mistake. Then update
the two tables above.
