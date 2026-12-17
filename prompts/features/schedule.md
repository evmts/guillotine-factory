# Schedule

Define byte-PC to dispatch-index maps and immutable eight-byte items where representable.

[Execution specs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/gas.py)

## Tests first

Compare a jump to a block with oversized immediate data and an out-of-gas halfway through the block. Force the fallback on dynamic gas.

## Implementation

Form basic blocks, calculate stack envelopes and static gas, keep slow paths for exceptional prefixes and charge dynamic gas in order.
