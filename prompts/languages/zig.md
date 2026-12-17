# Zig · 0.17.1
Use the standard library, explicit allocators, u256 and widened intermediates. Treat the repository root as module root. Build entry main.zig imports src/integration.zig. Test entry all_tests.zig imports each test module. The factory writes both import roots. Expose pub fn main with the target version's standard Init argument. Test allocation failures and leaks.

```json
{"extension":"zig","compile":["zig","build-exe","main.zig","-O","ReleaseSafe","-femit-bin=vm"],"run":["./vm"],"unit":["zig","test","all_tests.zig"],"state":["./vm","--state"]}
```
