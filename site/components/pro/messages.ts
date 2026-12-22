import { proMessages } from '../../i18n/messages/pro.ts';
import { useI18n } from '../../i18n/provider.tsx';

export const useProMessages = () => proMessages[useI18n().locale];
