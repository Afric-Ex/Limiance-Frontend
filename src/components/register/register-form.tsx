"use client";

import {
  TextInput,
  PasswordInput,
  Checkbox,
  Button,
  Divider,
  Select,
} from "@mantine/core";
import { countryData } from "@/src/utils/countries";
import Link from "next/link";
import dynamic from "next/dynamic";
import React, { useState, useEffect, useRef } from "react";
import { Google } from "../icons/google";
import { useAuth } from "@/src/hooks/queries/use-auth";
import { useAuthStore } from "@/src/stores/auth-store";
import { useGoogleLogin } from "@react-oauth/google";
import { useTranslations } from "next-intl";
import { PasswordChecklist } from "@/src/components/password/password-checklist";
import type { GeeTestValidateResult } from "react-geetest-v4";

const CaptchaButton = dynamic(
  () => import("../login/captcha-button").then((m) => m.CaptchaButton),
  { ssr: false }
);

const captchaId = process.env.NEXT_PUBLIC_GEETEST_CAPTCHA_ID;

const inputStyles = {
  input:
    "!bg-transparent !border !border-white/[0.08] hover:!border-white/[0.18] focus:!border-primary/60 focus:!shadow-[0_0_10px_rgba(77,119,240,0.12)] !rounded-xl !h-[55px] !text-white !text-sm !transition-all !duration-200 placeholder:!text-white/20",
  label: "!text-sm !font-semibold !text-white/70 !mb-1.5",
  visibilityToggle: "!text-white/40 hover:!text-white hover:!bg-white/[0.04] !rounded-md"
};

