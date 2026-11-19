import Link from "next/link";
import Spinner from "@/components/Spinner";

const VARIANTS = {
  primary: "bg-primary text-white shadow-sm hover:bg-primary-dark hover:shadow-md",
  accent: "bg-accent text-ink shadow-sm hover:bg-accent-dark hover:shadow-md",
  secondary: "border border-line bg-white text-ink hover:border-primary hover:text-primary",
  danger: "bg-red-600 text-white shadow-sm hover:bg-red-700 hover:shadow-md",
  "danger-outline": "border border-red-300 bg-white text-red-700 hover:border-red-600 hover:bg-red-50",
  ghost: "text-ink hover:bg-primary-soft hover:text-primary",
};

const SIZES = {
  md: "px-5 py-2.5 text-base",
  sm: "px-3 py-1.5 text-sm",
};

/**
 * One button style for the whole app. With `href` it renders a Next.js Link
 * (looks like a button, acts like a link); otherwise a <button>.
 * `loading` shows a spinner and disables the button, so a double click cannot
 * submit twice.
 */
export default function Button({
  variant = "primary",
  size = "md",
  href,
  loading = false,
  disabled = false,
  className = "",
  type = "button",
  children,
  ...props
}) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-xl max-sm:min-h-11 font-semibold transition duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;

  if (href) {
    return (
      <Link href={href} className={classes} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <Spinner />}
      {children}
    </button>
  );
}
