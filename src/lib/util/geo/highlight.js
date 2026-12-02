import murmur3 from "murmurhash-js";

// The numeric id MapLibre uses internally for a feature id (its getNumericId, in
// maplibre-gl/src/data/feature_position_map.ts). String ids are hashed with murmur3, so different
// area codes can share one, eg. Coventry E00048343 and King's Lynn E00135798.
export function featureHash(id) {
	const num = +id;
	if (!isNaN(num) && num <= Number.MAX_SAFE_INTEGER) return num;
	return murmur3(String(id));
}

// Works out the feature-state changes needed to highlight a set of feature ids, working around
// MapLibre hash collisions.
//
// MapLibre stores feature-state by the real id, but applies each id's state to every feature in a
// tile with the same hash. So whenever any id in a colliding group changes, every id in that group
// is given the same value: the comma-separated list of the group's selected ids. Whichever state
// MapLibre applies last, the value is the same, and paint expressions test whether the feature's
// own id is in it (see isHighlighted in $lib/viz/FeatureHighlight.svelte). Ids are fixed-length
// codes without commas, so a substring match can only match a whole id.
export class HighlightState {
	#selected = new Set();
	#written = new Map(); // hash => ids that currently have a state value written

	// Returns the changes to make to reach the new set of ids: `set` as [id, value] pairs, and
	// `remove` as ids whose state should be removed. Groups that haven't changed are left alone.
	update(ids) {
		const next = new Set(ids);
		const changed = new Set();
		const added = new Map(); // hash => newly selected ids

		for (const id of this.#selected) {
			if (!next.has(id)) changed.add(featureHash(id));
		}
		for (const id of next) {
			if (this.#selected.has(id)) continue;
			const hash = featureHash(id);
			changed.add(hash);
			if (!added.has(hash)) added.set(hash, []);
			added.get(hash).push(id);
		}

		const set = [];
		const remove = [];
		for (const hash of changed) {
			// Every id still selected in this group already has a state written, so the group is the
			// written ids plus the newly selected ones
			const members = new Set([
				...(this.#written.get(hash) || []),
				...(added.get(hash) || [])
			]);
			const selected = [...members].filter((id) => next.has(id)).sort();
			if (selected.length === 0) {
				remove.push(...members);
				this.#written.delete(hash);
			} else {
				const value = selected.join(",");
				for (const id of members) set.push([id, value]);
				this.#written.set(hash, members);
			}
		}

		this.#selected = next;
		return { set, remove };
	}

	// Returns every id that has a state written, and forgets them
	clear() {
		const remove = [...this.#written.values()].flatMap((ids) => [...ids]);
		this.#selected = new Set();
		this.#written = new Map();
		return remove;
	}
}
