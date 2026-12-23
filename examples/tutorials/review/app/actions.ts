'use server';

import { type Saved, save } from '../lib/document';

/** Check here that the person who is signed in may change this document. */
export async function saveDocument(next: Saved) {
  return save(next);
}
