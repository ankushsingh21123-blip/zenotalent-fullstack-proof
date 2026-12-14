import { describe, expect, it } from "vitest";
import { validateTaskInput, ValidationError } from "@/lib/validation";

describe("validateTaskInput", () => {
  it("accepts a minimal valid payload and trims strings", () => {
    const out = validateTaskInput({ title: "  Ship the board  " });
    expect(out.title).toBe("Ship the board");
  });

  it("accepts a full valid payload", () => {
    const out = validateTaskInput({
      title: "Write API tests",
      description: "Cover create, update, delete",
      status: "in_progress",
      priority: "high",
      assignee: "Ankush",
      dueDate: "2026-12-20",
    });
    expect(out).toMatchObject({
      status: "in_progress",
      priority: "high",
      assignee: "Ankush",
      dueDate: "2026-12-20",
    });
  });

  it("rejects a missing or too-short title", () => {
    expect(() => validateTaskInput({})).toThrow(ValidationError);
    expect(() => validateTaskInput({ title: "ab" })).toThrow(ValidationError);
  });

  it("rejects unknown status and priority values", () => {
    expect(() => validateTaskInput({ title: "Valid title", status: "blocked" })).toThrow(
      ValidationError,
    );
    expect(() => validateTaskInput({ title: "Valid title", priority: "urgent" })).toThrow(
      ValidationError,
    );
  });

  it("rejects impossible due dates but allows clearing the date", () => {
    expect(() => validateTaskInput({ title: "Valid title", dueDate: "2026-02-30" })).toThrow(
      ValidationError,
    );
    expect(() => validateTaskInput({ title: "Valid title", dueDate: "20-12-2026" })).toThrow(
      ValidationError,
    );
    expect(validateTaskInput({ title: "Valid title", dueDate: null }).dueDate).toBeNull();
  });

  it("rejects non-object bodies", () => {
    expect(() => validateTaskInput(null)).toThrow(ValidationError);
    expect(() => validateTaskInput("task")).toThrow(ValidationError);
    expect(() => validateTaskInput([])).toThrow(ValidationError);
  });

  it("partial mode only checks fields that are present (PATCH)", () => {
    expect(validateTaskInput({ status: "done" }, { partial: true })).toEqual({ status: "done" });
    expect(() => validateTaskInput({ status: "nope" }, { partial: true })).toThrow(
      ValidationError,
    );
  });

  it("reports per-field errors", () => {
    try {
      validateTaskInput({ title: "ab", priority: "urgent" });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      const fields = (error as ValidationError).fields;
      expect(fields.title).toBeTruthy();
      expect(fields.priority).toBeTruthy();
    }
  });
});
