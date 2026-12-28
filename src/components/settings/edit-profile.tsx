"use client";

import { useEffect, useRef, useState } from "react";
import { modals } from "@mantine/modals";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { MdOutlineClose, MdOutlinePhotoCamera } from "react-icons/md";
import { LimianceAvatarLg } from "../icons/limiance-avatar-lg";
import { userService } from "@/src/services/user";
import { useUserStore } from "@/src/stores/user-store";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { successNotification } from "@/src/lib/notification-handler";
import { convertFileToBase64 } from "@/src/lib/convert-file-to-base64";

export const EDIT_PROFILE_MODAL_ID = "settings-edit-profile";

export const EditProfile = () => {
  const t = useTranslations("Profile");
  const common = useTranslations("Common");
  const user = useUserStore((state) => state.user);
  const setUser = useUserStore((state) => state.setUser);
  const [username, setUsername] = useState(user?.username ?? "");
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [readingPhoto, setReadingPhoto] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const photoRequest = useRef(0);
  const storedUsername = user?.username ?? "";

  useEffect(() => {
    setUsername(storedUsername);
  }, [storedUsername]);

  const { mutate, isPending } = useMutation({
    mutationFn: userService.updateUser,
    onSuccess(_response, values) {
      const currentUser = useUserStore.getState().user;
      if (currentUser) {
        setUser({ ...currentUser, username: values.username, photo: values.photo });
      }
      successNotification(t("updated"));
      modals.close(EDIT_PROFILE_MODAL_ID);
    },
    onError: errorMessageHandler,
  });

  const normalizedUsername = username.trim();
  const validUsername = normalizedUsername.length >= 4 && normalizedUsername.length <= 40;
  const hasChanges = normalizedUsername !== (user?.username ?? "") || photo !== null;
  const canSave = !!user && validUsername && hasChanges && !readingPhoto && !isPending;
  const preview = photo || user?.photo;

  const selectPhoto = async (file?: File) => {
    if (!file) return;
    const request = ++photoRequest.current;
    setPhotoError("");
    setReadingPhoto(false);
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setPhotoError(t("invalidPhoto"));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError(t("imageTooLarge"));
      return;
    }
    setReadingPhoto(true);
    try {
      const data = await convertFileToBase64(file);
      if (request === photoRequest.current) setPhoto(data);
    } catch {
      if (request === photoRequest.current) setPhotoError(t("invalidPhoto"));
    } finally {
      if (request === photoRequest.current) setReadingPhoto(false);
    }
  };

  return (
    <form
      className="w-[480px] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-white/[0.1] bg-elevated text-white shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSave || !user) return;
        mutate({
          username: normalizedUsername,
          email: user.email || "",
          phone: user.phone || "",
          password: "",
          photo: photo || user.photo || "",
          firstName: user.firstName || "",
          lastName: user.lastName || "",
          country: user.country || "",
        });
      }}
    >
      <header className="flex items-start justify-between gap-4 px-6 pb-5 pt-6 max-[480px]:px-5">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">{t("editProfileTitle")}</h2>
          <p className="mt-1 text-sm leading-5 text-white/60">{t("editProfileHint")}</p>
        </div>
        <button
          type="button"
          aria-label={common("cancel")}
          disabled={isPending}
          onClick={() => modals.close(EDIT_PROFILE_MODAL_ID)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          <MdOutlineClose size={20} />
        </button>
      </header>

      <div className="flex flex-col gap-6 border-t border-white/[0.07] px-6 py-6 max-[480px]:px-5">
        <section aria-labelledby="profile-photo-label">
          <h3 id="profile-photo-label" className="mb-3 text-sm font-semibold text-white/90">
            {t("profilePhoto")}
          </h3>
          <div className="flex items-center gap-4 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/25 bg-primary/10">
              {preview ? (
                <img src={preview} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex scale-[0.75]"><LimianceAvatarLg /></span>
              )}
            </div>
            <div className="min-w-0">
              <input
                ref={fileInput}
                type="file"
                accept="image/png,image/jpeg"
                className="sr-only"
                tabIndex={-1}
                onChange={(event) => {
                  void selectPhoto(event.currentTarget.files?.[0]);
                  event.currentTarget.value = "";
                }}
              />
              <button
                type="button"
                disabled={isPending}
                onClick={() => fileInput.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-white/[0.14] bg-white/[0.05] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/[0.1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <MdOutlinePhotoCamera size={16} />
                {t("changePhoto")}
              </button>
              <p className="mt-2 text-xs leading-5 text-white/55">JPG, PNG · 5 MB</p>
            </div>
          </div>
          {photoError && <p role="alert" className="mt-2 text-xs text-red-400">{photoError}</p>}
          <p className="mt-2 text-xs leading-5 text-white/50">{t("avatarChangeLimit")}</p>
        </section>

        <section>
          <label htmlFor="profile-nickname" className="mb-2 block text-sm font-semibold text-white/90">
            {t("nickname")}
          </label>
          <div className="relative">
            <input
              id="profile-nickname"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder={t("enterNickname")}
              maxLength={40}
              disabled={isPending}
              aria-invalid={username.length > 0 && !validUsername}
              aria-describedby="nickname-hint"
              className="h-12 w-full rounded-xl border border-white/[0.12] bg-surface px-3.5 pr-16 text-sm text-white outline-none transition-colors placeholder:text-white/35 hover:border-white/25 focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <span aria-hidden="true" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs tabular-nums text-white/45">
              {username.length}/40
            </span>
          </div>
          <p id="nickname-hint" className={`mt-2 text-xs leading-5 ${username.length > 0 && !validUsername ? "text-red-400" : "text-white/50"}`}>
            {username.length > 0 && !validUsername ? t("usernameMinLength") : t("nicknameChangeLimit")}
          </p>
        </section>
      </div>

      <footer className="flex justify-end gap-3 border-t border-white/[0.07] bg-black/10 px-6 py-4 max-[480px]:px-5">
        <button
          type="button"
          disabled={isPending}
          onClick={() => modals.close(EDIT_PROFILE_MODAL_ID)}
          className="rounded-xl border border-white/[0.12] px-4 py-2.5 text-sm font-semibold text-white/80 transition-colors hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          {common("cancel")}
        </button>
        <button
          type="submit"
          disabled={!canSave}
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors enabled:hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isPending ? common("saveChanges") + "…" : common("saveChanges")}
        </button>
      </footer>
    </form>
  );
};
