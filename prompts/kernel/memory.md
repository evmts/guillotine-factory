# Memory

Implement MLOAD, MSTORE, MSTORE8, MSIZE, MCOPY, CODESIZE, CODECOPY, CALLDATASIZE, CALLDATALOAD, CALLDATACOPY, RETURN and REVERT. Charge expansion C(w) = 3w + floor(w²/512) before allocation. RETURN and REVERT stop dispatch and preserve output bytes.

## Tests first

```json
[
  {"input": {"code": "602a60005260206000f3", "gas": 18}, "expect": {"gas": 0, "status": "ok", "stack": [], "output": "000000000000000000000000000000000000000000000000000000000000002a"}},
  {"input": {"code": "600051", "gas": 8}, "expect": {"gas": 0, "status": "out_of_gas"}},
  {"input": {"code": "60006000fd", "gas": 8, "eips": [140]}, "expect": {"gas": 2, "status": "revert", "stack": [], "output": ""}},
  {"input": {"code": "6000600060005e", "gas": 12, "eips": [5656]}, "expect": {"gas": 0, "status": "ok", "stack": [], "output": ""}},
  {"input": {"code": "600035", "gas": 6, "data": "ab"}, "expect": {"gas": 0, "status": "ok", "stack": ["ab00000000000000000000000000000000000000000000000000000000000000"], "output": ""}}
]
```
