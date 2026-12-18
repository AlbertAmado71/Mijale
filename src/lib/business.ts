// Content for the "Abre tu negocio" guide. Facts come from each state's official sites (researched December 2026).
// Fees change: every state step tells the user to confirm on the official site, which MiJale links to.
import type { Lang } from './types';

export type BizType = 'dba' | 'llc';
type L = { es: string; en: string };
const l = (es: string, en: string): L => ({ es, en });

export interface BizState {
  code: string;
  name: string;
  llc: { office: string; url: string; fee: number; feePlus?: boolean; info: L; special?: L };
  annual: L;
  dba: { fee: L; where: L; url?: string };
  license: { text: L; url: string; agency: string };
}

export const BUSINESS_STATES: BizState[] = [
  {
    code: 'TX',
    name: 'Texas',
    llc: {
      office: 'Texas Secretary of State',
      url: 'https://www.sos.texas.gov/business/start-a-texas-business',
      fee: 300,
      info: l(
        'Llenas el «Certificate of Formation» (Formulario 205) en SOSPortal. Cuesta $300 más una pequeña comisión por tarjeta. Si lo necesitas rápido, el trámite exprés cuesta $50 más (2–3 días hábiles).',
        'You file the Certificate of Formation (Form 205) on SOSPortal. It costs $300 plus a small card fee. Expedited service is $50 extra (2–3 business days).',
      ),
      special: l(
        'Desde septiembre de 2026 el sistema se llama SOSPortal (antes SOSDirect). Tienes que crear una cuenta nueva.',
        'Since September 2026 the system is called SOSPortal (formerly SOSDirect). You need to create a new account.',
      ),
    },
    annual: l(
      'Cada 15 de mayo (desde el año siguiente) presentas el «Public Information Report» al Contralor de Texas. Si tu negocio vende menos de $2.65 millones al año, no pagas impuesto de franquicia, pero sí tienes que presentar el reporte. Si lo entregas tarde, la multa es de $50.',
      'Every May 15 (starting the next year) you file the Public Information Report with the Texas Comptroller. With revenue under $2.65 million you owe no franchise tax, but you still have to file. Filing late costs a $50 penalty.',
    ),
    dba: {
      fee: l('Varía (condado)', 'Varies (county)'),
      where: l(
        'El «Assumed Name Certificate» se registra en la oficina del County Clerk de tu condado y tiene que estar notarizado. Dura hasta 10 años.',
        'File a notarized Assumed Name Certificate with your County Clerk. It lasts up to 10 years.',
      ),
      url: 'https://www.sos.texas.gov/corp/namefilingsfaqs.shtml',
    },
    license: {
      agency: 'TDLR',
      url: 'https://www.tdlr.texas.gov/',
      text: l(
        'Texas NO tiene licencia estatal para contratista general, pintura, tablaroca, techos o handyman. Tu ciudad sí puede pedir permisos o un registro. Electricidad y aire acondicionado sí necesitan licencia estatal (TDLR), y plomería también (Texas State Board of Plumbing Examiners).',
        'Texas has NO state license for general contractors, painting, drywall, roofing or handyman work, though your city may require permits or registration. Electrical and A/C work need a state license (TDLR); plumbing does too (Texas State Board of Plumbing Examiners).',
      ),
    },
  },
  {
    code: 'CA',
    name: 'California',
    llc: {
      office: 'California Secretary of State',
      url: 'https://bizfileonline.sos.ca.gov',
      fee: 70,
      feePlus: true,
      info: l(
        'Llenas los «Articles of Organization» (LLC-1) en bizfile Online por $70. Después, en los primeros 90 días, presentas el «Statement of Information», que cuesta $20.',
        'You file Articles of Organization (LLC-1) on bizfile Online for $70, then a $20 Statement of Information within 90 days.',
      ),
      special: l(
        'Importante: toda LLC en California paga un impuesto anual de $800 al Franchise Tax Board. Para las LLC que empiezan su primer año fiscal entre 2027 y 2029, el primer año es de $400.',
        'Important: every California LLC pays an $800 annual tax to the Franchise Tax Board. For LLCs whose first tax year starts in 2027–2029, the first year is $400.',
      ),
    },
    annual: l(
      'Pagas el impuesto anual de la LLC ($800) al Franchise Tax Board. Además, cada 2 años presentas el «Statement of Information» ($20) en el mes en que se formó la LLC. Cuidado con cartas de empresas privadas que parecen oficiales y te cobran de más.',
      'Pay the $800 annual LLC tax to the Franchise Tax Board, and file the Statement of Information ($20) every 2 years in your formation month. Watch out for private mailers that look official and overcharge.',
    ),
    dba: {
      fee: l('Varía (condado)', 'Varies (county)'),
      where: l(
        'El «Fictitious Business Name» se registra con el County Clerk/Recorder de tu condado. Lo necesitas si el nombre del negocio no lleva tu apellido.',
        'File a Fictitious Business Name statement with your County Clerk/Recorder. It is required if the name does not include your last name.',
      ),
      url: 'https://www.calgold.ca.gov/',
    },
    license: {
      agency: 'CSLB',
      url: 'https://www.cslb.ca.gov',
      text: l(
        'California SÍ exige licencia estatal del CSLB para trabajos de $1,000 o más (mano de obra + materiales). También la necesitas, sin importar el monto, si el trabajo requiere permiso o si tienes empleados. Hay una licencia para cada oficio: pintura (C-33), tablaroca (C-9), techos (C-39), remodelación (B-2), etc. No dividas un trabajo para quedar debajo del límite.',
        'California DOES require a CSLB state license for jobs of $1,000 or more (labor + materials). You also need one at any price if the job needs a permit or you have employees. Each trade has a class: painting (C-33), drywall (C-9), roofing (C-39), remodeling (B-2), etc. Do not split jobs to stay under the limit.',
      ),
    },
  },
  {
    code: 'FL',
    name: 'Florida',
    llc: {
      office: 'Florida Division of Corporations (Sunbiz)',
      url: 'https://dos.fl.gov/sunbiz/start-business/efile/fl-llc/',
      fee: 125,
      info: l(
        'Los «Articles of Organization» se hacen en Sunbiz y cuestan $125 ($100 + $25 por el agente registrado). Normalmente quedan en 1 a 3 días hábiles.',
        'Articles of Organization on Sunbiz cost $125 ($100 + $25 registered agent designation). It usually takes 1–3 business days.',
      ),
    },
    annual: l(
      'Cada año, entre el 1 de enero y el 1 de mayo (desde el año siguiente), presentas el «Annual Report» en Sunbiz. Cuesta $138.75. Si lo entregas después del 1 de mayo, el recargo es de $400.',
      'Every year between January 1 and May 1 (starting the next year), file the Annual Report on Sunbiz for $138.75. After May 1 there is a $400 late fee.',
    ),
    dba: {
      fee: l('$50', '$50'),
      where: l(
        'El «Fictitious Name» se registra con el estado, en Sunbiz, por $50. Antes tienes que anunciarlo una vez en un periódico de tu condado. Dura 5 años.',
        'Register a Fictitious Name with the state on Sunbiz for $50. First advertise it once in a newspaper in your county. It lasts 5 years.',
      ),
      url: 'https://dos.fl.gov/sunbiz/start-business/efile/fl-fictitious-name-registration/',
    },
    license: {
      agency: 'DBPR',
      url: 'https://www2.myfloridalicense.com/construction-industry/',
      text: l(
        'Florida exige licencia estatal (DBPR) para contratista general, de construcción, residencial, techos, plomería, aire acondicionado, tablaroca y otros oficios. Electricidad tiene su propia junta. Para pintura, pisos, gabinetes y trabajos de handyman el estado no pide licencia, y las ciudades tampoco la pueden exigir. Los trabajos pequeños de menos de $2,500 que no necesitan permiso están exentos.',
        'Florida requires a state license (DBPR) for general, building, residential, roofing, plumbing, A/C, drywall and other trades. Electrical has its own board. Painting, flooring, cabinets and handyman work need no state license, and cities cannot require one. Small jobs under $2,500 that need no permit are exempt.',
      ),
    },
  },
  {
    code: 'NY',
    name: 'New York',
    llc: {
      office: 'New York Department of State',
      url: 'https://filings.dos.ny.gov/ords/r/corpanc/efiling/1',
      fee: 200,
      feePlus: true,
      info: l(
        'Los «Articles of Organization» cuestan $200 y se pagan con tarjeta en línea.',
        'Articles of Organization cost $200, paid online by card.',
      ),
      special: l(
        'Requisito de publicación: tienes 120 días para publicar un aviso en 2 periódicos, durante 6 semanas. Después presentas el «Certificate of Publication» ($50). Lo que cobran los periódicos varía mucho; en la Ciudad de Nueva York suele ser lo más caro. Si no lo haces, la LLC queda suspendida.',
        'Publication requirement: within 120 days, publish a notice in 2 newspapers for 6 weeks, then file a Certificate of Publication ($50). Newspaper costs vary a lot and are usually highest in NYC. If you skip it, the LLC is suspended.',
      ),
    },
    annual: l(
      'Cada 2 años presentas el «Biennial Statement» ($9) en el mes en que se formó la LLC.',
      'Every 2 years file the Biennial Statement ($9) in your formation month.',
    ),
    dba: {
      fee: l('$25–$100', '$25–$100'),
      where: l(
        'El «Business Certificate» (Assumed Name) se presenta notarizado con el County Clerk. Cuesta $25 en la mayoría de los condados y $100 en la Ciudad de Nueva York.',
        'File a notarized Business Certificate (Assumed Name) with the County Clerk: $25 in most counties, $100 in NYC.',
      ),
      url: 'https://www.businessexpress.ny.gov/app/answers/cms/a_id/3050',
    },
    license: {
      agency: 'NYC DCWP / condado',
      url: 'https://nyc-business.nyc.gov/nycbusiness/description/home-improvement-contractor-license',
      text: l(
        'El estado de Nueva York NO da licencia de contratista. La licencia es LOCAL. La Ciudad de Nueva York pide licencia de «Home Improvement Contractor» para trabajos residenciales de más de $200. Los condados de Nassau, Suffolk, Westchester, Putnam y Rockland, y la ciudad de Buffalo, también la piden. Plomería y electricidad se licencian localmente.',
        'New York State does NOT license contractors; licensing is LOCAL. New York City requires a Home Improvement Contractor license for residential jobs over $200, as do Nassau, Suffolk, Westchester, Putnam and Rockland counties and the City of Buffalo. Plumbing and electrical are licensed locally.',
      ),
    },
  },
  {
    code: 'IL',
    name: 'Illinois',
    llc: {
      office: 'Illinois Secretary of State',
      url: 'https://www.ilsos.gov/departments/business-services/organization/llc-instructions.html',
      fee: 150,
      info: l(
        'Los «Articles of Organization» cuestan $150 en línea, más la comisión de pago. El trámite tarda unos 10 días hábiles; si quieres pagar el servicio de 24 horas, son $100 más. Necesitas un agente registrado en Illinois.',
        'Articles of Organization cost $150 online plus a processing fee. It takes about 10 business days, or pay $100 extra for 24-hour service. You need an Illinois registered agent.',
      ),
    },
    annual: l(
      'Cada año presentas el «Annual Report» ($75) antes del primer día del mes en que se formó la LLC. Si se te pasa por más de 60 días, la multa es de $100.',
      'Each year file the Annual Report ($75) before the first day of your formation month. More than 60 days late: $100 penalty.',
    ),
    dba: {
      fee: l('Varía + periódico', 'Varies + newspaper'),
      where: l(
        'El «Assumed Business Name» se registra con el County Clerk (en Cook County cuesta $50). Además tienes que publicar un aviso en un periódico local 3 semanas seguidas.',
        'Register an Assumed Business Name with the County Clerk ($50 in Cook County) and publish a notice in a local newspaper for 3 weeks.',
      ),
      url: 'https://www.cookcountyclerkil.gov/vital-records/business-notary/assumed-business-name-registration',
    },
    license: {
      agency: 'IDFPR / IDPH',
      url: 'https://idfpr.illinois.gov/',
      text: l(
        'Illinois NO tiene licencia estatal de contratista general, pero tu ciudad puede pedir registro o licencia (por ejemplo, Chicago). Techos SÍ necesita licencia estatal (IDFPR), y los contratistas de plomería se registran con el estado (IDPH). Electricidad y HVAC son locales.',
        'Illinois has NO state general contractor license, but your city may require registration (for example, Chicago). Roofing DOES need a state license (IDFPR), and plumbing contractors register with the state (IDPH). Electrical and HVAC are local.',
      ),
    },
  },
  {
    code: 'AZ',
    name: 'Arizona',
    llc: {
      office: 'Arizona Corporation Commission',
      url: 'https://ArizonaBusinessCenter.azcc.gov',
      fee: 50,
      feePlus: true,
      info: l(
        'Los «Articles of Organization» se hacen en el Arizona Business Center. La cuota base es de $50 y el trámite exprés cuesta $35 más. El trámite normal tarda unas 2 semanas. Necesitas un agente estatutario (statutory agent) con dirección en Arizona.',
        'File Articles of Organization on the Arizona Business Center: $50 base fee, $35 more for expedited. Regular processing takes about 2 weeks. You need a statutory agent with an Arizona address.',
      ),
      special: l(
        'Publicación: si tu agente tiene dirección en los condados de Maricopa o Pima, la Comisión la publica gratis. Si está en otro condado, tú tienes que publicar el aviso en un periódico después de que te aprueben.',
        'Publication: if your agent is in Maricopa or Pima County, the Commission publishes it for free. Otherwise you must publish a notice in a newspaper after approval.',
      ),
    },
    annual: l(
      'Las LLC de Arizona NO presentan reporte anual. Solo mantén al día los datos de tu agente estatutario.',
      'Arizona LLCs do NOT file annual reports. Just keep your statutory agent up to date.',
    ),
    dba: {
      fee: l('$10', '$10'),
      where: l(
        'Registrar un «Trade Name» con el Secretario de Estado es opcional y cuesta $10. Dura 5 años.',
        'Trade name registration with the Secretary of State is optional: $10, valid 5 years.',
      ),
      url: 'https://azsos.gov/business/trade-names-and-trademarks',
    },
    license: {
      agency: 'ROC',
      url: 'https://roc.az.gov/license-classifications',
      text: l(
        'Arizona SÍ exige licencia estatal del Registrar of Contractors (ROC) para casi todos los oficios: pintura (R-34), techos (R-42), tablaroca, etc. Hay una excepción para handyman: trabajos menores de menos de $1,000 (mano de obra + materiales) que no necesitan permiso. En ese caso, tus anuncios tienen que decir «not a licensed contractor». Los contratistas también suelen necesitar una licencia de impuesto TPT.',
        'Arizona DOES require a state license from the Registrar of Contractors (ROC) for almost every trade: painting (R-34), roofing (R-42), drywall, etc. Handyman exemption: minor jobs under $1,000 (labor + materials) that need no permit; your ads must then say "not a licensed contractor". Contractors usually also need a TPT tax license.',
      ),
    },
  },
  {
    code: 'GA',
    name: 'Georgia',
    llc: {
      office: 'Georgia Secretary of State',
      url: 'https://sos.ga.gov/how-to-guide/how-guide-register-domestic-entity',
      fee: 110,
      info: l(
        'Los «Articles of Organization» cuestan unos $110 en línea y tardan alrededor de 7 días hábiles. Necesitas un agente registrado con dirección en Georgia.',
        'Articles of Organization cost about $110 online and take about 7 business days. You need a registered agent with a Georgia address.',
      ),
    },
    annual: l(
      'Cada año, entre el 1 de enero y el 1 de abril (desde el año siguiente), presentas el «Annual Registration». Cuesta $60; si lo entregas tarde, el recargo es de $25.',
      'Every year between January 1 and April 1 (starting the next year), file the Annual Registration ($60). Late fee: $25.',
    ),
    dba: {
      fee: l('~$160 + periódico', '~$160 + newspaper'),
      where: l(
        'El «Trade Name» se registra con el Clerk of Superior Court de tu condado (cuesta alrededor de $160). Además tienes que publicar un aviso en el periódico 2 semanas.',
        'Register a Trade Name with your county Clerk of Superior Court (around $160) and publish a newspaper notice for 2 weeks.',
      ),
      url: 'https://georgia.gov/file-dba-doing-business',
    },
    license: {
      agency: 'GA SOS',
      url: 'https://sos.ga.gov/page/residential-and-commercial-general-contractors-frequently-asked-questions',
      text: l(
        'Georgia exige licencia estatal de Residential o General Contractor para trabajos de más de $2,500. Si haces solo tu especialidad, como pintura o tablaroca, no necesitas esa licencia. Electricidad, plomería y aire acondicionado sí tienen su propia licencia estatal.',
        'Georgia requires a state Residential or General Contractor license for jobs over $2,500. Specialty trades working only in their specialty (painting, drywall) do not need it. Electrical, plumbing and A/C have their own state licenses.',
      ),
    },
  },
  {
    code: 'NC',
    name: 'North Carolina',
    llc: {
      office: 'North Carolina Secretary of State',
      url: 'https://www.sosnc.gov/online_filing/business_registration',
      fee: 125,
      info: l(
        'Los «Articles of Organization» (L-01) cuestan $125, más una pequeña comisión por tarjeta. En línea suelen tardar de 5 a 10 días hábiles.',
        'Articles of Organization (L-01) cost $125 plus a small card fee. Online filings usually take 5–10 business days.',
      ),
    },
    annual: l(
      'Cada 15 de abril (desde el año siguiente) presentas el «Annual Report», que cuesta $200 ($203 en línea con tarjeta).',
      'Every April 15 (starting the next year) file the Annual Report: $200 ($203 online by card).',
    ),
    dba: {
      fee: l('$26', '$26'),
      where: l(
        'El «Assumed Business Name» se registra en el Register of Deeds de un solo condado y vale para todo el estado. Cuesta $26.',
        'Register an Assumed Business Name with the Register of Deeds in one county; it covers the whole state. $26.',
      ),
      url: 'https://www.sosnc.gov/manual/assumed_business_names/Page7',
    },
    license: {
      agency: 'NCLBGC',
      url: 'https://www.nclbgc.org/faq-contractors/',
      text: l(
        'North Carolina exige licencia estatal de General Contractor para proyectos de $40,000 o más. Electricidad, plomería y calefacción necesitan licencia estatal en cualquier trabajo, sin importar el monto.',
        'North Carolina requires a state General Contractor license for projects of $40,000 or more. Electrical, plumbing and heating need a state license for any job size.',
      ),
    },
  },
  {
    code: 'NV',
    name: 'Nevada',
    llc: {
      office: 'Nevada Secretary of State',
      url: 'https://www.nvsos.gov/businesses/start-a-business/limited-liability-company',
      fee: 425,
      info: l(
        'En Nevada pagas todo al formar la LLC: $75 de «Articles of Organization», $150 de «Initial List» y $200 de licencia estatal de negocio (State Business License). En total son $425. Por internet suele quedar el mismo día. Necesitas un agente registrado en Nevada.',
        'In Nevada you pay everything when you form: $75 Articles + $150 Initial List + $200 State Business License = $425. Online filings are usually done the same day. You need a Nevada registered agent.',
      ),
      special: l(
        'Desde septiembre de 2026 los trámites se hacen en el nuevo portal ORION (antes SilverFlume).',
        'Since September 2026 filings are made on the new ORION portal (formerly SilverFlume).',
      ),
    },
    annual: l(
      'Cada año, a más tardar el último día del mes en que se formó la LLC, presentas el «Annual List» ($150) y renuevas la licencia de negocio ($200). En total son $350.',
      'Every year, by the end of your formation month, file the Annual List ($150) and renew the business license ($200): $350 total.',
    ),
    dba: {
      fee: l('Varía (condado)', 'Varies (county)'),
      where: l(
        'El «Fictitious Firm Name» se registra con el County Clerk de cada condado donde trabajas. En Clark County, por ejemplo, se renueva cada 5 años.',
        'Register a Fictitious Firm Name with the County Clerk in each county where you work (in Clark County it renews every 5 years).',
      ),
      url: 'https://www.clarkcountynv.gov/government/elected_officials/county_clerk/fictitious-firm-name',
    },
    license: {
      agency: 'NSCB',
      url: 'http://www.nscb.nv.gov/licensing_requirements.html',
      text: l(
        'Nevada SÍ exige licencia estatal de la Nevada State Contractors Board para casi toda la construcción, incluida pintura y tablaroca. La excepción son reparaciones de menos de $1,000 que no necesitan permiso y no son de plomería, electricidad ni HVAC. Para sacarla necesitas experiencia, pasar exámenes y presentar una fianza (bond). Trabajar sin licencia es delito.',
        'Nevada DOES require a state license from the Nevada State Contractors Board for almost all construction, including painting and drywall. Exception: repairs under $1,000 that need no permit and are not plumbing, electrical or HVAC. You need experience, exams and a bond. Working unlicensed is a crime.',
      ),
    },
  },
  {
    code: 'CO',
    name: 'Colorado',
    llc: {
      office: 'Colorado Secretary of State',
      url: 'https://www.coloradosos.gov/pubs/business/fileAForm.html',
      fee: 50,
      info: l(
        'Los «Articles of Organization» se hacen solo en línea y cuestan $50. Quedan al momento de pagar. Necesitas una dirección física en Colorado; no se acepta un PO Box.',
        'Articles of Organization are online only: $50, effective as soon as you pay. You need a physical Colorado address (no PO box).',
      ),
    },
    annual: l(
      'Cada año presentas el «Periodic Report» ($25). Puedes hacerlo desde el mes en que se formó la LLC y tienes hasta el final del segundo mes después.',
      'Every year file the Periodic Report ($25), from your formation month until the end of the second month after it.',
    ),
    dba: {
      fee: l('$20', '$20'),
      where: l(
        'El «Trade Name» se registra en línea con el Secretario de Estado y cuesta $20.',
        'Register a Trade Name online with the Secretary of State: $20.',
      ),
      url: 'https://www.coloradosos.gov/biz/TradeNameIndTransaction.do?firstTime=true',
    },
    license: {
      agency: 'DORA',
      url: 'https://dpo.colorado.gov/Electrical/Applications',
      text: l(
        'Colorado NO tiene licencia estatal de contratista general. Pintura, tablaroca, techos y handyman los regula tu ciudad o condado. Electricidad y plomería sí necesitan licencia estatal (DORA).',
        'Colorado has NO state general contractor license. Painting, drywall, roofing and handyman work are regulated by your city or county. Electrical and plumbing need a state license (DORA).',
      ),
    },
  },
  {
    code: 'NJ',
    name: 'New Jersey',
    llc: {
      office: 'NJ Division of Revenue (DORES)',
      url: 'https://www.nj.gov/treasury/revenue/gettingregistered.shtml',
      fee: 100,
      info: l(
        'El «Certificate of Formation» cuesta $100 en línea. Al mismo tiempo, o en los primeros 60 días, también tienes que presentar el registro de impuestos NJ-REG.',
        'The Certificate of Formation costs $100 online. You must also file the NJ-REG tax registration at the same time or within 60 days.',
      ),
    },
    annual: l(
      'Cada año presentas el «Annual Report» ($75) a más tardar el último día del mes en que se formó la LLC.',
      'Every year file the Annual Report ($75) by the end of your formation month.',
    ),
    dba: {
      fee: l('Varía (condado)', 'Varies (county)'),
      where: l(
        'El «Trade Name» se registra con el County Clerk de tu condado. Te lo pueden pedir para registrarte como contratista.',
        'Register a Trade Name with your County Clerk. It is often needed for your contractor registration.',
      ),
      url: 'https://www.nj.gov/state/bac/assets/pdf/how/regsiter-a-trade-name.pdf',
    },
    license: {
      agency: 'NJ Consumer Affairs',
      url: 'https://business.nj.gov/es/starter-kits/home-improvement-contractor',
      text: l(
        'New Jersey exige el registro de «Home Improvement Contractor» (alrededor de $110) para remodelaciones y reparaciones residenciales, incluidos pintura, tablaroca, techos y handyman. Necesitas seguro de responsabilidad de $500,000 y, según el tamaño de tus contratos, una fianza de $10,000 a $50,000. Electricidad, plomería y HVAC tienen su propia licencia. La guía oficial también está en español.',
        'New Jersey requires Home Improvement Contractor registration (about $110) for residential remodeling and repair, including painting, drywall, roofing and handyman work. You need $500,000 liability insurance and, depending on contract size, a $10,000–$50,000 bond. Electrical, plumbing and HVAC have their own licenses. The official guide is also in Spanish.',
      ),
    },
  },
];

