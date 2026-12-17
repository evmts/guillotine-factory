# Transaction overlay

Use an immutable base-state reader and a transaction-local overlay of changed slots. Distinguish absent from written-zero. Retain the original slot even when deleting and writing again. Revert an inner frame that reset a dirty slot, then commit its parent. Compare the cold set, refund, state root and gas with serial execution.
