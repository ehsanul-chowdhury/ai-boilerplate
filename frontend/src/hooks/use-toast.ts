import { toast } from '@/components/ui/toast';

/**
 * Hook for using toast notifications
 *
 * @example
 * const { toast } = useToast();
 *
 * toast({
 *   title: 'Success',
 *   description: 'Your changes have been saved',
 *   variant: 'success',
 * });
 */
export function useToast() {
  return {
    toast: (options: {
      title?: string;
      description?: string;
      variant?: 'success' | 'info' | 'warning' | 'error' | 'destructive';
      duration?: number;
    }) => {
      const { title, description, variant = 'info', duration = 5000 } = options;

      // Map 'destructive' to 'error' for consistency
      const mappedVariant = variant === 'destructive' ? 'error' : variant;

      toast.add({
        title,
        description,
        type: mappedVariant,
        timeout: duration,
      });
    },
    dismiss: (id?: string) => {
      if (id) {
        toast.close(id);
      }
    },
  };
}
