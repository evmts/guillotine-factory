# Transient

Implement TSTORE and TLOAD in this single-frame scope only. Static writes are exceptional. Never persist a slot into another request.

## Tests first

```json
[
  {"input": {"code": "602a60005d60005c", "gas": 209, "eips": [1153]}, "expect": {"gas": 0, "status": "ok", "stack": ["2a"], "output": ""}},
  {"input": {"code": "60005c", "gas": 103, "eips": [1153]}, "expect": {"gas": 0, "status": "ok", "stack": ["0"], "output": ""}},
  {"input": {"code": "600160005d", "gas": 106, "eips": [1153], "static": true}, "expect": {"gas": 0, "status": "static"}}
]
```
