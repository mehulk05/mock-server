// server-alternative.js
// Alternative implementation using ws library and custom STOMP protocol

const WebSocket = require('ws');
const http = require('http');
const crypto = require('crypto');

const PORT = process.env.PORT || 8082;
const VALID_TOKEN = 'Bearer eyJraWQiOiJybHRsNnVmQTFGSEcra2Q4aGIxY2hDa2NLTkRjVGQ3OUg0bmFhb1lBS3p3PSIsImFsZyI6IlJTMjU2In0.eyJzdWIiOiI3YTU1ZTEzYS04ZGY0LTQzNDktYmMwNi02YTdmOGQ4YThmMGIiLCJjdXN0b206cm9sZXMiOiJBZG1pbiIsImVtYWlsX3ZlcmlmaWVkIjp0cnVlLCJpc3MiOiJodHRwczpcL1wvY29nbml0by1pZHAudXMtZWFzdC0yLmFtYXpvbmF3cy5jb21cL3VzLWVhc3QtMl9lN0U0RVBuUlgiLCJjb2duaXRvOnVzZXJuYW1lIjoibWVodWwua290aGFyaUBncm93dGg5OS5jb20iLCJjdXN0b206YnVzaW5lc3NfaWQiOiIxOTY0IiwiYXVkIjoiMXBhcGw4ZTFtMWNzZ3R0bjdpM2dhMzh1bGIiLCJldmVudF9pZCI6ImRiNDQ2MGFjLTE2ZWQtNDM4My04ZWViLWI2MThkNWY4ZWUyZCIsInRva2VuX3VzZSI6ImlkIiwiYXV0aF90aW1lIjoxNzUyMjA2NzUzLCJuYW1lIjoiTWVodWwiLCJleHAiOjE3NTIyNDk5NTMsImlhdCI6MTc1MjIwNjc1MywiZmFtaWx5X25hbWUiOiJLb3RoYXJpIiwiZW1haWwiOiJtZWh1bC5rb3RoYXJpQGdyb3d0aDk5LmNvbSJ9.K-7DqH5c1MC_063ai3PbLXe8Xka6ljNiv2978hKFlldO7X5CcRQJl1MfyxsUv_MGBpkRPp9GsmvE2phrDOR1RJf3GQ85cBhOWaW6fEM6rotV4HW8-RbDyQtCLC2bHnZJlk6v5hZdLKKuaQWL8mWr3appCb_IKy0gnxdFyR_nMBzFPqITJRc_S1Lml9-x1RYVM_RgAZEDVOIu_mwRMIWVpP_WrUPie4-_yM4if__Ab5NjiDDhniv2K07VAq_xBu3EbVnIR1ccbPqWHL47cmn3WKQcz0iQQILC7CYgo2-F_j49ckjaofEoE-M54wpHrKhPl_9Gu3KniB2Z7Jk0pG4DcA';

// STOMP protocol implementation
class SimpleSTOMP {
  static commands = {
    CONNECT: 'CONNECT',
    STOMP: 'STOMP',
    CONNECTED: 'CONNECTED',
    SEND: 'SEND',
    SUBSCRIBE: 'SUBSCRIBE',
    UNSUBSCRIBE: 'UNSUBSCRIBE',
    ACK: 'ACK',
    NACK: 'NACK',
    DISCONNECT: 'DISCONNECT',
    MESSAGE: 'MESSAGE',
    RECEIPT: 'RECEIPT',
    ERROR: 'ERROR'
  };

  static parseFrame(data) {
    const lines = data.toString().split('\n');
    const command = lines[0];
    const headers = {};
    let bodyStart = 1;

    for (let i = 1; i < lines.length; i++) {
      if (lines[i] === '') {
        bodyStart = i + 1;
        break;
      }
      const [key, ...valueParts] = lines[i].split(':');
      if (key) {
        headers[key] = valueParts.join(':');
      }
    }

    const body = lines.slice(bodyStart).join('\n').replace(/\0$/, '');
    return { command, headers, body };
  }

