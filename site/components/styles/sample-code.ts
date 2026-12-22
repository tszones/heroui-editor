/** Source text of the code samples, the same in every language. */
export const query = `export async function latest(limit = 20) {
  const rows = await db
    .select()
    .from(posts)
    .limit(limit);
  return rows.map(({ slug, title }) => ({
    title,
    url: \`/posts/\${slug}\`,
  }));
}`;

/** The first column marks added and removed lines. */
export const change = ` export async function latest(limit = 20) {
-  const rows = await db.select().from(posts);
+  const rows = await db
+    .select()
+    .from(posts)
+    .limit(limit);
   return rows.map(toLink);
 }`;

export const terminal = `bun add heroui-editor
bun run dev -- \\
  --port 5173`;

export const words = `const words = 'to be or not to be'.split(' ');
console.log(new Set(words).size);`;
