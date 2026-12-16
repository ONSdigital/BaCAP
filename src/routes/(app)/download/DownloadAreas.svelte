<script>
	import { resolve } from "$app/paths";
	import {
		Container,
		Radios,
		Radio,
		Checkbox,
		Checkboxes,
		Button,
		Details,
		Em,
		Tooltip,
		Indent
	} from "@onsvisual/svelte-components";
	import { pluralise, formatName } from "@onsvisual/robo-utils";
	import AreaSearch from "$lib/ui/AreaSearch.svelte";
	import EditModal from "$lib/ui/EditModal.svelte";
	import { geogroups, geogroupsLookup, defaultAreaName, onsColors } from "$lib/config";
	import { areaEvent } from "$lib/util/analytics";

	let {
		areasList,
		childLookup,
		bestFits,
		savedAreas,
		selectedAreas = $bindable(),
		step = $bindable(1)
	} = $props();

	const ltlaTypes = new Set(["E06", "E07", "E08", "E09", "W06"]);
	const parentAreaTypes = new Set([...ltlaTypes, "E10", "E12", "E47", "E92", "W92"]);
	const selectionTypes = [
		{ id: "search", label: "Search for areas" },
		{ id: "saved", label: "Choose from saved areas" }
	];
	let areasLookup = $derived(Object.fromEntries(areasList.map((d) => [d.areacd, d])));

	function getChildTypes(area) {
		// Offer the child types the area actually has children of (from the CDN and childLookup),
		// so that every option adds areas
		const childTypecds = new Set(
			getAllChildren(area.properties).map((d) => d.areacd.slice(0, 3))
		);
		return [...geogroups.slice(2)]
			.reverse()
			.filter((grp) => grp.codes.some((cd) => childTypecds.has(cd)))
			.map((grp) => ({ id: grp.key, label: grp.label, codes: grp.codes }));
	}

	function flattenChildren(children = []) {
		// The CDN's area metadata (ap-geos v5+) groups children by type, as
		// [{ key, label, areas: [{ areacd, areanm }] }]; earlier versions had a flat list of areas
		return children.flatMap((d) => (Array.isArray(d?.areas) ? d.areas : [d]));
	}

	function getAllChildren(props) {
		// Copy, so the children list in the area's CDN properties is never changed
		const children = flattenChildren(props.children).filter((d) => d?.areacd);
		if (childLookup[props.areacd]) {
			const cds = new Set(children.map((d) => d.areacd));
			for (const cd of childLookup[props.areacd]) {
				if (!cds.has(cd) && areasLookup[cd]) {
					cds.add(cd);
					children.push(areasLookup[cd]);
				}
			}
		}
		return children;
	}

	function getFits(areacd) {
		// MSOAs are exact groups of OAs/LSOAs that Nomis serves directly, so they are not in the
		// best-fit lookup and are requested by their own code. Any other area missing from the lookup
		// has no best-fit, so gets no codes.
		if (geogroupsLookup[areacd.slice(0, 3)]?.key === "msoa") return [[areacd]];
		return bestFits[areacd] || [[]];
	}

	function makeChildAreas(selectedArea, childTypes, includeParent) {
		const areas = [
			...(includeParent ? [selectedArea.properties] : []),
			...(childTypes?.length ? getAllChildren(selectedArea.properties) : [])
		];
		return areas
			.filter(
				(d) =>
					childTypes
						.map((type) => type.codes)
						.flat()
						.includes(d.areacd.slice(0, 3)) ||
					d.areacd === selectedArea.properties.areacd
			)
			.map((d) => {
				const fits = getFits(d.areacd);
				return {
					type: "Feature",
					geometry: null,
					properties: {
						...d,
						areanm: d.areanm || d.areacd,
						oa21cds: fits[0],
						// lsoa21cs is same as oa21cds if length === 1
						lsoa21cds: fits[fits.length - 1]
					}
				};
			});
	}

	function addAreasToSelection(areas) {
		const selectedAreaCodes = new Set($selectedAreas.map((d) => d.properties.areacd));
		const newAreas = [];
		for (const area of areas) {
			// Skip areas already selected, or repeated within the areas being added
			if (selectedAreaCodes.has(area.properties.areacd)) continue;
			selectedAreaCodes.add(area.properties.areacd);
			newAreas.push(area);
		}

		if (newAreas.length) {
			$selectedAreas = [...$selectedAreas, ...newAreas];
			const area = $selectedAreas.length === 1 ? $selectedAreas[0] : null;
			areaEvent({
				type: "search-select",
				area: area?.properties,
				label: area ? "Select area" : "Select multiple areas"
			});
		}
	}

	function makeSavedAreaOptions(savedAreas) {
		const options = [];
		let noNameIndex = 1;
		let noCodeIndex = 1;

		for (const obj of Object.values(savedAreas)) {
			const area = { ...obj };
			area.selected = false;
			area.properties = { ...obj.properties };
			if (!area.properties?.areanm) {
				area.properties.areanm = `${defaultAreaName} ${noNameIndex}`;
				noNameIndex += 1;
			}
			if (!area.properties?.areacd) {
				area.properties.areacd = `Z99${String(noCodeIndex).padStart(6, "0")}`;
				noCodeIndex += 1;
			}
			options.push(area);
		}
		return options;
	}

	let savedAreaOptions = $state(makeSavedAreaOptions($savedAreas));
	let selectionType = $state.raw(selectionTypes[0]);

	let activeArea = $state.raw();
	let includeParent = $state(true);
	let childTypes = $derived(activeArea?.geojson ? getChildTypes(activeArea.geojson) : []);
	let childTypesChecked = $derived(childTypes.map(() => false));
