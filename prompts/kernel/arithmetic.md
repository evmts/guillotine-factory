# Arithmetic

Implement opcodes 01 through 0b. Pop the top operand first. Use exact wide arithmetic for ADDMOD and MULMOD and truncate signed division toward zero. Bound EXP by modular exponentiation and meter significant exponent bytes.

## Tests first

```json
[
  {"input": {"code": "6002600703", "gas": 9}, "expect": {"gas": 0, "status": "ok", "stack": ["5"], "output": ""}},
  {"input": {"code": "6000600704", "gas": 11}, "expect": {"gas": 0, "status": "ok", "stack": ["0"], "output": ""}},
  {"input": {"code": "60036009600408", "gas": 17}, "expect": {"gas": 0, "status": "ok", "stack": ["1"], "output": ""}},
  {"input": {"code": "60ff60000b", "gas": 11}, "expect": {"gas": 0, "status": "ok", "stack": ["ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"], "output": ""}},
  {"input": {"code": "600260030a", "gas": 66, "eips": [160]}, "expect": {"gas": 0, "status": "ok", "stack": ["9"], "output": ""}}
]
```
