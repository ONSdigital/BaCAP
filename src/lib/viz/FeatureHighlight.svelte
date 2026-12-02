<script module>
	// Paint expression that is true only for features highlighted by <FeatureHighlight>
	export const isHighlighted = (idKey = "areacd", key = "highlighted") => [
		"in",
		["get", idKey],
		["coalesce", ["feature-state", key], ""]
	];
</script>

<script>
	// Highlights features in the parent <MapSource> by setting a feature-state on each code.
	//
	// The state's value is not `true`, because MapLibre hashes string feature ids (murmur3) when it
	// applies feature-state to tiles, so a state set on one code is also applied to any feature
	// whose code has the same hash. A few 2021 OA codes collide (eg. Coventry E00048343 and King's
	// Lynn E00135798). HighlightState gives every code in a colliding group the same value (the
	// group's selected codes), and paint expressions check the feature's own code is in it (via
	// isHighlighted).
	import { getContext, onDestroy } from "svelte";
	import { HighlightState } from "$lib/util/geo/highlight.js";

	let { codes = [], key = "highlighted" } = $props();

	const { source, layer: sourceLayer } = getContext("source");
	const map = getContext("map").getMap();

	const highlights = new HighlightState();

	$effect(() => {
		const { set, remove } = highlights.update(codes);
		for (const id of remove) map.removeFeatureState({ source, sourceLayer, id }, key);
		for (const [id, value] of set)
			map.setFeatureState({ source, sourceLayer, id }, { [key]: value });
	});

	onDestroy(() => {
		const remove = highlights.clear();
		if (!map?.getSource?.(source)) return;
		for (const id of remove) map.removeFeatureState({ source, sourceLayer, id }, key);
	});
</script>
