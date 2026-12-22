export const maxCharacters = 2000;

export type ContactState = {
  errors?: Record<string, string>;
  sent?: { subject: string; message: string };
};
