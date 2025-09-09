// server.js
const http = require('http');
const sockjs = require('sockjs');

// Configuration
const PORT = process.env.PORT || 8082;
const VALID_TOKEN = 'Bearer eyJraWQiOiJybHRsNnVmQTFGSEcra2Q4aGIxY2hDa2NLTkRjVGQ3OUg0bmFhb1lBS3p3PSIsImFsZyI6IlJTMjU2In0.eyJzdWIiOiI3YTU1ZTEzYS04ZGY0LTQzNDktYmMwNi02YTdmOGQ4YThmMGIiLCJjdXN0b206cm9sZXMiOiJBZG1pbiIsImVtYWlsX3ZlcmlmaWVkIjp0cnVlLCJpc3MiOiJodHRwczpcL1wvY29nbml0by1pZHAudXMtZWFzdC0yLmFtYXpvbmF3cy5jb21cL3VzLWVhc3QtMl9lN0U0RVBuUlgiLCJjb2duaXRvOnVzZXJuYW1lIjoibWVodWwua290aGFyaUBncm93dGg5OS5jb20iLCJjdXN0b206YnVzaW5lc3NfaWQiOiIxOTY0IiwiYXVkIjoiMXBhcGw4ZTFtMWNzZ3R0bjdpM2dhMzh1bGIiLCJldmVudF9pZCI6ImRiNDQ2MGFjLTE2ZWQtNDM4My04ZWViLWI2MThkNWY4ZWUyZCIsInRva2VuX3VzZSI6ImlkIiwiYXV0aF90aW1lIjoxNzUyMjA2NzUzLCJuYW1lIjoiTWVodWwiLCJleHAiOjE3NTIyNDk5NTMsImlhdCI6MTc1MjIwNjc1MywiZmFtaWx5X25hbWUiOiJLb3RoYXJpIiwiZW1haWwiOiJtZWh1bC5rb3RoYXJpQGdyb3d0aDk5LmNvbSJ9.K-7DqH5c1MC_063ai3PbLXe8Xka6ljNiv2978hKFlldO7X5CcRQJl1MfyxsUv_MGBpkRPp9GsmvE2phrDOR1RJf3GQ85cBhOWaW6fEM6rotV4HW8-RbDyQtCLC2bHnZJlk6v5hZdLKKuaQWL8mWr3appCb_IKy0gnxdFyR_nMBzFPqITJRc_S1Lml9-x1RYVM_RgAZEDVOIu_mwRMIWVpP_WrUPie4-_yM4if__Ab5NjiDDhniv2K07VAq_xBu3EbVnIR1ccbPqWHL47cmn3WKQcz0iQQILC7CYgo2-F_j49ckjaofEoE-M54wpHrKhPl_9Gu3KniB2Z7Jk0pG4DcA';

// Message templates
const emailTemplates = {
  titles: [
    'New email received from {email}',
    'Email from {email}',
    'You have a new email from {email}'
  ],
  contents: [
    'Re: {subject}',
    'Fwd: {subject}',
    '{subject}'
  ],
  emails: ['test@gmail.com', 'john.doe@company.com', 'support@example.com', 'info@business.org', 'contact@website.net'],
  subjects: ['Reply for the test email', 'Meeting tomorrow', 'Project update', 'Invoice attached', 'Quick question', 'Thank you', 'Follow up']
};

const smsTemplates = {
  titles: [
    'New SMS received from {phone}',
    'Text message from {phone}',
    'SMS from {phone}'
  ],
  contents: [
    'Your OTP is {otp}. Valid for 5 minutes.',
    'Appointment reminder: {appointment}',
    'Package delivered to {location}',
    'Signup for free demo and get $200 off on your first purchase.',
    'Limited time offer: 50% off on all items!',
    'Exclusive deal just for you. Click here to claim.',
    'Your points are expiring soon. Redeem now!',
    'Balance update: ${amount} {action}'
  ],
  phones: ['+913248224209', '+919876543210', '+918765432109', '+917654321098', '+916543210987'],
  otps: ['123456', '987654', '456789', '321654'],
  appointments: ['Tomorrow at 10 AM', 'Today at 3 PM', 'Next Monday at 2 PM'],
  locations: ['front door', 'reception', 'mailbox', 'security desk'],
  amounts: ['1,234.56', '567.89', '2,345.00', '890.12'],
  actions: ['credited to your account', 'debited from your account', 'pending', 'on hold']
};

// Connected clients tracking
const connectedClients = new Map();

