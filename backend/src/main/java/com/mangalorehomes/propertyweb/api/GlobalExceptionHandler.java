package com.mangalorehomes.propertyweb.api;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class GlobalExceptionHandler {
  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ResponseEntity<ApiError> handleValidation(
      MethodArgumentNotValidException ex, HttpServletRequest req) {
    var details =
        ex.getBindingResult().getFieldErrors().stream()
            .collect(
                java.util.stream.Collectors.toMap(
                    FieldError::getField, fe -> fe.getDefaultMessage() == null ? "Invalid" : fe.getDefaultMessage(), (a, b) -> a));
    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
        .body(ApiError.of(400, "Bad Request", "Validation failed", req.getRequestURI(), Map.of("fields", details)));
  }

  @ExceptionHandler(BadCredentialsException.class)
  public ResponseEntity<ApiError> handleBadCreds(BadCredentialsException ex, HttpServletRequest req) {
    return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
        .body(ApiError.of(401, "Unauthorized", "Invalid credentials", req.getRequestURI(), Map.of()));
  }

  @ExceptionHandler(IllegalArgumentException.class)
  public ResponseEntity<ApiError> handleIllegalArg(IllegalArgumentException ex, HttpServletRequest req) {
    // Code across controllers signals a missing or not-owned record with
    // IllegalArgumentException("Not found"); answer that with a proper 404.
    if ("Not found".equalsIgnoreCase(String.valueOf(ex.getMessage()))) {
      return ResponseEntity.status(HttpStatus.NOT_FOUND)
          .body(ApiError.of(404, "Not Found", "Not found", req.getRequestURI(), Map.of()));
    }
    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
        .body(ApiError.of(400, "Bad Request", ex.getMessage(), req.getRequestURI(), Map.of()));
  }

  @ExceptionHandler(java.util.NoSuchElementException.class)
  public ResponseEntity<ApiError> handleMissing(java.util.NoSuchElementException ex, HttpServletRequest req) {
    return ResponseEntity.status(HttpStatus.NOT_FOUND)
        .body(ApiError.of(404, "Not Found", "Not found", req.getRequestURI(), Map.of()));
  }

  @ExceptionHandler(org.springframework.http.converter.HttpMessageNotReadableException.class)
  public ResponseEntity<ApiError> handleBadJson(Exception ex, HttpServletRequest req) {
    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
        .body(ApiError.of(400, "Bad Request", "Malformed request body", req.getRequestURI(), Map.of()));
  }

  @ExceptionHandler(org.springframework.dao.DataIntegrityViolationException.class)
  public ResponseEntity<ApiError> handleConflict(Exception ex, HttpServletRequest req) {
    // Only a unique-key clash on users is about email/phone; any other rule (check constraint,
    // duplicate slug, missing reference) gets a neutral message instead of a misleading one.
    var detail = String.valueOf(ex.getMessage()).toLowerCase(java.util.Locale.ROOT);
    boolean userClash = detail.contains("users") && (detail.contains("email") || detail.contains("phone"));
    if (userClash) {
      return ResponseEntity.status(HttpStatus.CONFLICT)
          .body(ApiError.of(409, "Conflict", "That email or phone is already in use.", req.getRequestURI(), Map.of()));
    }
    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
        .body(ApiError.of(400, "Bad Request", "Some details are not valid. Please check the form and try again.", req.getRequestURI(), Map.of()));
  }

  @ExceptionHandler(ResponseStatusException.class)
  public ResponseEntity<ApiError> handleStatus(ResponseStatusException ex, HttpServletRequest req) {
    var status = HttpStatus.valueOf(ex.getStatusCode().value());
    var msg = ex.getReason() == null ? status.getReasonPhrase() : ex.getReason();
    return ResponseEntity.status(status)
        .body(ApiError.of(status.value(), status.getReasonPhrase(), msg, req.getRequestURI(), Map.of()));
  }

  @ExceptionHandler(AccessDeniedException.class)
  public ResponseEntity<ApiError> handleAccessDenied(AccessDeniedException ex, HttpServletRequest req) {
    var msg = ex.getMessage() == null || ex.getMessage().isBlank() ? "Access denied" : ex.getMessage();
    return ResponseEntity.status(HttpStatus.FORBIDDEN)
        .body(ApiError.of(403, "Forbidden", msg, req.getRequestURI(), Map.of()));
  }
}

