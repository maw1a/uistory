"use client";

import { type FC, useEffect, useMemo, useState } from "react";
import { cn } from "@/utils/helpers/cn";
import dayjs from "dayjs";
import { CircularList } from "./CircularList";

type TimeSelectProps = Omit<
	React.ComponentProps<"input">,
	"defaultValue" | "value"
> & {
	defaultValue?: Date;
	value?: Date;
	onTimeChange?: (date: Date) => void;
};

const hours = Array.from({ length: 24 }, (_, v) => v);
const minutes = Array.from({ length: 60 }, (_, v) => v);

const renderItem =
	(key: "hr" | "min") =>
	(item: number, state: { selected: boolean; offset: number }, idx: number) => (
		<div
			data-circular-item="true"
			data-selected={state.selected}
			id={`item-${idx}`}
			className={cn(
				"transition-transform text-zinc-800 delay-200 ease-out",
				{
					hr: "pl-3 pr-2 rounded-l-lg",
					min: "pr-3 pl-2 rounded-r-lg",
				}[key],
				["scale-100", "scale-85", "scale-70"][Math.abs(state.offset)],
				state.selected && "bg-zinc-200",
			)}
		>
			{item < 10 ? `0${item}` : item}
		</div>
	);

export const TimeSelect: FC<TimeSelectProps> = ({
	className,
	defaultValue,
	value: _value,
	onTimeChange,
	...props
}) => {
	const [value, setValue] = useState<Date>(defaultValue || new Date());
	const val = useMemo(() => dayjs(value).set("second", 0), [value]);

	useEffect(() => {
		if (_value !== undefined) setValue(_value);
	}, [_value]);

	useEffect(() => {
		if (onTimeChange) onTimeChange(val.toDate());
	}, [val, onTimeChange]);

	return (
		<div className="h-fit font-mono text-4xl select-none relative">
			<div className="flex h-full">
				<CircularList
					className="relative after:pointer-events-none after:absolute after:inset-0 after:bg-gradient-to-b after:from-white/80 after:via-white/0 after:to-white/80"
					items={hours}
					renderItem={renderItem("hr")}
					onSelect={(item) => {
						if (item !== val.hour()) {
							const newDate = val.clone().set("hour", item).toDate();
							setValue(newDate);
						}
					}}
					visibleCount={5}
				/>
				<div className="self-center flex flex-col gap-2 items-center before:size-1.5 before:bg-slate-800 before:rounded-full after:size-1.5 after:bg-slate-800 after:rounded-full py-2.5 bg-zinc-200" />
				<CircularList
					className="relative after:pointer-events-none after:absolute after:inset-0 after:bg-gradient-to-b after:from-white/80 after:via-white/0 after:to-white/80"
					items={minutes}
					renderItem={renderItem("min")}
					onSelect={(item) => {
						if (item !== val.minute()) {
							const newDate = val.clone().set("minute", item).toDate();
							setValue(newDate);
						}
					}}
					visibleCount={5}
				/>
			</div>
			<input type="time" className="hidden" {...props} />
		</div>
	);
};