/** First 3 digits of a ZIP code → state (only the states in this guide). */
const ZIP_RANGES: [number, number, string][] = [
  [750, 799, 'TX'], [885, 885, 'TX'], [900, 961, 'CA'], [320, 349, 'FL'], [100, 149, 'NY'], [600, 629, 'IL'],
  [850, 865, 'AZ'], [300, 319, 'GA'], [398, 399, 'GA'], [270, 289, 'NC'], [889, 898, 'NV'], [800, 816, 'CO'], [70, 89, 'NJ'],
];
export function stateFromZip(zip: string): string | null {
  const p = parseInt(zip.trim().slice(0, 3), 10);
  if (!/^\d{3}/.test(zip.trim()) || Number.isNaN(p)) return null;
  return ZIP_RANGES.find(([a, b]) => p >= a && p <= b)?.[2] ?? null;
}

export interface BizStep {
  id: string;
  title: string;
  meta?: string;
  body: string[];
  warning?: string;
  links: { label: string; url: string }[];
}

const IRS_EIN = 'https://www.irs.gov/businesses/small-businesses-self-employed/get-an-employer-identification-number';
const IRS_ITIN = 'https://www.irs.gov/forms-pubs/about-form-w-7';
const IRS_ES = 'https://www.irs.gov/forms-pubs/about-form-1040-es';
const SBA_FIND = 'https://www.sba.gov/local-assistance/find';
const SBA_ES = 'https://www.sba.gov/document/support-national-resource-guide-spanish';

