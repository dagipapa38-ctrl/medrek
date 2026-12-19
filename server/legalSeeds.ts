export interface LegalDocSeed {
  slug: string;
  titleEn: string;
  titleAm: string;
  contentEn: string;
  contentAm: string;
}

const LEGAL_NOTICE_EN =
  'Notice: This initial legal document is a draft framework prepared for platform operations in Ethiopia and requires formal review and adaptation by a qualified Ethiopian legal professional prior to commercial reliance.';

const LEGAL_NOTICE_AM =
  'ማሳሰቢያ፡ ይህ የመጀመሪያ ደረጃ የሕግ ሰነድ በኢትዮጵያ ውስጥ ለሚደረግ የመድረክ አሠራር የተዘጋጀ ረቂቅ ሲሆን ከንግድ አጠቃቀም በፊት ብቃት ባለው የኢትዮጵያ የሕግ ባለሙያ መገምገም አለበት።';

const DOC_SPECS: Array<[string, string, string, string, string]> = [
  [
    'terms-of-service',
    'Terms of Service',
    'የአገልግሎት ውል',
    'These Terms of Service govern access to and use of the መድረክ (Medrek) influencer discovery, campaign marketplace, and creator collaboration website across Ethiopia and future regional markets. Medrek connects independent content creators, authorized talent agencies, and brands. Medrek is strictly an influencer and creator collaboration platform and does not operate as a general freelance marketplace, escrow bank, or affiliate network.',
    'እነዚህ የአገልግሎት ውሎች በመላው ኢትዮጵያ እና በቀጣይ ክልላዊ ገበያዎች የመድረክ (Medrek) የኢንፍሉዌንሰር ግኝት፣ የዘመቻ ገበያ እና የፈጣሪ ትብብር ድረ-ገጽ አጠቃቀምን ይገዛሉ። መድረክ ራሳቸውን የቻሉ የይዘት ፈጣሪዎችን፣ ፈቃድ ያላቸውን የታለንት ኤጀንሲዎች እና ብራንዶችን ያገናኛል።',
  ],
  [
    'privacy-policy',
    'Privacy Policy',
    'የግላዊነት ፖሊሲ',
    'We collect only the account, profile, campaign, and payment verification details necessary to operate መድረክ (Medrek). Private contact information (phone numbers, personal emails, internal messages) is protected and never sold to third parties. Passwords are stored exclusively using salted scrypt cryptographic hashing, and social media passwords are never requested.',
    'መድረክ (Medrek)ን ለማስኬድ አስፈላጊ የሆኑ የመለያ፣ የመገለጫ፣ የዘመቻ እና የክፍያ ማረጋገጫ መረጃዎችን ብቻ እንሰበስባለን። የግል መገኛ መረጃዎች (ስልክ ቁጥሮች፣ የግል ኢሜይሎች፣ የውስጥ መልዕክቶች) የተጠበቁ ናቸው። የማህበራዊ ሚዲያ የይለፍ ቃላት በፍጹም አይጠየቁም።',
  ],
  [
    'cookie-policy',
    'Cookie Policy',
    'የኩኪ ፖሊሲ',
    'Medrek uses minimal functional browser preferences (such as language selection between English and Amharic, and light/dark appearance settings). We do not use invasive third-party advertising trackers.',
    'መድረክ የቋንቋ ምርጫ (እንግሊዝኛ እና አማርኛ) እና የብርሃን/ጨለማ ገጽታ ምርጫዎችን ለማስቀመጥ መሠረታዊ የአሳሽ ምርጫዎችን ብቻ ይጠቀማል።',
  ],
  [
    'creator-agreement',
    'Creator Agreement',
    'የፈጣሪ ስምምነት',
    'Creators warrant that published social handles, portfolio samples, and self-reported metrics belong to them and are represented truthfully. Creators must explicitly authorize any agency before that agency can list or represent them. Accepting a booking or campaign offer establishes clear deliverable and timeline commitments.',
    'ፈጣሪዎች የታተሙ ማህበራዊ ሚዲያ አካውንቶች፣ የፖርትፎሊዮ ስራዎች እና መረጃዎች የራሳቸው መሆናቸውን ያረጋግጣሉ። ማንኛውም ኤጀንሲ ፈጣሪውን ከመወከሉ በፊት የፈጣሪው ግልጽ ፈቃድ ያስፈልጋል።',
  ],
  [
    'agency-agreement',
    'Agency Agreement',
    'የኤጀንሲ ስምምነት',
    'Talent and influencer agencies may only manage and represent creators who have explicitly accepted and authorized representation inside the platform. Agencies are responsible for accurate representation of authorized talent and adherence to subscription tier creator and team member limits.',
    'የታለንት እና የኢንፍሉዌንሰር ኤጀንሲዎች በመድረኩ ውስጥ በግልጽ ፈቃድ የሰጡ ፈጣሪዎችን ብቻ ማስተዳደር እና መወከል ይችላሉ።',
  ],
  [
    'brand-agreement',
    'Brand Agreement',
    'የብራንድ ስምምነት',
    'Brands and businesses agree to publish lawful, accurate campaign briefs with clear ETB budgets, deliverables, and deadlines. Brands retain responsibility for direct creator collaboration payouts unless otherwise governed by an authorized local payment arrangement.',
    'ብራንዶች እና ንግዶች ግልጽ የኢትዮጵያ ብር (ETB) በጀት፣ የሚቀርቡ ስራዎች እና የጊዜ ገደብ ያላቸውን ትክክለኛ የዘመቻ መግለጫዎች ለማተም ይስማማሉ።',
  ],
  [
    'campaign-policy',
    'Campaign Policy',
    'የዘመቻ ፖሊሲ',
    'All campaigns must pertain strictly to influencer marketing, creator partnerships, product reviews, or creator-led UGC. General freelance non-creator job postings (e.g., web engineering or unrelated services) are not permitted and may be moderated by administrators.',
    'ሁሉም ዘመቻዎች ከኢንፍሉዌንሰር ማርኬቲንግ፣ ከፈጣሪ ትብብር፣ ከምርት ግምገማ ወይም ከUGC ጋር የተያያዙ ብቻ መሆን አለባቸው።',
  ],
  [
    'booking-policy',
    'Booking Policy',
    'የትዕዛዝ ፖሊሲ',
    'Direct package bookings and custom campaign offers require explicit agreement confirmation from both the brand and the creator (or authorized agency). Important status transitions, revision requests, and deliverable submissions are logged for transparency.',
    'ቀጥተኛ የፓኬጅ ትዕዛዞች እና ብጁ የዘመቻ ስምምነቶች በሁለቱም ወገኖች (ብራንድ እና ፈጣሪ/ኤጀንሲ) ግልጽ ማረጋገጫ ያስፈልጋቸዋል።',
  ],
  [
    'cancellation-policy',
    'Cancellation Policy',
    'የስረዛ ፖሊሲ',
    'Either party may request cancellation prior to content production or submit a structured dispute if agreed terms are breached. Payment settlement obligations remain between the contracting parties as stated in the booking agreement.',
    'ይዘት ከመመረቱ በፊት ማንኛውም ወገን ስረዛ መጠየቅ ወይም ስምምነት ሲጣስ አለመግባባት ማቅረብ ይችላል።',
  ],
  [
    'payment-policy',
    'Payment Policy',
    'የክፍያ ፖሊሲ',
    'Platform subscription fees in Ethiopian Birr (ETB) are processed via Telebirr, CBE Birr, or administrator-approved bank methods with manual transaction reference verification. Medrek does not claim to operate an escrow service or automated payout guarantee for creator-brand deals.',
    'የመድረኩ የደንበኝነት ምዝገባ ክፍያዎች በኢትዮጵያ ብር (ETB) በቴሌብር፣ በሲቢኢ ብር ወይም በአስተዳዳሪ በጸደቁ ዘዴዎች በእጅ ማረጋገጫ ይከናወናሉ።',
  ],
  [
    'subscription-policy',
    'Subscription Policy',
    'የደንበኝነት ምዝገባ ፖሊሲ',
    'Subscriptions operate on a monthly billing cycle. Paid plans activate only after administrator verification of the submitted payment reference. Upon expiration, accounts revert to lower-tier limits without deleting existing user records or collaboration history.',
    'የደንበኝነት ምዝገባዎች በወርሃዊ ዑደት ይሰራሉ። የሚከፈልባቸው እቅዶች የሚነቁት የክፍያ ማጣቀሻው በአስተዳዳሪ ከተረጋገጠ በኋላ ብቻ ነው።',
  ],
  [
    'refund-policy',
    'Refund Policy',
    'የተመላሽ ገንዘብ ፖሊሲ',
    'Because subscription payments are manually verified before activation, duplicate or erroneous subscription transfers may be reviewed by administrators upon submitting valid transaction evidence. Medrek makes no automated refund guarantees.',
    'የደንበኝነት ምዝገባ ክፍያዎች ከመንቃታቸው በፊት በእጅ ስለሚረጋገጡ፣ የተሳሳቱ ወይም የተደጋገሙ ክፍያዎች በማስረጃ በአስተዳዳሪዎች ሊገመገሙ ይችላሉ።',
  ],
  [
    'dispute-resolution',
    'Dispute Resolution',
    'የአለመግባባት አፈታት',
    'Collaboration disputes regarding deliverables, revisions, or timelines can be raised inside the booking workspace for administrator mediation using the recorded agreement history.',
    'ስለ ስራ አፈጻጸም ወይም የጊዜ ገደብ የሚነሱ አለመግባባቶች በተመዘገበው የስምምነት ታሪክ መሠረት ለአስተዳዳሪ ሽምግልና ሊቀርቡ ይችላሉ።',
  ],
  [
    'verification-policy',
    'Verification Policy',
    'የማረጋገጫ ፖሊሲ',
    'Medrek operates five distinct verifications: Identity Verified, Social Account Verified, Audience Statistics Verified, Agency Verified, and Brand Verified. Purchasing a paid subscription never guarantees verification approval, and verified identity does not imply verified audience metrics.',
    'መድረክ አምስት የተለያዩ ማረጋገጫዎችን ይጠቀማል፡ የማንነት፣ የማህበራዊ አካውንት፣ የተመልካች ስታቲስቲክስ፣ የኤጀንሲ እና የብራንድ ማረጋገጫ። ክፍያ መፈጸም ማረጋገጫን አያስገኝም።',
  ],
  [
    'community-guidelines',
    'Community Guidelines',
    'የማህበረሰብ መመሪያዎች',
    'All members must engage respectfully, avoid spam or fabricated engagement metrics, protect private contact boundaries, and comply with Ethiopian advertising and content standards.',
    'ሁሉም አባላት በአክብሮት መስራት፣ የውሸት መረጃን ማስወገድ፣ የግል መረጃን መጠበቅ እና የኢትዮጵያን የማስታወቂያ መመሪያዎች ማክበር አለባቸው።',
  ],
  [
    'intellectual-property-policy',
    'Intellectual Property Policy',
    'የአእምሮአዊ ንብረት ፖሊሲ',
    'Creators retain ownership of their original works unless usage rights or licensing terms are explicitly specified in a confirmed brand collaboration brief.',
    'ፈጣሪዎች በተረጋገጠ የብራንድ ትብብር ስምምነት ውስጥ በግልጽ ካልተጠቀሰ በቀር የዋና ስራዎቻቸው ባለቤትነት ይጠበቅላቸዋል።',
  ],
  [
    'advertising-disclosure-policy',
    'Advertising Disclosure Policy',
    'የማስታወቂያ ግልጽነት ፖሊሲ',
    'Creators and brands must clearly disclose sponsored content and paid partnerships in accordance with applicable Ethiopian consumer protection and broadcast standards.',
    'ፈጣሪዎች እና ብራንዶች የሚከፈልባቸውን ትብብሮች እና ስፖንሰር የተደረጉ ይዘቶችን በግልጽ ማሳወቅ አለባቸው።',
  ],
  [
    'reviews-policy',
    'Reviews Policy',
    'የግምገማ ፖሊሲ',
    'Reviews may only be submitted by participants of verified, completed collaborations on Medrek. Automated, paid, or fabricated ratings are strictly prohibited and subject to moderation.',
    'ግምገማዎች መቅረብ የሚችሉት በመድረክ ላይ በተጠናቀቁ እና በተረጋገጡ ትብብሮች ተሳታፊዎች ብቻ ነው።',
  ],
  [
    'data-retention-policy',
    'Data Retention Policy',
    'የመረጃ አያያዝ ፖሊሲ',
    'Account records, collaboration logs, and payment verification audit trails are retained securely for operational integrity and dispute accountability. Expired subscriptions retain user content while applying lower-tier limits.',
    'የመለያ መረጃዎች፣ የትብብር መዝገቦች እና የክፍያ ማረጋገጫ ታሪኮች ለአሠራር ታማኝነት በጥንቃቄ ይያዛሉ።',
  ],
];

export const LEGAL_DOCUMENT_SEEDS: LegalDocSeed[] = DOC_SPECS.map(
  ([slug, titleEn, titleAm, bodyEn, bodyAm]) => ({
    slug,
    titleEn,
    titleAm,
    contentEn: `${LEGAL_NOTICE_EN}\n\n${bodyEn}`,
    contentAm: `${LEGAL_NOTICE_AM}\n\n${bodyAm}`,
  })
);
