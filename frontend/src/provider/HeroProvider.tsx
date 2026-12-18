'use client';
import { HeroUIProvider, ToastProvider } from '@heroui/react';

export function HeroProvider({ children }: { children: React.ReactNode }) {
  return (
    <HeroUIProvider>
      <ToastProvider
        toastProps={{
          classNames: {
            base: "app-toast font-manrope rounded-xl border shadow-lg py-2.5 px-3",
            title: "toast-title text-sm font-semibold",
            description: "toast-description text-xs mt-0.5",
          },
        }}
        placement="top-right"
        toastOffset={24}
        maxVisibleToasts={5}
      />
      {children}
    </HeroUIProvider>
  );
}