package com.mangalorehomes.propertyweb.seller;

import com.mangalorehomes.propertyweb.security.UserRole;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import com.mangalorehomes.propertyweb.security.SecurityUser;

@RestController
@RequestMapping("/api/seller")
public class SellerUploadController {
  private final Path uploadsDir;

  public SellerUploadController(@Value("${app.uploads.dir:uploads}") String uploadsDir) {
    this.uploadsDir = Path.of(uploadsDir);
  }

  @PreAuthorize("hasAnyRole('OWNER','AGENT','ADMIN')")
  @PostMapping("/uploads")
  public Object upload(
      @AuthenticationPrincipal SecurityUser principal, @RequestParam("file") MultipartFile file) {
    if (principal.role() == UserRole.buyer) throw new IllegalArgumentException("Not allowed");
    if (file == null || file.isEmpty()) throw new IllegalArgumentException("File is required.");
    if (file.getSize() > MAX_BYTES) throw new IllegalArgumentException("Image must be 10 MB or smaller.");
    try {
      Files.createDirectories(uploadsDir);
      // Trust the file's bytes, not its name or Content-Type: only real JPEG/PNG/WebP/GIF images
      // are accepted, and the stored extension comes from the detected type. This blocks
      // uploading HTML/SVG/JS that would otherwise be served from our own origin (stored XSS).
      String ext = detectImageExtension(file);
      if (ext == null) throw new UploadRejected("Only JPG, PNG, WebP or GIF images are allowed.");

      String name = "p_" + Instant.now().toEpochMilli() + "_" + UUID.randomUUID();
      String filename = name + "." + ext;
      Path target = uploadsDir.resolve(filename).normalize();
      if (!target.startsWith(uploadsDir.normalize())) throw new UploadRejected("Upload failed.");
      // Downscale big phone photos and strip EXIF (GPS) before storing.
      Files.write(target, ImageShrinker.shrink(file.getBytes(), ext));
      // Returned URL is relative to backend.
      return java.util.Map.of("url", "/uploads/" + filename);
    } catch (UploadRejected e) {
      throw new IllegalArgumentException(e.getMessage());
    } catch (Exception e) {
      throw new IllegalArgumentException("Upload failed.");
    }
  }

  private static final long MAX_BYTES = 10L * 1024 * 1024;

  private static final class UploadRejected extends RuntimeException {
    UploadRejected(String message) {
      super(message);
    }
  }

  /** Returns jpg/png/webp/gif from the file's magic bytes, or null if it is not one of those. */
  static String detectImageExtension(MultipartFile file) throws java.io.IOException {
    byte[] h = new byte[12];
    int n;
    try (var in = file.getInputStream()) {
      n = in.readNBytes(h, 0, h.length);
    }
    if (n >= 3 && (h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8 && (h[2] & 0xFF) == 0xFF) return "jpg";
    if (n >= 8 && (h[0] & 0xFF) == 0x89 && h[1] == 'P' && h[2] == 'N' && h[3] == 'G') return "png";
    if (n >= 6 && h[0] == 'G' && h[1] == 'I' && h[2] == 'F' && h[3] == '8') return "gif";
    if (n >= 12 && h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F'
        && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P') return "webp";
    return null;
  }
}

