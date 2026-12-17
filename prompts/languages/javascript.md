# JavaScript · Node 24
Use ES modules with explicit .mjs imports and no npm dependencies. Use BigInt for EVM words. Convert an offset to Number only after validation. Use node:readline and node:test. Every test module imports the module it exercises.

```json
{"extension":"mjs","compile":["node","--check","src/integration.mjs"],"run":["node","src/integration.mjs"],"unit":["node","--test"],"state":["node","src/integration.mjs","--state"]}
```
