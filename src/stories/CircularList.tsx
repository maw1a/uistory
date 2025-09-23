"use client";

import {
	type PointerEvent,
	type ReactNode,
	type WheelEvent,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { cn } from "@/utils/helpers/cn";
import type { ValueOf } from "next/dist/shared/lib/constants";

type Listener = (this: HTMLElement, ev: ValueOf<HTMLElementEventMap>) => any;

type CircularListProps<T> = {
	items: T[];
	renderItem: (
		item: T,
		state: { selected: boolean; offset: number },
		index: number,
	) => ReactNode;
	onSelect?: (item: T, originIndex?: number) => void;
	visibleCount: number;
	className?: string;
};

export function CircularList<T>({
	items,
	renderItem,
	onSelect,
	visibleCount,
	className,
}: CircularListProps<T>) {
	const [offset, setOffset] = useState(0); // fractional index offset
	const velocityRef = useRef(0);
	const animationRef = useRef<number | null>(null);
	const dragRef = useRef<{
		startY: number;
		lastY: number;
		dragging: boolean;
	} | null>(null);
	const containerRef = useRef<HTMLDivElement>(null);
	const center = useMemo(() => Math.round(offset), [offset]);

	// Helper: get item at circular index
	const getItem = useCallback(
		(i: number) => items[((i % items.length) + items.length) % items.length],
		[items],
	);

	// Scroll to specific item
	const scrollToItem = useCallback((targetIndex: number) => {
		const targetOffset = targetIndex;
		setOffset(targetOffset);
		velocityRef.current = 0;
		if (animationRef.current) cancelAnimationFrame(animationRef.current);
	}, []);

	// Calculate item height dynamically
	const [itemHeight, setItemHeight] = useState(0);

	// Start drag
	const onPointerDown = useCallback((e: PointerEvent) => {
		dragRef.current = {
			startY: e.clientY,
			lastY: e.clientY,
			dragging: true,
		};
		if (animationRef.current) cancelAnimationFrame(animationRef.current);
		velocityRef.current = 0;
		(e.target as HTMLElement).setPointerCapture(e.pointerId);
	}, []);

	// Drag move
	const onPointerMove = useCallback(
		(e: PointerEvent) => {
			if (!dragRef.current?.dragging || itemHeight === 0) return;
			const dy = e.clientY - dragRef.current.lastY;
			setOffset((prev) => prev - dy / itemHeight);
			velocityRef.current = -dy / itemHeight;
			dragRef.current.lastY = e.clientY;
		},
		[itemHeight],
	);

	// Inertia animation
	const inertiaScroll = useCallback(() => {
		let v = velocityRef.current;
		const friction = 0.92;
		const minVelocity = 0.01;

		const animate = () => {
			if (Math.abs(v) > minVelocity) {
				setOffset((prev) => prev + v);
				v *= friction;
				animationRef.current = requestAnimationFrame(animate);
			} else {
				setOffset((prev) => Math.round(prev));
				animationRef.current = null;
			}
		};
		animate();
	}, []);

	// End drag, start inertia
	const onPointerUp = useCallback(() => {
		if (!dragRef.current?.dragging) return;
		dragRef.current.dragging = false;
		inertiaScroll();
	}, [inertiaScroll]);

	// Mouse wheel scroll
	const onWheel = useCallback(
		(e: WheelEvent) => {
			if (itemHeight === 0) return;
			e.preventDefault();
			const delta = e.deltaY / itemHeight;
			setOffset((prev) => prev + delta);
			velocityRef.current = delta;
			if (animationRef.current) cancelAnimationFrame(animationRef.current);
			inertiaScroll();
		},
		[itemHeight, inertiaScroll],
	);

	// Keyboard navigation
	const onKeyDown = useCallback((e: React.KeyboardEvent) => {
		if (e.key === "ArrowDown") {
			e.preventDefault();
			setOffset((prev) => prev + 1);
			velocityRef.current = 0;
			if (animationRef.current) cancelAnimationFrame(animationRef.current);
		} else if (e.key === "ArrowUp") {
			e.preventDefault();
			setOffset((prev) => prev - 1);
			velocityRef.current = 0;
			if (animationRef.current) cancelAnimationFrame(animationRef.current);
		}
	}, []);

	// Render visible items
	const itemsToShow = useMemo(() => {
		const showItems = [];
		for (
			let i = -Math.floor(visibleCount / 2);
			i <= Math.floor(visibleCount / 2);
			i++
		) {
			const idx = center + i;
			const isCenter = i === 0;
			const originalIndex =
				((idx % items.length) + items.length) % items.length;
			const item = getItem(idx);

			showItems.push(
				<button
					key={i}
					type="button"
					data-circular-item="true"
					className={cn(
						"cursor-grab active:cursor-grabbing outline-none ring-zinc-400",
						isCenter && "focus:ring-2",
					)}
					tabIndex={isCenter ? 0 : -1}
					onClick={() => {
						if (!isCenter) scrollToItem(idx);
					}}
					onKeyDown={() => {
						if (!isCenter) scrollToItem(idx);
					}}
				>
					{renderItem(item, { selected: isCenter, offset: i }, originalIndex)}
				</button>,
			);
		}
		return showItems;
	}, [renderItem, scrollToItem, getItem, visibleCount, center, items.length]);

	useEffect(() => {
		if (onSelect)
			onSelect(
				getItem(center),
				((center % items.length) + items.length) % items.length,
			);
	}, [center, onSelect, getItem, items.length]);

	useEffect(() => {
		if (containerRef.current) {
			const firstItem = containerRef.current.querySelector(
				'[data-circular-item="true"]',
			) as HTMLElement;
			if (firstItem) {
				setItemHeight(firstItem.offsetHeight);
			}
		}

		return () => {
			// Clean up animation frame
			if (animationRef.current) cancelAnimationFrame(animationRef.current);
		};
	}, []);

	useEffect(() => {
		if (!containerRef.current) return;

		containerRef.current.addEventListener("wheel", onWheel as Listener, {
			passive: false,
		});
		return () =>
			containerRef.current?.removeEventListener("wheel", onWheel as Listener);
	}, [onWheel]);

	return (
		<div
			ref={containerRef}
			className={cn(
				"flex flex-col overflow-hidden select-none outline-none rounded-lg cursor-grab active:cursor-grabbing touch-pan-y",
				className,
			)}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			onPointerLeave={onPointerUp}
			onKeyDown={onKeyDown}
			tabIndex={0}
			role="listbox"
			aria-activedescendant={`item-${center}`}
		>
			{itemsToShow}
		</div>
	);
}
