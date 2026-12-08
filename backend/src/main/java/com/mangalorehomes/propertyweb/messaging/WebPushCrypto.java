package com.mangalorehomes.propertyweb.messaging;

import java.io.ByteArrayOutputStream;
import java.math.BigInteger;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.AlgorithmParameters;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.SecureRandom;
import java.security.Signature;
import java.security.interfaces.ECPrivateKey;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPoint;
import java.security.spec.ECPrivateKeySpec;
import java.security.spec.ECPublicKeySpec;
import java.util.Arrays;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Web Push with JDK crypto only: RFC 8291 message encryption (aes128gcm, RFC 8188) and the
 * RFC 8292 VAPID ES256 JWT.
 */
public final class WebPushCrypto {
  private WebPushCrypto() {}

  private static final SecureRandom RANDOM = new SecureRandom();
  private static final Base64.Encoder B64URL = Base64.getUrlEncoder().withoutPadding();
  private static final Base64.Decoder B64URL_DEC = Base64.getUrlDecoder();
  static final int RECORD_SIZE = 4096;
  private static final ECParameterSpec P256 = p256();

  private static ECParameterSpec p256() {
    try {
      var params = AlgorithmParameters.getInstance("EC");
      params.init(new ECGenParameterSpec("secp256r1"));
      return params.getParameterSpec(ECParameterSpec.class);
    } catch (GeneralSecurityException e) {
      throw new IllegalStateException("P-256 not available", e);
    }
  }

  // ── Encoding helpers ────────────────────────────────────────

  public static String b64url(byte[] b) {
    return B64URL.encodeToString(b);
  }

  /** Accepts base64url or standard base64, with or without padding. */
  public static byte[] unb64url(String s) {
    String t = s.trim().replace('+', '-').replace('/', '_').replace("=", "");
    return B64URL_DEC.decode(t);
  }

  static byte[] fixed32(BigInteger v) {
    byte[] raw = v.toByteArray();
    if (raw.length == 32) return raw;
    byte[] out = new byte[32];
    if (raw.length > 32) System.arraycopy(raw, raw.length - 32, out, 0, 32);
    else System.arraycopy(raw, 0, out, 32 - raw.length, raw.length);
    return out;
  }

  // ── Keys ────────────────────────────────────────────────────

  public static KeyPair generateKeyPair() {
    try {
      var g = KeyPairGenerator.getInstance("EC");
      g.initialize(new ECGenParameterSpec("secp256r1"), RANDOM);
      return g.generateKeyPair();
    } catch (GeneralSecurityException e) {
      throw new IllegalStateException(e);
    }
  }

  /** Uncompressed point 0x04 || X || Y (65 bytes). */
  public static byte[] rawPublicKey(ECPublicKey k) {
    var out = new byte[65];
    out[0] = 0x04;
    System.arraycopy(fixed32(k.getW().getAffineX()), 0, out, 1, 32);
    System.arraycopy(fixed32(k.getW().getAffineY()), 0, out, 33, 32);
    return out;
  }

  public static byte[] rawPrivateKey(ECPrivateKey k) {
    return fixed32(k.getS());
  }

  public static ECPublicKey publicKeyFromRaw(byte[] raw) {
    if (raw.length != 65 || raw[0] != 0x04) {
      throw new IllegalArgumentException("Expected an uncompressed P-256 public key.");
    }
    try {
      var x = new BigInteger(1, Arrays.copyOfRange(raw, 1, 33));
      var y = new BigInteger(1, Arrays.copyOfRange(raw, 33, 65));
      return (ECPublicKey)
          KeyFactory.getInstance("EC").generatePublic(new ECPublicKeySpec(new ECPoint(x, y), P256));
    } catch (GeneralSecurityException e) {
      throw new IllegalArgumentException("Invalid P-256 public key.", e);
    }
  }

  public static ECPrivateKey privateKeyFromRaw(byte[] raw) {
    if (raw.length != 32) throw new IllegalArgumentException("Expected a 32-byte P-256 private key.");
    try {
      return (ECPrivateKey)
          KeyFactory.getInstance("EC").generatePrivate(new ECPrivateKeySpec(new BigInteger(1, raw), P256));
    } catch (GeneralSecurityException e) {
      throw new IllegalArgumentException("Invalid P-256 private key.", e);
    }
  }

  // ── RFC 8291 payload encryption ────────────────────────────

