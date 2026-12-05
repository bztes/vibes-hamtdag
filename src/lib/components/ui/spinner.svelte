<script lang="ts" module>
	import { tv } from 'tailwind-variants';

	export const spinner = tv({
		base: 'inline-block animate-spin rounded-full border-2 border-current border-r-transparent',
		variants: { size: { sm: 'size-4', md: 'size-6' } },
		defaultVariants: { size: 'sm' }
	});
</script>

<script lang="ts">
	import type { VariantProps } from 'tailwind-variants';

	let { size, class: className }: VariantProps<typeof spinner> & { class?: string } = $props();
</script>

<span class={spinner({ size, class: className })} aria-hidden="true"></span>
