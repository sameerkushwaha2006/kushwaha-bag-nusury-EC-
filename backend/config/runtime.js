class RuntimeConfigurationError extends Error {}

function validateRuntime(environment) {
  if (!/^mongodb(?:\+srv)?:\/\//.test(environment.MONGODB_URI || ''))
    throw new RuntimeConfigurationError('MONGODB_URI must point to a MongoDB replica set');
  if (!environment.JWT_SECRET) throw new RuntimeConfigurationError('JWT_SECRET is required');
  const port = Number(environment.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new RuntimeConfigurationError('PORT must be a valid TCP port');
  if (environment.TRUST_PROXY_HOPS && !/^[0-3]$/.test(environment.TRUST_PROXY_HOPS))
    throw new RuntimeConfigurationError('TRUST_PROXY_HOPS must be between 0 and 3');
  if (environment.NODE_ENV === 'production') {
    if (environment.JWT_SECRET.length < 32) throw new RuntimeConfigurationError('Production JWT_SECRET must contain at least 32 characters');
    const origins = environment.CORS_ORIGINS?.split(',').map(value => value.trim()) || [];
    if (!origins.length || origins.some(value => {
      try { const url = new URL(value); return url.protocol !== 'https:' || url.origin !== value; }
      catch { return true; }
    })) throw new RuntimeConfigurationError('Production CORS_ORIGINS must contain exact HTTPS origins');
  }
  return port;
}

module.exports = { RuntimeConfigurationError, validateRuntime };
