import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Pipeline } from './Pipeline';
import { figma } from '../../storybook/figma';

const meta = {
  title: 'Query Builder/Pipeline',
  component: Pipeline,
  args: { step: 3, onStep: fn() },
  argTypes: {
    step: { control: { type: 'inline-radio' }, options: [1, 2, 3, 4, 5], table: { category: 'Content' } },
    onStep: { table: { category: 'Behavior' } },
  },
  parameters: figma('10:1430', 'v2/Pipeline', 'db'),
} satisfies Meta<typeof Pipeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Live controls. */
export const Playground: Story = {};

/** Figma `Step` 1–5 (10:1285, 10:1310, 10:1337, 10:1366, 10:1397). */
export const Steps: Story = {
  render: args => (
    <div style={{ display: 'grid', gap: 16 }}>
      {([1, 2, 3, 4, 5] as const).map(step => (
        <Pipeline key={step} {...args} step={step} />
      ))}
    </div>
  ),
};
