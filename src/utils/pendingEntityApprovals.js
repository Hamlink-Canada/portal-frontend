// Shared across view instances so returning to an Entity waits for its write.
export const pendingEntityApprovals = new Map()