// Generate random message
function generateRandomMessage(recipientId) {
  const messageType = Math.random() < 0.5 ? 'EMAIL' : 'SMS';
  const timestamp = new Date().toISOString();
  
  let title, content;
  
  if (messageType === 'EMAIL') {
    const titleTemplate = emailTemplates.titles[Math.floor(Math.random() * emailTemplates.titles.length)];
    const contentTemplate = emailTemplates.contents[Math.floor(Math.random() * emailTemplates.contents.length)];
    const email = emailTemplates.emails[Math.floor(Math.random() * emailTemplates.emails.length)];
    const subject = emailTemplates.subjects[Math.floor(Math.random() * emailTemplates.subjects.length)];
    
    title = titleTemplate.replace('{email}', email);
    content = contentTemplate.replace('{subject}', subject);
  } else {
    const titleTemplate = smsTemplates.titles[Math.floor(Math.random() * smsTemplates.titles.length)];
    const contentTemplate = smsTemplates.contents[Math.floor(Math.random() * smsTemplates.contents.length)];
    const phone = smsTemplates.phones[Math.floor(Math.random() * smsTemplates.phones.length)];
    
    title = titleTemplate.replace('{phone}', phone);
    content = contentTemplate;
    
    // Replace SMS placeholders
    if (content.includes('{otp}')) {
      content = content.replace('{otp}', smsTemplates.otps[Math.floor(Math.random() * smsTemplates.otps.length)]);
    }
    if (content.includes('{appointment}')) {
      content = content.replace('{appointment}', smsTemplates.appointments[Math.floor(Math.random() * smsTemplates.appointments.length)]);
    }
    if (content.includes('{location}')) {
      content = content.replace('{location}', smsTemplates.locations[Math.floor(Math.random() * smsTemplates.locations.length)]);
    }
    if (content.includes('{amount}')) {
      content = content.replace('{amount}', smsTemplates.amounts[Math.floor(Math.random() * smsTemplates.amounts.length)]);
      content = content.replace('{action}', smsTemplates.actions[Math.floor(Math.random() * smsTemplates.actions.length)]);
    }
  }
  
  return {
    id: Math.floor(Math.random() * 900000) + 100000,
    contentId: Math.floor(Math.random() * 9000) + 1000,
    title: title,
    content: content,
    senderId: '',
    senderName: 'System',
    recipientId: parseInt(recipientId),
    timestamp: timestamp,
    type: messageType,
    read: false
  };
}

// Create HTTP server
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('SockJS WebSocket Server is running\n');
});

// Create SockJS server
const sockjsServer = sockjs.createServer({
  sockjs_url: 'https://cdnjs.cloudflare.com/ajax/libs/sockjs-client/1.6.1/sockjs.min.js',
  heartbeat_delay: 25000,
  disconnect_delay: 5000,
  log: function(severity, message) {
    if (severity !== 'debug') {
      console.log(`[SockJS ${severity}]`, message);
    }
  }
});

