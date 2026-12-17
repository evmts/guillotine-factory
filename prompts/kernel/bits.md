# Bits

Implement opcodes 10 through 1e including saturated shifts, BYTE in big-endian order, signed comparisons and CLZ. Gate shifts and CLZ independently.

## Tests first

```json
[
  {"input": {"code": "6001600010", "gas": 9}, "expect": {"gas": 0, "status": "ok", "stack": ["1"], "output": ""}},
  {"input": {"code": "600060011b", "gas": 9, "eips": [145]}, "expect": {"gas": 0, "status": "ok", "stack": ["0"], "output": ""}},
  {"input": {"code": "60001e", "gas": 8, "eips": [7939]}, "expect": {"gas": 0, "status": "ok", "stack": ["100"], "output": ""}},
  {"input": {"code": "60001e", "gas": 8, "eips": []}, "expect": {"gas": 0, "status": "invalid"}},
  {"input": {"code": "60ab601f1a", "gas": 9}, "expect": {"gas": 0, "status": "ok", "stack": ["ab"], "output": ""}}
]
```
