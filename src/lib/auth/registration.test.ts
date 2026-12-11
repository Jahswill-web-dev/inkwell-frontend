import { describe, expect, it } from "vitest";
import { publicUserSchema, registrationSchema } from "./registration";

describe("registrationSchema", () => {
  it("normalizes email without changing a valid username or password", () => {
    expect(
      registrationSchema.parse({
        email: " Writer@Example.com ",
        username: "writer_01",
        password: "  password with spaces  ",
      }),
    ).toEqual({
      email: "writer@example.com",
      username: "writer_01",
      password: "  password with spaces  ",
    });
  });

  it.each(["marketing", "consultant", "admin"])(
    "rejects the retired %s experience",
    (experience) => {
      expect(
        registrationSchema.safeParse({
          email: "writer@example.com",
          username: "writer_01",
          password: "password",
          experience,
        }).success,
      ).toBe(false);
    },
  );

  it.each(["Writer_01", " writer_01", "writer-01", "ab"])(
    "rejects the username %s",
    (username) => {
      expect(
        registrationSchema.safeParse({
          email: "writer@example.com",
          username,
          password: "password",
        }).success,
      ).toBe(false);
    },
  );

  it("rejects passwords outside the backend length bounds", () => {
    expect(
      registrationSchema.safeParse({
        email: "writer@example.com",
        username: "writer_01",
        password: "1234567",
      }).success,
    ).toBe(false);
    expect(
      registrationSchema.safeParse({
        email: "writer@example.com",
        username: "writer_01",
        password: "x".repeat(129),
      }).success,
    ).toBe(false);
  });
});

it("keeps only public identity fields when reading a legacy user response", () => {
  const user = {
    id: "46a42280-6ad8-4bb6-a29c-1604adbf0c31",
    email: "writer@example.com",
    username: "writer_01",
    created_at: "2026-08-11T12:00:00Z",
    updated_at: "2026-08-11T12:00:00Z",
  };
  expect(
    publicUserSchema.parse({
      ...user,
      preferred_experience: "consultant",
      password_hash: "private",
    }),
  ).toEqual(user);
});
