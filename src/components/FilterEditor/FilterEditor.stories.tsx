import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { FilterEditor } from './FilterEditor';
import { figma } from '../../storybook/figma';

const FIELDS = [
  { value: 'order_list.doc_status', label: 'doc_status', type: 'text' },
  { value: 'order_list.account_rep', label: 'account_rep', type: 'text' },
  { value: 'order_list.id', label: 'id', type: 'int' },
  { value: 'site_master.city', label: 'city', type: 'text' },
];
const OPS: Record<string, string[]> = {
  text: ['is', 'is not', 'contains', 'is empty', 'is not empty'],
  int: ['=', '≠', '>', '<', 'is empty'],
};
const VALUES: Record<string, string[]> = {
  'order_list.doc_status': ['APPROVED', 'PENDING_REVIEW', 'CANCELED', 'REJECTED', 'DRAFT'],
  'site_master.city': ['Chandler', 'Mesa', 'Phoenix', 'Tempe'],
};

const meta = {
  title: 'Query Builder/FilterEditor',
  component: FilterEditor,
  args: {
    fields: FIELDS,
    opsFor: (t: string) => OPS[t] ?? OPS.text,
    valuesFor: (f: string) => VALUES[f] ?? null,
    onApply: fn(),
    onCancel: fn(),
  },
  parameters: figma('15:1825', 'Filter · doc_status is not CANCELED', 'db'),
  decorators: [
    Story => (
      <div style={{ width: 300 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FilterEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A new filter: starts blank. */
export const Playground: Story = {};

/** Editing the Figma filter "doc_status is not CANCELED". */
export const Editing: Story = { args: { initial: { field: 'order_list.doc_status', op: 'is not', value: 'CANCELED' } } };

/** A free-text value (no known values for the field). */
export const FreeText: Story = { args: { initial: { field: 'order_list.account_rep', op: 'contains', value: 'Keller' } } };
