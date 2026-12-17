# Integration

Wire the selected handlers and dispatch by importing their actual exports. Provide a line-oriented CLI implementing the shared contract. Test multiple inputs, bounded malformed input handling, and isolation. No embedded cases or expected-output lookup.

## Tests first

```json
[
  {"input": {"code": "601460160160005260206000f3", "gas": 24}, "expect": {"gas": 0, "status": "ok", "stack": [], "output": "000000000000000000000000000000000000000000000000000000000000002a"}},
  {"input": {"code": "5b600056", "gas": 30}, "expect": {"gas": 0, "status": "out_of_gas"}}
]
```
