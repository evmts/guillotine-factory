# Four limbs per word

Implement the arithmetic core with four little-endian 64-bit limbs and no arbitrary precision library. Widen products to eight limbs before modular reduction. Convert at the existing machine boundary. Compare carry past limb 3, borrow across 192 zero bits and a MULMOD with both high limbs set against an independent big-integer oracle.