  static createFrame(command, headers = {}, body = '') {
    let frame = command + '\n';
    
    Object.entries(headers).forEach(([key, value]) => {
      frame += `${key}:${value}\n`;
    });
    
    frame += '\n' + body + '\0';
    return frame;
  }
}

// Message templates (same as before)
const messageTemplates = [
  {
    type: 'EMAIL',
    titleTemplates: [
      'New email received from {email}',
      'Email from {email}',
      'You have a new email from {email}'
    ],
    contentTemplates: [
      'Re: {subject}',
      'Fwd: {subject}',
      '{subject}'
    ],
    emails: ['test@gmail.com', 'john.doe@company.com', 'support@example.com', 'info@business.org', 'contact@website.net'],
    subjects: ['Meeting tomorrow', 'Project update', 'Invoice attached', 'Quick question', 'Thank you', 'Follow up']
  },
  {
    type: 'SMS',
    titleTemplates: [
      'New SMS received from {phone}',
      'Text message from {phone}',
      'SMS from {phone}'
    ],
    contentTemplates: [
      'Your OTP is {otp}. Valid for 5 minutes.',
      'Appointment reminder: {appointment}',
      'Package delivered to {location}',
      '{promotional}',
      'Balance update: ${amount} {action}'
    ],
    phones: ['+913248224209', '+919876543210', '+918765432109', '+917654321098', '+916543210987'],
    otps: ['123456', '987654', '456789', '321654'],
    appointments: ['Tomorrow at 10 AM', 'Today at 3 PM', 'Next Monday at 2 PM'],
    locations: ['front door', 'reception', 'mailbox', 'security desk'],
    promotional: [
      'Signup for free demo and get $200 off on your first purchase.',
      'Limited time offer: 50% off on all items!',
      'Exclusive deal just for you. Click here to claim.',
      'Your points are expiring soon. Redeem now!'
    ],
    amounts: ['1,234.56', '567.89', '2,345.00', '890.12'],
    actions: ['credited to your account', 'debited from your account', 'pending', 'on hold']
  }
];

// Generate random message (same as before)
function generateRandomMessage(recipientId) {
  // List of inboxIds from your JSON data
  const inboxIds = [
    78505, 78337, 30720, 78564, 78338, 78557, 78335, 
    30738, 5184, 5142, 5145, 5146, 4841, 5144, 78470
  ];
  
  const template = messageTemplates[Math.floor(Math.random() * messageTemplates.length)];
  const titleTemplate = template.titleTemplates[Math.floor(Math.random() * template.titleTemplates.length)];
  const contentTemplate = template.contentTemplates[Math.floor(Math.random() * template.contentTemplates.length)];
  
  let title = titleTemplate;
  let content = contentTemplate;
  
  if (template.type === 'EMAIL') {
    const email = template.emails[Math.floor(Math.random() * template.emails.length)];
    const subject = template.subjects[Math.floor(Math.random() * template.subjects.length)];
    title = title.replace('{email}', email);
    content = content.replace('{subject}', subject);
  } else if (template.type === 'SMS') {
    const phone = template.phones[Math.floor(Math.random() * template.phones.length)];
    title = title.replace('{phone}', phone);
    
    if (content.includes('{otp}')) {
      content = content.replace('{otp}', template.otps[Math.floor(Math.random() * template.otps.length)]);
    } else if (content.includes('{appointment}')) {
      content = content.replace('{appointment}', template.appointments[Math.floor(Math.random() * template.appointments.length)]);
    } else if (content.includes('{location}')) {
      content = content.replace('{location}', template.locations[Math.floor(Math.random() * template.locations.length)]);
    } else if (content.includes('{promotional}')) {
      content = template.promotional[Math.floor(Math.random() * template.promotional.length)];
    } else if (content.includes('{amount}')) {
      content = content.replace('{amount}', template.amounts[Math.floor(Math.random() * template.amounts.length)]);
      content = content.replace('{action}', template.actions[Math.floor(Math.random() * template.actions.length)]);
    }
  }
  
  return {
    id: Math.floor(Math.random() * 900000) + 100000,
    contentId: Math.floor(Math.random() * 9000) + 1000,
    // inboxId: inboxIds[Math.floor(Math.random() * inboxIds.length)],  // Randomly select inboxId
    inboxId: 78505, // Fixed inboxId for testing
    title: title,
    content: content,
    senderId: '',
    senderName: 'SMS Fake',
    recipientId: parseInt(recipientId),
    timestamp: new Date().toISOString(),
    type: template.type,
    read: false
  };
}

