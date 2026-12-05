<script lang="ts" module>
	import { tv } from 'tailwind-variants';

	export const badge = tv({
		base: 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
		variants: {
			tone: {
				brand: 'bg-brand-100 text-brand-900',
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
	}: VariantProps<typeof badge> & HTMLAttributes<HTMLSpanElement> = $props();
</script>

<span class={badge({ tone, class: className as string })} {...rest}>{@render children?.()}</span>
