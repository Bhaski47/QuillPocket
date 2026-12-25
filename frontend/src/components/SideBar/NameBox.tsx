'use client'
import React from 'react'
import { Tooltip } from '@heroui/react'
import ActionButton from '../ActionButton'

export default function NameBox({ name, collapsed = false }: { name: string; collapsed?: boolean }) {
  if (collapsed) {
    const initial = (name || "U").trim().charAt(0).toUpperCase();
    return (
      <Tooltip
        content={name || "Account"}
        placement="right"
        delay={120}
        closeDelay={0}
        offset={10}
        classNames={{
          content:
            "rounded-lg border border-[var(--ui-line)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-semibold text-light-textPrimary dark:text-dark-textPrimary shadow-md",
        }}
      >
        <button
          type="button"
          aria-label={name || "Account"}
          className="grid min-h-11 w-full place-items-center rounded-lg border border-black dark:border-white text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 active:scale-[0.98] transition-transform duration-100"
        >
          {initial}
        </button>
      </Tooltip>
    );
  }
  return (
    <ActionButton name={name} onClick={() => {}} className='border-black dark:border-white' />
  )
}
