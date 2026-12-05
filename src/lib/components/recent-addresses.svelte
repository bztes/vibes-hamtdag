<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { loadRecent, type RecentAddress } from '#lib/recent-addresses.ts';

	// localStorage only exists in the browser: filled after hydration
	let recent = $state<RecentAddress[]>([]);
	onMount(() => {
		recent = loadRecent();
	});
</script>

{#if recent.length}
	<section class="mt-8">
		<h2 class="mb-3 text-xs font-medium tracking-wide text-neutral-500 uppercase">
			Senaste sökningar
		</h2>
		<ul class="grid gap-3 sm:grid-cols-2">
			{#each recent as r (r.id)}
				{@const [street, ...rest] = r.address.split(',')}
				<li>
					<a
						href={resolve('/[[id=id]]', { id: r.id })}
						class="flex h-full items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-neutral-200 transition hover:ring-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
					>
						<span
							class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
						>
							<svg
								class="size-5"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								aria-hidden="true"
							>
								<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
								<circle cx="12" cy="10" r="3" />
							</svg>
						</span>
						<span class="min-w-0">
							<span class="block truncate font-medium text-neutral-900">{street.trim()}</span>
							{#if rest.length}
								<span class="block truncate text-sm text-neutral-500">{rest.join(',').trim()}</span>
							{/if}
						</span>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}
