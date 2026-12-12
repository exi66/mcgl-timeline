import type { ReactElement } from 'react';
import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { KEYBINDINGS, type Action } from '@/lib/keybindings';

// One tooltip shared by every trigger: the timeline alone has more than a hundred of them.
interface Payload {
  label: string;
  keys?: string[];
}

const handle = TooltipPrimitive.createHandle<Payload>();

interface Props {
  label: string | undefined;
  children: ReactElement;
  /** Only when the `data-truncate` element inside does not fit (or is not there at all). */
  whenTruncated?: boolean;
  /** What the trigger does, if it has a keyboard shortcut. */
  action?: Action;
}

/** Shows `label` over `children` on hover or keyboard focus. Needs <HintLayer /> once in the app. */
export function Hint({ label, children, whenTruncated, action }: Props) {
  const keys = action && KEYBINDINGS[action].keys;
  return (
    <TooltipTrigger
      handle={handle}
      payload={label ? { label, keys } : undefined}
      delay={300}
      disabled={!label}
      data-when-truncated={whenTruncated || undefined}
      render={children}
    />
  );
}

const fits = (trigger: Element) => {
  const text = trigger.querySelector('[data-truncate]');
  return text !== null && text.scrollWidth <= text.clientWidth;
};

export function HintLayer() {
  return (
    <Tooltip
      handle={handle}
      onOpenChange={(open, { trigger, cancel }) => {
        // Measured at the moment of hovering: the width of a flag changes with every zoom step.
        if (open && trigger?.hasAttribute('data-when-truncated') && fits(trigger)) {
          cancel();
          // Coming from another trigger, its hint would otherwise stay on screen.
          handle.close();
        }
      }}
    >
      {({ payload }) => {
        const hint = payload as Payload | undefined;
        return (
          <TooltipContent>
            {hint?.label}
            {hint?.keys && (
              <KbdGroup>
                {hint.keys.map((key) => (
                  <Kbd key={key}>{key}</Kbd>
                ))}
              </KbdGroup>
            )}
          </TooltipContent>
        );
      }}
    </Tooltip>
  );
}
