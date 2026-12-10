"use client";

import React from "react";
import { Drawer } from "@mantine/core";
import { MdClose } from "react-icons/md";

export interface MobileBottomSheetProps {
  opened: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  children: React.ReactNode;
  allowBackgroundInteraction?: boolean;
  fullBleed?: boolean;
}

export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  opened,
  onClose,
  title,
  children,
  allowBackgroundInteraction = false,
  fullBleed = false,
}) => {
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="bottom"
      size={fullBleed ? "85vh" : "auto"}
      withCloseButton={false}
      withOverlay={!allowBackgroundInteraction}
      trapFocus={!allowBackgroundInteraction}
      lockScroll={!allowBackgroundInteraction}
      closeOnClickOutside={!allowBackgroundInteraction}
      classNames={{
        content: "!bg-elevated !rounded-t-3xl !border-t !border-t-white/[0.08]",
        body: "!p-0"
      }}
    >
      <div className={fullBleed
        ? "flex h-full max-h-[85vh] min-h-0 flex-col"
        : "flex max-h-[85vh] flex-col"
      }>
        {/* Drag Handle */}
        <div className="w-full flex justify-center py-3">
          <div className="w-12 h-1 rounded-full bg-white/20" />
        </div>
        
        {/* Title */}
        {title && (
          <div className="flex items-center justify-between gap-3 px-5 pb-3">
            <h3 className="text-lg font-bold text-white/90">{title}</h3>
            {allowBackgroundInteraction && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/60 hover:bg-white/[0.08] hover:text-white"
              >
                <MdClose size={18} />
              </button>
            )}
          </div>
        )}
        
        {/* Body */}
        <div className={fullBleed
          ? "min-h-0 flex-1 overflow-y-auto custom-scrollbar"
          : "min-h-0 overflow-y-auto px-5 pb-4 custom-scrollbar"
        }>
          {children}
        </div>
      </div>
    </Drawer>
  );
};
