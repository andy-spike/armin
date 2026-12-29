import { useMutation, type UseMutationOptions } from "@tanstack/react-query";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/data/client";
import { notifySaveError } from "@/lib/data/notify";

type ToastMessage<TData, TVariables> =
  | string
  | ((data: TData, variables: TVariables) => { title: string; description?: string } | null);

export function useArminMutation<TData = unknown, TVariables = void, TContext = unknown>(
  options: UseMutationOptions<TData, unknown, TVariables, TContext> & {
    successToast?: ToastMessage<TData, TVariables>;
    errorTitle?: string | ((variables: TVariables) => string);
    staleAware?: boolean;
  },
) {
  const toast = useToast();
  const { successToast, errorTitle, staleAware = true, onSuccess, onError, ...rest } = options;

  return useMutation({
    ...rest,
    onSuccess: (data, variables, onMutateResult, context) => {
      if (successToast) {
        const message =
          typeof successToast === "function"
            ? successToast(data, variables)
            : { title: successToast };
        if (message) toast({ tone: "success", ...message });
      }
      return onSuccess?.(data, variables, onMutateResult, context);
    },
    onError: (error, variables, onMutateResult, context) => {
      if (errorTitle) {
        const title = typeof errorTitle === "function" ? errorTitle(variables) : errorTitle;
        if (staleAware) notifySaveError(toast, title, error);
        else toast({ tone: "error", title, description: errorMessage(error) });
      }
      return onError?.(error, variables, onMutateResult, context);
    },
  });
}
