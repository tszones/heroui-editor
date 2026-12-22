export type ApiKind =
  | 'component'
  | 'hook'
  | 'function'
  | 'class'
  | 'constant'
  | 'type'
  | 'lexical';

/** A prop, a field of an object, or a method. */
export type ApiMember = {
  name: string;
  type: string;
  optional?: boolean;
  default?: string;
  /** The comment above it in the source. */
  text?: string;
  /** What to use instead, for a name that is on its way out. */
  deprecated?: string;
  /** The type it is written in, when another one inherits it. */
  from?: string;
};

/** One public name, as the type definitions describe it. */
export type ApiEntry = {
  name: string;
  kind: ApiKind;
  /** Every `import … from` that has it. */
  from: string[];
  text?: string;
  deprecated?: string;
  /** How to call it, or the type itself when it has no fields. */
  code?: string;
  members?: ApiMember[];
  /** A component that also takes the props of an HTML element. */
  isElement?: boolean;
};
