"use client";

import React, { useId } from "react";
import { Drawer } from "@mantine/core";
import { useTranslations } from "next-intl";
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
  const titleId = useId();
  const t = useTranslations("Common");
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      aria-labelledby={title ? titleId : undefined}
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
            <h3 id={titleId} className="text-lg font-bold text-white/90">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("close")}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-white/70 hover:bg-white/[0.1] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <MdClose size={20} />
            </button>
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
