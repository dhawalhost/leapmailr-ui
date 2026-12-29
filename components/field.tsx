import { useId } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface FieldProps {
  label: string;
  hint?: React.ReactNode;
  error?: string;
  className?: string;
}

const control = 'w-full rounded-lg border border-input bg-card px-3 text-base placeholder:text-muted-foreground/80 disabled:opacity-50';

function Wrap({ id, label, hint, error, className, children }: FieldProps & { id: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <Label htmlFor={id} className="mb-1.5 block">{label}</Label>
      {children}
      {error ? <p id={`${id}-note`} className="mt-1.5 text-sm text-destructive">{error}</p>
        : hint && <p id={`${id}-note`} className="mt-1.5 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

const describe = (id: string, { hint, error }: Partial<FieldProps>) => ({
  id,
  'aria-describedby': hint || error ? `${id}-note` : undefined,
  'aria-invalid': error ? true : undefined,
});

export function TextField({ label, hint, error, className, inputClassName, ...props }: FieldProps & React.ComponentProps<'input'> & { inputClassName?: string }) {
  const id = useId();
  return <Wrap {...{ id, label, hint, error, className }}><Input {...props} {...describe(id, { hint, error })} className={inputClassName} /></Wrap>;
}

export function SelectField({ label, hint, error, className, children, ...props }: FieldProps & React.ComponentProps<'select'>) {
  const id = useId();
  return <Wrap {...{ id, label, hint, error, className }}><select {...props} {...describe(id, { hint, error })} className={cn(control, 'h-10')}>{children}</select></Wrap>;
}

export function AreaField({ label, hint, error, className, inputClassName, ...props }: FieldProps & React.ComponentProps<'textarea'> & { inputClassName?: string }) {
  const id = useId();
  return <Wrap {...{ id, label, hint, error, className }}><textarea {...props} {...describe(id, { hint, error })} className={cn(control, 'block py-2', inputClassName)} /></Wrap>;
}

export function CheckField({ label, hint, ...props }: { label: string; hint?: string } & Omit<React.ComponentProps<'input'>, 'type'>) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5">
      <input type="checkbox" {...props} className="mt-1 h-4 w-4 shrink-0 accent-primary" />
      <span>{label}{hint && <span className="block text-sm text-muted-foreground">{hint}</span>}</span>
    </label>
  );
}
