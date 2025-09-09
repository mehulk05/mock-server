/**
 * STOMP Protocol Implementation
 * Shared across all WebSocket servers
 */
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

module.exports = SimpleSTOMP;