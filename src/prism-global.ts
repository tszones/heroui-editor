/// <reference path="./prismjs.d.ts" />
// prismjs only attaches itself to `global` (Node), which workerd does not
// define. Expose it on globalThis before the component grammars load.
import Prism from 'prismjs';

(globalThis as { Prism?: typeof Prism }).Prism ??= Prism;

export default Prism;
