package com.mangalorehomes.propertyweb.seller;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.MemoryCacheImageOutputStream;

/**
 * Makes uploaded photos web-sized. Phone photos are often 4000px / 5-8 MB and carry GPS in their
 * EXIF data; listing pages only need ~2000px. JPEGs are rotated upright (EXIF orientation),
 * downscaled to {@link #MAX_EDGE} on the long edge, re-encoded and stripped of all metadata.
 * PNGs are downscaled only when larger than the limit. Anything that fails to decode is returned
 * unchanged, so an upload never fails because of this step.
 */
final class ImageShrinker {
  static final int MAX_EDGE = 2000;
  private static final float JPEG_QUALITY = 0.82f;

  private ImageShrinker() {}

  /** Returns the bytes to store for an image of the given detected type ("jpg", "png", ...). */
  static byte[] shrink(byte[] original, String ext) {
    try {
      if ("jpg".equals(ext)) return shrinkJpeg(original);
      if ("png".equals(ext)) return shrinkPng(original);
    } catch (IOException | RuntimeException e) {
      // Fall through: keep the original file.
    }
    return original;
  }

  private static byte[] shrinkJpeg(byte[] original) throws IOException {
    BufferedImage img = ImageIO.read(new ByteArrayInputStream(original));
    if (img == null) return original;
    img = applyOrientation(toRgb(img), exifOrientation(original));
    img = fitWithin(img, MAX_EDGE);
    byte[] out = writeJpeg(img);
    // Re-encoding always strips EXIF/GPS, so keep it even if it came out slightly larger,
    // unless it is much bigger (an already well-compressed small photo).
    return out.length <= original.length * 1.15 ? out : original;
  }

  private static byte[] shrinkPng(byte[] original) throws IOException {
    BufferedImage img = ImageIO.read(new ByteArrayInputStream(original));
    if (img == null || Math.max(img.getWidth(), img.getHeight()) <= MAX_EDGE) return original;
    var buf = new ByteArrayOutputStream();
    ImageIO.write(fitWithin(img, MAX_EDGE), "png", buf);
    return buf.size() < original.length ? buf.toByteArray() : original;
  }

  static BufferedImage fitWithin(BufferedImage img, int maxEdge) {
    int w = img.getWidth(), h = img.getHeight();
    int longEdge = Math.max(w, h);
    if (longEdge <= maxEdge) return img;
    double scale = (double) maxEdge / longEdge;
    int nw = Math.max(1, (int) Math.round(w * scale)), nh = Math.max(1, (int) Math.round(h * scale));
    // Halve repeatedly first for quality, then one final bilinear step.
    BufferedImage cur = img;
    while (cur.getWidth() / 2 >= nw && cur.getHeight() / 2 >= nh) {
      cur = draw(cur, cur.getWidth() / 2, cur.getHeight() / 2);
    }
    return draw(cur, nw, nh);
  }

  private static BufferedImage draw(BufferedImage src, int w, int h) {
    int type = src.getColorModel().hasAlpha() ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB;
    BufferedImage dst = new BufferedImage(w, h, type);
    Graphics2D g = dst.createGraphics();
    g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
    g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
    g.drawImage(src, 0, 0, w, h, null);
    g.dispose();
    return dst;
  }

  private static BufferedImage toRgb(BufferedImage img) {
    if (img.getType() == BufferedImage.TYPE_INT_RGB) return img;
    BufferedImage rgb = new BufferedImage(img.getWidth(), img.getHeight(), BufferedImage.TYPE_INT_RGB);
    Graphics2D g = rgb.createGraphics();
    g.drawImage(img, 0, 0, java.awt.Color.WHITE, null);
    g.dispose();
    return rgb;
  }

  private static byte[] writeJpeg(BufferedImage img) throws IOException {
    ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
    var buf = new ByteArrayOutputStream();
    try (var ios = new MemoryCacheImageOutputStream(buf)) {
      writer.setOutput(ios);
      ImageWriteParam p = writer.getDefaultWriteParam();
      p.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
      p.setCompressionQuality(JPEG_QUALITY);
      p.setProgressiveMode(ImageWriteParam.MODE_DEFAULT);
      writer.write(null, new IIOImage(img, null, null), p);
    } finally {
      writer.dispose();
    }
    return buf.toByteArray();
  }

  /** Rotates/flips so the pixels are upright, per EXIF orientation 1-8. */
  static BufferedImage applyOrientation(BufferedImage img, int orientation) {
    if (orientation < 2 || orientation > 8) return img;
    int w = img.getWidth(), h = img.getHeight();
    boolean swap = orientation >= 5;
    AffineTransform t = new AffineTransform();
    switch (orientation) {
      case 2 -> { t.translate(w, 0); t.scale(-1, 1); }
      case 3 -> { t.translate(w, h); t.rotate(Math.PI); }
      case 4 -> { t.translate(0, h); t.scale(1, -1); }
      case 5 -> { t.rotate(-Math.PI / 2); t.scale(-1, 1); }
      case 6 -> { t.translate(h, 0); t.rotate(Math.PI / 2); }
      case 7 -> { t.scale(-1, 1); t.translate(-h, 0); t.translate(0, w); t.rotate(3 * Math.PI / 2); }
      case 8 -> { t.translate(0, w); t.rotate(3 * Math.PI / 2); }
      default -> { return img; }
    }
    BufferedImage dst = new BufferedImage(swap ? h : w, swap ? w : h, BufferedImage.TYPE_INT_RGB);
    Graphics2D g = dst.createGraphics();
    g.drawImage(img, t, null);
    g.dispose();
    return dst;
  }

  /** Reads the EXIF orientation tag (0x0112) from a JPEG's APP1 segment; 1 if absent. */
  static int exifOrientation(byte[] jpg) {
    int i = 2;
    while (i + 4 < jpg.length && (jpg[i] & 0xFF) == 0xFF) {
      int marker = jpg[i + 1] & 0xFF;
      int len = ((jpg[i + 2] & 0xFF) << 8) | (jpg[i + 3] & 0xFF);
      if (marker == 0xDA || len < 2) break; // start of scan: no more metadata
      int seg = i + 4;
      if (marker == 0xE1 && seg + 14 <= jpg.length
          && jpg[seg] == 'E' && jpg[seg + 1] == 'x' && jpg[seg + 2] == 'i' && jpg[seg + 3] == 'f') {
        int tiff = seg + 6;
        boolean le = jpg[tiff] == 'I';
        int ifd = tiff + u32(jpg, tiff + 4, le);
        if (ifd + 2 > jpg.length) return 1;
        int count = u16(jpg, ifd, le);
        for (int e = 0; e < count; e++) {
          int entry = ifd + 2 + e * 12;
          if (entry + 12 > jpg.length) break;
          if (u16(jpg, entry, le) == 0x0112) return u16(jpg, entry + 8, le);
        }
        return 1;
      }
      i += 2 + len;
    }
    return 1;
  }

  private static int u16(byte[] b, int o, boolean le) {
    return le ? (b[o] & 0xFF) | ((b[o + 1] & 0xFF) << 8) : ((b[o] & 0xFF) << 8) | (b[o + 1] & 0xFF);
  }

  private static int u32(byte[] b, int o, boolean le) {
    return le
        ? (b[o] & 0xFF) | ((b[o + 1] & 0xFF) << 8) | ((b[o + 2] & 0xFF) << 16) | ((b[o + 3] & 0xFF) << 24)
        : ((b[o] & 0xFF) << 24) | ((b[o + 1] & 0xFF) << 16) | ((b[o + 2] & 0xFF) << 8) | (b[o + 3] & 0xFF);
  }
}
