# Rust · Edition 2021
Use checked slices and four-limb words. No dependencies or build scripts. The factory supplies Cargo.toml pointing the binary at src/integration.rs. Declare sibling modules with mod. Unit tests use #[test] under tests with explicit #[path] modules where needed.

```json
{"extension":"rs","kernelContract":true,"compile":["cargo","build","--offline","--release"],"run":["./target/release/vm"],"unit":["cargo","test","--offline"],"state":["./target/release/vm","--state"]}
```
