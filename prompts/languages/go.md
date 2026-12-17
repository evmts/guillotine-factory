# Go · 1.24+
Use package main across src. Use standard library math/big with explicit value ownership or a four-limb word. Place package tests in src with the _test.go suffix. Use no external modules.

```json
{"extension":"go","compile":["go","build","-o","vm","./src"],"run":["./vm"],"unit":["go","test","./src"],"state":["./vm","--state"]}
```
