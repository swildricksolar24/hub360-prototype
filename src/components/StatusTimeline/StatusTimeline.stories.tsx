import type { Meta, StoryObj } from '@storybook/react-vite';
import { StatusTimeline } from './StatusTimeline';
import { figma } from '../../storybook/figma';

const meta = {
  title: 'Query Builder/StatusTimeline',
  component: StatusTimeline,
  args: {
    label: 'Status timeline of order 2241',
    events: [
      { title: 'Submitted', meta: 'Dec 2 · 9:14 AM · by Sales portal', tone: 'teal' },
      { title: 'Document approved', meta: 'Dec 3 · 2:40 PM · Ram Krishna', tone: 'green' },
      { title: 'Engineering approved', meta: 'Dec 5 · 11:02 AM · Engineering', tone: 'green' },
      { title: 'Canceled', meta: 'Dec 9 · 4:18 PM · customer request', tone: 'red' },
    ],
  },
  parameters: figma('19:2441', 'Status timeline', 'db'),
  decorators: [
    Story => (
      <div style={{ width: 480 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof StatusTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma: order 2241, canceled after engineering approval. */
export const Playground: Story = {};

/** An order still waiting on a step: amber for the open review, gray for what hasn't happened yet. */
export const InProgress: Story = {
  args: {
    events: [
      { title: 'Submitted', meta: 'Nov 28 · 10:02 AM · by Sales portal', tone: 'teal' },
      { title: 'Document review', meta: 'Waiting since Nov 29', tone: 'amber' },
      { title: 'Engineering review', meta: 'Not started', tone: 'gray' },
    ],
  },
};
