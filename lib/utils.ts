// Tiny class-name joiner used by the copy-paste UI components (Aceternity / shadcn style).
// No extra packages needed: false, null and undefined values are dropped.
export function cn(...inputs: Array<string | false | null | undefined>): string {
  return inputs.filter(Boolean).join(' ')
}
