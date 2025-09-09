/**
 * Email/SMS WebSocket Server
 * Handles email and SMS messages only
 * Default port: 8081
 */
const http = require('http');
const BaseWebSocketServer = require('./common/base-websocket-server');
const EmailSmsMessageGenerator = require('./generators/email-sms-generator');
const Logger = require('./common/logger');

// Server configuration
const CONFIG = {
  port: process.env.PORT || 8081,
  serverName: 'Email-SMS-WebSocket-Server',
  logLevel: process.env.LOG_LEVEL || 'info',
  destinationPattern: /^\/user\/(\d+)\/queue\/(messages)$/,
  allowedQueues: ['messages'],
  heartbeatInterval: 30000,
  initialMessageDelay: 1000,
  messageInterval: {
    min: 10000,   // 5 seconds
    max: 15000   // 15 seconds
  },
  scenarioWeights: {
    updateExisting: 0.8,  // 80% existing
    createNew: 0.2        // 20% new
  }
};

// Create logger
const logger = new Logger(CONFIG.serverName, CONFIG.logLevel);

// Create message generator
const messageGenerator = new EmailSmsMessageGenerator(CONFIG);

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

Message Types: EMAIL, SMS
Queue: /user/{businessId}/queue/messages

Behavior:
- ${CONFIG.scenarioWeights.updateExisting * 100}% updates to existing inboxes
- ${CONFIG.scenarioWeights.createNew * 100}% new inbox creation
- Message interval: ${CONFIG.messageInterval.min/1000}s - ${CONFIG.messageInterval.max/1000}s

Existing test inboxes:
- 9763: Testtes testestes (Email)
- 9801: John Customer (Email)
- 9822: +1234567890 (SMS)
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