// Create HTTP server
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('WebSocket STOMP Server Running');
});

// Create WebSocket server
const wss = new WebSocket.Server({ 
  server,
  path: '/ws'
});

// Client management
const clients = new Map();

wss.on('connection', (ws, req) => {
  const clientId = crypto.randomUUID();
  const clientInfo = {
    ws,
    id: clientId,
    authenticated: false,
    subscriptions: new Map(),
    heartbeatInterval: null
  };
  
  clients.set(clientId, clientInfo);
  console.log(`[${new Date().toISOString()}] WebSocket connection established: ${clientId}`);

  ws.on('message', (data) => {
    console.log('in message', data);
    try {
      const frame = SimpleSTOMP.parseFrame(data);
      console.log(`[${new Date().toISOString()}] Received ${frame.command} from ${clientId}`);
      
      switch (frame.command) {
        case SimpleSTOMP.commands.CONNECT:
        case SimpleSTOMP.commands.STOMP:
          handleConnect(clientInfo, frame);
          break;
          
        case SimpleSTOMP.commands.SUBSCRIBE:
          handleSubscribe(clientInfo, frame);
          break;
          
        case SimpleSTOMP.commands.UNSUBSCRIBE:
          handleUnsubscribe(clientInfo, frame);
          break;
          
        case SimpleSTOMP.commands.DISCONNECT:
          handleDisconnect(clientInfo);
          break;
          
        default:
          console.log(`Unknown command: ${frame.command}`);
      }
    } catch (error) {
      console.error(`Error processing message from ${clientId}:`, error);
      sendError(ws, 'Invalid STOMP frame');
    }
  });

  ws.on('close', () => {
    console.log(`[${new Date().toISOString()}] Client disconnected: ${clientId}`);
    cleanupClient(clientInfo);
    clients.delete(clientId);
  });

  ws.on('error', (error) => {
    console.error(`WebSocket error for ${clientId}:`, error);
  });

  // Send heartbeat
  ws.on('pong', () => {
    clientInfo.isAlive = true;
  });
});

function handleConnect(clientInfo, frame) {
      console.log('############', frame.headers);

    const authHeader = frame.headers.Authorization || frame.headers.authorization;
  
  if (!authHeader) {
    console.log(`Authentication failed for ${clientInfo.id}`);
    sendError(clientInfo.ws, 'Authentication failed', true);
    return;
  }
  
  clientInfo.authenticated = true;
  
  const connectedFrame = SimpleSTOMP.createFrame(
    SimpleSTOMP.commands.CONNECTED,
    {
      version: '1.2',
      'heart-beat': '10000,10000',
      server: 'WebSocket-STOMP/1.0',
      session: clientInfo.id
    }
  );
  
  clientInfo.ws.send(connectedFrame);
  console.log(`[${new Date().toISOString()}] Client authenticated: ${clientInfo.id}`);
  
  // Setup heartbeat
  clientInfo.heartbeatInterval = setInterval(() => {
    if (clientInfo.isAlive === false) {
      console.log(`Client ${clientInfo.id} failed heartbeat check`);
      cleanupClient(clientInfo);
      clientInfo.ws.terminate();
      return;
    }
    
    clientInfo.isAlive = false;
    clientInfo.ws.ping();
  }, 30000);
}

