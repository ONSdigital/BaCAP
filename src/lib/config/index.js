// APP STATE CONFIG + DEFAULTS
export const baseUrl = "https://www.ons.gov.uk/visualisations/customprofiles";
// "major.minor" - compared with compareVersions() in util/common. Bump the major version only for a
// breaking change to the structure of stored state (see getAppState()); bump the minor version for
// anything else that should refresh the cached reference data, such as a new geography version
// (which keeps superseded codes, so stored areas stay valid) or a best-fit/geography bug fix.
export const appVersion = "1.1";
export const initialState = {
	activeArea: {
		type: "Feature",
		id: null,
		geometry: null,
		properties: {}
	},
	comparisonArea: null,
	savedAreas: {},
	savedAreasLastId: 0,
	history: [{ geometry: null, oa: new Set(), lsoa: new Set() }],
	rehistory: [],
	lastActivePage: null,
	selectedTopics: ["population"],
	selectedAreas: []
};
export const defaultAreaName = "Unnamed Area";
export const defaultAreaType = "Custom area";
// Rough [minX, minY, maxX, maxY] extent of England and Wales (incl. Isles of Scilly) with a small
// margin - an area that doesn't overlap this can't contain any OAs, so is almost certainly in the
// wrong coordinate system rather than just too small to contain an OA centroid
export const ewBounds = [-6.5, 49.8, 1.8, 55.9];

// DATA CONFIG
export const measures = [
	{ label: "Value", cell: 20100 },
	{ label: "Percent", cell: 20301 }
];

// GEOGRAPHY CONFIG
export const geoUrl = "https://ons-dp-prod-cdn.s3.eu-west-2.amazonaws.com/maptiles/ap-geos/v5";
export const postcodesUrl =
	"https://ons-dp-prod-cdn.s3.eu-west-2.amazonaws.com/maptiles/postcode-lookup/v2";
export const lookupUrl = `https://ons-dp-prod-cdn.s3.eu-west-2.amazonaws.com/maptiles/area-lookup/v3`;

export const geotypes = [
	{ codes: ["E00", "W00"], label: "Output Area" },
	{ codes: ["E01", "W01"], label: "LSOA" },
	{ codes: ["E02", "W02"], label: "MSOA" },
	{ codes: ["E04"], label: "Parish" },
	{ codes: ["W04"], label: "Community" },
	{ codes: ["E05", "W05"], label: "Ward" },
	{ codes: ["E06", "W06"], label: "Unitary authority" },
	{ codes: ["E07"], label: "Non-metropolitan borough" },
	{ codes: ["E08"], label: "Metropolitan borough" },
	{ codes: ["E09"], label: "London borough" },
	{ codes: ["E10"], label: "County" },
	{ codes: ["E11"], label: "Metropolitan county" },
	{ codes: ["E47"], label: "Combined authority" },
	{ codes: ["E12"], label: "Region" },
	{ codes: ["E92", "W92"], label: "Country" },
	{ codes: ["K04"], label: "" },
	{ codes: ["E14", "W07"], label: "Parliamentary constituency" },
	{ codes: ["W09"], label: "Senedd constituency" },
	{ codes: ["W10"], label: "Senedd electoral region" },
	{ codes: ["E30", "K01", "W22"], label: "2011 Travel to work area" },
	{
		codes: ["E34", "K05", "W37", "E63", "K08", "W45"],
		label: "Built-up area"
	},
	{ codes: ["E35", "K06", "W38"], label: "Built-up area, sub-division" }
];
export const geotypesLookup = (() => {
	let lookup = {};
	geotypes.forEach((d) => d.codes.forEach((cd) => (lookup[cd] = d.label)));
	return lookup;
})();
export const geogroups = [
	{ key: "oa", codes: ["E00", "W00"], label: "Output Area" },
	{ key: "lsoa", codes: ["E01", "W01"], label: "LSOA" },
	{ key: "msoa", codes: ["E02", "W02"], label: "MSOA" },
	{ key: "par", codes: ["E04", "W04"], label: "Parish/community" },
	{ key: "wd", codes: ["E05", "W05"], label: "Ward" },
	{ key: "wpc", codes: ["E14", "W07"], label: "Parliamentary constituency" },
	{
		key: "ltla",
		codes: ["E06", "E07", "E08", "E09", "W06"],
		label: "Lower-tier/unitary authority"
	},
	{
		key: "utla",
		codes: ["E06", "E08", "E09", "E10", "W06"],
		label: "Upper-tier/unitary authority"
	},
	{ key: "cauth", codes: ["E47"], label: "Combined authority" },
	{ key: "rgn", codes: ["E12"], label: "Region" },
	{ key: "ctry", codes: ["E92", "W92"], label: "Country" }
];
export const geogroupsLookup = (() => {
	let lookup = {};
	geogroups.forEach((d) => d.codes.forEach((cd) => (lookup[cd] = d)));
	return lookup;
})();
export const geolevelsLookup = Object.fromEntries(geogroups.map((d) => [d.key, d]));

