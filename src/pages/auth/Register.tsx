import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { registerSchema, type RegisterForm } from "@/schemas/auth";
import { signUp } from "@/services/auth";
import Field from "@/components/Field";

export default function Register() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const [err, setErr] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (d: RegisterForm) => {
    setErr("");
    const { data, error } = await signUp({
      name: d.name.trim(),
      phone: d.phone,
      email: d.email || undefined,
      password: d.password,
    });
    if (error || !data.session) setErr("registerFailed");
    else nav("/");
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mx-auto mt-10 max-w-sm space-y-4 p-4"
    >
      <h1 className="text-2xl font-semibold">{t("register")}</h1>
      <Field
        label={t("fullName")}
        {...register("name")}
        error={errors.name?.message}
      />
      <Field
        label={t("mobile")}
        inputMode="numeric"
        maxLength={10}
        {...register("phone")}
        error={errors.phone?.message}
      />
      <Field
        label={t("email")}
        type="email"
        {...register("email")}
        error={errors.email?.message}
      />
      <Field
        label={t("password")}
        type="password"
        {...register("password")}
        error={errors.password?.message}
      />
      <Field
        label={t("confirmPassword")}
        type="password"
        {...register("confirm")}
        error={errors.confirm?.message}
      />
      {err && <p className="text-sm text-red-600">{t(err)}</p>}
      <button
        disabled={isSubmitting}
        className="w-full rounded-lg bg-green-600 py-2 text-white disabled:opacity-50"
      >
        {isSubmitting ? t("wait") : t("register")}
      </button>
      <p className="text-sm">
        {t("haveAccount")}{" "}
        <Link className="text-green-700 underline" to="/login">
          {t("login")}
        </Link>
      </p>
    </form>
  );
}
