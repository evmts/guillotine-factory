# Contracts

Define Machine with code, data, gas, eips, stack, memory, transient storage, static mode, pc, trace, push, pop, charge, fail and result. Export word mask and signed conversion. Make all fault states explicit. Provide exact signatures for adjacent functions. Each handler accepts (machine, opcode, immediate), returning true when recognized. Dispatch exports run(machine, step). Integration constructs the machine, routes handlers and catches VM faults. Keep imports acyclic.

## Tests first

```json
[
  {"input": {"code": "", "gas": 0}, "expect": {"gas": 0, "status": "ok", "stack": [], "output": ""}},
  {"input": {"code": "00", "gas": 7}, "expect": {"gas": 7, "status": "ok", "stack": [], "output": ""}},
  {"input": {"code": "fe", "gas": 3}, "expect": {"gas": 0, "status": "invalid"}}
]
```
