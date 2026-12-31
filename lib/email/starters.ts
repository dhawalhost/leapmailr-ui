import { type Block, type Design, docOf, newID } from './design';

/**
 * The designs people can start from. `npm run starters` writes them, with their
 * HTML and text, to a file that the server offers to every account.
 */
export interface Starter { name: string; oldName: string; about: string; category: string; subject: string; design: Design; sample: Record<string, unknown> }

type Part = Block extends infer B ? (B extends Block ? Omit<B, 'id'> : never) : never;
const design = (preheader: string, ...blocks: Part[]): Design => ({ version: 1, preheader, blocks: blocks.map((b) => ({ ...b, id: newID() }) as Block) });

const logo: Part = { type: 'logo', align: 'left' };
const title = (text: string): Part => ({ type: 'heading', doc: docOf(text), align: 'left', size: 'large' });
const text = (...lines: string[]): Part => ({ type: 'text', doc: docOf(...lines), align: 'left' });
const button = (label: string, href: string): Part => ({ type: 'button', label, href, align: 'left', wide: false });
const details = (...rows: [string, string][]): Part => ({ type: 'details', rows: rows.map(([label, value]) => ({ label, value })) });
const footer = (line: string, unsubscribe = false): Part => ({ type: 'footer', doc: docOf(line), unsubscribe });

