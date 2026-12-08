package com.mangalorehomes.propertyweb.monitoring;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.PrintWriter;
import java.io.StringWriter;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Component;
import org.springframework.web.ErrorResponse;
import org.springframework.web.servlet.HandlerExceptionResolver;
import org.springframework.web.servlet.ModelAndView;

/**
 * Records unexpected server errors (the ones that become HTTP 500) in error_reports. It only
 * observes: it returns null, so the normal error handling still produces the response.
 * Expected problems (bad input, not found, not allowed) are skipped.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class ServerErrorRecorder implements HandlerExceptionResolver {
  private final ErrorReportService reports;

  public ServerErrorRecorder(ErrorReportService reports) {
    this.reports = reports;
  }

  @Override
  public ModelAndView resolveException(
      HttpServletRequest request, HttpServletResponse response, Object handler, Exception ex) {
    if (!isExpected(ex)) {
      var sw = new StringWriter();
      ex.printStackTrace(new PrintWriter(sw));
      String url = request.getMethod() + " " + request.getRequestURI();
      reports.record("server", ex.getClass().getSimpleName() + ": " + ex.getMessage(), sw.toString(), url,
          request.getHeader("User-Agent"));
    }
    return null;
  }

  static boolean isExpected(Throwable ex) {
    return ex instanceof IllegalArgumentException
        || ex instanceof java.util.NoSuchElementException
        || ex instanceof AccessDeniedException
        || ex instanceof AuthenticationException
        || ex instanceof ErrorResponse // Spring MVC's own 4xx (404, 405, 415, missing params, ...)
        || ex instanceof org.springframework.http.converter.HttpMessageNotReadableException
        || ex instanceof org.springframework.dao.DataIntegrityViolationException
        || ex instanceof org.springframework.web.method.annotation.MethodArgumentTypeMismatchException
        || ex instanceof org.springframework.web.multipart.MaxUploadSizeExceededException
        || ex instanceof org.apache.catalina.connector.ClientAbortException;
  }
}