// Handle SockJS connections
sockjsServer.on('connection', function(conn) {
  const connectionId = conn.id;
  console.log(`[${new Date().toISOString()}] Client connected: ${connectionId}`);
  
  // Initialize client state
  const clientState = {
    authenticated: false,
    businessId: null,
    messageInterval: null
  };
  
  connectedClients.set(connectionId, clientState);
  
  // Handle messages from client
  conn.on('data', function(message) {
    try {
      // Try to parse as JSON, but handle non-JSON messages gracefully
      let data;
      try {
        data = JSON.parse(message);
      } catch (e) {
        // If not JSON, treat as plain text command
        const trimmed = message.trim();
        if (trimmed.startsWith('CONNECT')) {
          // Handle STOMP-like connect
          const authMatch = trimmed.match(/Authorization:([^\n\r]+)/);
          if (authMatch) {
            const token = authMatch[1].trim();
            if (token) {
              clientState.authenticated = true;
              conn.write('CONNECTED\n\n');
              console.log(`[${new Date().toISOString()}] Authentication successful for ${connectionId}`);
            } else {
              console.log(`[${new Date().toISOString()}] Authentication failed for ${connectionId}`);
              conn.close();
            }
          }
          return;
        } else if (trimmed.startsWith('SUBSCRIBE')) {
          // Handle STOMP-like subscribe
          const topicMatch = trimmed.match(/destination:\/user\/(\d+)\/queue\/messages/);
          if (topicMatch && clientState.authenticated) {
            const businessId = topicMatch[1];
            startMessageEmission(conn, connectionId, businessId);
          }
          return;
        } else {
          // Unknown message format, ignore
          console.log(`[${new Date().toISOString()}] Received non-JSON message from ${connectionId}: ${trimmed.substring(0, 100)}...`);
          return;
        }
      }
      
      // Handle JSON messages
      switch (data.type) {
        case 'auth':
          if (data.token === VALID_TOKEN) {
            clientState.authenticated = true;
            conn.write(JSON.stringify({ type: 'auth_success' }));
            console.log(`[${new Date().toISOString()}] Authentication successful for ${connectionId}`);
          } else {
            console.log(`[${new Date().toISOString()}] Authentication failed for ${connectionId}`);
            conn.close();
          }
          break;
          
        case 'subscribe':
          if (clientState.authenticated && data.businessId) {
            startMessageEmission(conn, connectionId, data.businessId);
          }
          break;
          
        default:
          console.log(`[${new Date().toISOString()}] Unknown message type from ${connectionId}:`, data.type);
      }
    } catch (error) {
      console.error(`[${new Date().toISOString()}] Error processing message from ${connectionId}:`, error.message);
      // Don't close connection on error, just log it
    }
  });
  
  // Handle connection close
  conn.on('close', function() {
    console.log(`[${new Date().toISOString()}] Client disconnected: ${connectionId}`);
    
    // Clean up interval
    if (clientState.messageInterval) {
      clearInterval(clientState.messageInterval);
    }
    
    // Remove from connected clients
    connectedClients.delete(connectionId);
  });
  
  // Auto-start message emission for testing (remove if not needed)
  // This will start sending messages immediately after connection
  setTimeout(() => {
    if (conn.readyState === 1) {
      clientState.authenticated = true;
      startMessageEmission(conn, connectionId, '1418');
    }
  }, 1000);
});

// Start message emission for a client
function startMessageEmission(conn, connectionId, businessId) {
  const clientState = connectedClients.get(connectionId);
  if (!clientState) return;
  
  // Clear existing interval if any
  if (clientState.messageInterval) {
    clearInterval(clientState.messageInterval);
  }
  
  clientState.businessId = businessId;
  console.log(`[${new Date().toISOString()}] Starting message emission for ${connectionId}, business: ${businessId}`);
  
  // Send first message immediately
  const welcomeMessage = generateRandomMessage(businessId);
  conn.write(JSON.stringify(welcomeMessage));
  console.log(`[${new Date().toISOString()}] Sent welcome message to ${connectionId}: ${welcomeMessage.type} - ${welcomeMessage.title}`);
  
  // Start interval for subsequent messages
  clientState.messageInterval = setInterval(() => {
    if (conn.readyState === 1) {
      const message = generateRandomMessage(businessId);
      conn.write(JSON.stringify(message));
      console.log(`[${new Date().toISOString()}] Sent message to ${connectionId}: ${message.type} - ${message.title}`);
    } else {
      clearInterval(clientState.messageInterval);
      clientState.messageInterval = null;
    }
  }, Math.random() * 10000 + 5000); // Random interval between 5-15 seconds
}

// Install SockJS server
sockjsServer.installHandlers(server, { prefix: '/ws' });

// Start server
server.listen(PORT, '0.0.0.0', function() {
  console.log(`
========================================
SockJS WebSocket Server Started
========================================
Port: ${PORT}
WebSocket URL: ws://localhost:${PORT}/ws
Server URL: http://localhost:${PORT}

Features:
- Auto-starts message emission on connection
- Supports both JSON and STOMP-like messages
- Generates random EMAIL and SMS messages
- Authentication with Bearer token

Connected clients: ${connectedClients.size}
========================================
  `);
});

// Graceful shutdown
process.on('SIGINT', function() {
  console.log('\n[Server] Shutting down gracefully...');
  
  // Clear all intervals
  connectedClients.forEach(clientState => {
    if (clientState.messageInterval) {
      clearInterval(clientState.messageInterval);
    }
  });
  
  server.close(function() {
    console.log('[Server] Closed all connections');
    process.exit(0);
  });
});

// Handle errors
process.on('uncaughtException', function(error) {
  console.error('[Server] Uncaught exception:', error);
});

process.on('unhandledRejection', function(reason, promise) {
  console.error('[Server] Unhandled rejection at:', promise, 'reason:', reason);
});

// Periodic status logging
setInterval(() => {
  const activeConnections = connectedClients.size;
  if (activeConnections > 0) {
    console.log(`[${new Date().toISOString()}] Active connections: ${activeConnections}`);
  }
}, 60000); // Log every minute