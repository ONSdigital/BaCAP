import { describe, it, expect } from "vitest";
import { featureHash, HighlightState } from "./highlight.js";

// Coventry and King's Lynn OAs whose codes share a MapLibre hash
const cov = "E00048343";
const kl = "E00135798";
// Two OAs with no collision
const a = "E00000001";
const b = "E00000002";

const sortSet = (ops) => [...ops.set].sort(([x], [y]) => x.localeCompare(y));

describe("featureHash", () => {
	it("matches MapLibre's collisions for known OA codes", () => {
		expect(featureHash(cov)).toBe(featureHash(kl));
		expect(featureHash(a)).not.toBe(featureHash(b));
	});

	it("uses numeric ids as they are", () => {
		expect(featureHash(42)).toBe(42);
		expect(featureHash("42")).toBe(42);
	});
});

describe("HighlightState", () => {
	it("sets each newly selected id to its own code", () => {
		const hl = new HighlightState();
		const ops = hl.update([a, b]);
		expect(sortSet(ops)).toEqual([
			[a, a],
			[b, b]
		]);
		expect(ops.remove).toEqual([]);
	});

	it("only changes ids that were added or removed", () => {
		const hl = new HighlightState();
		hl.update([a, b]);
		expect(hl.update([a, b])).toEqual({ set: [], remove: [] });
		expect(hl.update([a])).toEqual({ set: [], remove: [b] });
	});

	it("gives both ids of a colliding pair the same value when both are selected", () => {
		const hl = new HighlightState();
		const ops = hl.update([cov, kl]);
		const value = [cov, kl].sort().join(",");
		expect(sortSet(ops)).toEqual([
			[cov, value],
			[kl, value]
		]);
	});

	it("rewrites the deselected id of a colliding pair rather than removing it", () => {
		// eg. going from all of England to just Coventry
		const hl = new HighlightState();
		hl.update([cov, kl, a]);
		const ops = hl.update([cov, a]);
		expect(sortSet(ops)).toEqual([
			[cov, cov],
			[kl, cov]
		]);
		expect(ops.remove).toEqual([]);
	});

	it("removes both ids of a colliding pair once neither is selected", () => {
		const hl = new HighlightState();
		hl.update([cov, kl]);
		hl.update([cov]);
		const ops = hl.update([]);
		expect(ops.set).toEqual([]);
		expect([...ops.remove].sort()).toEqual([cov, kl]);
	});

	it("updates a leftover id in a colliding group when the other id is selected again", () => {
		const hl = new HighlightState();
		hl.update([kl]);
		hl.update([cov]); // kl now has the value cov written
		const ops = hl.update([kl]);
		expect(sortSet(ops)).toEqual([
			[cov, kl],
			[kl, kl]
		]);
	});

	it("clears every id it has written", () => {
		const hl = new HighlightState();
		hl.update([cov, kl, a]);
		hl.update([cov]);
		expect(hl.clear().sort()).toEqual([cov, kl].sort());
		expect(hl.update([])).toEqual({ set: [], remove: [] });
	});
});
