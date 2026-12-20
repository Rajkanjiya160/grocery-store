import { forwardRef, type InputHTMLAttributes } from "react";
import { useTranslation } from "react-i18next";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
};

const Field = forwardRef<HTMLInputElement, Props>(
  ({ label, error, ...rest }, ref) => {
    const { t } = useTranslation();
    return (
      <label className="block">
        <span className="text-sm font-medium">{label}</span>
        <input
          ref={ref}
          {...rest}
          className="mt-1 w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-green-500"
        />
        {error && <span className="text-sm text-red-600">{t(error)}</span>}
      </label>
    );
  },
);
export default Field;
