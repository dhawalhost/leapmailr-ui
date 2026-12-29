import { useToast } from '@/hooks/use-toast';

export function useCopy() {
  const { toast } = useToast();
  return async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: `${what} copied` });
    } catch {
      toast({ title: 'Your browser blocked copying', description: 'Select the text and copy it yourself.', variant: 'destructive' });
    }
  };
}
