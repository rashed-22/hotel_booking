"use client";

import { useState } from "react";

/**
 * Keeps the text of a form's inputs in one object.
 *   const [values, onChange] = useFormValues({ name: "" });
 *   <input value={values.name} onChange={onChange("name")} />
 */
export default function useFormValues(initialValues) {
  const [values, setValues] = useState(initialValues);
  const onChange = (field) => (event) =>
    setValues((previous) => ({ ...previous, [field]: event.target.value }));
  return [values, onChange];
}
