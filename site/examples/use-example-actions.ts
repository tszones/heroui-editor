import { useMessages } from '../i18n/provider.tsx';

/** Gallery chrome. Registry examples keep their own copy because they ship as one file. */
export function useExampleActions() {
  return useMessages().exampleActions;
}
