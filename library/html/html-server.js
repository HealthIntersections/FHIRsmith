
//
// Copyright 2025, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

const fs = require('fs');
const path = require('path');
const escape = require('escape-html');
const packageJson = require('../../package.json');

let sponsorMessage = '';

// The accessibility check panel (config accessibility.checkPanel): a button at the bottom of
// every page that runs axe-core (WCAG 2.0 A/AA) and FHIRsmith's own structure checks on the page
// as the browser has it. The scripts are in static/a11y/; a11y-check.js only loads axe-core when
// the button is pressed.
const A11Y_PANEL = `
<div id="fhir-a11y-panel" data-axe="/a11y/axe.min.js" lang="en" style="clear: both; margin: 20px 10px; padding: 8px; border: 1px solid #888888; background-color: #f4f4f4; color: #000000; font-size: 13px; font-family: sans-serif">
<p style="margin: 0"><b>Accessibility check</b> (checks this page as it is now against WCAG 2.0 A/AA, plus heading structure, reported by HHS 508 checklist item) <button type="button" class="fhir-a11y-run">Check this page</button> <span class="fhir-a11y-status" role="status"></span></p>
<div class="fhir-a11y-results"></div>
</div>
<script type="text/javascript" src="/a11y/a11y-check.js"></script>
`;

class HtmlServer {
  log;

  constructor() {
    this.templates = new Map(); // templateName -> template content
    this.accessibilityPanel = false;
  }

  useLog(logv) {
    this.log = logv;
  }

  setSponsorMessage(msg) {
    sponsorMessage = msg;
  }

  setAccessibilityPanel(enabled) {
    this.accessibilityPanel = !!enabled;
  }

  // put the accessibility check panel at the end of the page body (or the end of the page, if
  // there's no </body>)
  addAccessibilityPanel(html) {
    const i = html.toLowerCase().lastIndexOf('</body>');
    return i < 0 ? html + A11Y_PANEL : html.slice(0, i) + A11Y_PANEL + html.slice(i);
  }

  // Template Management
  loadTemplate(templateName, templatePath) {
    try {
      if (fs.existsSync(templatePath)) {
        const templateContent = fs.readFileSync(templatePath, 'utf8');
        this.templates.set(templateName, templateContent);
        return true;
      } else {
        this.log.error(`Template file not found: ${templatePath}`);
        return false;
      }
    } catch (error) {
      this.log.error(`Failed to load template '${templateName}':`, error.message);
      return false;
    }
  }

  getTemplate(templateName) {
    return this.templates.get(templateName);
  }

  hasTemplate(templateName) {
    return this.templates.has(templateName);
  }

