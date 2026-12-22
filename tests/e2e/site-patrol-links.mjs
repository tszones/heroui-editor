async function status(url) {
  const response = await fetch(url).catch(() => null);
  await response?.body?.cancel();
  return response?.status ?? 'no answer';
}

/** Every internal link the visited pages offer must answer below 400. */
export async function checkLinks(origin, links) {
  const queue = [...links].sort();
  const issues = [];
  const worker = async () => {
    for (let path = queue.shift(); path; path = queue.shift()) {
      let code = await status(origin + path);
      if (code === 'no answer') code = await status(origin + path);
      if (code === 'no answer' || code >= 400)
        issues.push(['http', `${code} ${path}`]);
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  return issues;
}
