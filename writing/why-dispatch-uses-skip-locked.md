A job queue has one hard moment: many workers ask for the next job at the same instant. If two of them get the same job, it runs twice. If they queue up behind each other, the queue is slow.

In [Dispatch](https://github.com/hardik-thapar/dispatch), every job is a row in PostgreSQL, and a worker claims a row before running it. There are three common ways to write that claim, so I built all three and measured them.

## The test

16 claimers going at 20,000 queued jobs, one job per claim, no handlers. This isolates the claim itself. It is a laptop with Postgres on the same machine, so read the numbers as relative, not absolute.

| Claim strategy | Jobs/s | Double claims |
|---|---|---|
| select, then update | 1,112 | 102,921 (83.7% of claims) |
| `FOR UPDATE` | 4,438 | 0 |
| `FOR UPDATE SKIP LOCKED` | 15,473 | 0 |

## Select, then update

The obvious version reads a queued row, then updates it to "running". Between the two statements another worker can read the same row. With 16 claimers that happened constantly: 83.7% of claims were doubles. This is a correctness bug, not a performance problem.

## FOR UPDATE

Locking the row while selecting it fixes the doubles. But every worker now wants the same first row. One gets it, and the other fifteen wait for its lock. Correct, and about 3.5 times slower than the next option.

## FOR UPDATE SKIP LOCKED

`SKIP LOCKED` tells Postgres to ignore rows that another transaction has already locked and move on to the next one. Each worker gets a different row immediately, nobody waits, and nobody gets a duplicate. It was the fastest and had zero double claims.

## Claiming is only half of it

A claim is useful only if a dead worker's job comes back. In Dispatch a claim is a lease that the worker keeps alive with heartbeats. If the worker is killed, the lease expires and a reaper puts the job back in the queue. Every update also checks the attempt number, so a worker that lost its job cannot write a result for it.

I tested this by killing workers with `kill -9` while they ran jobs: 6,000 jobs and 60 kills in total, and no accepted job was lost. With a 3 second lease, the median time until another worker restarted an interrupted job was 2.9 seconds.

## What this does not show

- One machine, one Postgres, workers on the same box, no network between them.
- The claim benchmark skips everything after the claim, so don't compare its jobs/s with the throughput numbers.
- Dispatch is at-least-once, not exactly-once. A job can run twice after a crash, so handlers need to be idempotent.

The full numbers, and the scripts to reproduce them, are in the repository: `make bench` and `make chaos`.
