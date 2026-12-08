package com.mangalorehomes.propertyweb.messaging;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Sends template messages through the WhatsApp Cloud API
 * (POST https://graph.facebook.com/{version}/{phone-number-id}/messages).
 * Business-initiated messages must use a template approved in Meta Business Manager.
 */
@Service
public class WhatsAppSender {
  private static final Logger log = LoggerFactory.getLogger(WhatsAppSender.class);

  private final String token;
  private final String phoneNumberId;
  private final String apiVersion;
  private final String otpTemplate;
  private final String followupTemplate;
  private final String nudgeTemplate;
  private final String lang;
  private final ObjectMapper json;
  private final HttpClient http =
      HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

  public WhatsAppSender(
      @Value("${app.whatsapp.token:}") String token,
      @Value("${app.whatsapp.phone-number-id:}") String phoneNumberId,
      @Value("${app.whatsapp.api-version:v21.0}") String apiVersion,
      @Value("${app.whatsapp.otp-template:}") String otpTemplate,
      @Value("${app.whatsapp.followup-template:}") String followupTemplate,
      @Value("${app.whatsapp.nudge-template:}") String nudgeTemplate,
      @Value("${app.whatsapp.template-lang:en}") String lang,
      ObjectMapper json) {
    this.token = token == null ? "" : token.trim();
    this.phoneNumberId = phoneNumberId == null ? "" : phoneNumberId.trim();
    this.apiVersion = apiVersion == null || apiVersion.isBlank() ? "v21.0" : apiVersion.trim();
    this.otpTemplate = blankToEmpty(otpTemplate);
    this.followupTemplate = blankToEmpty(followupTemplate);
    this.nudgeTemplate = blankToEmpty(nudgeTemplate);
    this.lang = lang == null || lang.isBlank() ? "en" : lang.trim();
    this.json = json;
  }

  private static String blankToEmpty(String s) {
    return s == null ? "" : s.trim();
  }

  /** Token and phone number id are set. */
  public boolean isConfigured() {
    return !token.isEmpty() && !phoneNumberId.isEmpty();
  }

  public boolean otpReady() {
    return isConfigured() && !otpTemplate.isEmpty();
  }

  public boolean followupReady() {
    return isConfigured() && !followupTemplate.isEmpty();
  }

  public boolean nudgeReady() {
    return isConfigured() && !nudgeTemplate.isEmpty();
  }

  public Map<String, Object> status() {
    var m = new LinkedHashMap<String, Object>();
    m.put("configured", isConfigured());
    m.put("otpTemplate", !otpTemplate.isEmpty());
    m.put("followupTemplate", !followupTemplate.isEmpty());
    m.put("nudgeTemplate", !nudgeTemplate.isEmpty());
    m.put("language", lang);
    return m;
  }

  /**
   * Sends the login code with an Authentication template. Such templates have one body
   * variable (the code) and a "Copy code" button whose URL parameter is the code again.
   */
  public void sendOtp(String phone, String code) throws WhatsAppException {
    var components = new ArrayList<Map<String, Object>>();
    components.add(Map.of("type", "body", "parameters", List.of(text(code))));
    components.add(
        Map.of("type", "button", "sub_type", "url", "index", "0", "parameters", List.of(text(code))));
    send(phone, otpTemplate, components);
  }

  /** Visit check-in: body variables {{1}} = buyer name, {{2}} = property title. */
  public void sendFollowup(String phone, String buyerName, String propertyTitle) throws WhatsAppException {
    send(phone, followupTemplate, bodyParams(buyerName, propertyTitle));
  }

  /** Gentle nudge: body variables {{1}} = buyer name, {{2}} = property title. */
  public void sendNudge(String phone, String buyerName, String propertyTitle) throws WhatsAppException {
    send(phone, nudgeTemplate, bodyParams(buyerName, propertyTitle));
  }

  private static List<Map<String, Object>> bodyParams(String name, String title) {
    String n = name == null || name.isBlank() ? "there" : name.trim();
    String t = title == null || title.isBlank() ? "the property" : title.trim();
    return List.of(Map.of("type", "body", "parameters", List.of(text(n), text(t))));
  }

  private static Map<String, Object> text(String v) {
    return Map.of("type", "text", "text", v);
  }

  private void send(String phone, String template, List<Map<String, Object>> components)
      throws WhatsAppException {
    if (!isConfigured() || template.isEmpty()) {
      throw new WhatsAppException("WhatsApp is not set up.");
    }
    String to = PhoneNumbers.toWhatsApp(phone);
    if (to == null) throw new WhatsAppException("Not a valid Indian mobile number.");

    var payload = new LinkedHashMap<String, Object>();
    payload.put("messaging_product", "whatsapp");
    payload.put("recipient_type", "individual");
    payload.put("to", to);
    payload.put("type", "template");
    payload.put(
        "template",
        Map.of("name", template, "language", Map.of("code", lang), "components", components));

    try {
      var req =
          HttpRequest.newBuilder(
                  URI.create("https://graph.facebook.com/" + apiVersion + "/" + phoneNumberId + "/messages"))
              .timeout(Duration.ofSeconds(15))
              .header("Authorization", "Bearer " + token)
              .header("Content-Type", "application/json")
              .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload)))
              .build();
      var res = http.send(req, HttpResponse.BodyHandlers.ofString());
      if (res.statusCode() / 100 != 2) {
        String detail = res.body() == null ? "" : res.body();
        if (detail.length() > 500) detail = detail.substring(0, 500);
        log.warn("[whatsapp] template '{}' to {} failed: HTTP {} {}", template, mask(to), res.statusCode(), detail);
        throw new WhatsAppException("WhatsApp refused the message (HTTP " + res.statusCode() + ").");
      }
      log.info("[whatsapp] template '{}' sent to {}", template, mask(to));
    } catch (IOException e) {
      log.warn("[whatsapp] template '{}' to {} failed: {}", template, mask(to), e.toString());
      throw new WhatsAppException("Could not reach WhatsApp.");
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      throw new WhatsAppException("Interrupted while sending.");
    }
  }

  static String mask(String to) {
    return to == null || to.length() < 4 ? "?" : "******" + to.substring(to.length() - 4);
  }

  public static class WhatsAppException extends Exception {
    public WhatsAppException(String message) {
      super(message);
    }
  }
}
