/** A creator must keep at least one channel. */
export function canDeleteChannel(channelCount: number):
  | { allowed: true }
  | { allowed: false; reason: string } {
  if (channelCount <= 1) {
    return {
      allowed: false,
      reason: "A creator must have at least one channel",
    };
  }
  return { allowed: true };
}
