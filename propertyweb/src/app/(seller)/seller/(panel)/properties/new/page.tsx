"use client";

import { PostPropertyWizard } from "@/components/seller/wizard/post-property-wizard";

/**
 * Six-step "post a property" wizard. Access is gated by SellerGuard in the panel layout;
 * the wizard keeps the original create + image-attach API sequence.
 */
export default function SellerAddPropertyPage() {
  return <PostPropertyWizard />;
}
