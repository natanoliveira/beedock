"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { AppInput } from "@/components/atoms/AppInput";
import { AppLabel } from "@/components/atoms/AppLabel";
import type { FormFieldProps } from "@/components/molecules/FormField/FormField.types";
import { cn } from "@/lib/utils";

/** Campo de senha com botão para mostrar/ocultar o que foi digitado. */
export function PasswordField({
  label,
  name,
  error,
  hint,
  id = name,
  className,
  ...props
}: Omit<FormFieldProps, "type">) {
  const [visible, setVisible] = useState(false);
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="grid gap-1.5">
      <AppLabel htmlFor={id}>{label}</AppLabel>
      <div className="relative">
        <AppInput
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn("pr-12", className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={visible}
          aria-controls={id}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-lg outline-none focus-visible:ring-3"
        >
          {visible ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-muted-foreground text-sm">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