export const starters: Starter[] = [
  {
    name: 'Welcome', oldName: 'Welcome Email - Simple', about: 'For someone who just signed up', category: 'transactional', subject: 'Welcome to {{app_name}}',
    design: design('Your account is ready', logo, title('Welcome to {{app_name}}'), text('Hi {{name|there}},', 'Your account is ready. Your dashboard is the best place to start.'),
      button('Open your dashboard', '{{dashboard_url}}'), text('If you get stuck, reply to this email.'), footer('You get this email because you created an account at {{app_name}}.')),
    sample: { app_name: 'Fern and Kiln', name: 'Asha', dashboard_url: 'https://example.com/dashboard' },
  },
  {
    name: 'Password reset', oldName: 'Password Reset', about: 'A link to choose a new password', category: 'transactional', subject: 'Reset your {{app_name}} password',
    design: design('The link works for {{expiry_hours}} hours', logo, title('Reset your password'),
      text('Hi {{name|there}},', 'Someone asked to reset the password of your {{app_name}} account. Use this link to choose a new one. It works for {{expiry_hours}} hours.'),
      button('Choose a new password', '{{reset_url}}'), text('If it wasn’t you, ignore this email. Your password stays the same.'), footer('Sent by {{app_name}}.')),
    sample: { app_name: 'Fern and Kiln', name: 'Asha', expiry_hours: '2', reset_url: 'https://example.com/reset' },
  },
  {
    name: 'Order confirmation', oldName: 'Order Confirmation', about: 'Sent right after a purchase', category: 'transactional', subject: 'Your order {{order_number}}',
    design: design('Thank you. We’ll email you again when it ships.', logo, title('We have your order'), text('Hi {{customer_name|there}},', 'Thank you for your order. We’ll email you again when it ships.'),
      { type: 'list', name: 'items', fields: [{ key: 'name', label: 'Item' }, { key: 'quantity', label: 'Quantity' }, { key: 'price', label: 'Price' }] },
      details(['Order', '{{order_number}}'], ['Date', '{{order_date}}'], ['Ship to', '{{shipping_address}}'], ['Paid with', '{{payment_method}}'], ['Total', '{{total_amount}}']),
      button('View your order', '{{order_url}}'), footer('Questions? Write to {{support_email}}. {{company_name}}')),
    sample: {
      order_number: 'FK-1042', customer_name: 'Asha', order_date: '31 December 2026', shipping_address: '14 Beach Road, Goa', payment_method: 'Visa ending in 4242', total_amount: '₹3,050',
      order_url: 'https://example.com/orders/1042', support_email: 'help@example.com', company_name: 'Fern and Kiln',
      items: [{ name: 'Speckled mug', quantity: '4', price: '₹2,400' }, { name: 'Gift wrap', quantity: '1', price: '₹650' }],
    },
  },
  {
    name: 'Team invitation', oldName: 'Team Invitation', about: 'Asks someone to join a workspace', category: 'notification', subject: '{{inviter_name}} invited you to {{workspace_name}}',
    design: design('', logo, title('Join {{workspace_name}}'),
      text('{{inviter_name}} ({{inviter_email}}) invited you to work together in {{workspace_name}} on {{app_name}}. Your role will be {{role}}.'),
      button('Accept invitation', '{{invitation_url}}'), text('The invitation ends in {{expiry_days}} days. If you don’t know {{inviter_name}}, ignore this email.'), footer('Sent by {{app_name}}.')),
    sample: { inviter_name: 'Mara Lind', inviter_email: 'mara@example.com', workspace_name: 'Studio', app_name: 'Fern and Kiln', role: 'editor', invitation_url: 'https://example.com/join', expiry_days: '7' },
  },
  {
    name: 'Newsletter', oldName: 'Newsletter - Modern', about: 'A main story and two short ones', category: 'newsletter', subject: '{{newsletter_title}}, {{month}}',
    design: design('{{featured_title}}', logo, title('{{featured_title}}'), text('{{featured_content}}'), button('Read more', '{{featured_url}}'), { type: 'divider' },
      { type: 'columns', cells: [
        [{ id: newID(), type: 'heading', doc: docOf('First short story'), align: 'left', size: 'small' }, { id: newID(), type: 'text', doc: docOf('A few lines about it.'), align: 'left' }],
        [{ id: newID(), type: 'heading', doc: docOf('Second short story'), align: 'left', size: 'small' }, { id: newID(), type: 'text', doc: docOf('A few lines about it.'), align: 'left' }],
      ] },
      footer('{{newsletter_title}}, {{month}}.', true)),
    sample: { newsletter_title: 'Notes from the kiln', month: 'January', featured_title: 'Why the new glaze is green', featured_content: 'We changed one oxide, and everything we knew about the kiln changed with it.', featured_url: 'https://example.com/glaze', },
  },
  {
    name: 'Contact form message', oldName: 'Simple Contact Form', about: 'Sends you what a visitor wrote', category: 'contact_form', subject: 'Message from {{name}}',
    design: design('', title('Message from {{name}}'), text('{{message}}'), details(['Email', '{{email}}']), footer('Sent from the contact form on your website.')),
    sample: { name: 'Asha Rao', message: 'Do you ship to Goa?', email: 'asha@example.com' },
  },
  {
    name: 'Business inquiry', oldName: 'Business Contact Form', about: 'A contact form with company and phone', category: 'contact_form', subject: 'Inquiry from {{company}}',
    design: design('', title('Inquiry from {{company}}'), text('{{message}}'), details(['Name', '{{name}}'], ['Company', '{{company}}'], ['Email', '{{email}}'], ['Phone', '{{phone}}']), footer('Sent from the contact form on your website.')),
    sample: { company: 'Tidepool Books', message: 'Could you make 40 mugs with our logo?', name: 'Leo Park', email: 'leo@example.com', phone: '+91 98765 43210' },
  },
  {
    name: 'Message received', oldName: 'Thank You - Auto Reply', about: 'Tells people you got their message', category: 'auto_reply', subject: 'We got your message',
    design: design('We usually reply within {{response_time}} hours', logo, title('We got your message'),
      text('Hi {{name|there}},', 'Thank you for writing to {{company_name}}. We usually reply within {{response_time}} hours.', 'If you forgot something, reply to this email.'), footer('{{company_name}}')),
    sample: { name: 'Asha', company_name: 'Fern and Kiln', response_time: '24' },
  },
];
