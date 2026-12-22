import { InputGroup } from '@heroui/react';
import { inputVariants } from '@heroui/styles';
import type { ComponentProps } from 'react';

/**
 * HeroUI's `Input`, with the same look and markup. HeroUI's own file also
 * imports its combo box, which weighs more than the rest of a dialog.
 */
export function Input({
  className,
  fullWidth,
  ...props
}: Omit<ComponentProps<typeof InputGroup.Input>, 'className'> & {
  className?: string;
  fullWidth?: boolean;
}) {
  return (
    <InputGroup.Input
      data-slot="input"
      className={inputVariants({ fullWidth, className })}
      {...props}
    />
  );
}
