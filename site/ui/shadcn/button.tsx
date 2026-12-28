import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { Button as Pressable, ToggleButton as Toggle } from 'react-aria-components';

// Local shadcn/ui button. Slot composes the site's accessible press primitive
// with the same variants as an ordinary link or button in a consumer project.
const variants = cva('sc-button', {
  variants: {
    variant: { default:'sc-primary', secondary:'sc-secondary', ghost:'sc-ghost', outline:'sc-outline', destructive:'sc-destructive', link:'sc-link' },
    size: { sm:'sc-sm', md:'sc-md', lg:'sc-lg' },
  },
  defaultVariants: { variant:'default', size:'md' },
});
type Variant = NonNullable<VariantProps<typeof variants>['variant']>;
const kinds: Record<string,Variant> = {primary:'default',tertiary:'ghost',danger:'destructive','danger-soft':'destructive'};
type Props = ComponentProps<typeof Pressable> & {
  isIconOnly?: boolean; size?:'sm'|'md'|'lg'; fullWidth?:boolean; variant?:string; isLoading?:boolean;
};
export function Button({ variant='default', size, isIconOnly, fullWidth, isLoading, ...props }:Props) {
  return <Slot data-slot="button" data-icon-only={isIconOnly || undefined} data-full={fullWidth || undefined} className={variants({variant:kinds[variant] ?? variant as Variant,size})}>
    <Pressable {...props} isPending={isLoading || props.isPending} />
  </Slot>;
}
export function ToggleButton({ size, isIconOnly, fullWidth, variant: _variant, ...props }:ComponentProps<typeof Toggle> & Pick<Props,'size'|'isIconOnly'|'fullWidth'|'variant'>) {
  return <Slot data-slot="toggle" data-full={fullWidth || undefined} data-icon-only={isIconOnly || undefined} className={variants({variant:'ghost',size})}><Toggle {...props} /></Slot>;
}
