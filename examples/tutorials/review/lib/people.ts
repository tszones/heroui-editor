/** Who may open the document. Use your own login here later. */
export const people = {
  maya: { name: 'Maya', writes: true },
  jonas: { name: 'Jonas', writes: false },
};

export type PersonId = keyof typeof people;

export function findPerson(id: unknown): PersonId {
  return id === 'jonas' ? 'jonas' : 'maya';
}
