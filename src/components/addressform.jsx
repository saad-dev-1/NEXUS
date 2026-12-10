/* eslint-disable react-refresh/only-export-components */

// Shared by checkout and the profile address book.

export const emptyAddress = (user) => ({
  label: "Home",
  full_name: user?.name || "",
  phone: user?.phone || "",
  address_line_1: "",
  address_line_2: "",
  city: "",
  state: "",
  postal_code: "",
  country: "Pakistan",
  is_default: false,
});

// Pakistani mobile: 03XXXXXXXXX, +923XXXXXXXXX or 00923XXXXXXXXX (spaces/dashes allowed)
export const normalizePhone = (v = "") => v.replace(/[\s-]/g, "");
export const isValidPkPhone = (v) => /^(\+92|0092|0)3\d{9}$/.test(normalizePhone(v));

// Returns an error message, or "" when the address is complete.
export function validateAddress(a) {
  const required = ["full_name", "phone", "address_line_1", "city"];
  if (required.some((f) => !String(a[f] || "").trim())) {
    return "Please fill all required address fields";
  }
  if (!isValidPkPhone(a.phone)) return "Please enter a valid mobile number, e.g. 03001234567";
  return "";
}

export const toApiAddress = (a) => ({ ...a, phone: normalizePhone(a.phone) });

export const formatAddressLine = (a) =>
  [a.address_line_1, a.address_line_2, a.city, a.state, a.postal_code].filter(Boolean).join(", ");

const PK_CITIES = [
  "Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar",
  "Quetta", "Sargodha", "Sialkot", "Gujranwala", "Hyderabad", "Bahawalpur", "Sukkur",
  "Abbottabad", "Mardan", "Sahiwal", "Okara", "Rahim Yar Khan", "Gujrat", "Sheikhupura",
  "Jhang", "Dera Ghazi Khan", "Mirpur", "Muzaffarabad",
];
const PROVINCES = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad Capital Territory", "Gilgit-Baltistan", "Azad Kashmir"];

const inputClass =
  "w-full rounded-xl border border-border bg-bg-tertiary px-3 py-2.5 text-small focus:border-accent focus:outline-none";
const labelClass = "text-tiny font-medium text-text-secondary mb-1.5 block";

function Field({ id, label, children }) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
    </div>
  );
}

export default function AddressForm({ value, onChange, idPrefix = "addr", showDefault = true }) {
  const id = (f) => `${idPrefix}-${f}`;
  const bind = (field) => ({
    id: id(field),
    name: field,
    value: value[field] ?? "",
    onChange: (e) => onChange(field, e.target.value),
    className: inputClass,
  });

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field id={id("full_name")} label="Full Name *">
          <input {...bind("full_name")} autoComplete="name" required />
        </Field>
        <Field id={id("phone")} label="Mobile Number *">
          <input
            {...bind("phone")}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="03001234567"
            required
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Field id={id("label")} label="Label">
          <select {...bind("label")}>
            <option value="Home">Home</option>
            <option value="Office">Office</option>
            <option value="Other">Other</option>
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field id={id("address_line_1")} label="Address *">
            <input
              {...bind("address_line_1")}
              autoComplete="address-line1"
              placeholder="House #, Street, Area"
              required
            />
          </Field>
        </div>
      </div>

      <Field id={id("address_line_2")} label="Landmark / Apartment">
        <input
          {...bind("address_line_2")}
          autoComplete="address-line2"
          placeholder="Near ..., Flat #, Floor (optional)"
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Field id={id("city")} label="City *">
          <input
            {...bind("city")}
            list={id("cities")}
            autoComplete="address-level2"
            placeholder="Lahore"
            required
          />
          <datalist id={id("cities")}>
            {PK_CITIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field id={id("state")} label="Province">
          <select {...bind("state")}>
            <option value="">Select province</option>
            {PROVINCES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </Field>
        <Field id={id("postal_code")} label="Postal Code">
          <input
            {...bind("postal_code")}
            autoComplete="postal-code"
            inputMode="numeric"
            placeholder="54000"
          />
        </Field>
      </div>

      {showDefault && (
        <label className="flex items-center gap-2 text-small cursor-pointer">
          <input
            type="checkbox"
            checked={!!value.is_default}
            onChange={(e) => onChange("is_default", e.target.checked)}
          />
          Set as default address
        </label>
      )}
    </div>
  );
}
