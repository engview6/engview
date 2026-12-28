import test from "node:test";
import assert from "node:assert/strict";
import { calculateSchedule, timelineRows, toDay, isoDay } from "../lib/schedule.ts";

const task = (id, start, days, extra = {}) => ({
  "Task ID": id, "Project Code": "P", "Task Name": id, "Planned Start": start, "Duration Days": String(days),
  Dependencies: "", "Percent Complete": "0", "Actual Finish": "", ...extra,
});
const link = (id, type = "FS", lag = 0) => JSON.stringify([{ task_id: id, type, lag }]);
const today = toDay("2026-12-25");

test("finish-to-start pushes the successor and marks the critical path", () => {
  const { schedule } = calculateSchedule([
    task("A", "2026-12-18", 13), task("B", "2026-12-23", 13, { Dependencies: link("A") }),
    task("C", "2026-12-19", 3),
  ], today);
  assert.equal(isoDay(schedule.get("B").start), "2026-12-31");
  assert.equal(isoDay(schedule.get("B").finish), "2027-01-12");
  assert.equal(schedule.get("A").critical, true);
  assert.equal(schedule.get("C").critical, false);
});

test("start-to-start and finish-to-finish links with lag", () => {
  const { schedule } = calculateSchedule([
    task("A", "2026-12-01", 5), task("B", "2026-12-01", 2, { Dependencies: link("A", "SS", 2) }),
    task("C", "2026-12-01", 2, { Dependencies: link("A", "FF") }),
  ], today);
  assert.equal(isoDay(schedule.get("B").start), "2026-12-03");
  assert.equal(isoDay(schedule.get("C").finish), "2026-12-05");
});

test("a dependency cycle is reported", () => {
  const { error } = calculateSchedule([
    task("A", "2026-12-01", 1, { Dependencies: link("B") }), task("B", "2026-12-01", 1, { Dependencies: link("A") }),
  ], today);
  assert.match(error, /cycle/);
});

test("timeline colours: overdue is late, otherwise on track", () => {
  const projects = [{ "Project Code": "P", "Project Name": "test", Status: "Planning" }];
  assert.equal(timelineRows(projects, [task("A", "2026-12-18", 3)], today)[0].status, "late");
  assert.equal(timelineRows(projects, [task("A", "2026-12-18", 3, { "Percent Complete": "100" })], today)[0].status, "on");
});
