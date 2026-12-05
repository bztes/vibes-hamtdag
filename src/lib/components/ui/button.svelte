<script lang="ts" module>
	import { tv, type VariantProps } from 'tailwind-variants';

	export const button = tv({
		base: 'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:pointer-events-none disabled:opacity-50',
		variants: {
			variant: {
				primary: 'bg-brand-700 text-white hover:bg-brand-800',
				secondary: 'bg-white text-neutral-900 ring-1 ring-neutral-300 hover:bg-neutral-50',
				ghost: 'text-neutral-700 hover:bg-neutral-100'
			},
			size: {
				sm: 'h-9 px-3 text-sm',
				md: 'h-11 px-4 text-base'
			}
		},
		defaultVariants: { variant: 'primary', size: 'md' }
	});

	export type ButtonVariants = VariantProps<typeof button>;
</script>

<script lang="ts">
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';

	type Props = ButtonVariants &
		(({ href: string } & HTMLAnchorAttributes) | ({ href?: undefined } & HTMLButtonAttributes));

	let { variant, size, class: className, children, ...rest }: Props = $props();
</script>

{#if rest.href !== undefined}
	<a
		class={button({ variant, size, class: className as string })}
		{...rest as HTMLAnchorAttributes}
	>
		{@render children?.()}
	</a>
{:else}
	<button
		type="button"
		class={button({ variant, size, class: className as string })}
		{...rest as HTMLButtonAttributes}
	>
		{@render children?.()}
	</button>
{/if}
