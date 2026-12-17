# Provider

Define a read-through state provider and an immutable block anchor.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/state_tracker.py)

## Tests first

Force a cache miss mid-call. Resume exactly once, compare gas to eager execution and reject a stale anchor or missing proof. Interleave two isolated VMs.

## Implementation

Keep reads injectable, deduplicated by block hash and key. Writes stay in the journal. Support fully offline replay.
