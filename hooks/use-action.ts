import { useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { getAPIErrorMessage } from '@/lib/api';

/** Runs a request and says how it went. Resolves to false if it failed. */
export function useAction() {
  const { toast } = useToast();
  return useCallback(async (action: () => Promise<unknown>, failed: string, done?: string) => {
    try {
      await action();
      if (done) toast({ title: done });
      return true;
    } catch (error) {
      toast({ title: failed, description: getAPIErrorMessage(error, 'Please try again.'), variant: 'destructive' });
      return false;
    }
  }, [toast]);
}
