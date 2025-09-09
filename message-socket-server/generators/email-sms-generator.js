// ===================================================================

// generators/email-sms-generator.js
/**
 * Email/SMS Message Generator
 * Generates messages for email and SMS channels
 */
const BaseMessageGenerator = require('./base-message-generator');
const MESSAGE_DATA = require('../common/message-data');

class EmailSmsMessageGenerator extends BaseMessageGenerator {
  constructor(config) {
    super(config);
    this.existingInboxes = MESSAGE_DATA.existingInboxes.emailSms;
    this.variations = MESSAGE_DATA.variations;
    this.templates = {
      email: MESSAGE_DATA.templates.email,
      sms: MESSAGE_DATA.templates.sms
    };
  }

  generateExistingInboxMessage(businessId) {
    const inbox = this.getRandomElement(this.existingInboxes);
    const variation = this.selectWeighted(this.variations);
    const messageId = this.generateMessageId();
    const timestamp = this.getTimestamp();
    
    return {
      // Core message fields for WebSocket
      id: messageId,
      contentId: Math.floor(Math.random() * 9000) + 1000,
      inboxId: inbox.inboxId,
      title: `Message from ${inbox.fullName}`,
      content: inbox.baseDescription + variation.suffix,
      senderId: inbox.messageType === 'email' ? inbox.email : inbox.contactNumber,
      senderName: inbox.fullName,
      recipientId: parseInt(businessId),
      timestamp: timestamp,
      type: inbox.messageType.toUpperCase(),
      read: Math.random() > 0.3,
      
      // Additional fields for UI compatibility
      fullName: inbox.fullName,
      email: inbox.email,
      status: inbox.status,
      leadId: inbox.leadId,
      contactNumber: inbox.contactNumber,
      lastMessage: {
        type: inbox.messageType,
        data: {
          messageId: messageId,
          description: inbox.baseDescription + variation.suffix,
          isReceived: Math.random() > 0.5,
          subject: inbox.messageType === 'email' ? inbox.baseDescription : null,
          messageType: null,
          mediaDataList: null
        },
        formType: inbox.formType,
        timestamp: timestamp
      },
      isMessageRead: Math.random() > 0.3
    };
  }

  generateNewInboxMessage(businessId) {
    const isEmail = Math.random() > 0.5;
    const inboxId = this.generateInboxId();
    const messageId = this.generateMessageId();
    const timestamp = this.getTimestamp();
    
    if (isEmail) {
      return this.generateNewEmailMessage(inboxId, messageId, timestamp, businessId);
    } else {
      return this.generateNewSmsMessage(inboxId, messageId, timestamp, businessId);
    }
  }

  generateNewEmailMessage(inboxId, messageId, timestamp, businessId) {
    const sender = this.getRandomElement(this.templates.email.senders);
    const subject = this.getRandomElement(this.templates.email.subjects);
    
    return {
      // Core fields
      id: messageId,
      contentId: Math.floor(Math.random() * 9000) + 1000,
      inboxId: inboxId,
      title: `New email from ${sender.email}`,
      content: subject,
      senderId: sender.email,
      senderName: sender.name,
      recipientId: parseInt(businessId),
      timestamp: timestamp,
      type: 'EMAIL',
      read: false,
      
      // UI fields
      fullName: sender.name,
      email: sender.email,
      status: "NEW",
      leadId: Math.floor(Math.random() * 900000) + 100000,
      contactNumber: Math.floor(Math.random() * 9000000000) + 1000000000 + '',
      lastMessage: {
        type: 'email',
        data: {
          messageId: messageId,
          description: subject,
          isReceived: true,
          subject: subject,
          messageType: null,
          mediaDataList: null
        },
        formType: 'Email',
        timestamp: timestamp
      },
      isMessageRead: false
    };
  }

  generateNewSmsMessage(inboxId, messageId, timestamp, businessId) {
    const phone = this.getRandomElement(this.templates.sms.phones);
    const message = this.getRandomElement(this.templates.sms.messages);
    
    return {
      // Core fields
      id: messageId,
      contentId: Math.floor(Math.random() * 9000) + 1000,
      inboxId: inboxId,
      title: `New SMS from ${phone}`,
      content: message,
      senderId: phone,
      senderName: phone,
      recipientId: parseInt(businessId),
      timestamp: timestamp,
      type: 'SMS',
      read: false,
      
      // UI fields
      fullName: phone,
      email: `sms_${phone.replace(/[^0-9]/g, '')}@sms.gateway`,
      status: "NEW",
      leadId: Math.floor(Math.random() * 900000) + 100000,
      contactNumber: phone,
      lastMessage: {
        type: 'sms',
        data: {
          messageId: messageId,
          description: message,
          isReceived: true,
          subject: null,
          messageType: null,
          mediaDataList: null
        },
        formType: 'SMS',
        timestamp: timestamp
      },
      isMessageRead: false
    };
  }
}

module.exports = EmailSmsMessageGenerator;