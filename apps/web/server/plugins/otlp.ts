import { appEnv } from '@repo/env/app';
import { otlpDrain } from '@repo/logging/otlp';
import { definePlugin } from 'nitro';

/* Logs also go to an OpenTelemetry collector, when one is configured. */
export default definePlugin((nitroApp) => {
    if (!appEnv.OTEL_EXPORTER_OTLP_ENDPOINT && !appEnv.OTEL_EXPORTER_OTLP_LOGS_ENDPOINT) return;
    nitroApp.hooks.hook('evlog:drain', otlpDrain());
});
