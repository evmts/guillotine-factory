# Python · CPython 3.9+
Use standard-library modules, lowercase filenames, absolute sibling imports and arbitrary precision integers with explicit 256-bit masking. Run as a script. Unit tests use unittest and the supplied src import path.

```json
{"extension":"py","compile":["python3","-m","compileall","-q","src"],"run":["python3","-B","src/integration.py"],"unit":["python3","-B","-m","unittest","discover","-s","test"],"state":["python3","-B","src/integration.py","--state"]}
```
