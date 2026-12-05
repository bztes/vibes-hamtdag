<script lang="ts" module>
	import { tv } from 'tailwind-variants';

	export const card = tv({
		base: 'rounded-2xl bg-white ring-1 ring-neutral-200',
		variants: {
			padding: { none: '', md: 'p-5 sm:p-6' },
			tone: { default: '', muted: 'bg-brand-50 ring-brand-100' }
		},
		defaultVariants: { padding: 'md', tone: 'default' }
	});
</script>

<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import type { VariantProps } from 'tailwind-variants';

	let {
		padding,
		tone,
		class: className,
		children,
		...rest
	}: VariantProps<typeof card> & HTMLAttributes<HTMLElement> = $props();
</script>

<section class={card({ padding, tone, class: className as string })} {...rest}>
	{@render children?.()}
</section>
