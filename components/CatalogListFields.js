import FormField from "@/components/FormField";

/*
 * The "amenities" and "image URLs" inputs that hotel and room forms share.
 * `values` holds the raw text; `onChange(field)` returns a change handler.
 */
export default function CatalogListFields({ values, onChange, errors, amenitiesHint, imagesHint }) {
  return (
    <>
      <FormField
        id="amenities"
        label="Amenities"
        hint={amenitiesHint}
        value={values.amenities}
        onChange={onChange("amenities")}
        error={errors.amenities}
      />
      <FormField
        as="textarea"
        rows={3}
        id="images"
        label="Image URLs"
        hint={imagesHint}
        value={values.images}
        onChange={onChange("images")}
        error={errors.images}
      />
    </>
  );
}
