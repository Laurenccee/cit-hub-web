import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Tokens from `@theme` / `@utility` in globals.css that tailwind-merge cannot
// infer; without them `text-2xs` would be merged away as if it were a colour.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["4xs", "3xs", "2xs", "label", "micro"] }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
