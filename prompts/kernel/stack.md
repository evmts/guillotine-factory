# Stack

Handle POP and PUSH0 through PUSH32, DUP1–16 and SWAP1–16. Dispatch supplies an already padded immediate. Enforce 1024 live words. Respect the PUSH0 activation flag.

## Tests first

```json
[
  {"input": {"code": "61ab", "gas": 3}, "expect": {"gas": 0, "status": "ok", "stack": ["ab00"], "output": ""}},
  {"input": {"code": "5f", "gas": 2, "eips": []}, "expect": {"gas": 0, "status": "invalid"}},
  {"input": {"code": "5f", "gas": 2, "eips": [3855]}, "expect": {"gas": 0, "status": "ok", "stack": ["0"], "output": ""}},
  {"input": {"code": "600160029080", "gas": 12}, "expect": {"gas": 0, "status": "ok", "stack": ["2", "1", "1"], "output": ""}},
  {"input": {"code": "8f", "gas": 10}, "expect": {"gas": 0, "status": "underflow"}}
]
```
