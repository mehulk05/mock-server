// forms-server.js
/**
 * Forms WebSocket Server
 * Handles form submissions (Instagram forms, contact forms, etc.)
 * Default port: 8082
 */
const http = require('http');
const BaseWebSocketServer = require('./common/base-websocket-server');
const FormsMessageGenerator = require('./generators/forms-generator');
const Logger = require('./common/logger');

// Server configuration
const CONFIG = {
  port: process.env.PORT || 8082,
  serverName: 'Forms-WebSocket-Server',
  logLevel: process.env.LOG_LEVEL || 'info',
  destinationPattern: /^\/user\/(\d+)\/queue\/(forms|forms-instagram)$/,
  allowedQueues: ['forms', 'forms-instagram'],
  heartbeatInterval: 30000,
  initialMessageDelay: 1000,
  messageInterval: {
    min: 8000,   // 5 seconds
    max: 20000   // 15 seconds
  },
  scenarioWeights: {
    updateExisting: 0.8,  // 60% existing
    createNew: 0.2      // 40% new
  }
};

// Create logger
const logger = new Logger(CONFIG.serverName, CONFIG.logLevel);

// Create message generator
const messageGenerator = new FormsMessageGenerator(CONFIG);

// Create HTTP server
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end(`${CONFIG.serverName} is running\n`);
});

// Create WebSocket server
const wsServer = new BaseWebSocketServer(CONFIG, messageGenerator, logger);
wsServer.initialize(server);

// Start server
server.listen(CONFIG.port, '0.0.0.0', () => {
  console.log(`
========================================
${CONFIG.serverName}
========================================
Port: ${CONFIG.port}
WebSocket URL: ws://localhost:${CONFIG.port}/ws

Message Types: FORM, INSTAGRAM_FORM_SUBMISSION
Queues: 
- /user/{businessId}/queue/forms
- /user/{businessId}/queue/forms-instagra

Behavior:
- ${CONFIG.scenarioWeights.updateExisting * 100}% updates to existing inboxes
- ${CONFIG.scenarioWeights.createNew * 100}% new inbox creation
- Message interval: ${CONFIG.messageInterval.min/1000}s - ${CONFIG.messageInterval.max/1000}s

Existing test inboxes:
- 9729: dddd fff (Form)
- 9845: Sarah Inquirer (LeadForm)
========================================
  `);
});

// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Received SIGINT, shutting down gracefully...');
  
  wsServer.shutdown();
  
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

// Error handling
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled rejection at:', { promise, reason });
});
