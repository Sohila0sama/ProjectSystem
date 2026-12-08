// Contact helpers for reaching a seller.

/**
 * Egyptian mobile (01012345678) -> WhatsApp link (https://wa.me/201012345678).
 * Returns null when there is no usable number.
 */
export function whatsappLink(phone, text = "") {
  const digits = String(phone ?? "").replace(/\D/g, "");
  if (digits.length < 10) return null;
  const international = digits.startsWith("0") ? `2${digits}` : digits;
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${international}${query}`;
}