</script>

<Container width="wider">
	{#if step === 2}
		<div class="ons-summary ons-summary--hub">
			<div class="ons-summary__group">
				<dl class="ons-summary__items">
					<div class="ons-summary__item">
						<dt class="ons-summary__item-title">
							<div class="ons-summary__item--text ons-u-fs-m">
								<Em mode="badge" fontSize="16px">STEP 1</Em>
								<span>Select areas</span>
							</div>
						</dt>
						<dd class="ons-summary__values">
							<span class="ons-summary__text"
								>{$selectedAreas.length} areas selected</span
							>
						</dd>
						<dd class="ons-summary__actions">
							<a
								href="#0"
								class="ons-summary__button"
								onclick={(e) => {
									e.preventDefault();
									step = 1;
								}}
							>
								<span class="ons-summary__button-text" aria-hidden="true"
									>Change areas</span
								>
							</a>
						</dd>
					</div>
				</dl>
			</div>
		</div>
	{:else}
		<h2 class="ons-u-fs-m ons-u-mt-s">
			<Em mode="badge" fontSize="16px" color={onsColors.oceanBlue}>STEP 1</Em>
			<span>Select areas</span>
		</h2>
		<Radios>
			<Radio
				groupId="selection-type"
				item={selectionTypes[0]}
				bind:value={selectionType}
				compact
			/>
			{#if selectionType?.id === "search"}
				<Indent>
					<form
						class="col-auto-width"
						onsubmit={(e) => {
							e.preventDefault();
							addAreasToSelection(
								makeChildAreas(
									activeArea.geojson,
									childTypes.filter((d, i) => childTypesChecked[i]),
									includeParent
								)
							);
						}}
					>
						<AreaSearch
							bind:value={activeArea}
							options={areasList}
							label="Find an area by name"
							geoTypes={parentAreaTypes}
							postcodeTypes={ltlaTypes}
							clearable
							onChange={() => (includeParent = true)}
						/>
						{#if activeArea}
							{#key activeArea}
								<Checkboxes
									id="searched-areas"
									cls="ons-u-mt-xs"
									label="Choose areas"
									compact
								>
									<Checkbox
										label="{activeArea.label} ({activeArea.group})"
										bind:checked={includeParent}
										compact
									/>
									{#each childTypes as childType, i}
										<Checkbox
											label="All {pluralise(childType.label)} {formatName(
												activeArea.label,
												'in'
											)}"
											bind:checked={childTypesChecked[i]}
											compact
										/>
									{/each}
								</Checkboxes>
							{/key}
						{/if}
						<Button cls="ons-u-mt-2xs" type="submit" small disabled={!activeArea}
							>Add to selection</Button
						>
					</form>
				</Indent>
			{/if}
			<Radio
				groupId="selection-type"
				item={selectionTypes[1]}
				bind:value={selectionType}
				compact
			/>
			{#if selectionType?.id === "saved"}
				<Indent>
					{#if Object.keys($savedAreas)?.length}
						<form
							class="col-auto-width"
							onsubmit={(e) => {
								e.preventDefault();
								addAreasToSelection(savedAreaOptions.filter((d) => d.selected));
							}}
						>
							<Checkboxes id="saved-areas">
								<Checkbox
									id="areas-all"
									label="Select all"
									compact
									checked={savedAreaOptions.every((d) => d.selected)}
									on:change={(e) => {
										const isChecked = e?.detail?.e?.target?.checked;
										for (const area of savedAreaOptions)
											area.selected = isChecked;
									}}
								/>
								<hr class="input-divider" />
								{#each savedAreaOptions as area}
									<Checkbox
										id={area.id}
										label={area.properties.areanm}
										bind:checked={area.selected}
										compact
									/>
								{/each}
							</Checkboxes>
							<div class="ons-u-mt-s">
								<Button
									type="submit"
									small
									disabled={!savedAreaOptions.some((d) => d.selected)}
									>Add to selection</Button
								>
								<EditModal {savedAreas} />
								<!-- <p class="ons-u-mt-xs">
							<a href={resolve("/draw")} small>Draw a new area</a>
						</p> -->
							</div>
						</form>
					{:else}
						<p>
							You don't currently have any saved areas. Try the <a
								href={resolve("/draw")}>Create an area</a
							> tool or choose "search for areas" to select pre-defined areas.
						</p>
					{/if}
				</Indent>
			{/if}
		</Radios>
		{#if $selectedAreas?.length}
			<Details cls="ons-u-mt-xs" title="Show {$selectedAreas.length} selected areas">
				<table class="ons-table ons-table--bottom-space ons-table--responsive">
					<thead class="ons-table__head">
						<tr class="ons-table__row">
							<th scope="col" class="ons-table__header ons-table__header--top"
								>Name</th
							>
							<th scope="col" class="ons-table__header ons-table__header--top"
								>Code</th
							>
							<th></th>
						</tr>
					</thead>
					<tbody class="ons-table__body">
						{#each $selectedAreas as area, i}
							<tr class="ons-table__row">
								<td class="ons-table__cell ons-table__cell--top">
									{area.properties.areanm || `${defaultAreaName} ${i}`}
								</td>
								<td class="ons-table__cell ons-table__cell--top">
									{area.properties.areacd}
								</td>
								<td
									class="ons-table__cell ons-table__cell--top ons-table__cell--numeric"
								>
									<Tooltip text="Remove area">
										<Button
											variant="secondary"
											icon="cross"
											small
											hideLabel
											on:click={() =>
												($selectedAreas = $selectedAreas.filter(
													(d) =>
														d.properties.areacd !==
														area.properties.areacd
												))}>Remove area</Button
										>
									</Tooltip>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</Details>
			<div class="ons-u-mt-s">
				<Button
					variant="secondary"
					icon="cross"
					small
					on:click={() => ($selectedAreas = [])}>Clear all areas</Button
				>
				<Button icon="arrow" iconPosition="after" small on:click={() => (step = 2)}
					>Next step</Button
				>
			</div>
		{/if}
	{/if}
</Container>

<style>
	.col-auto-width {
		width: 450px;
		max-width: calc(100vw - 58px);
	}
	.ons-u-fs-m > span {
		display: inline-block;
		transform: translateY(-2px);
	}
	h2.ons-u-fs-m {
		padding-top: 5px;
	}
</style>
