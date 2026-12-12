import type { ComponentProps } from 'react';
import Markdown from 'markdown-to-jsx/react';
import { cn } from '@/lib/utils';

// The classes are those of the typography page of shadcn (it has no component for it), with tighter spacing.

export function TextLink({ className, ...props }: ComponentProps<'a'>) {
  return (
    <a
      target="_blank"
      rel="noopener"
      className={cn('font-medium text-primary underline underline-offset-4', className)}
      {...props}
    />
  );
}

const overrides = {
  a: TextLink,
  p: { props: { className: 'leading-7' } },
  ul: { props: { className: 'ml-6 list-disc [&>li]:mt-1' } },
  ol: { props: { className: 'ml-6 list-decimal [&>li]:mt-1' } },
};

export function Prose({ children }: { children: string }) {
  return (
    <div className="flex flex-col gap-2 text-sm">
      <Markdown options={{ overrides, forceBlock: true, wrapper: null, disableParsingRawHTML: true }}>
        {children}
      </Markdown>
    </div>
  );
}
