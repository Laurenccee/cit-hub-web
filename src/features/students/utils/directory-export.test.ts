import { describe, expect, it } from "vitest";
import { studentDirectoryToCsv } from "./directory-export";

describe("studentDirectoryToCsv", () => {
  it("quotes and escapes roster fields", () => {
    expect(
      studentDirectoryToCsv([
        {
          firstName: 'Ada, "Ace"',
          lastName: "Lovelace",
          studentId: "ST-1",
          yearLevel: "1st Year",
          course: "Computer, Technology",
          major: null,
          rfidStatus: "linked",
          rfidUid: "A1B2C3",
        },
      ]),
    ).toBe(
      'Name,Student ID,Year Level,Degree Program,Major,RFID Credential\n"Ada, ""Ace"" Lovelace","ST-1","1st Year","Computer, Technology","","A1B2C3"',
    );
  });
});
