// JV-2 (2.4): areas API: AREA-02 (create) and AREA-06 (reorder) from the JV-2 plan
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AREA_COLOR_COUNT, AREA_NAME_MAX, DB_INT_MAX } from "@/lib/validations/limits";
import { api, createTestUser, db, deleteTestUser, type TestUser } from "./helpers";

type Area = { id: number; name: string; color: number; position: number };

// Two users in every test: "other" is the one whose data must never be reachable
let user: TestUser;
let other: TestUser;
beforeEach(async () => {
  [user, other] = await Promise.all([createTestUser(), createTestUser()]);
});
afterEach(async () => {
  await Promise.all([deleteTestUser(user), deleteTestUser(other)]);
});

function createArea(owner: TestUser, body: unknown) {
  return api("/api/areas", { method: "POST", body, cookie: owner.cookie });
}

async function listAreas(owner: TestUser): Promise<Area[]> {
  const response = await api("/api/areas", { cookie: owner.cookie });
  expect(response.status).toBe(200);
  return response.body as Area[];
}

async function makeAreas(owner: TestUser, names: string[]): Promise<Area[]> {
  const areas: Area[] = [];
  for (const name of names) {
    const response = await createArea(owner, { name });
    expect(response.status).toBe(201);
    areas.push(response.body as Area);
  }
  return areas;
}

function reorder(owner: TestUser, ids: unknown) {
  return api("/api/areas/order", { method: "PUT", body: { ids }, cookie: owner.cookie });
}

describe("AREA-02 · create an area", () => {
  it("answers the new area, trimmed, last in the list and without private fields", async () => {
    const response = await createArea(user, { name: "  Casa  " });
    expect(response.status).toBe(201);
    expect(response.body).toEqual({ id: expect.any(Number), name: "Casa", color: 1, position: 0 });

    expect(await listAreas(user)).toEqual([response.body]);
  });

  it("rotates the default color 1…6 and back to 1, and keeps an explicit color", async () => {
    const names = Array.from({ length: AREA_COLOR_COUNT + 1 }, (_, i) => `Area ${i}`);
    const areas = await makeAreas(user, names);
    expect(areas.map((area) => area.color)).toEqual([1, 2, 3, 4, 5, 6, 1]);
    expect(areas.map((area) => area.position)).toEqual([0, 1, 2, 3, 4, 5, 6]);

    const chosen = await createArea(user, { name: "Chosen", color: 4 });
    expect((chosen.body as Area).color).toBe(4);
  });

  it("answers 409 to a repeated name (also with spaces around), but another user can use it", async () => {
    await makeAreas(user, ["Casa"]);

    for (const name of ["Casa", "  Casa "]) {
      const response = await createArea(user, { name });
      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: "AREA_ALREADY_EXISTS" });
    }
    expect(await listAreas(user)).toHaveLength(1);

    expect((await createArea(other, { name: "Casa" })).status).toBe(201);
  });

  it("rejects an empty or too long name, and accepts exactly the limit", async () => {
    const cases: [unknown, string][] = [
      ["", "REQUIRED"],
      ["   ", "REQUIRED"],
      [undefined, "REQUIRED"],
      ["x".repeat(AREA_NAME_MAX + 1), "TOO_LONG"],
    ];
    for (const [name, field] of cases) {
      const response = await createArea(user, { name });
      expect({ name, status: response.status, body: response.body }).toEqual({
        name,
        status: 400,
        body: { code: "VALIDATION_ERROR", fields: { name: field } },
      });
    }

    expect((await createArea(user, { name: "x".repeat(AREA_NAME_MAX) })).status).toBe(201);
  });

  it("rejects a color outside 1…6 and a body that is not JSON", async () => {
    for (const color of [0, AREA_COLOR_COUNT + 1, 1.5, "2"]) {
      const response = await createArea(user, { name: "Casa", color });
      expect({ color, status: response.status, code: (response.body as { code: string }).code }).toEqual({
        color,
        status: 400,
        code: "VALIDATION_ERROR",
      });
      expect(Object.keys((response.body as { fields: object }).fields)).toEqual(["color"]);
    }

    const notJson = await api("/api/areas", { method: "POST", rawBody: "{name:", cookie: user.cookie });
    expect(notJson.status).toBe(400);
    expect(notJson.body).toEqual({ code: "INVALID_JSON" });

    expect(await listAreas(user)).toEqual([]);
  });

  it("creates it for the user in the token, even if the body names another user", async () => {
    const response = await createArea(user, { name: "Casa", userId: other.id });
    expect(response.status).toBe(201);

    const saved = await db.area.findUniqueOrThrow({ where: { id: (response.body as Area).id } });
    expect(saved.userId).toBe(user.id);
    expect(await listAreas(other)).toEqual([]);
  });

  it("answers 401 without a session and creates nothing", async () => {
    const response = await api("/api/areas", { method: "POST", body: { name: "Casa" } });
    expect(response.status).toBe(401);
    expect(await db.area.count({ where: { userId: { in: [user.id, other.id] } } })).toBe(0);
  });
});