export function businessSteps(type: BizType, st: BizState | null, lang: Lang): BizStep[] {
  const T = (x: L) => x[lang];
  const es = lang === 'es';
  const official = es ? 'Sitio oficial' : 'Official site';
  const checkFees = es
    ? 'Las cuotas pueden cambiar. Confirma siempre en el sitio oficial antes de pagar.'
    : 'Fees can change. Always confirm on the official site before paying.';
  const scamWarn = es
    ? 'Usa solo el sitio oficial del gobierno (.gov). Hay páginas que parecen oficiales y te cobran de más por el mismo trámite.'
    : 'Use only the official government site (.gov). Some sites look official and charge you extra for the same filing.';

  const prep: BizStep = {
    id: 'prep',
    title: es ? 'Ten esto listo' : 'Get this ready',
    body: [
      es ? 'Antes de empezar, junta esta información:' : 'Before you start, gather:',
      es ? '• 2 o 3 nombres para tu negocio (por si el primero ya está ocupado)' : '• 2 or 3 names for your business (in case the first is taken)',
      es ? '• Una dirección en tu estado (no puede ser PO Box en muchos estados)' : '• An address in your state (many states do not accept a PO box)',
      es ? '• Tu número de Seguro Social (SSN) o ITIN, para el EIN' : '• Your Social Security number (SSN) or ITIN, for the EIN',
      es ? '• Tu correo, teléfono y una tarjeta para pagar las cuotas' : '• Your email, phone and a card to pay the fees',
      ...(type === 'llc'
        ? [es ? '• Un agente registrado: puedes ser tú mismo si tienes dirección en el estado' : '• A registered agent: it can be you if you have an address in the state']
        : []),
    ],
    links: [],
  };

  const file: BizStep =
    type === 'llc'
      ? {
          id: 'file',
          title: es ? 'Registra tu LLC con el estado' : 'Register your LLC with the state',
          meta: st ? `${st.llc.office} · $${st.llc.fee}${st.llc.feePlus ? '+' : ''}` : undefined,
          body: st
            ? [
                es
                  ? 'Primero busca en el sitio del estado que tu nombre esté libre. Tiene que terminar en «LLC».'
                  : 'First check on the state site that your name is available. It must end in "LLC".',
                T(st.llc.info),
                ...(st.llc.special ? [T(st.llc.special)] : []),
                checkFees,
              ]
            : [
                es
                  ? 'Cada estado tiene su oficina, casi siempre el «Secretary of State». Busca en internet «[tu estado] Secretary of State LLC» y entra solo al sitio que termina en .gov. La cuota normalmente va de $50 a $500.'
                  : 'Each state has its own office, usually the Secretary of State. Search "[your state] Secretary of State LLC" and use only the site ending in .gov. Fees usually range from $50 to $500.',
                es
                  ? 'Si quieres ayuda gratis en persona, la SBA tiene centros en todo el país. Algunos te atienden en español.'
                  : 'For free in-person help, the SBA has centers nationwide, some with Spanish service.',
              ],
          warning: scamWarn,
          links: st ? [{ label: `${official}: ${st.llc.office}`, url: st.llc.url }] : [{ label: es ? 'Ayuda gratis de la SBA cerca de ti' : 'Free SBA help near you', url: SBA_FIND }],
        }
      : {
          id: 'file',
          title: es ? 'Registra el nombre de tu negocio (DBA)' : 'Register your business name (DBA)',
          meta: st ? `${es ? 'Cuota' : 'Fee'}: ${T(st.dba.fee)}` : undefined,
          body: [
            es
              ? 'Como persona física puedes trabajar con tu propio nombre sin registrar nada. Si quieres usar un nombre comercial (por ejemplo, «Reyes Painting»), lo tienes que registrar.'
              : 'As a sole proprietor you can work under your own name without filing anything. To use a business name (like "Reyes Painting") you must register it.',
            ...(st
              ? [T(st.dba.where), checkFees]
              : [
                  es
                    ? 'En la mayoría de los estados se registra con el County Clerk de tu condado. Busca «[tu condado] assumed name» o «DBA».'
                    : 'In most states you file with your County Clerk. Search "[your county] assumed name" or "DBA".',
                ]),
          ],
          links: st?.dba.url ? [{ label: official, url: st.dba.url }] : [],
        };

  const ein: BizStep = {
    id: 'ein',
    title: es ? 'Saca tu EIN gratis con el IRS' : 'Get your free EIN from the IRS',
    meta: es ? 'Gratis · en minutos' : 'Free · in minutes',
    body: [
      es
        ? 'El EIN es el número de impuestos de tu negocio. Con él abres la cuenta de banco del negocio y les das tus datos a tus clientes sin compartir tu Seguro Social.'
        : 'The EIN is your business tax number. You use it to open a business bank account and to give clients your details without sharing your SSN.',
      es
        ? 'En línea está disponible de lunes a viernes, de 6 a.m. a 1 a.m. (hora del Este), y lo recibes al terminar. Para solicitarlo en línea necesitas SSN o ITIN.'
        : 'Online it is available Monday–Friday, 6 a.m. to 1 a.m. Eastern, and you get it at the end. To apply online you need an SSN or ITIN.',
      es
        ? 'Si no tienes SSN, primero puedes sacar un ITIN con el Formulario W-7. También puedes pedir el EIN por fax con el Formulario SS-4.'
        : 'No SSN? You can first get an ITIN with Form W-7, or request the EIN by fax with Form SS-4.',
    ],
    warning: es
      ? 'El EIN es GRATIS. El IRS advierte que nunca tienes que pagar por él. Cuidado con sitios que te cobran.'
      : 'The EIN is FREE. The IRS warns you never have to pay for it. Beware of sites that charge.',
    links: [
      { label: es ? 'IRS: solicitar EIN (oficial)' : 'IRS: apply for an EIN (official)', url: IRS_EIN },
      { label: es ? 'IRS: ITIN (Formulario W-7)' : 'IRS: ITIN (Form W-7)', url: IRS_ITIN },
    ],
  };

  const license: BizStep = {
    id: 'license',
    title: es ? 'Revisa si necesitas licencia de contratista' : 'Check if you need a contractor license',
    meta: st ? st.license.agency : undefined,
    body: st
      ? [T(st.license.text), es ? 'Pregunta también en tu ciudad o condado: muchos piden permisos de construcción o licencia local.' : 'Also ask your city or county: many require building permits or a local license.']
      : [
          es
            ? 'Depende del estado y del oficio. Electricidad, plomería y aire acondicionado casi siempre necesitan licencia. Busca «[tu estado] contractor license» y pregunta en tu ciudad.'
            : 'It depends on the state and trade. Electrical, plumbing and A/C almost always need a license. Search "[your state] contractor license" and ask your city.',
        ],
    links: st ? [{ label: `${official}: ${st.license.agency}`, url: st.license.url }] : [],
  };

  const bank: BizStep = {
    id: 'bank',
    title: es ? 'Abre una cuenta de banco del negocio' : 'Open a business bank account',
    body: [
      es
        ? 'No mezcles tu dinero personal con el del negocio. Así es más fácil hacer tus impuestos y te ves más profesional.'
        : 'Keep personal and business money separate. It makes taxes easier and looks more professional.',
      es
        ? 'Normalmente el banco te pide tu identificación, el EIN y el documento del estado (LLC o DBA).'
        : 'Banks usually ask for your ID, the EIN and your state document (LLC or DBA).',
    ],
    links: [],
  };

  const insurance: BizStep = {
    id: 'insurance',
    title: es ? 'Consigue seguro' : 'Get insurance',
    body: [
      es
        ? 'El seguro de responsabilidad general (General Liability) te protege si dañas algo en la casa del cliente. Muchos clientes y contratistas grandes te lo van a pedir.'
        : 'General Liability insurance protects you if you damage something at a client’s home. Many clients and general contractors will ask for it.',
      es
        ? 'Si tienes empleados, la mayoría de los estados te exige el seguro de compensación al trabajador (Workers’ Comp).'
        : 'If you have employees, most states require Workers’ Comp insurance.',
    ],
    links: [],
  };

  const yearly: BizStep = {
    id: 'yearly',
    title: es ? 'Cumple cada año' : 'Stay current every year',
    body: [
      ...(type === 'llc' && st ? [T(st.annual)] : []),
      es
        ? 'Como trabajas por tu cuenta, pagas impuestos 4 veces al año con el Formulario 1040-ES: 15 de abril, 15 de junio, 15 de septiembre y 15 de enero. Eso incluye el impuesto de trabajo por cuenta propia (15.3%).'
        : 'As a self-employed person you pay taxes 4 times a year with Form 1040-ES: April 15, June 15, September 15 and January 15. This includes self-employment tax (15.3%).',
      es
        ? 'Tip: guarda entre 25% y 30% de cada pago para tus impuestos, y busca un contador de confianza.'
        : 'Tip: set aside 25–30% of each payment for taxes, and find an accountant you trust.',
    ],
    links: [
      { label: es ? 'IRS: pagos de impuestos estimados (1040-ES)' : 'IRS: estimated tax payments (1040-ES)', url: IRS_ES },
      { label: es ? 'Ayuda gratis de la SBA (guía en español)' : 'Free SBA help (Spanish guide)', url: SBA_ES },
    ],
  };

  return [prep, file, ein, license, bank, insurance, yearly];
}

