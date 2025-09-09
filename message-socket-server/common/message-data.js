/**
 * Shared Message Data Repository
 * Contains existing inbox data and templates
 */
const MESSAGE_DATA = {
  existingInboxes: {
    emailSms: [
      {
        inboxId: 9763,
        fullName: "Testtes testestes",
        email: "pptest@gmail.com",
        status: "NEW",
        leadId: 317117,
        contactNumber: "8888765",
        baseDescription: "hi from sms and email",
        messageType: "email",
        formType: "ChatBot"
      },
      {
        inboxId: 9801,
        fullName: "John Customer",
        email: "john@example.com",
        status: "ACTIVE",
        leadId: 318455,
        contactNumber: "5551234567",
        baseDescription: "Question about order status",
        messageType: "email",
        formType: "Support"
      },
      {
        inboxId: 9822,
        fullName: "+1234567890",
        email: "sms_1234567890@gateway.com",
        status: "NEW",
        leadId: 318789,
        contactNumber: "+1234567890",
        baseDescription: "Appointment reminder",
        messageType: "sms",
        formType: "SMS"
      }
    ],
    forms: [
      {
        inboxId: 9729,
        fullName: "dddd fff",
        email: "ddf@yopmail.com",
        status: "JUNK",
        leadId: 316311,
        contactNumber: "1111111111",
        baseDescription: "Hi from forms",
        messageType: "forms",
        formType: "Form"
      },
      {
        inboxId: 9845,
        fullName: "Sarah Inquirer",
        email: "sarah@business.com",
        status: "NEW",
        leadId: 319234,
        contactNumber: "9998887777",
        baseDescription: "Interested in services",
        messageType: "forms",
        formType: "LeadForm"
      }
    ]
  },
  
  variations: [
    { suffix: ' - Updated', weight: 0.2 },
    { suffix: ' - New message', weight: 0.2 },
    { suffix: ' - Reply received', weight: 0.2 },
    { suffix: ' - Follow up', weight: 0.2 },
    { suffix: '', weight: 0.2 }
  ],
  
  templates: {
    email: {
      senders: [
        { name: 'Customer Support', email: 'support@company.com' },
        { name: 'Sales Team', email: 'sales@business.com' },
        { name: 'Marketing', email: 'marketing@corp.com' }
      ],
      subjects: [
        'Order confirmation #12345',
        'Your inquiry has been received',
        'Meeting scheduled for tomorrow',
        'Invoice attached - Due in 30 days',
        'Welcome to our service!'
      ]
    },
    sms: {
      phones: ['+1234567890', '+9876543210', '+5555551234'],
      messages: [
        'Your verification code is 123456',
        'Package delivered to your doorstep',
        'Appointment confirmed for tomorrow at 2 PM',
        'Payment of $99.99 received. Thank you!'
      ]
    },
    forms: {
      names: ['Alice Johnson', 'Bob Smith', 'Carol White', 'David Brown'],
      emails: ['alice@test.com', 'bob@demo.com', 'carol@example.org', 'david@mail.com'],
      messages: [
        'I would like more information about your pricing',
        'Can you help me with a custom solution?',
        'Interested in scheduling a demo',
        'Need support with my account'
      ],
      formTypes: ['Contact Form', 'Lead Form', 'Support Request', 'Demo Request']
    }
  }
};

module.exports = MESSAGE_DATA;