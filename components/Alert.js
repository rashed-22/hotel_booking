import Icon from "@/components/Icon";

const STYLES = {
  error: "bg-red-50 text-red-800 border-red-200",
  success: "bg-green-50 text-green-800 border-green-200",
  info: "bg-primary-soft text-primary-dark border-primary/20",
};

/** Inline message box. Renders nothing when there is no message. */
export default function Alert({ message, variant = "error", className = "" }) {
  if (!message) return null;
  return (
    <p
      role={variant === "error" ? "alert" : "status"}
      className={`flex animate-fade-in items-start gap-2 rounded-xl border px-3 py-2 text-sm ${STYLES[variant]} ${className}`}
    >
      <Icon name={variant === "success" ? "check" : "alert"} className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </p>
  );
}
