"use client";

import { Loader } from "@mantine/core";
import { modals } from "@mantine/modals";
import { MdOutlineClose, MdOutlineShield } from "react-icons/md";
import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { userKeys, userService } from "@/src/services/user";
import { buildSettingsPayload } from "@/src/lib/user-settings";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";

export const AntiPhishingCode = () => {
  const queryClient = useQueryClient();

  const { data: settingsData, isLoading: settingsLoading } = useQuery({
    queryKey: userKeys.settings,
    queryFn: () => userService.getSettings(),
    select: (res: any) => res.data ?? res,
  });

  const [code, setCode] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof settingsData?.antiPhishingCode === "string") {
      setCode(settingsData.antiPhishingCode);
    }
  }, [settingsData]);

  const { mutate: saveAntiPhishingCode, isPending } = useMutation({
    mutationFn: (nextCode: string): Promise<any> =>
      userService.updateSettings(
        buildSettingsPayload(settingsData, { antiPhishingCode: nextCode })
      ),
    onSuccess: (_res, nextCode) => {
      successNotification(
        nextCode ? "Anti-phishing code saved" : "Anti-phishing code cleared"
      );
      queryClient.invalidateQueries({ queryKey: userKeys.settings });
      modals.closeAll();
    },
    onError: (e: any) => errorMessageHandler(e),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (trimmed.length > 0 && (trimmed.length < 4 || trimmed.length > 32)) {
      setValidationError("Code must be between 4 and 32 characters (or leave empty to clear).");
      return;
    }
    if (trimmed.length > 0 && !/^[A-Za-z0-9_-]+$/.test(trimmed)) {
      setValidationError("Use only letters, numbers, hyphens (-), or underscores (_).");
      return;
    }
    setValidationError(null);
    saveAntiPhishingCode(trimmed);
  };

  if (settingsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[260px]">
        <Loader color="blue" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <MdOutlineShield size={22} />
          </div>
          <div className="flex flex-col gap-0.5">
            <h4 className="text-[var(--text-title)] font-bold text-[var(--color-text-primary)]">
              Anti-Phishing Code
            </h4>
            <p className="text-[var(--text-caption)] text-[var(--color-text-secondary)]">
              Included in every genuine email Limiance sends to you
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => modals.closeAll()}
          className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/[0.04] hover:bg-white/[0.08] transition-all active:scale-95 text-white/60 hover:text-white shrink-0"
        >
          <MdOutlineClose size={18} />
        </button>
      </div>

      <div className="h-px bg-white/[0.06]" />

      <div className="rounded-xl border border-primary/20 bg-primary/[0.06] px-4 py-3 text-xs leading-5 text-white/75">
        Set a secret phrase of 4–32 characters (letters, numbers,{" "}
        <code className="text-white">-</code>, <code className="text-white">_</code>).
        Once set, every official Limiance email will display this code at the top
        so you can spot phishing attempts immediately.
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-white/55">
          Your Anti-Phishing Code
        </label>
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          maxLength={32}
          placeholder="e.g. LIMIANCE-7F4A"
          className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-primary/60 focus:outline-none"
        />
        {validationError && (
          <p className="text-xs text-red-400">{validationError}</p>
        )}
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => modals.closeAll()}
          className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white/70 hover:bg-white/[0.08]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {isPending ? "Saving…" : "Save Code"}
        </button>
      </div>
    </form>
  );
};
