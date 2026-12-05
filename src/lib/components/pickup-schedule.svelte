<script module lang="ts">
	import type { Pickup } from '#lib/types.ts';
	import { addDays } from '#lib/schedule.ts';

	const toDate = (iso: string) => new Date(iso + 'T12:00:00');
	const fmtLong = new Intl.DateTimeFormat('sv-SE', {
		weekday: 'long',
		day: 'numeric',
		month: 'long'
	});
	const fmtShort = new Intl.DateTimeFormat('sv-SE', {
		weekday: 'short',
		day: 'numeric',
		month: 'short'
	});
	const fmtMonth = new Intl.DateTimeFormat('sv-SE', { month: 'long', year: 'numeric' });
	const label = (p: Pickup, fmt: Intl.DateTimeFormat) =>
		p.week
			? `Vecka ${p.week} (${fmtShort.format(toDate(p.date))} – ${fmtShort.format(toDate(addDays(p.date, p.days - 1)))})`
			: fmt.format(toDate(p.date));

	function byMonth(pickups: Pickup[]) {
		const groups: { month: string; pickups: Pickup[] }[] = [];
		for (const p of pickups) {
			const month = fmtMonth.format(toDate(p.date));
			if (groups.at(-1)?.month !== month) groups.push({ month, pickups: [] });
			groups.at(-1)!.pickups.push(p);
		}
		return groups;
	}
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import { building } from '#lib/waste.remote.ts';
	import { isoDate } from '#lib/schedule.ts';
	import { Alert, Badge, Button, Card } from './ui/index.ts';

	let { id, address, origin }: { id: string; address: string; origin: string } = $props();

	let reminder = $state('');
	let copied = $state(false);

	// awaited, so the server renders the schedule into the HTML and the browser reuses it
	const result = $derived(await building(id));

	const httpsUrl = $derived(
		origin + resolve('/calendar/[id].ics', { id }) + (reminder ? `?reminder=${reminder}` : '')
	);
	const webcalUrl = $derived(httpsUrl.replace(/^https?:/, 'webcal:'));
	const googleUrl = $derived(
		`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcalUrl)}`
	);

	const today = isoDate(new Date(Date.now() - new Date().getTimezoneOffset() * 60_000));
	const upcoming = (pickups: Pickup[]) => pickups.filter((p) => addDays(p.date, p.days) > today);

	async function copy() {
		await navigator.clipboard.writeText(httpsUrl);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
</script>

<svelte:head>
	<title>Sophämtning {result.building?.address || address || 'Karlskrona'}</title>
</svelte:head>

{#if result.failed}
	<Alert tone="error">Kunde inte hämta hämtningstider just nu.</Alert>
{:else if !result.building}
	<Alert>Ingen adress hittades.</Alert>
{:else}
	{@const services = result.building.services.map((s) => ({ ...s, upcoming: upcoming(s.pickups) }))}
	{@const scheduled = services.filter((s) => s.upcoming.length > 0)}
	{@const other = services.filter((s) => s.upcoming.length === 0)}
	<div class="space-y-6">
		<h2 class="text-2xl font-semibold text-neutral-900">{result.building.address}</h2>

		{#if scheduled.length === 0}
			<Alert>Inga schemalagda hämtningar.</Alert>
		{:else}
			<ul class="grid gap-4 sm:grid-cols-2">
				{#each scheduled as s, i (i)}
					{@const [next, ...rest] = s.upcoming}
					<li>
						<Card class="h-full">
							<div class="flex items-start justify-between gap-2">
								<h3 class="font-semibold text-neutral-900">{s.title}</h3>
								{#if s.binSize}<Badge>{s.binSize}</Badge>{/if}
							</div>
							{#if s.frequency}<p class="mt-1 text-sm text-neutral-600">{s.frequency}</p>{/if}

							<p class="mt-4 text-sm text-neutral-500">Nästa hämtning</p>
							<p class="text-lg font-medium text-brand-800 first-letter:uppercase">
								{label(next, fmtLong)}
							</p>

							{#if rest.length}
								<details class="group mt-4">
									<summary
										class="cursor-pointer text-sm font-medium text-brand-800 select-none hover:underline"
									>
										<span class="group-open:hidden">Visa alla {s.upcoming.length} hämtningar</span>
										<span class="hidden group-open:inline">Dölj hämtningar</span>
									</summary>
									<div class="mt-3 space-y-3">
										{#each byMonth(rest) as group (group.month)}
											<div>
												<p class="text-xs font-medium text-neutral-500 uppercase">{group.month}</p>
												<ul class="mt-1 text-sm text-neutral-700">
													{#each group.pickups as p (p.date)}
														<li class="first-letter:uppercase">{label(p, fmtShort)}</li>
													{/each}
												</ul>
											</div>
										{/each}
									</div>
								</details>
							{/if}
						</Card>
					</li>
				{/each}
			</ul>
		{/if}

		{#if other.length}
			<Card tone="muted">
				<h3 class="text-sm font-semibold text-neutral-700">Utan fasta hämtningsdagar</h3>
				<ul class="mt-2 space-y-1 text-sm text-neutral-600">
					{#each other as s, i (i)}
						<li>
							{s.title}{#if s.frequency}<span class="text-neutral-500"> – {s.frequency}</span>{/if}
						</li>
					{/each}
				</ul>
			</Card>
		{/if}

		{#if scheduled.length}
			<Card tone="muted" class="space-y-4">
				<h3 class="font-semibold text-neutral-900">Lägg till i kalendern</h3>

				<label class="flex flex-wrap items-center gap-2 text-sm text-neutral-700">
					Påminnelse
					<select
						bind:value={reminder}
						class="h-9 rounded-lg bg-white px-2 ring-1 ring-neutral-300 focus:ring-2 focus:ring-brand-600 focus:outline-none"
					>
						<option value="">Ingen</option>
						<option value="17">Kvällen innan kl. 17</option>
						<option value="18">Kvällen innan kl. 18</option>
						<option value="20">Kvällen innan kl. 20</option>
						<option value="21">Kvällen innan kl. 21</option>
					</select>
				</label>

				<div class="flex flex-wrap gap-2">
					<Button href={webcalUrl}>Prenumerera</Button>
					<Button href={googleUrl} target="_blank" rel="noopener" variant="secondary">
						Google Kalender
					</Button>
					<Button href={httpsUrl} download="sophamtning.ics" variant="secondary">
						Ladda ner .ics
					</Button>
				</div>

				<div class="flex gap-2">
					<input
						readonly
						value={httpsUrl}
						aria-label="Kalenderlänk"
						class="h-9 min-w-0 flex-1 rounded-lg bg-white px-3 font-mono text-xs text-neutral-700 ring-1 ring-neutral-300"
						onfocus={(e) => e.currentTarget.select()}
					/>
					<Button size="sm" variant="ghost" onclick={copy}>
						{copied ? 'Kopierad!' : 'Kopiera'}
					</Button>
				</div>
			</Card>
		{/if}
	</div>
{/if}
