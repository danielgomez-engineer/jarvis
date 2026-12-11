// JV-2 (2.2): the API test setup works: the app writes to jarvis_test, and test users come and go cleanly
import { describe, expect, it } from "vitest";
import { api, createTestUser, db, deleteTestUser } from "./helpers";

describe("API test setup", () => {
  it("creates a user with a session, saved in the test database", async () => {
    const user = await createTestUser();
    try {
      // The row is found through the test database, so the app wrote there and not in jarvis_db
      const saved = await db.user.findUnique({ where: { id: user.id }, select: { email: true } });
      expect(saved?.email).toBe(user.email);

      const areas = await api("/api/areas", { cookie: user.cookie });
      expect(areas.status).toBe(200);
      expect(areas.body).toEqual([]);
    } finally {
      await deleteTestUser(user);
    }
  });

  it("deletes a test user together with their areas and tasks", async () => {
    const user = await createTestUser();

    const area = await api("/api/areas", { method: "POST", body: { name: "QA" }, cookie: user.cookie });
    expect(area.status).toBe(201);
    const { id: areaId } = area.body as { id: number };
    const task = await api("/api/tasks", { method: "POST", body: { title: "QA task", areaId }, cookie: user.cookie });
    expect(task.status).toBe(201);

    await deleteTestUser(user);

    expect(await db.user.count({ where: { id: user.id } })).toBe(0);
    expect(await db.area.count({ where: { userId: user.id } })).toBe(0);
    expect(await db.task.count({ where: { userId: user.id } })).toBe(0);
  });
});
