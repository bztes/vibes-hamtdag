<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import AddressSearch from '#lib/components/address-search.svelte';
	import PickupSchedule from '#lib/components/pickup-schedule.svelte';
	import RecentAddresses from '#lib/components/recent-addresses.svelte';
	import { Alert, Button, Card, Spinner } from '#lib/components/ui/index.ts';
	import { forgetAddress, rememberAddress } from '#lib/address-url.ts';
	import { addRecent, removeRecent } from '#lib/recent-addresses.ts';
	import type { Address } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data, params }: PageProps = $props();

	const address = $derived(data.address ?? '');

	// every viewed address, chosen here or opened from a link, goes to the recent searches
	$effect(() => {
		if (params.id && data.address) addRecent({ id: params.id, address: data.address });
	});

	function onselect(a: Address) {
		rememberAddress(a.id);
		void goto(resolve('/[[id=id]]', { id: a.id }), { reset: false });
	}

	function removeSearch(id: string) {
		forgetAddress(id);
		removeRecent(id);
		// the rule allows no query string; `?new` keeps the start page from redirecting
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(`${resolve('/[[id=id]]', {})}?new`);
	}
</script>

<svelte:head>
	<!-- with an address, the schedule sets the title -->
	{#if !params.id}<title>Sophämtning Karlskrona</title>{/if}
	<meta
		name="description"
		content="Affärsverkens hämtningstider för sophämtning i Karlskrona – i din kalender."
	/>
</svelte:head>

<main class="mx-auto max-w-3xl px-4 py-10 sm:py-16">
	<header class="mb-8">
		<h1 class="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
			Sophämtning i Karlskrona
		</h1>
		<p class="mt-3 text-neutral-600">Affärsverkens hämtningstider.</p>
	</header>

	{#if params.id}
		<!-- `?new` keeps the start page from redirecting back to the remembered address -->
		<div class="mb-4 flex items-center justify-between gap-4 text-sm">
			<a href="{resolve('/[[id=id]]', {})}?new" class="text-brand-700 hover:underline">
				← Sök annan adress
			</a>
			<button
				type="button"
				class="text-neutral-500 hover:text-neutral-800 hover:underline"
				onclick={() => removeSearch(params.id!)}
			>
				Ta bort från senaste sökningar
			</button>
		</div>
	{:else}
		<div class="mb-10">
			<AddressSearch {onselect} />
			<RecentAddresses />
		</div>
	{/if}

	<!-- no pending snippet: it would replace the schedule with a placeholder during server rendering -->
	<svelte:boundary>
		{#if $effect.pending()}
			<Card class="mb-6 flex items-center gap-3 text-neutral-600">
				<Spinner /> Hämtar hämtningstider…
			</Card>
		{/if}
		{#if params.id}
			{#key params.id}
				<PickupSchedule id={params.id} {address} origin={page.url.origin} />
			{/key}
		{/if}

		<!-- eslint-disable-next-line @typescript-eslint/no-unused-vars -->
		{#snippet failed(_error, reset)}
			<Alert tone="error" class="flex items-center justify-between gap-3">
				Kunde inte hämta hämtningstider just nu.
				<Button size="sm" variant="secondary" onclick={reset}>Försök igen</Button>
			</Alert>
		{/snippet}
	</svelte:boundary>

	<footer class="mt-16 border-t border-neutral-200 pt-6 text-xs text-neutral-500">
		Inofficiell tjänst. Data från
		<a class="underline" href="https://www.affarsverken.se/avfallstjanster/hamtningstider/">
			affarsverken.se
		</a>.
	</footer>
</main>
