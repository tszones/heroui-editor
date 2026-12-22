import {
  Editor,
  EmojiMenu,
  type EmojiMenuState,
  MentionMenu,
  type MentionMenuState,
  type MentionSearch,
  type MentionTarget,
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
  type TriggerMenuSearch,
  TriggerMenuSection,
  type TriggerMenuState,
} from 'heroui-editor';

// #region MentionTarget
const people: MentionTarget[] = [
  { id: 'u1', name: 'Mia Chen', detail: 'Design' },
  { id: 'u2', name: 'Leo Park', detail: 'Support' },
];
// #endregion

// #region MentionSearch TriggerMenuSearch
const searchPeople: MentionSearch = async (query, signal) => {
  const response = await fetch(`/api/people?q=${query}`, { signal });
  return response.json();
};
// #endregion

// #region MentionMenu
const searchTeam: MentionSearch = (query) =>
  people.filter(({ name }) => name.toLowerCase().includes(query));

export const editorWithPeople = (
  <Editor>
    <MentionMenu search={searchTeam}>
      {(menu) => <PeopleList {...menu} />}
    </MentionMenu>
  </Editor>
);
// #endregion

// #region MentionMenuState TriggerMenuState
export function PeopleList({ items, isLoading }: MentionMenuState) {
  return (
    <TriggerMenuPopover className="bg-overlay p-1">
      {isLoading && 'Searching…'}
      <TriggerMenuList>
        {items.map((item) => (
          <TriggerMenuOption key={item.id} item={item}>
            {item.name}
          </TriggerMenuOption>
        ))}
      </TriggerMenuList>
    </TriggerMenuPopover>
  );
}
// #endregion

// #region EmojiMenu EmojiItem
export const editorWithEmoji = (
  <Editor emoji={false}>
    <EmojiMenu>{(menu) => <EmojiGrid {...menu} />}</EmojiMenu>
  </Editor>
);
// #endregion

// #region EmojiMenuState EmojiGroup
export function EmojiGrid({ groups }: EmojiMenuState) {
  return (
    <TriggerMenuPopover className="bg-overlay p-1">
      <TriggerMenuList>
        {groups.map(({ id, label, items }) => (
          <TriggerMenuSection key={id} label={label}>
            {items.map((item) => (
              <TriggerMenuOption key={item.id} item={item}>
                {item.id}
              </TriggerMenuOption>
            ))}
          </TriggerMenuSection>
        ))}
      </TriggerMenuList>
    </TriggerMenuPopover>
  );
}
// #endregion

// #region TriggerMenuPopover TriggerMenuPopoverProps
export const centered = (
  <TriggerMenuPopover className="bg-overlay p-1" placement="center">
    <TriggerMenuList />
  </TriggerMenuPopover>
);
// #endregion

// #region TriggerMenuSection TriggerMenuSectionProps TriggerMenuList
export function Recent({ items }: TriggerMenuState<MentionTarget>) {
  return (
    <TriggerMenuList>
      <TriggerMenuSection label="Recent">
        {items.slice(0, 3).map((item) => (
          <TriggerMenuOption key={item.id} item={item}>
            {item.name}
          </TriggerMenuOption>
        ))}
      </TriggerMenuSection>
    </TriggerMenuList>
  );
}
// #endregion

// #region TriggerMenuOption TriggerMenuOptionProps
export const option = (
  <TriggerMenuOption
    item={{ id: 'u1' }}
    className="rounded-md p-2 data-active:bg-default"
  >
    Mia Chen
  </TriggerMenuOption>
);
// #endregion
export const searches: TriggerMenuSearch<MentionTarget>[] = [searchPeople];