export const BUSINESS_TEXT = {
  es: {
    title: 'Abre tu negocio',
    subtitle: 'Guía paso a paso y gratis para registrar tu negocio en tu estado. Tú haces el trámite en el sitio oficial; nosotros te explicamos cada paso.',
    whichState: '¿En qué estado trabajas?',
    otherState: 'Otro estado',
    howStart: '¿Cómo quieres empezar?',
    dbaShort: 'Con mi nombre (DBA)',
    llcShort: 'LLC',
    cmpCost: 'Costo para empezar',
    cmpVaries: 'Varía',
    cmpProtect: 'Protege tus cosas personales',
    cmpNo: 'No',
    cmpYes: 'Sí, en la mayoría de los casos',
    cmpTaxes: 'Impuestos',
    cmpTaxesDba: 'En tu declaración personal',
    cmpTaxesLlc: 'Igual: en tu declaración personal (al principio)',
    cmpPaper: 'Trámites',
    cmpLow: 'Pocos',
    cmpMore: 'Más (reporte cada año)',
    cmpTip: 'Muchos empiezan con DBA y pasan a LLC cuando crecen o firman contratos grandes. Si tienes dudas, pregúntale a un contador.',
    steps: 'Tus pasos',
    progress: (d: number, n: number) => `${d} de ${n} listos`,
    done: '¡Listo!',
    markDone: 'Marcar como listo',
    letterheadTitle: 'Pon tu negocio en tus estimados',
    letterheadSub: 'Agrega tu logo, nombre y licencia en Perfil → Mi negocio.',
    disclaimer:
      'MiJale no es un despacho de abogados ni de contadores, y esta guía no es asesoría legal ni fiscal. La información viene de los sitios oficiales de cada estado (revisada en diciembre de 2026) y puede cambiar. Confirma siempre en el sitio oficial.',
  },
  en: {
    title: 'Start your business',
    subtitle: 'A free step-by-step guide to register your business in your state. You file on the official site; we explain every step.',
    whichState: 'Which state do you work in?',
    otherState: 'Other state',
    howStart: 'How do you want to start?',
    dbaShort: 'My name (DBA)',
    llcShort: 'LLC',
    cmpCost: 'Cost to start',
    cmpVaries: 'Varies',
    cmpProtect: 'Protects your personal assets',
    cmpNo: 'No',
    cmpYes: 'Yes, in most cases',
    cmpTaxes: 'Taxes',
    cmpTaxesDba: 'On your personal return',
    cmpTaxesLlc: 'Same: on your personal return (at first)',
    cmpPaper: 'Paperwork',
    cmpLow: 'Little',
    cmpMore: 'More (yearly report)',
    cmpTip: 'Many start with a DBA and move to an LLC as they grow or sign bigger contracts. If unsure, ask an accountant.',
    steps: 'Your steps',
    progress: (d: number, n: number) => `${d} of ${n} done`,
    done: 'Done!',
    markDone: 'Mark as done',
    letterheadTitle: 'Put your business on your estimates',
    letterheadSub: 'Add your logo, name and license in Profile → My business.',
    disclaimer:
      'MiJale is not a law or accounting firm, and this guide is not legal or tax advice. Information comes from each state’s official sites (reviewed December 2026) and can change. Always confirm on the official site.',
  },
};
