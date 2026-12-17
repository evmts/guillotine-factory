# Dispatch

Own STOP, JUMP, JUMPI, PC, GAS and JUMPDEST, instruction decoding and trace capture. Route other instructions to step. Treat fall-through as STOP without an extra charge. Never scan PUSH payloads as opcodes.

## Tests first

```json
[
  {"input": {"code": "6003565b58", "gas": 14}, "expect": {"gas": 0, "status": "ok", "stack": ["4"], "output": ""}},
  {"input": {"code": "605b600156", "gas": 20}, "expect": {"gas": 0, "status": "bad_jump"}},
  {"input": {"code": "600060ff57", "gas": 16}, "expect": {"gas": 0, "status": "ok", "stack": [], "output": ""}},
  {"input": {"code": "5a", "gas": 9}, "expect": {"gas": 7, "status": "ok", "stack": ["7"], "output": ""}}
]
```
