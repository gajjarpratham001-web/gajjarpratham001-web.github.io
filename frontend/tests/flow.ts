import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { optimise } from "../src/flow.ts";
const docks = JSON.parse(
  gunzipSync(readFileSync("../data/analytical/pulse.json.gz")).toString(),
).cycles.docks;
test("transfer plan conserves stock and respects distance and budget", () => {
  const result = optimise(docks, 35, 3, 100, 0, 0);
  console.log(result.before, result.after, result.bikeKm);
  assert.equal(result.before - result.after, 100);
  assert.equal(
    result.moves.reduce((s, m) => s + m.bikes, 0),
    100,
  );
  assert(result.moves.every((m) => m.bikes > 0 && m.metres <= 3000));
});
test("zero inventory and zero budget produce no moves", () => {
  for (const [fill, budget] of [
    [0, 100],
    [35, 0],
  ])
    assert.equal(optimise(docks, fill, 2, budget, 0, 0).moves.length, 0);
});
