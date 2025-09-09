// ===================================================================

// generators/forms-generator.js
/**
 * Forms Message Generator
 * Generates messages for form submissions (Instagram forms, etc.)
 */
const BaseMessageGenerator = require('./base-message-generator');
const MESSAGE_DATA = require('../common/message-data');

class FormsMessageGenerator extends BaseMessageGenerator {
  constructor(config) {
    super(config);
    this.existingInboxes = MESSAGE_DATA.existingInboxes.forms;
    this.variations = MESSAGE_DATA.variations;
    this.templates = MESSAGE_DATA.templates.forms;
  }

  generateExistingInboxMessage(businessId) {
    const inbox = this.getRandomElement(this.existingInboxes);
    const variation = this.selectWeighted(this.variations);
    const messageId = this.generateMessageId();
    const timestamp = this.getTimestamp();
    
    return {
      // Core fields
      id: messageId,
      contentId: Math.floor(Math.random() * 9000) + 1000,
      inboxId: inbox.inboxId,
      title: `Form update from ${inbox.fullName}`,
      content: inbox.baseDescription + variation.suffix,
      senderId: '',
      senderName: inbox.fullName,
      recipientId: parseInt(businessId),
      timestamp: timestamp,
      type: 'FORM',
      read: Math.random() > 0.3,
      
      // UI fields
      fullName: inbox.fullName,
      email: inbox.email,
      status: inbox.status,
      leadId: inbox.leadId,
      contactNumber: inbox.contactNumber,
      lastMessage: {
        type: 'forms',
        data: {
          messageId: messageId,
          description: inbox.baseDescription + variation.suffix,
          isReceived: Math.random() > 0.5,
          subject: null,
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
    const inboxId = this.generateInboxId();
    const messageId = this.generateMessageId();
    const timestamp = this.getTimestamp();
    
    const name = this.getRandomElement(this.templates.names);
    const email = this.getRandomElement(this.templates.emails);
    const message = this.getRandomElement(this.templates.messages);
    const formType = this.getRandomElement(this.templates.formTypes);
    
    return {
      // Core fields
      id: messageId,
      contentId: Math.floor(Math.random() * 9000) + 1000,
      inboxId: inboxId,
      title: `New ${formType} submission from ${name}`,
      content: message,
      senderId: '',
      senderName: name,
      recipientId: parseInt(businessId),
      timestamp: timestamp,
      type: 'INSTAGRAM_FORM_SUBMISSION',
      read: false,
      
      // UI fields
      fullName: name,
      email: email,
      status: "NEW",
      leadId: Math.floor(Math.random() * 900000) + 100000,
      contactNumber: Math.floor(Math.random() * 9000000000) + 1000000000 + '',
      lastMessage: {
        type: 'forms',
        data: {
          messageId: messageId,
          description: message,
          isReceived: true,
          subject: null,
          messageType: null,
          mediaDataList: null
        },
        formType: formType,
        timestamp: timestamp
      },
      isMessageRead: false,
      
      // Form-specific data
      formId: Math.floor(Math.random() * 9000) + 1000,
      formName: formType,
      data: {
        name: name,
        email: email,
        phone: Math.floor(Math.random() * 9000000000) + 1000000000 + '',
        message: message
      },
      source: 'Instagram',
      status: 'NEW'
    };
  }
}

module.exports = FormsMessageGenerator;