  static byte[] hmacSha256(byte[] key, byte[]... parts) throws GeneralSecurityException {
    var mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(key, "HmacSHA256"));
    for (var p : parts) mac.update(p);
    return mac.doFinal();
  }

  /** HKDF (RFC 5869) with SHA-256, output length at most 32 bytes. */
  static byte[] hkdf(byte[] salt, byte[] ikm, byte[] info, int length) throws GeneralSecurityException {
    byte[] prk = hmacSha256(salt, ikm);
    byte[] okm = hmacSha256(prk, info, new byte[] {1});
    return Arrays.copyOf(okm, length);
  }

  private static byte[] concat(byte[]... parts) {
    var out = new ByteArrayOutputStream();
    for (var p : parts) out.writeBytes(p);
    return out.toByteArray();
  }

  /** Encrypts {@code plaintext} for a subscription; returns the full aes128gcm request body. */
  public static byte[] encrypt(byte[] plaintext, byte[] uaPublicRaw, byte[] authSecret)
      throws GeneralSecurityException {
    var salt = new byte[16];
    RANDOM.nextBytes(salt);
    return encrypt(plaintext, uaPublicRaw, authSecret, generateKeyPair(), salt);
  }

  /** Deterministic variant (fixed sender key and salt) for tests. */
  static byte[] encrypt(byte[] plaintext, byte[] uaPublicRaw, byte[] authSecret, KeyPair asKeys, byte[] salt)
      throws GeneralSecurityException {
    if (authSecret.length != 16) throw new IllegalArgumentException("auth secret must be 16 bytes");
    if (plaintext.length > RECORD_SIZE - 17 - 86) throw new IllegalArgumentException("payload too large");
    ECPublicKey uaPublic = publicKeyFromRaw(uaPublicRaw);
    byte[] asPublicRaw = rawPublicKey((ECPublicKey) asKeys.getPublic());

    var ka = KeyAgreement.getInstance("ECDH");
    ka.init(asKeys.getPrivate());
    ka.doPhase(uaPublic, true);
    byte[] ecdhSecret = ka.generateSecret();

    // RFC 8291 §3.4: IKM = HKDF(auth_secret, ecdh_secret, "WebPush: info" 0x00 ua_public as_public, 32)
    byte[] keyInfo = concat("WebPush: info".getBytes(StandardCharsets.US_ASCII), new byte[] {0}, uaPublicRaw, asPublicRaw);
    byte[] ikm = hkdf(authSecret, ecdhSecret, keyInfo, 32);
    // RFC 8188: content key and nonce from the record salt.
    byte[] cek = hkdf(salt, ikm, concat("Content-Encoding: aes128gcm".getBytes(StandardCharsets.US_ASCII), new byte[] {0}), 16);
    byte[] nonce = hkdf(salt, ikm, concat("Content-Encoding: nonce".getBytes(StandardCharsets.US_ASCII), new byte[] {0}), 12);

    // Single record: plaintext followed by the 0x02 last-record delimiter.
    byte[] padded = concat(plaintext, new byte[] {2});
    var cipher = Cipher.getInstance("AES/GCM/NoPadding");
    cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(cek, "AES"), new GCMParameterSpec(128, nonce));
    byte[] ciphertext = cipher.doFinal(padded);

    var header = ByteBuffer.allocate(16 + 4 + 1 + asPublicRaw.length);
    header.put(salt).putInt(RECORD_SIZE).put((byte) asPublicRaw.length).put(asPublicRaw);
    return concat(header.array(), ciphertext);
  }

  // ── RFC 8292 VAPID ─────────────────────────────────────────

  /** Signed ES256 JWT for the push service at {@code audience} (scheme://host[:port]). */
  public static String vapidJwt(String audience, String subject, long expiresAtEpochSeconds, ECPrivateKey key)
      throws GeneralSecurityException {
    String header = b64url("{\"typ\":\"JWT\",\"alg\":\"ES256\"}".getBytes(StandardCharsets.UTF_8));
    String claims =
        b64url(
            ("{\"aud\":\"" + jsonEscape(audience) + "\",\"exp\":" + expiresAtEpochSeconds
                    + ",\"sub\":\"" + jsonEscape(subject) + "\"}")
                .getBytes(StandardCharsets.UTF_8));
    String signingInput = header + "." + claims;
    var sig = Signature.getInstance("SHA256withECDSA");
    sig.initSign(key);
    sig.update(signingInput.getBytes(StandardCharsets.US_ASCII));
    return signingInput + "." + b64url(derToRaw(sig.sign()));
  }

  private static String jsonEscape(String s) {
    return s.replace("\\", "\\\\").replace("\"", "\\\"");
  }

  /** ASN.1 DER ECDSA signature (SEQUENCE { INTEGER r, INTEGER s }) to JWS raw R || S (64 bytes). */
  static byte[] derToRaw(byte[] der) {
    int i = 0;
    if (der[i++] != 0x30) throw new IllegalArgumentException("Not a DER sequence");
    int seqLen = der[i++] & 0xff;
    if (seqLen == 0x81) i++; // long-form length (not expected for P-256, but harmless)
    if (der[i++] != 0x02) throw new IllegalArgumentException("Expected INTEGER r");
    int rLen = der[i++] & 0xff;
    var r = new BigInteger(1, Arrays.copyOfRange(der, i, i + rLen));
    i += rLen;
    if (der[i++] != 0x02) throw new IllegalArgumentException("Expected INTEGER s");
    int sLen = der[i++] & 0xff;
    var s = new BigInteger(1, Arrays.copyOfRange(der, i, i + sLen));
    return concat(fixed32(r), fixed32(s));
  }
}
