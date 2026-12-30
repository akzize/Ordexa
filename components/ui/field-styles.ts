// Shared by native fields and the Radix select trigger.
export const fieldStyles =
  'flex min-w-0 appearance-none items-center rounded-lg border border-input bg-background px-3 font-body text-body-md text-foreground shadow-xs transition-colors duration-150 placeholder:text-muted-foreground hover:border-ring/60 focus:border-ring focus:outline-2 focus:outline-offset-1 focus:outline-ring/60 aria-invalid:border-destructive aria-invalid:focus:outline-destructive disabled:cursor-not-allowed disabled:opacity-50';

/** On top of `fieldStyles`: a value that only looks like a field when it is pointed at, for lists of properties. */
export const quietFieldStyles =
  'h-8 border-transparent bg-transparent px-2 text-[13px] shadow-none hover:border-transparent hover:bg-muted data-[state=open]:bg-muted';

export const inlineFieldStyles =
  'block min-w-0 bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
