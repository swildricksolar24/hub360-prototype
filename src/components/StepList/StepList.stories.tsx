import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { StepList, type StepListItem, type StepState } from './StepList';
import { figma } from '../../storybook/figma';

/** The six model steps of Figma DB 04, verbatim. */
const modelSteps: { title: string; subtitle: string }[] = [
  { title: 'Source', subtitle: 'order_list' },
  { title: 'Fields', subtitle: '30 of 30 kept' },
  { title: 'Data rules', subtitle: 'Grain, key, isolation' },
  { title: 'Access', subtitle: 'Who can query it' },
  { title: 'Review', subtitle: 'Check before publishing' },
  { title: 'Publish', subtitle: 'Make it available' },
];

const at = (current: number): StepListItem[] =>
  modelSteps.map((s, i) => ({ ...s, state: (i < current ? 'done' : i === current ? 'current' : 'todo') as StepState }));

const meta = {
  title: 'Query Builder/StepList',
  component: StepList,
  args: { steps: at(2), onSelect: fn(), 'aria-label': 'Model steps' },
  argTypes: {
    steps: { table: { category: 'Content' } },
    onSelect: { table: { category: 'Behavior' } },
  },
  decorators: [
    Story => (
      <div style={{ maxWidth: 230 }}>
        <Story />
      </div>
    ),
  ],
  parameters: figma('12:1697', 'Step list (04 · Set data rules & validate)', 'db'),
} satisfies Meta<typeof StepList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Live controls. */
export const Playground: Story = {};

/** The Figma state: Source and Fields done, Data rules current. */
export const DataRules: Story = { args: { steps: at(2) } };

/** The first step, nothing done yet. */
export const FirstStep: Story = { args: { steps: at(0) } };

/** Every step done (after publishing). */
export const AllDone: Story = { args: { steps: at(modelSteps.length) } };

/** Without `onSelect` the steps are plain text, not buttons. */
export const ReadOnly: Story = { args: { steps: at(2), onSelect: undefined } };
