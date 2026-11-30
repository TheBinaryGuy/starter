import { createOTLPDrain } from 'evlog/otlp';

/*
 * A drain that sends each event, after redaction, to an OpenTelemetry collector as an OTLP log
 * record. evlog reads the standard variables itself: OTEL_EXPORTER_OTLP_ENDPOINT (or
 * _LOGS_ENDPOINT), _HEADERS, _PROTOCOL, _COMPRESSION, OTEL_SERVICE_NAME and
 * OTEL_RESOURCE_ATTRIBUTES. Compact records flatten nested fields into dotted attributes, which is
 * what backends filter on, and the semantic convention names (http.request.method, url.path,
 * http.response.status_code) sit beside evlog's own; both become evlog's defaults in its next major.
 */
export function otlpDrain() {
    return createOTLPDrain({ recordShape: 'compact', semanticConventions: true });
}
