"use client";

/** Year-level options, in registry order, keyed by the prefix used for filtering. */
export const YEAR_LEVELS = [
  { value: "1st", label: "1st Year" },
  { value: "2nd", label: "2nd Year" },
  { value: "3rd", label: "3rd Year" },
  { value: "4th", label: "4th Year" },
] as const;

/** Credential states, mirroring `DirectoryStudent["rfidStatus"]`. */
export const RFID_OPTIONS = [
  { value: "linked", label: "Linked" },
  { value: "unlinked", label: "Not linked" },
] as const;