export const RegisterForm = () => {
  const t = useTranslations("Auth");
  const [isAgreed, setIsAgreed] = useState(false);
  const { handleRegister, registerLoading, registerForm: form, submitSocialLogin } = useAuth();
  const storeEmail = useAuthStore((state) => state.email);
  const storePhone = useAuthStore((state) => state.phone);
  const country = useAuthStore((state) => state.country);
  const setCountry = useAuthStore((state) => state.setCountry);
  const showCaptchaRef = useRef<(() => void) | null>(null);
  const pendingAction = useRef<{ type: "register"; event: React.FormEvent<HTMLFormElement> } | { type: "google"; token: string } | null>(null);
  const captchaBusy = useRef(false);

  const loginWithGoogle = useGoogleLogin({
    onSuccess: (response) => {
      const token = response.access_token;
      if (!token) return;
      if (!captchaId || !showCaptchaRef.current || captchaBusy.current) {
        submitSocialLogin(token);
        return;
      }
      captchaBusy.current = true;
      pendingAction.current = { type: "google", token };
      showCaptchaRef.current();
    },
    onError: () => {
      // Login failed; no action taken.
    },
  });

  const handleSubmitWithCaptcha = (e: React.FormEvent<HTMLFormElement>) => {
    if (!captchaId || !showCaptchaRef.current || captchaBusy.current) {
      handleRegister(e);
      return;
    }
    e.preventDefault();
    captchaBusy.current = true;
    pendingAction.current = { type: "register", event: e };
    showCaptchaRef.current();
  };

  const handleCaptchaSuccess = (_result?: GeeTestValidateResult) => {
    captchaBusy.current = false;
    const action = pendingAction.current;
    pendingAction.current = null;
    if (!action) return;
    if (action.type === "google") {
      submitSocialLogin(action.token);
      return;
    }
    handleRegister(action.event);
  };

  const handleCaptchaClose = () => {
    captchaBusy.current = false;
    pendingAction.current = null;
  };

  const handleShowCaptcha = (show: () => void) => {
    showCaptchaRef.current = show;
  };

  useEffect(() => {
    if (storeEmail && !form.values.email) {
      form.setFieldValue("email", storeEmail);
    }
    if (storePhone && !form.values.phone) {
      form.setFieldValue("phone", storePhone);
    }
  }, [storeEmail, storePhone, form]);

  return (
    <form onSubmit={handleSubmitWithCaptcha} className="flex flex-col gap-4 animate-fade-in-up">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-10">
          <div className="flex flex-col gap-5">
            <Select
              data={countryData.map((item) => item.value)}
              classNames={inputStyles}
              label={t("countryRegion")}
              placeholder={t("selectCountryRegion")}
              searchable
              required
              value={country || null}
              onChange={(value) => setCountry(value ?? "")}
            />
            <TextInput
              classNames={inputStyles}
              label={t("firstName")}
              placeholder={t("firstNamePlaceholder")}
              {...form.getInputProps("firstName")}
            />
            <TextInput
              classNames={inputStyles}
              label={t("lastName")}
              placeholder={t("lastNamePlaceholder")}
              {...form.getInputProps("lastName")}
            />
            <TextInput
              classNames={inputStyles}
              label={t("username")}
              placeholder={t("usernamePlaceholder")}
              {...form.getInputProps("username")}
            />
            <TextInput
              classNames={inputStyles}
              label={t("phone")}
              placeholder={t("phonePlaceholder")}
              {...form.getInputProps("phone")}
            />
            <TextInput
              classNames={inputStyles}
              label={t("email")}
              type="email"
              placeholder={t("emailPlaceholder")}
              {...form.getInputProps("email")}
            />
            <PasswordInput
              classNames={inputStyles}
              label={t("password")}
              placeholder={t("passwordPlaceholder")}
              {...form.getInputProps("password")}
            />
            <PasswordChecklist
              password={form.values.password}
              className="flex flex-col gap-2 -mt-3"
            />
            <PasswordInput
              classNames={inputStyles}
              label={t("confirmPassword")}
              placeholder={t("confirmPasswordPlaceholder")}
              {...form.getInputProps("confirmPassword")}
            />
            <div className="flex items-start gap-3 mt-2">
              <Checkbox
                checked={isAgreed}
                onChange={(e) => setIsAgreed(e.target.checked)}
                classNames={{
                  input: "!bg-white/[0.04] !border-white/[0.2] checked:!bg-primary checked:!border-primary !cursor-pointer !w-5 !h-5 !rounded !mt-0.5",
                  inner: "!w-5 !h-5"
                }}
              />
              <span className="text-sm font-medium text-white/70 leading-relaxed">
                {t("agreePrefix")}{" "}
                <Link href="#" className="text-primary hover:text-primary/80 transition-colors">
                  {t("userAgreement")}, {t("termsOfService")}
                </Link>{" "}
                {t("and")}{" "}
                <Link href="#" className="text-primary hover:text-primary/80 transition-colors">
                  {t("privacyPolicy")}
                </Link>
              </span>
            </div>
          </div>
          <Button
            disabled={!isAgreed || !country}
            type="submit"
            className="!h-[55px] !rounded-xl !bg-primary hover:!bg-primary/90 hover:!shadow-[0_0_16px_rgba(77,119,240,0.3)] !text-white !font-bold !transition-all active:!scale-[0.98] disabled:!bg-gray-9 disabled:!text-white"
            fullWidth
            loading={registerLoading}
          >
            {t("register")}
          </Button>
        </div>
        
        <span className="self-center text-sm font-medium text-white/50 mt-2">
          {t("alreadyHaveAccount")}{" "}
          <Link href="/auth/login" className="text-primary font-bold hover:text-primary/80 transition-colors ml-1">
            {t("login")}
          </Link>
        </span>
        
        <Divider
          label={<span className="text-white/40 text-xs uppercase tracking-widest font-semibold px-2">{t("orContinueWith")}</span>}
          classNames={{
            label: "before:!border-t-white/[0.08] after:!border-t-white/[0.08]",
            root: "!my-2"
          }}
          labelPosition="center"
        />
      </div>
      
      <button
        type="button"
        onClick={() => loginWithGoogle()}
        className="flex items-center justify-center gap-3 w-full h-[55px] bg-[#181a20] hover:bg-white/[0.04] border border-white/[0.06] hover:border-white/[0.12] transition-colors rounded-xl"
      >
        <Google />
        <span className="text-white/80 font-bold text-sm">{t("logInWithGoogle")}</span>
      </button>
      {captchaId ? (
        <CaptchaButton
          captchaId={captchaId}
          onSuccess={handleCaptchaSuccess}
          onClose={handleCaptchaClose}
          onShowCaptcha={handleShowCaptcha}
        />
      ) : null}
    </form>
  );
};
