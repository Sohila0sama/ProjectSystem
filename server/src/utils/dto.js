export function toSellerDto(seller, { includePhone = true } = {}) {
  if (!seller) return null;
  const id = seller._id || seller.id;
  if (!id) return seller; // already-shaped/plain id fallback
  const profile = seller.profile && typeof seller.profile === "object" ? seller.profile : null;
  return {
    id: String(id),
    _id: seller._id || id,
    name: seller.name ?? "",
    phone: includePhone ? (profile?.phone ?? seller.phone ?? "") : "",
    faculty: profile?.faculty ?? seller.faculty ?? "",
    avatar: profile?.avatar ?? seller.avatar ?? "",
  };
}
