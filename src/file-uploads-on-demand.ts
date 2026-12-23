import { demandStore } from './demand-store.ts';

/** Editors without `uploadFile` never download the upload code. */
export const fileUploads = demandStore(() => import('./file-uploads.tsx'));
