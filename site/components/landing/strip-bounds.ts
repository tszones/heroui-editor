/** Share of the row the open strip takes on the landing poster. */
const POSTER_OPEN = 46;

/** Left edge and width of a strip, in percent of the poster. */
export function stripBounds(
  index: number,
  active: number | null,
  count: number,
  open = POSTER_OPEN
) {
  if (active === null)
    return { left: (100 / count) * index, width: 100 / count };
  const narrow = (100 - open) / (count - 1);
  return {
    left: narrow * index + (index > active ? open - narrow : 0),
    width: index === active ? open : narrow,
  };
}
