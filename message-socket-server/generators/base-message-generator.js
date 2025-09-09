// common/base-message-generator.js
/**
 * Base Message Generator Class
 * Provides common functionality for message generation
 */
const MESSAGE_DATA = require('../common/message-data');

class BaseMessageGenerator {
  constructor(config) {
    this.config = config;
    this.updateExistingWeight = config.scenarioWeights.updateExisting || 0.6;
    this.createNewWeight = config.scenarioWeights.createNew || 0.4;
  }

  /**
   * Main generation method - decides between existing and new
   */
  generate(businessId, queueType) {
    if (this.shouldUpdateExisting()) {
      return this.generateExistingInboxMessage(businessId);
    } else {
      return this.generateNewInboxMessage(businessId);
    }
  }

  /**
   * Determine if we should update existing inbox
   */
  shouldUpdateExisting() {
    return Math.random() < this.updateExistingWeight;
  }

  /**
   * Generate a unique message ID
   */
  generateMessageId() {
    return Math.floor(Math.random() * 900000) + 100000;
  }

  /**
   * Generate a new inbox ID
   */
  generateInboxId() {
    return Math.floor(Math.random() * 90000) + 10000;
  }

  /**
   * Get a random element from array
   */
  getRandomElement(array) {
    return array[Math.floor(Math.random() * array.length)];
  }

  /**
   * Select item based on weights
   */
  selectWeighted(items) {
    const random = Math.random();
    let cumulative = 0;
    
    for (const item of items) {
      cumulative += item.weight;
      if (random < cumulative) {
        return item;
      }
    }
    
    return items[items.length - 1];
  }

  /**
   * Get current timestamp
   */
  getTimestamp() {
    return new Date().toISOString();
  }

  /**
   * To be implemented by subclasses
   */
  generateExistingInboxMessage(businessId) {
    throw new Error('generateExistingInboxMessage must be implemented by subclass');
  }

  /**
   * To be implemented by subclasses
   */
  generateNewInboxMessage(businessId) {
    throw new Error('generateNewInboxMessage must be implemented by subclass');
  }
}

module.exports = BaseMessageGenerator;



