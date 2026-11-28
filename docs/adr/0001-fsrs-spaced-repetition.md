# FSRS spaced repetition, with Extra Practice outside the schedule

Each **Card** is scheduled per **Learner** with the FSRS algorithm (via `ts-fsrs`), mapping the two-button self-grade to FSRS's *Good* / *Again*. We chose this over a simpler weighted-random picker because due dates keep the daily workload small while still prioritising what is about to be forgotten; weighted random keeps resurfacing well-known words.

**Extra Practice** Reviews are recorded but never change a **Card**'s FSRS state or due date. This keeps the schedule trustworthy: drilling a word five times in one evening would otherwise inflate its stability and push it out for weeks.

## Consequences

- The FSRS state stored per Learner per Card is derived data. If the algorithm or its parameters change, it can be rebuilt by replaying that Card's scheduling Reviews in order — so every Review must record whether it affected the schedule.
- Due Cards not picked into a Quiz stay overdue until a later Quiz picks them; FSRS accounts for the longer elapsed time, so being overdue does no harm to the schedule.
