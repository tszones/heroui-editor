import { Label, ListBox, Select } from '@heroui/react';
import type { CSSProperties } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import {
  FONT_CHOICES,
  fontEdit,
  RADIUS_CHOICES,
  radiusEdit,
} from '../../lib/theme-editor.ts';
import { setCustomThemeTokens } from '../../lib/theme-editor-store.ts';
import { soften } from './soften.ts';
import { useVisibleTokens } from './use-theme.ts';

interface Choice {
  value: string;
  name: string;
}

/** `"Inter Variable", sans-serif` reads as Inter. */
export function familyName(stack: string) {
  const [first = ''] = stack.split(',');
  return first
    .replaceAll(/["']/g, '')
    .replace(/ Variable$/, '')
    .trim();
}

const inRem = (length: string) =>
  Number.parseFloat(length) / (length.trim().endsWith('px') ? 16 : 1);

/** The named size closest to a radius. */
export function nearestRadius(value: string) {
  const size = inRem(value) || 0;
  return ['0rem', ...RADIUS_CHOICES].reduce((best, next) =>
    Math.abs(inRem(next) - size) < Math.abs(inRem(best) - size) ? next : best
  );
}

function ChoiceSelect({
  label,
  sample,
  choices,
  value,
  onChange,
}: {
  label: string;
  sample: (value: string) => React.ReactNode;
  choices: Choice[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select
      className="dock-item dock-select"
      value={value}
      onChange={(key) => key !== null && onChange(String(key))}
    >
      <Label className="dock-label">{label}</Label>
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover placement="top" offset={8}>
        <ListBox aria-label={label}>
          {choices.map((choice) => (
            <ListBox.Item
              key={choice.value}
              id={choice.value}
              textValue={choice.name}
            >
              <span className="dock-choice">
                {sample(choice.value)}
                {choice.name}
              </span>
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

export function FontControl() {
  const { themes: t } = useMessages();
  const { mode, tokens } = useVisibleTokens();
  const current = tokens['--font-sans'] ?? '';
  const name = familyName(current);
  const choices: Choice[] = FONT_CHOICES.map(({ value }) => ({
    value,
    name: familyName(value),
  }));
  const known = choices.find((choice) => choice.name === name);
  if (!known) choices.unshift({ value: current, name });
  return (
    <ChoiceSelect
      label={t.font}
      choices={choices}
      value={known?.value ?? current}
      sample={(value) => (
        // Where the page draws Inter with its display file (see
        // `--site-inter`), the sample follows it too.
        <b
          style={{
            fontFamily: value.replace(
              /^"Inter Variable"/,
              'var(--site-inter, "Inter Variable")'
            ),
          }}
        >
          Aa
        </b>
      )}
      onChange={(value) =>
        soften(() => setCustomThemeTokens(mode, fontEdit(value)))
      }
    />
  );
}

export function RadiusControl() {
  const { themes: t } = useMessages();
  const { mode, tokens } = useVisibleTokens();
  const choices = ['0rem', ...RADIUS_CHOICES].map((value, index) => ({
    value,
    name: t.radiusNames[index] ?? value,
  }));
  return (
    <ChoiceSelect
      label={t.radius}
      choices={choices}
      value={nearestRadius(tokens['--radius'] ?? '')}
      sample={(value) => (
        <i
          className="radius-sample"
          style={{ '--corner': value } as CSSProperties}
        />
      )}
      onChange={(value) =>
        soften(() => setCustomThemeTokens(mode, radiusEdit(value)))
      }
    />
  );
}