  // Page Rendering - simple template substitution
  renderPage(templateName, title, content, options = {}) {
    const template = this.getTemplate(templateName);
    if (!template) {
      throw new Error(`Template '${templateName}' not found`);
    }
    
    // Default options
    const renderOptions = {
      downloadDate: 'Unknown',
      totalResources: 0,
      totalPackages: 0,
      processingTime: 0,
      ...options
    };
    
    // The placeholders, and what each becomes. Everything is substituted in one pass over
    // the template, so what goes in - [%content%] above all, which holds what users wrote
    // (document narratives, say) - is never itself searched for placeholders: a
    // "[%context-link%]" inside content stays as it is, rather than becoming raw HTML in the
    // middle of an attribute
    const values = new Map([
      ['title', () => escape(title)],
      ['content', () => content], // Content is assumed to be already-safe HTML
      // [%ver%] is the FHIRsmith version in every template (it follows the FHIRsmith link)
      ['ver', () => escape(packageJson.version)],
      ['download-date', () => escape(renderOptions.downloadDate)],
      // "last updated 35 minutes ago" / "not yet updated", for the crawler-driven modules
      ['crawler-status', () => escape(renderOptions.crawlerStatus || 'not yet updated')],
      ['total-resources', () => escape(renderOptions.totalResources.toLocaleString())],
      ['total-packages', () => escape(renderOptions.totalPackages.toLocaleString())],
      ['endpoint-path', () => escape(renderOptions.endpointpath)],
      ['fhir-version', () => escape(renderOptions.fhirversion)],
      ['ms', () => escape(renderOptions.processingTime.toString())],
      ['sponsorMessage', () => sponsorMessage],
      ['about', () => renderOptions.about || ''],
      // raw HTML, like [%about%]: the caller decides whether the nav item exists at all
      ['library-link', () => renderOptions.libraryLink || ''],
      // raw HTML too: the OpenAPI description, where a template's module has one in some places only
      ['api-link', () => renderOptions.apiLink || ''],
      // raw HTML: the tx module's view of its content (modules.tx.view), when it has one
      ['browse-link', () => renderOptions.browseLink || ''],
      // raw HTML: the packages module's feed check, in the nav bar only when it's enabled
      ['feed-check-link', () => renderOptions.feedCheckLink || ''],
      // raw HTML: a link to the current project (or other context) in the nav bar, where the
      // module has one
      ['context-link', () => renderOptions.contextLink || ''],
      ['api-head', () => renderOptions.apiHead || ''],
      ['robots-meta', () => renderOptions.robotsMeta || ''],
      // raw HTML: the right-most item of the top menu, the user's name or Login (library/security/auth)
      ['account', () => require('../security/auth').accountLink()]
    ]);
    // a module's own template variables, escaped when they are strings; the standard ones win
    if (options.templateVars) {
      for (const [key, value] of Object.entries(options.templateVars)) {
        if (!values.has(key)) {
          values.set(key, () => (typeof value === 'string' ? escape(value) : String(value)));
        }
      }
    }
    // a placeholder that isn't known is left as it is, as before
    const html = template.replace(/\[%([^%\]\s]{1,64})%\]/g, (m, name) => (values.has(name) ? values.get(name)() : m));

    return this.accessibilityPanel ? this.addAccessibilityPanel(html) : html;
  }

  // Express Response Helper
  sendHtmlResponse(res, templateName, title, content, options = {}) {
    try {
      const html = this.renderPage(templateName, title, content, options);
      res.setHeader('Content-Type', 'text/html');
      res.send(html);
    } catch (error) {
      this.log.error('[HtmlServer] Error rendering page:', error);
      res.status(500).send(`<h1>Error</h1><p>Failed to render page: ${escape(error.message)}</p>`);
    }
  }

  sendErrorResponse(res, templateName, error, statusCode = 500) {
    if (res.headersSent) {
      this.log.error('[HtmlServer] Cannot send error response - headers already sent:', error.message || error);
      return;
    }
    const errorContent = `
      <div class="alert alert-danger">
        <h4>Error</h4>
        <p>${escape(error.message || error)}</p>
      </div>
    `;

    try {
      const html = this.renderPage(templateName, 'Error', errorContent);
      res.status(statusCode).setHeader('Content-Type', 'text/html');
      res.send(html);
    } catch (renderError) {
      this.log.error('[HtmlServer] Error rendering error page:', renderError);
      if (!res.headersSent) {
        res.status(statusCode).send(`<h1>Error</h1><p>Failed to render error page: ${escape(renderError.message)}</p>`);
      }
    }
  }

  // Date Formatting Utility
  formatDate(dateString) {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      return `${year}-${month}`;
    } catch (error) {
      return dateString; // Return original if parsing fails
    }
  }

  // Initialize templates from directory
  loadTemplatesFromDirectory(templatesDir) {
    if (!fs.existsSync(templatesDir)) {
      this.log.warn(`Templates directory not found: ${templatesDir}`);
      return;
    }

    const templateFiles = fs.readdirSync(templatesDir).filter(file => file.endsWith('.html'));
    
    templateFiles.forEach(file => {
      const templateName = path.basename(file, '.html');
      const templatePath = path.join(templatesDir, file);
      this.loadTemplate(templateName, templatePath);
    });
  }
}

// Export singleton instance
module.exports = new HtmlServer();