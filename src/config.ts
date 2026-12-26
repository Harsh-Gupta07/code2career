/** Every fact on the page lives here. Leave a value empty and the page omits it. */
export const config = {
  batch: 'Code2Career',
  programme: 'Premium Full Stack and AI career programme',
  academy: 'Sharma Computer Academy',
  brand: 'SCALive',
  city: 'Bhopal',
  site: 'https://scalive.in',
  siteLabel: 'scalive.in',
  fee: 30000,
  earlyFee: 27000,
  seatsMin: 25,
  seatsMax: 30,
  hours: 490,
  hoursPerDay: 2,
  months: 7,
  phone: '+91 73148 53128',
  email: 'info@scalive.in',
  address: 'H-33, Sector A, opposite Ajanta Complex, Indrapuri, Bhopal, Madhya Pradesh',
  /** Digits only with country code, e.g. '917314853128'. Adds a WhatsApp option when set. */
  whatsapp: '917314853128',
  /** e.g. '15 January 2027' */
  startDate: '29 March 2027',
  /** e.g. '5 January 2027' */
  earlyFeeEnds: '15 March 2027',
};

export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN');

const intro = `Hi, I want to apply for the ${config.batch} batch.`;
export const telHref = `tel:${config.phone.replace(/\s/g, '')}`;
export const mailHref = `mailto:${config.email}?subject=${encodeURIComponent(
  `${config.batch} application`,
)}&body=${encodeURIComponent(`${intro}\n\nName:\nPhone:\nCollege and year:\n`)}`;
export const whatsappHref = config.whatsapp
  ? `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(intro)}`
  : '';
export const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${config.academy}, ${config.address}`,
)}`;
