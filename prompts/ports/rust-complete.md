# Rust execution interfaces

This contract is for the complete architecture. Each source module exports a public free function named exactly like its field in Ports, with the specified signature. Integration owns the module declarations, builds the table once, installs only the selected optional ports and supplies the JSON lines entry point. Keep all calls through the table, including recursion through dispatch. Mandatory entries must be real implementations. Test doubles belong in tests only.

## Tests first

```rust
#[path = "../src/contracts.rs"] mod contracts;
use contracts::*;

#[test]
fn frame_and_account_snapshots_have_independent_ownership() {
    let mut first = Frame::default();
    first.memory.push(7);
    first.stack.push([1,2,3,4]);
    let mut next = first.clone();
    next.stack.pop();
    next.memory[0] = 8;
    assert_eq!(first.stack, [[1,2,3,4]]);
    assert_eq!(first.memory, [7]);
    let owner = [1;20];
    let mut state = State::default();
    state.accounts.entry(owner).or_default().storage.insert([1;4],[2;4]);
    let mut shadow = state.clone();
    shadow.accounts.get_mut(&owner).unwrap().storage.clear();
    assert_eq!(state.accounts[&owner].storage[&[1;4]], [2;4]);
    assert_eq!(std::mem::size_of::<Address>(),20);
    assert_eq!(std::mem::size_of::<Word>(),32);
}

#[test]
fn revert_retains_output_and_is_distinct_from_a_fault() {
    let exit = Exit::Revert(vec![42]);
    assert!(matches!(exit, Exit::Revert(output) if output == [42]));
    assert_ne!(Exit::Revert(vec![]), Exit::Fault("out_of_gas"));
    let mut bytes = Vec::<u8>::new();
    assert!(bytes.try_reserve(usize::MAX).is_err());
}
```

## Interface

