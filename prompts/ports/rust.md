# Rust kernel contract

Treat this as the public interface. The factory renders the Rust block into src/contracts.rs before authoring. Keep opcode behavior in independently authored modules. A contract change invalidates every consumer. A handler-only change must preserve the ABI.

```rust
use std::collections::HashMap;

// Word is four little-endian limbs. Externally byte strings are big-endian.
pub type Word = [u64; 4];
pub type Vm<T> = Result<T, &'static str>;
pub type Handler = fn(&mut Machine, u8, Word) -> Vm<bool>;
pub type Step = fn(&mut Machine, u8, Word) -> Vm<()>;
pub type Run = fn(&mut Machine, Step) -> Vm<()>;
pub const ZERO: Word = [0; 4];

pub fn word(n: u64) -> Word { [n, 0, 0, 0] }
pub fn signed(x: Word) -> bool { x[3] >> 63 != 0 }
pub fn index(x: Word) -> Option<usize> {
    if x[1..] != [0; 3] { return None; }
    usize::try_from(x[0]).ok()
}
pub fn decode(bytes: &[u8]) -> Word {
    let mut x = ZERO;
    for (i, b) in bytes.iter().rev().take(32).enumerate() {
        x[i / 8] |= (*b as u64) << (8 * (i % 8));
    }
    x
}
pub fn encode(x: Word) -> [u8; 32] {
    let mut bytes = [0; 32];
    for (i, limb) in x.iter().rev().enumerate() {
        bytes[i*8..i*8+8].copy_from_slice(&limb.to_be_bytes());
    }
    bytes
}

#[derive(Default)]
pub struct Machine {
    pub code: Vec<u8>,
    pub data: Vec<u8>,
    pub eips: Vec<u64>,
    pub gas: u64,
    pub read_only: bool,
    pub pc: usize,
    pub stack: Vec<Word>,
    pub memory: Vec<u8>,
    pub transient: HashMap<Word, Word>,
    pub trace: Option<Vec<usize>>,
    pub output: Vec<u8>,
    pub halt: Option<&'static str>,
}

impl Machine {
    pub fn charge(&mut self, cost: u64) -> Vm<()> {
        self.gas = self.gas.checked_sub(cost).ok_or("out_of_gas")?;
        Ok(())
    }
    pub fn pop(&mut self) -> Vm<Word> { self.stack.pop().ok_or("underflow") }
    pub fn push(&mut self, x: Word) -> Vm<()> {
        if self.stack.len() >= 1024 { return Err("overflow"); }
        self.stack.push(x);
        Ok(())
    }
}

// Each of stack, bits, arithmetic, memory, transient exports pub fn handle matching Handler.
// Return Ok(false) for an unowned byte with no side effects. Use Err for faults.
// dispatch exports pub fn run matching Run. It calls Step for unhandled bytes.
// Step takes the right-padded immediate as Word, ZERO outside PUSH.
// Set halt to Some("ok") or Some("revert") for normal halts. Stop when halt is set.
// integration declares the modules and wires these exact types. No peer imports elsewhere.
```
