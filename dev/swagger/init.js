// Starts Swagger UI on /api-docs
window.SwaggerUIBundle({
  url: "/api/openapi.json",
  dom_id: "#swagger-ui",
  deepLinking: true,
  displayRequestDuration: true,
  filter: true,
  tryItOutEnabled: false,
  // Never send the description to the online validator
  validatorUrl: null,
});
