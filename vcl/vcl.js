//
// Copyright 2025, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

const express = require('express');
const {parseVCLAndSetId, vclFromImplicitUrl, VCLParseException, VCL_URI} = require('./vcl-parser.js');

const Logger = require('../library/server/logger');
const vclLog = Logger.getInstance().child({ module: 'vcl' });

class VCLModule {
  constructor(stats) {
    this.router = express.Router();
    this.config = null;
    this.setupSecurityMiddleware();
    this.setupRoutes();
    this.stats = stats;
  }

  setupSecurityMiddleware() {
    // Security headers middleware
    this.router.use((req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('X-XSS-Protection', '1; mode=block');
      res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
      res.setHeader('Content-Security-Policy', [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: https:",
        "font-src 'self'",
        "connect-src 'self'",
        "frame-ancestors 'none'"
      ].join('; '));
      res.removeHeader('X-Powered-By');
      next();
    });

  }

  // Parameter validation middleware
  validateQueryParams(allowedParams = {}) {
    return (req, res, next) => {
      try {
        const normalized = {};

        // Check for parameter pollution (arrays) and validate
        for (const [key, value] of Object.entries(req.query)) {
          if (Array.isArray(value)) {
            return res.status(400).json({
              error: 'Parameter pollution detected',
              parameter: key
            });
          }

          if (allowedParams[key]) {
            const config = allowedParams[key];

            if (value !== undefined) {
              if (typeof value !== 'string') {
                return res.status(400).json({
                  error: `Parameter ${key} must be a string`
                });
              }

              if (value.length > (config.maxLength || 255)) {
                return res.status(400).json({
                  error: `Parameter ${key} too long (max ${config.maxLength || 255})`
                });
              }

              if (config.pattern && !config.pattern.test(value)) {
                return res.status(400).json({
                  error: `Parameter ${key} has invalid format`
                });
              }

              normalized[key] = value;
            } else if (config.required) {
              return res.status(400).json({
                error: `Parameter ${key} is required`
              });
            } else {
              normalized[key] = config.default || '';
            }
          } else if (value !== undefined) {
            // Unknown parameter
            return res.status(400).json({
              error: `Unknown parameter: ${key}`
            });
          }
        }

        // Set default values for missing optional parameters
        for (const [key, config] of Object.entries(allowedParams)) {
          if (normalized[key] === undefined && !config.required) {
            normalized[key] = config.default || '';
          }
        }

        // Clear and repopulate in-place (Express 5 makes req.query a read-only getter)
        for (const key of Object.keys(req.query)) delete req.query[key];
        Object.assign(req.query, normalized);
        next();
      } catch (error) {
        vclLog.error('Parameter validation error:', error);
        res.status(500).json({ error: 'Parameter validation failed' });
      }
    };
  }

  async initialize(config) {
    this.config = config;
  }

  setupRoutes() {
    // Parameter validation config for VCL endpoint
    const vclParams = {
      vcl: {
        required: true,
        maxLength: 10000
      },
      // the code system of what in the expression has none of its own (a url, or url|version)
      system: {
        required: false,
        maxLength: 1000
      }
    };

    // VCL parsing endpoint: ?vcl= any valid VCL expression, or an implicit VCL value set URL
    // (http://fhir.org/VCL?v1=...), and optionally &system= the code system of what in it has none of its own
    // (without one, a code or filter with no system is an error). The parser is the only check on the expression: it accepts
    // exactly VCL, and has its own limits (nesting depth; time linear in the length)
    this.router.get('/', this.validateQueryParams(vclParams), (req, res) => {
      const start = Date.now();
      try {
        let vcl = req.query.vcl;
        // validateQueryParams has already refused anything but one string (?vcl=a&vcl=b is an
        // array); checked again here, where it is used
        if (typeof vcl !== 'string' || !vcl) {
          return res.status(400).json({
            error: 'VCL expression is required as query parameter: ?vcl=<expression>'
          });
        }

        let url = null;
        try {
          if (vcl.startsWith(VCL_URI)) {
            url = vcl;
            vcl = vclFromImplicitUrl(vcl);
          } else if (vcl.startsWith('http://fhir.org/VCL/')) {
            // the old form
            vcl = vcl.substring(20);
          }
          const system = typeof req.query.system === 'string' && req.query.system ? req.query.system : null;
          const valueSet = parseVCLAndSetId(vcl, null, system);
          if (url) {
            valueSet.url = url;
          }
          res.json(valueSet);
        } catch (error) {
          if (error instanceof VCLParseException) {
            // the client's error: in the response, not the server log
            return res.status(400).json({
              error: 'VCL parsing error',
              message: error.message,
              position: error.position >= 0 ? error.position : undefined
            });
          }
          vclLog.error('VCL parsing error: ' + (error.stack || error));
          return res.status(500).json({
            error: 'Internal server error while parsing VCL'
          });
        }
      } finally {
        this.stats.countRequest('vcl', Date.now() - start);
      }
    });
  }

  async shutdown() {
    // VCL module doesn't have any resources to clean up
  }

  getStatus() {
    return {
      enabled: true
    };
  }

  countRequest(name, tat) {
    this.stats.countRequest(name, tat);
  }
}

module.exports = VCLModule;