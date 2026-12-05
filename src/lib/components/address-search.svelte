<script lang="ts">
	import { MIN_QUERY_LENGTH } from '#lib/address-url.ts';
	import { search } from '#lib/waste.remote.ts';
	import type { Address } from '#lib/types.ts';
	import { Spinner } from './ui/index.ts';

	let { onselect }: { onselect: (a: Address) => void } = $props();

	let value = $state('');
	let debounced = $state('');
	let open = $state(false);
	let active = $state(-1);

	$effect(() => {
		const v = value.trim();
		const t = setTimeout(() => (debounced = v), 250);
		return () => clearTimeout(t);
	});

	const results = $derived(debounced.length >= MIN_QUERY_LENGTH ? search(debounced) : null);
	const items = $derived(results?.current ?? []);

	function choose(a: Address) {
		value = a.address;
		open = false;
		active = -1;
		onselect(a);
	}

	function onkeydown(e: KeyboardEvent) {
		if (!items.length) return;
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			open = true;
			active = (active + 1) % items.length;
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			active = (active - 1 + items.length) % items.length;
		} else if (e.key === 'Enter') {
			e.preventDefault();
			choose(items[Math.max(active, 0)]);
		} else if (e.key === 'Escape') {
			open = false;
		}
	}
</script>

<div class="relative">
	<label for="address" class="mb-2 block text-sm font-medium text-neutral-700">Din adress</label>
	<div class="relative">
		<input
			id="address"
			type="search"
			role="combobox"
			autocomplete="off"
			spellcheck="false"
			placeholder="T.ex. Storgatan 1, Karlskrona"
			aria-expanded={open && items.length > 0}
			aria-controls="address-list"
			aria-autocomplete="list"
			aria-activedescendant={active >= 0 ? `address-${active}` : undefined}
			class="h-14 w-full rounded-xl bg-white pr-12 pl-4 text-lg ring-1 ring-neutral-300 outline-none placeholder:text-neutral-400 focus:ring-2 focus:ring-brand-600"
			bind:value
			oninput={() => {
				open = true;
				active = -1;
			}}
			onfocus={() => (open = true)}
			onblur={() => setTimeout(() => (open = false), 150)}
			{onkeydown}
		/>
		{#if results?.loading || (value.trim() !== debounced && value.trim().length >= MIN_QUERY_LENGTH)}
			<span class="absolute top-1/2 right-4 -translate-y-1/2 text-neutral-400"><Spinner /></span>
		{/if}
	</div>

	{#if open && results && !results.loading}
		<ul
			id="address-list"
			role="listbox"
			class="absolute z-10 mt-2 max-h-80 w-full overflow-auto rounded-xl bg-white py-1 shadow-lg ring-1 ring-neutral-200"
		>
			{#if results.error}
				<li class="px-4 py-3 text-sm text-red-700">
					Hoppsan, något gick fel. Vi kan inte söka adresser just nu.
				</li>
			{:else if items.length === 0}
				<li class="px-4 py-3 text-sm text-neutral-500">Ingen adress hittades</li>
			{:else}
				{#each items as item, i (item.id)}
					<!-- keyboard navigation is handled on the combobox input (aria-activedescendant) -->
					<!-- svelte-ignore a11y_click_events_have_key_events -->
					<li
						id="address-{i}"
						role="option"
						aria-selected={i === active}
						class={[
							'flex cursor-pointer items-center justify-between gap-3 px-4 py-3',
							i === active ? 'bg-brand-50' : 'hover:bg-neutral-50'
						]}
						onmousedown={(e) => e.preventDefault()}
						onclick={() => choose(item)}
						onmouseenter={() => (active = i)}
					>
						<span>{item.address}</span>
						{#if item.showBuildingId}
							<span class="shrink-0 text-xs text-neutral-500">Anl. {item.id}</span>
						{/if}
					</li>
				{/each}
			{/if}
		</ul>
	{/if}
</div>
