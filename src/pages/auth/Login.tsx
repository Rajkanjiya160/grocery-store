import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { loginSchema, type LoginForm } from "@/schemas/auth";
import { signIn } from "@/services/auth";
import Field from "@/components/Field";

export default function Login() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const [err, setErr] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (d: LoginForm) => {
    setErr("");
    const { error } = await signIn(d.id.trim(), d.password);
    if (error) setErr("loginFailed");
    else nav("/");
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mx-auto mt-10 max-w-sm space-y-4 p-4"
    >
      <h1 className="text-2xl font-semibold">{t("login")}</h1>
      <Field
        label={t("mobileOrEmail")}
        {...register("id")}
        error={errors.id?.message}
      />
      <Field
        label={t("password")}
        type="password"
        {...register("password")}
        error={errors.password?.message}
      />
      {err && <p className="text-sm text-red-600">{t(err)}</p>}
      <button
        disabled={isSubmitting}
        className="w-full rounded-lg bg-green-600 py-2 text-white disabled:opacity-50"
      >
        {isSubmitting ? t("wait") : t("login")}
      </button>
      <p className="text-sm">
        {t("noAccount")}{" "}
        <Link className="text-green-700 underline" to="/register">
          {t("register")}
        </Link>
      </p>
    </form>
  );
}
