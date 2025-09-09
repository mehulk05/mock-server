// ===================================================================

// common/base-websocket-server.js
/**
 * Base WebSocket Server Class
 * Provides common WebSocket functionality
 */
const WebSocket = require('ws');
const crypto = require('crypto');
const SimpleSTOMP = require('./stomp-protocol');

class BaseWebSocketServer {
  constructor(config, messageGenerator, logger) {
    this.config = config;
    this.messageGenerator = messageGenerator;
    this.logger = logger;
    this.clients = new Map();
    this.wss = null;
  }

  initialize(server) {
    this.wss = new WebSocket.Server({ 
      server,
      path: '/ws'
    });

    this.wss.on('connection', (ws, req) => {
      this.handleConnection(ws, req);
    });

    this.logger.info('WebSocket server initialized');
  }

  handleConnection(ws, req) {
    const clientId = crypto.randomUUID();
    const clientInfo = {
      ws,
      id: clientId,
      authenticated: false,
      subscriptions: new Map(),
      heartbeatInterval: null,
      isAlive: true
    };
    
    this.clients.set(clientId, clientInfo);
    this.logger.info(`Client connected: ${clientId}`);

    ws.on('message', (data) => {
      this.handleMessage(clientInfo, data);
    });

    ws.on('close', () => {
      this.logger.info(`Client disconnected: ${clientId}`);
      this.cleanupClient(clientInfo);
      this.clients.delete(clientId);
    });

    ws.on('error', (error) => {
      this.logger.error(`WebSocket error for ${clientId}`, error);
    });

    ws.on('pong', () => {
      clientInfo.isAlive = true;
    });
  }

  handleMessage(clientInfo, data) {
    try {
      const frame = SimpleSTOMP.parseFrame(data);
      this.logger.debug(`Received ${frame.command} from ${clientInfo.id}`, frame.headers);
      
      switch (frame.command) {
        case SimpleSTOMP.commands.CONNECT:
        case SimpleSTOMP.commands.STOMP:
          this.handleConnect(clientInfo, frame);
          break;
          
        case SimpleSTOMP.commands.SUBSCRIBE:
          this.handleSubscribe(clientInfo, frame);
          break;
          
        case SimpleSTOMP.commands.UNSUBSCRIBE:
          this.handleUnsubscribe(clientInfo, frame);
          break;
          
        case SimpleSTOMP.commands.DISCONNECT:
          this.handleDisconnect(clientInfo);
          break;
          
        default:
          this.logger.debug(`Unknown command: ${frame.command}`);
      }
    } catch (error) {
      this.logger.error(`Error processing message from ${clientInfo.id}:`, error);
      this.sendError(clientInfo.ws, 'Invalid STOMP frame');
    }
  }

  handleConnect(clientInfo, frame) {
    const authHeader = frame.headers.Authorization || frame.headers.authorization;
    
    if (!authHeader) {
      this.logger.info(`Authentication failed for ${clientInfo.id} - no auth header`);
      this.sendError(clientInfo.ws, 'Authentication failed', true);
      return;
    }
    
    clientInfo.authenticated = true;
    
    const connectedFrame = SimpleSTOMP.createFrame(
      SimpleSTOMP.commands.CONNECTED,
      {
        version: '1.2',
        'heart-beat': '10000,10000',
        server: `${this.config.serverName}/1.0`,
        session: clientInfo.id
      }
    );
    
    clientInfo.ws.send(connectedFrame);
    this.logger.info(`Client authenticated: ${clientInfo.id}`);
    
    // Setup heartbeat
    clientInfo.heartbeatInterval = setInterval(() => {
      if (!clientInfo.isAlive) {
        this.logger.info(`Client ${clientInfo.id} failed heartbeat check`);
        this.cleanupClient(clientInfo);
        clientInfo.ws.terminate();
        return;
      }
      
      clientInfo.isAlive = false;
      clientInfo.ws.ping();
    }, this.config.heartbeatInterval || 30000);
  }