// ANALYTICS CONFIG
export const analyticsId = "GTM-MBCBVQS";

export const analyticsProps = {
	product: "advanced-content",
	contentTitle: "Build a custom area profile",
	contentType: "bacap"
};

// COLOURS + VISUAL STYLES
export const onsColors = {
	oceanBlue: "#206095",
	skyBlue: "#27a0cc",
	skyBlueDark: "#1F80A3",
	nightBlue: "#003c57",
	emeraldGreen: "#118c7b",
	springGreen: "#a8bd3a",
	springGreenDark: "#8a9b2e",
	beetrootPurple: "#871A5B",
	coralPink: "#f66068",
	lavendarPurple: "#746cb1",
	mintGreen: "#22d0b6",
	highlightOrange: "#f39431",
	highlightOrangeDark: "#f56927",
	sunYellow: "#fbc900"
};
export const bestfitLayers = [
	{
		key: "oa",
		url: "https://cdn.ons.gov.uk/maptiles/administrative/2021/oa/v3/boundaries/{z}/{x}/{y}.pbf",
		idKey: "areacd",
		layer: "boundaries",
		minzoom: 5,
		maxzoom: 12,
		color: [0, 0, 255]
	},
	{
		key: "lsoa",
		url: "https://cdn.ons.gov.uk/maptiles/administrative/2021/lsoa/v3/boundaries/{z}/{x}/{y}.pbf",
		idKey: "areacd",
		layer: "boundaries",
		minzoom: 5,
		maxzoom: 12,
		color: [255, 0, 0]
	}
];
export const drawLayerStyles = [
	// ACTIVE (being drawn)
	// line stroke
	{
		id: "gl-draw-line",
		type: "line",
		filter: ["all", ["==", "$type", "LineString"]],
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": onsColors.nightBlue,
			"line-dasharray": [0.2, 2],
			"line-width": 3
		}
	},
	// polygon fill
	{
		id: "gl-draw-polygon-fill",
		type: "fill",
		filter: ["all", ["==", "$type", "Polygon"]],
		paint: {
			"fill-color": onsColors.nightBlue,
			"fill-outline-color": onsColors.oceanBlue,
			"fill-opacity": 0.1
		}
	},
	// polygon mid points
	{
		id: "gl-draw-polygon-midpoint",
		type: "circle",
		filter: ["all", ["==", "$type", "Point"], ["==", "meta", "midpoint"]],
		paint: {
			"circle-radius": 4,
			"circle-color": onsColors.nightBlue
		}
	},
	// polygon outline stroke
	// This doesn't style the first edge of the polygon, which uses the line stroke styling instead
	{
		id: "gl-draw-polygon-stroke-active",
		type: "line",
		filter: ["all", ["==", "$type", "Polygon"]],
		layout: {
			"line-cap": "round",
			"line-join": "round"
		},
		paint: {
			"line-color": onsColors.nightBlue,
			"line-dasharray": [0.2, 2],
			"line-width": 3
		}
	},
	// vertex point halos
	{
		id: "gl-draw-polygon-and-line-vertex-halo-active",
		type: "circle",
		filter: ["all", ["==", "meta", "vertex"], ["==", "$type", "Point"]],
		paint: {
			"circle-radius": 6,
			"circle-color": "#fff"
		}
	},
	// vertex points
	{
		id: "gl-draw-polygon-and-line-vertex-active",
		type: "circle",
		filter: ["all", ["==", "meta", "vertex"], ["==", "$type", "Point"]],
		paint: {
			"circle-radius": 4,
			"circle-color": onsColors.nightBlue
		}
	}
];
