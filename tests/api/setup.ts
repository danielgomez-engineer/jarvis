// JV-2 (2.2): each API test file closes its own connection to the test database
import { afterAll } from "vitest";
import { db } from "./helpers";

afterAll(() => db.$disconnect());