  handleSubscribe(clientInfo, frame) {
    if (!clientInfo.authenticated) {
      this.sendError(clientInfo.ws, 'Not authenticated');
      return;
    }
    
    const destination = frame.headers.destination;
    const id = frame.headers.id || crypto.randomUUID();
    
    this.logger.info(`Client ${clientInfo.id} subscribing to: ${destination}`);
    
    // Extract business ID and queue type
    const topicMatch = destination.match(this.config.destinationPattern);
    
    if (topicMatch) {
      const businessId = topicMatch[1];
      const queueType = topicMatch[2];
      
      // Validate queue type
      if (!this.config.allowedQueues.includes(queueType)) {
        this.logger.error(`Invalid queue type: ${queueType}`);
        this.sendError(clientInfo.ws, `Invalid queue type: ${queueType}`);
        return;
      }
      
      // Send initial message
      setTimeout(() => {
        this.sendMessage(clientInfo, id, destination, businessId, queueType);
      }, this.config.initialMessageDelay || 1000);
      
      // Setup periodic messages
      const interval = setInterval(() => {
        if (clientInfo.ws.readyState !== WebSocket.OPEN) {
          clearInterval(interval);
          return;
        }
        
        this.sendMessage(clientInfo, id, destination, businessId, queueType);
      }, this.getRandomInterval());
      
      clientInfo.subscriptions.set(id, { destination, interval, queueType });
    } else {
      this.logger.error(`Invalid destination format: ${destination}`);
      this.sendError(clientInfo.ws, `Invalid destination format: ${destination}`);
    }
  }

  sendMessage(clientInfo, subscriptionId, destination, businessId, queueType) {
    const message = this.messageGenerator.generate(businessId, queueType);
    const messageFrame = SimpleSTOMP.createFrame(
      SimpleSTOMP.commands.MESSAGE,
      {
        destination: destination,
        'message-id': crypto.randomUUID(),
        subscription: subscriptionId,
        'content-type': 'application/json'
      },
      JSON.stringify(message)
    );
    
    clientInfo.ws.send(messageFrame);
    this.logger.info(`Sent message`, {
      clientId: clientInfo.id,
      inboxId: message.inboxId,
      type: message.type || queueType
    });
  }

  handleUnsubscribe(clientInfo, frame) {
    const id = frame.headers.id;
    const subscription = clientInfo.subscriptions.get(id);
    
    if (subscription) {
      clearInterval(subscription.interval);
      clientInfo.subscriptions.delete(id);
      this.logger.info(`Client ${clientInfo.id} unsubscribed from ${id}`);
    }
  }

  handleDisconnect(clientInfo) {
    this.logger.info(`Client ${clientInfo.id} disconnecting`);
    this.cleanupClient(clientInfo);
    clientInfo.ws.close();
  }

  cleanupClient(clientInfo) {
    clientInfo.subscriptions.forEach(sub => {
      if (sub.interval) {
        clearInterval(sub.interval);
      }
    });
    
    if (clientInfo.heartbeatInterval) {
      clearInterval(clientInfo.heartbeatInterval);
    }
  }

  sendError(ws, message, disconnect = false) {
    const errorFrame = SimpleSTOMP.createFrame(
      SimpleSTOMP.commands.ERROR,
      {
        message: message,
        'content-type': 'text/plain'
      },
      message
    );
    
    ws.send(errorFrame);
    
    if (disconnect) {
      ws.close();
    }
  }

  getRandomInterval() {
    const min = this.config.messageInterval.min || 5000;
    const max = this.config.messageInterval.max || 15000;
    return Math.random() * (max - min) + min;
  }

  shutdown() {
    this.logger.info('Shutting down server...');
    
    this.clients.forEach(clientInfo => {
      this.cleanupClient(clientInfo);
      clientInfo.ws.close();
    });
    
    if (this.wss) {
      this.wss.close();
    }
  }
}

module.exports = BaseWebSocketServer;