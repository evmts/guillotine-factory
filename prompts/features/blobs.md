# Blobs

Define versioned hashes, blob gas accounting, fee evolution and KZG point evaluation.

[point_evaluation](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/src/ethereum/forks/osaka/vm/precompiled_contracts/point_evaluation.py) · [test_blob_txs](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/cancun/eip4844_blobs/test_blob_txs.py) · [test_blobgasfee_opcode](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/cancun/eip7516_blobgasfee/test_blobgasfee_opcode.py) · [test_blob_base_fee](https://github.com/ethereum/execution-specs/blob/7577049e27dc1fb9bd1ea645e5df1cb584c72a50/tests/osaka/eip7918_blob_reserve_price/test_blob_base_fee.py)

## Tests first

Reject blob creation, empty hash lists, wrong versions and low fee caps. BLOBHASH past the last index yields zero. Check BLOBBASEFEE around reserve activation. Use official valid and tampered KZG vectors, incorrect input length and mismatched commitment hash.

## Implementation

Use a pinned trusted setup and vetted KZG backend with deterministic gas checks.
