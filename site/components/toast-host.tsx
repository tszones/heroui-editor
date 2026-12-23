import { Toast } from '@heroui/react';

export { toast } from '@heroui/react';

/** The toast region and its queue, fetched the first time a toast is shown. */
export function ToastHost() {
  return <Toast.Provider placement="bottom" />;
}
