import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { ModelCard } from './ModelCard';
import { figma } from '../../storybook/figma';

const ORDER_LIST = [
  { name: 'id', type: 'int', selected: true },
  { name: 'proposal_id', type: 'int', selected: true },
  { name: 'site_id', type: 'int', selected: true, isKey: true },
  { name: 'salescustomer_id', type: 'int', selected: true },
  { name: 'account_rep', type: 'text', selected: true },
  { name: 'account_name', type: 'text', selected: true },
  { name: 'doc_status', type: 'text', selected: true },
];

const meta = {
  title: 'Query Builder/ModelCard',
  component: ModelCard,
  args: { name: 'order_list', fields: ORDER_LIST, onToggleField: fn(), onRemove: fn(), onDragStart: fn() },
  argTypes: {
    name: { control: 'text', table: { category: 'Content' } },
    dragging: { control: 'boolean', table: { category: 'State' } },
  },
  parameters: figma('15:1603', 'Model card · order_list', 'db'),
} satisfies Meta<typeof ModelCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Live controls. */
export const Playground: Story = {};

/** Figma: site_master with 3 of 5 fields ticked and its id as the join key. */
export const PartlySelected: Story = {
  args: {
    name: 'site_master',
    fields: [
      { name: 'id', type: 'int', selected: true, isKey: true },
      { name: 'site_company_name', type: 'text', selected: false },
      { name: 'address', type: 'text', selected: true },
      { name: 'city', type: 'text', selected: true },
      { name: 'state', type: 'text', selected: false },
    ],
  },
};

/** While the card is being moved on the canvas. */
export const Dragging: Story = { args: { dragging: true } };
