"use client";

import { useEffect, useRef, useState } from "react";
import { clamp } from "@/lib/geometry";

interface CmInputProps {
  value: number;
  min: number;
  max: number;
  onCommit: (value: number) => void;
  className?: string;
  label?: string;
}

/**
 * Campo de centímetros que deja escribir el número completo.
 * Mientras se escribe solo avisa si el valor ya es válido; al salir del campo
 * ajusta al mínimo o al máximo en vez de recortar cada tecla.
 */
export function CmInput({ value, min, max, onCommit, className, label }: CmInputProps) {
  const [text, setText] = useState(String(value));
  const editing = useRef(false);

  useEffect(() => {
    if (!editing.current) setText(String(value));
  }, [value]);

  function handleChange(next: string) {
    setText(next);
    const parsed = Number(next);
    if (next.trim() === "" || Number.isNaN(parsed)) return;
    const rounded = Math.round(parsed);
    if (rounded >= min && rounded <= max) onCommit(rounded);
  }

  function handleBlur() {
    editing.current = false;
    const parsed = Number(text);
    if (text.trim() === "" || Number.isNaN(parsed)) {
      setText(String(value));
      return;
    }
    const corrected = clamp(Math.round(parsed), min, max);
    setText(String(corrected));
    if (corrected !== value) onCommit(corrected);
  }

  return (
    <input
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={text}
      aria-label={label}
      onFocus={() => {
        editing.current = true;
      }}
      onChange={(event) => handleChange(event.target.value)}
      onBlur={handleBlur}
      className={className}
    />
  );
}
