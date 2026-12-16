'use client';

import * as Tooltip from '@radix-ui/react-tooltip';

export const TooltipProvider = Tooltip.Provider;

export function SidebarTooltip({ label, enabled = true, children }: {
  label: string;
  enabled?: boolean;
  children: React.ReactElement;
}) {
  if (!enabled) return children;

  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="right"
          sideOffset={8}
          className="z-[80] max-w-52 rounded-md bg-foreground px-2.5 py-1.5 text-body-sm text-background shadow-sm"
        >
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