```rust
#![allow(dead_code)]
use std::collections::{BTreeMap as Map,BTreeSet as Set};
pub type Word = [u64;4]; // least significant limb first
pub type Address = [u8;20];
pub type Hash = [u8;32]; // wire order
pub type Bytes = Vec<u8>;
pub type ResultOf<T> = Result<T, &'static str>; // exact EEST exception or VM status
#[derive(Clone,Copy,Debug,Eq,Ord,PartialEq,PartialOrd)]
pub enum Fork { Frontier, Homestead, TangerineWhistle, SpuriousDragon, Byzantium,
    Constantinople, Petersburg, Istanbul, Berlin, London, Paris, Shanghai, Cancun,
    Prague, Osaka, Amsterdam, Bogota }
#[derive(Clone,Debug,PartialEq,Eq)]
pub enum Exit { Return(Bytes), Revert(Bytes), Fault(&'static str) }
#[derive(Default,Clone)]
pub struct Frame {
    pub code:Bytes, pub data:Bytes, pub memory:Bytes, pub stack:Vec<Word>, pub pc:usize,
    pub address:Address, pub caller:Address, pub value:Word, pub gas:u64,
    pub read_only:bool, pub depth:u16, pub last_return:Bytes, pub exit:Option<Exit>,
    pub jumpdests:Set<usize>, pub trace:Option<Vec<usize>>,
}
#[derive(Default,Clone)]
pub struct Account { pub nonce:u64, pub balance:Word, pub code:Bytes, pub storage:Map<Word,Word> }
pub type Accounts = Map<Address,Account>;
#[derive(Default,Clone)]
pub struct Log { pub address:Address, pub topics:Vec<Hash>, pub data:Bytes }
#[derive(Default,Clone)]
pub struct State {
    pub accounts:Accounts, pub original:Accounts, pub transient:Map<(Address,Word),Word>,
    pub warm:Set<Address>, pub slots:Set<(Address,Word)>, pub touched:Set<Address>,
    pub created:Set<Address>, pub destroyed:Set<Address>, pub refund:i64, pub logs:Vec<Log>,
}
#[derive(Default,Clone)]
pub struct Env {
    pub beneficiary:Address, pub number:u64, pub timestamp:u64, pub gas_limit:u64,
    pub chain_id:Word, pub base_fee:Word, pub difficulty:Word, pub randomness:Hash,
    pub excess_blob_gas:u64, pub block_hashes:Map<u64,Hash>, pub parent_beacon_root:Hash,
}
#[derive(Default,Clone)]
pub struct Authorization { pub chain:Word, pub address:Address, pub nonce:u64, pub parity:u8, pub r:Word, pub s:Word }
#[derive(Default,Clone)]
pub struct Tx {
    pub kind:u8, pub sender:Address, pub to:Option<Address>, pub nonce:u64, pub gas_limit:u64,
    pub gas_price:Word, pub priority:Word, pub max_fee:Word, pub value:Word, pub data:Bytes,
    pub access_list:Vec<(Address,Vec<Word>)>, pub blob_fee:Word, pub blob_hashes:Vec<Hash>,
    pub authorizations:Vec<Authorization>, pub chain:Option<Word>, pub raw:Bytes,
}
pub struct Receipt { pub status:Exit, pub gas_used:u64, pub logs:Vec<Log>, pub root:Hash, pub logs_hash:Hash }
pub struct Block { pub env:Env, pub txs:Vec<Tx>, pub withdrawals:Vec<(Address,u64)>, pub header_rlp:Bytes }
pub struct BlockResult { pub receipts:Vec<Receipt>, pub root:Hash, pub receipts_root:Hash, pub tx_root:Hash, pub requests:Vec<Bytes> }
pub struct Item { pub pc:usize, pub op:u8, pub immediate:Word, pub next:usize }
pub enum Change { Checkpoint, Commit(usize), Revert(usize), Account(Address), Slot(Address,Word),
    Warm(Address,Option<Word>), Transient(Address,Word), Refund, Logs, Created(Address), Destroyed(Address), Touched(Address) }
pub enum Undo { State(Box<State>), Account(Address,Option<Account>), Slot(Address,Word,Option<Word>),
    Warm(Address,Option<Word>,bool), Transient(Address,Word,Option<Word>), Refund(i64), Logs(usize),
    Created(Address,bool), Destroyed(Address,bool), Touched(Address,bool) }
pub struct Host<'a> {
    pub ports:&'a Ports, pub fork:Fork, pub eips:Set<u32>, pub env:Env, pub tx:Tx,
    pub state:State, pub undo:Vec<Undo>, pub observations:Vec<Bytes>,
}
// Methods receive the original opcode and right-padded PUSH value. Dispatch records
// pre-op PCs and advances pc first. Charge opcode gas exactly once in the handler.
// Journal before mutation. Failed children roll back all scoped writes. An Err from
// a handler is exceptional. Dispatch maps faults to Exit and consumes remaining gas.
pub type Handler = fn(&mut Host, &mut Frame, u8, Word) -> ResultOf<()>;
pub type Run = fn(&mut Host, &mut Frame) -> ResultOf<Exit>;
pub type Precompile = fn(&mut Host, Address, &[u8], u64) -> ResultOf<Option<(Bytes,u64)>>; // bytes, gas used
pub type Blocks = fn(&mut Host, &Block) -> ResultOf<BlockResult>;
pub type Adapter = fn(&mut Host, &[u8]) -> ResultOf<Bytes>;
pub struct Ports {
    pub forks:fn(Fork,&Set<u32>,u8)->Option<u64>, // availability and base gas
    pub dispatch:Run, pub control:Handler, pub stack:Handler, pub arithmetic:Handler,
    pub bits:Handler, pub memory:Handler, pub transient:Handler, pub context:Handler,
    pub storage:Handler, pub calls:Handler, pub creation:Handler, pub hash_log:Handler,
    pub journal:fn(&mut Host,Change)->ResultOf<usize>,
    pub transactions:fn(&mut Host,&Tx)->ResultOf<Receipt>,
    pub delegation:fn(&mut Host,Address)->ResultOf<Address>,
    pub blobs:Adapter, pub precompiles:Precompile, pub curves:Precompile,
    pub blocks:Blocks, pub trie:fn(&Accounts)->ResultOf<Hash>,
    pub provider:fn(&Host,Address)->ResultOf<Option<Account>>,
    pub schedule:Option<fn(&[u8])->ResultOf<Vec<Item>>>,
    pub fusion:Option<fn(Vec<Item>)->ResultOf<Vec<Item>>>, pub jit:Option<Run>,
    pub parallel:Option<Blocks>, pub trace:Option<fn(&mut Host,&Frame,u8)->ResultOf<()>>,
    pub abi:Option<Adapter>, pub wasm:Option<Adapter>, pub chains:Option<Adapter>,
    pub rollups:Option<Adapter>, pub devtools:Option<Adapter>, pub proofs:Option<Adapter>,
    pub pq:Option<Adapter>, pub network:Option<Adapter>,
}
```