function handleSubscribe(clientInfo, frame) {
  if (!clientInfo.authenticated) {
    sendError(clientInfo.ws, 'Not authenticated');
    return;
  }
  
  const destination = frame.headers.destination;
  const id = frame.headers.id || crypto.randomUUID();
  
  console.log(`[${new Date().toISOString()}] Client ${clientInfo.id} subscribing to: ${destination}`);
  
  const topicMatch = destination.match(/^\/user\/(\d+)\/queue\/forms$/);
  
  console.log('topicMatch', topicMatch, destination);
  if (topicMatch) {
    const businessId = topicMatch[1];
    
    // Send random messages periodically
    const interval = setInterval(() => {
      if (clientInfo.ws.readyState !== WebSocket.OPEN) {
        clearInterval(interval);
        return;
      }
      
      const message = generateRandomMessage(businessId);
      const messageFrame = SimpleSTOMP.createFrame(
        SimpleSTOMP.commands.MESSAGE,
        {
          destination: destination,
          'message-id': crypto.randomUUID(),
          subscription: id,
          'content-type': 'application/json'
        },
        JSON.stringify(message)
      );
      
      setTimeout(() => {
        clientInfo.ws.send(messageFrame);

      }, 5000);
      console.log(`[${new Date().toISOString()}] Sent message to ${clientInfo.id}`);
    }, Math.random() * 10000 + 5000);
    
    clientInfo.subscriptions.set(id, { destination, interval });
    
    // Send initial message
    // const welcomeMessage = generateRandomMessage(businessId);
    // const messageFrame = SimpleSTOMP.createFrame(
    //   SimpleSTOMP.commands.MESSAGE,
    //   {
    //     destination: destination,
    //     'message-id': crypto.randomUUID(),
    //     subscription: id,
    //     'content-type': 'application/json'
    //   },
    //   JSON.stringify(welcomeMessage)
    // );
    
    // clientInfo.ws.send(messageFrame);
  }
}

function handleUnsubscribe(clientInfo, frame) {
  const id = frame.headers.id;
  const subscription = clientInfo.subscriptions.get(id);
  
  if (subscription) {
    clearInterval(subscription.interval);
    clientInfo.subscriptions.delete(id);
    console.log(`[${new Date().toISOString()}] Client ${clientInfo.id} unsubscribed from ${id}`);
  }
}

function handleDisconnect(clientInfo) {
  console.log(`[${new Date().toISOString()}] Client ${clientInfo.id} disconnecting`);
  cleanupClient(clientInfo);
  clientInfo.ws.close();
}

function cleanupClient(clientInfo) {
  // Clear all intervals
  clientInfo.subscriptions.forEach(sub => {
    if (sub.interval) {
      clearInterval(sub.interval);
    }
  });
  
  if (clientInfo.heartbeatInterval) {
    clearInterval(clientInfo.heartbeatInterval);
  }
}

function sendError(ws, message, disconnect = false) {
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

// Start server
server.listen(PORT, '0.0.0.0', () => {
  console.log(`
========================================
WebSocket STOMP Server (Native WS)
========================================
Port: ${PORT}
WebSocket URL: ws://localhost:${PORT}/ws
HTTP URL: http://localhost:${PORT}

Authentication: Required
Token: Use the provided Bearer token

Subscribe to: /user/{businessId}/queue/forms
Example: /user/1418/queue/forms

This server uses native WebSocket with STOMP protocol
========================================
  `);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n[Server] Shutting down gracefully...');
  
  clients.forEach(clientInfo => {
    cleanupClient(clientInfo);
    clientInfo.ws.close();
  });
  
  wss.close(() => {
    server.close(() => {
      console.log('[Server] Closed all connections');
      process.exit(0);
    });
  });
});