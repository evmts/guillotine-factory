# Trie

Separate account and storage commitments, receipt tries and ephemeral snapshots.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/merkle_patricia_trie.py)

## Tests first

Compare the empty root and a two-key leaf split, insert out of order, delete and compact paths, and verify account RLP against execution-specs.

## Implementation

Implement canonical hex-prefix paths, branch nodes, inline-node threshold and root hashing with deterministic storage iteration.
