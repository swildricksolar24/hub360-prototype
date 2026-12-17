import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { MenuTreeRow } from './MenuTreeRow';
import { figma } from '../../storybook/figma';

const actions = [
  { label: 'Edit', onSelect: fn() },
  { label: 'Move up', onSelect: fn() },
  { label: 'Move down', onSelect: fn() },
  { label: 'Hide from menu', onSelect: fn() },
  { label: 'Remove', onSelect: fn() },
];

const meta = {
  title: 'Query Builder/MenuTreeRow',
  component: MenuTreeRow,
  args: {
    label: 'Dashboard',
    sub: '/dashboard',
    icon: 'dashboard',
    depth: 0,
    selected: false,
    muted: false,
    locked: false,
    dropTarget: false,
    onSelect: fn(),
    actions,
  },
  argTypes: {
    depth: { control: { type: 'inline-radio' }, options: [0, 1] },
    badge: { control: 'object' },
    actions: { control: false },
  },
  decorators: [
    Story => (
      <div style={{ width: 486, maxWidth: '100%' }}>
        <Story />
      </div>
    ),
  ],
  parameters: figma('11:920', 'Item / Dashboard', 'db'),
} satisfies Meta<typeof MenuTreeRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Live controls. */
export const Playground: Story = {};

/** A top-level item (Figma 11:920). */
export const Default: Story = {};

/** A child item, indented under its parent (Figma 11:965). */
export const Child: Story = {
  args: { label: 'Data Sources', sub: '/query-builder/sources', icon: 'data', depth: 1 },
  parameters: figma('11:965', 'Item / Data Sources', 'db'),
};

/** The item open in the editor, with the New tag (Figma 11:1008). */
export const Selected: Story = {
  args: { label: 'Orders', sub: 'Not linked yet · pick a report later', icon: 'orders', selected: true, badge: { label: 'New', variant: 'base' } },
  parameters: figma('11:1008', 'Item / Orders (selected)', 'db'),
};

/** Hidden from users: faded, with the Hidden tag (Figma 11:1031). */
export const Hidden: Story = {
  args: { label: 'Help & Support', sub: '/help', icon: 'question-mark-help', muted: true, badge: { label: 'Hidden', variant: 'outline' } },
  parameters: figma('11:1031', 'Item / Help & Support (hidden)', 'db'),
};

/** Locked: a lock replaces the drag handle (prototype state; not drawn in Figma). */
export const Locked: Story = {
  args: { locked: true },
};

/** A dragged row is over this one: the drop line shows above it (prototype state; not drawn in Figma). */
export const DropTarget: Story = {
  args: { dropTarget: true },
};
