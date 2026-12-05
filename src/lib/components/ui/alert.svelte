<script lang="ts" module>
	import { tv } from 'tailwind-variants';

	export const alert = tv({
		base: 'rounded-xl px-4 py-3 text-sm',
		variants: {
			tone: {
				info: 'bg-sky-50 text-sky-900 ring-1 ring-sky-200',
				error: 'bg-red-50 text-red-900 ring-1 ring-red-200',
				neutral: 'bg-neutral-100 text-neutral-700'
			}
		},
		defaultVariants: { tone: 'neutral' }
	});
</script>

<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import type { VariantProps } from 'tailwind-variants';

	let {
		tone,
		class: className,
		children,
		...rest
	}: VariantProps<typeof alert> & HTMLAttributes<HTMLDivElement> = $props();
</script>

<div
	role={tone === 'error' ? 'alert' : 'status'}
	class={alert({ tone, class: className as string })}
	{...rest}
>
	{@render children?.()}
</div>
