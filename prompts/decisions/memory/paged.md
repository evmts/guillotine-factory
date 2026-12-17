# Lazy memory pages

Keep the logical word-aligned high water mark separate from allocated bytes. Allocate 4 KiB pages only on writes. Reads in missing pages yield zero. An overlapping MCOPY must observe the original source even across pages. Keep gas identical to the contiguous model. Exercise MSTORE at 4095, read the two pages back, and return the bytes spanning the boundary. Test huge unallocated reads and a zero-length copy.
