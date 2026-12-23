/** Stands where the code of a block failed. The saved fields stay as they are. */
export const FailedBlock = ({ name, text }: { name: string; text: string }) => (
  <p className="rounded-lg bg-default px-3 py-2 text-sm text-muted">
    {text.replace('{block}', () => name)}
  </p>
);
