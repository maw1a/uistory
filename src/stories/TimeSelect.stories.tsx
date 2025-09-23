import type { Meta, StoryObj } from "@storybook/nextjs";
import { TimeSelect } from "./TimeSelect";

const meta = {
	title: "Components/Time Select",
	component: TimeSelect,
	parameters: { layout: "centered" },
	tags: ["autodocs"],
	argTypes: {
		defaultValue: { control: "date" },
	},
} satisfies Meta<typeof TimeSelect>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Demo: Story = {
	args: {
		defaultValue: new Date("2023-01-01T12:00:00"),
	},
};
