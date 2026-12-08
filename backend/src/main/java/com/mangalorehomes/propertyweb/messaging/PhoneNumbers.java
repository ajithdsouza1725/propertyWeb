package com.mangalorehomes.propertyweb.messaging;

/** Indian mobile numbers: stored as 10 digits, sent to WhatsApp as 91 + 10 digits. */
public final class PhoneNumbers {
  private PhoneNumbers() {}

  /** The 10-digit mobile number in {@code raw} (spaces, +91, 0 prefix allowed), or null. */
  public static String normalizeIndianMobile(String raw) {
    if (raw == null) return null;
    String d = raw.replaceAll("\\D", "");
    if (d.length() == 12 && d.startsWith("91")) d = d.substring(2);
    else if (d.length() == 11 && d.startsWith("0")) d = d.substring(1);
    if (d.length() != 10 || d.charAt(0) < '6') return null;
    return d;
  }

  /** WhatsApp "to" value (country code, no plus), or null if the number is not a valid mobile. */
  public static String toWhatsApp(String raw) {
    String n = normalizeIndianMobile(raw);
    return n == null ? null : "91" + n;
  }
}
