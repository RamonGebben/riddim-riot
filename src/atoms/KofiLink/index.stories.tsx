import type { Meta, StoryObj } from '@storybook/react-vite';
import { KofiLink } from '.';

const meta = {
  component: KofiLink,
} satisfies Meta<typeof KofiLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