describe("AREA-06 · reorder the areas", () => {
  it("saves the full list in the new order, and it stays that way", async () => {
    const [a, b, c] = await makeAreas(user, ["A", "B", "C"]);

    const response = await reorder(user, [c.id, a.id, b.id]);
    expect(response.status).toBe(200);
    const expected = [
      { ...c, position: 0 },
      { ...a, position: 1 },
      { ...b, position: 2 },
    ];
    expect(response.body).toEqual(expected);
    expect(await listAreas(user)).toEqual(expected);
  });

  it("answers 404 when the list has another user's area or an id that does not exist, and changes nothing", async () => {
    const mine = await makeAreas(user, ["A", "B"]);
    const [theirs] = await makeAreas(other, ["Theirs"]);
    const missing = Math.max(...mine.map((area) => area.id), theirs.id) + 1000;

    for (const ids of [
      [mine[1].id, theirs.id],
      [mine[1].id, mine[0].id, theirs.id],
      [mine[1].id, mine[0].id, missing],
    ]) {
      const response = await reorder(user, ids);
      expect({ ids, status: response.status, body: response.body }).toEqual({
        ids,
        status: 404,
        body: { code: "AREA_NOT_FOUND" },
      });
    }

    expect(await listAreas(user)).toEqual(mine);
    expect(await listAreas(other)).toEqual([theirs]);
  });

  it("answers 400 to an incomplete or repeated list, and changes nothing", async () => {
    const [a, b, c] = await makeAreas(user, ["A", "B", "C"]);

    for (const ids of [[c.id, a.id], [c.id, a.id, a.id], [c.id, a.id, b.id, b.id]]) {
      const response = await reorder(user, ids);
      expect({ ids, status: response.status, body: response.body }).toEqual({
        ids,
        status: 400,
        body: { code: "INVALID_AREA_ORDER" },
      });
    }

    expect(await listAreas(user)).toEqual([a, b, c]);
  });

  it("answers 400 to a body with the wrong shape, without reaching the database", async () => {
    const [a] = await makeAreas(user, ["A"]);

    // DB_INT_MAX + 1 would make Prisma fail (500) if it got through
    for (const ids of [[], [String(a.id)], [0], [-1], [1.5], [DB_INT_MAX + 1], "1", null]) {
      const response = await reorder(user, ids);
      expect({ ids, status: response.status, code: (response.body as { code: string }).code }).toEqual({
        ids,
        status: 400,
        code: "VALIDATION_ERROR",
      });
    }

    expect(await listAreas(user)).toEqual([a]);
  });

  it("answers 401 without a session", async () => {
    const [a] = await makeAreas(user, ["A"]);
    const response = await api("/api/areas/order", { method: "PUT", body: { ids: [a.id] } });
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: "UNAUTHORIZED" });
  });
});
