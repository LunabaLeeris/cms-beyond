import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  AnalyticsContentType,
  AnalyticsEventType,
  ContentStatus,
  DeviceType,
  MediaSource,
  NewsType,
  PrismaClient,
  Role,
  SectionKey,
} from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Hashes a password with Node's built-in scrypt using the exact salt:key
 * parameters expected by Better Auth's credential provider.
 */
function hashSeedPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = crypto
    .scryptSync(password.normalize('NFKC'), salt, 64, {
      N: 16384,
      r: 16,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    })
    .toString('hex');
  return `${salt}:${key}`;
}

async function seedStaffUser(input: {
  email: string;
  name: string;
  role: Role;
  password: string;
}) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  const user =
    existing ??
    (await prisma.user.create({
      data: {
        email: input.email,
        name: input.name,
        role: input.role,
        emailVerified: true,
        isActive: true,
      },
    }));

  await prisma.account.upsert({
    where: {
      providerId_accountId: {
        providerId: 'credential',
        accountId: user.id,
      },
    },
    update: {},
    create: {
      userId: user.id,
      providerId: 'credential',
      accountId: user.id,
      password: hashSeedPassword(input.password),
    },
  });

  return user;
}

async function main() {
  console.log('Seeding Beyond AI University database...');

  // 1. Seed Staff Accounts (ADMIN + EDITOR)
  const admin = await seedStaffUser({
    email: 'admin@beyondai.edu',
    name: 'Dr. Elena Reyes',
    role: Role.ADMIN,
    password: 'BeyondAI-Admin-2026!',
  });

  await seedStaffUser({
    email: 'editor@beyondai.edu',
    name: 'Marcus Chen',
    role: Role.EDITOR,
    password: 'BeyondAI-Editor-2026!',
  });

  // 2. Seed SiteSettings (Singleton — mirrors the polished live landing experience)
  const defaultHeroConfig = {
    height: 'FULLSCREEN',
    columns: 2,
    leftSlot: 'TEXT',
    rightSlot: 'NONE',
    textAlign: 'LEFT',
    headlineScale: 'DISPLAY',
    textTone: 'AUTO',
    imageStyle: 'BORDERED',
    bgType: 'IMAGE',
    bgColor: '#040A38',
    bgImageUrl: '/images/hero-space-bg.jpg',
    bgOverlayOpacity: 0,
    bgEffect: 'SPACE_GLOW',
    bgEffectDensity: 95,
    bgEffectSpeed: 48,
    bgEffectOpacity: 85,
    showScrollCue: true,
    bottomDivider: 'WAVE',
  };

  const defaultFaqItems = [
    {
      id: 'faq-prior-experience',
      category: 'ADMISSIONS & COHORTS',
      question: 'Does my child need prior coding or robotics experience to join a cohort?',
      answer:
        'Not at all. Every age-grouped studio starts from first principles with live guidance from practicing engineers. Complete beginners and curious tinkerers alike build working circuits, code, and robotics capstones at their own pace.',
    },
    {
      id: 'faq-age-groups',
      category: 'ADMISSIONS & COHORTS',
      question: 'How are students grouped across ages 8–18?',
      answer:
        'Learners join one of three dedicated tracks—Ages 8–11, Ages 11–14, or Ages 14–18—so projects, tools, and mentor pacing fit their exact developmental stage.',
    },
    {
      id: 'faq-fellowships',
      category: 'ADMISSIONS & COHORTS',
      question: 'Are need-based scholarships or community fellowships available?',
      answer:
        'Yes. Our Community Computing Fellowships cover full studio tuition and take-home hardware kits for motivated learners regardless of family financial background.',
    },
    {
      id: 'faq-youth-safe',
      category: 'SAFETY & STUDIO FORMAT',
      question: 'What does "youth-safe with zero student tracking cookies" mean?',
      answer:
        'We never sell data, run ad trackers, or collect personal accounts from minors on our website. All admissions and cohort inquiries happen directly with parents and guardians.',
    },
    {
      id: 'faq-mentor-ratio',
      category: 'SAFETY & STUDIO FORMAT',
      question: 'What is the mentor-to-student ratio inside weekend studios?',
      answer:
        'Every studio is capped at a 12:1 mentor-to-student ratio (and 10:1 in our Robotics Lab) so every learner receives direct hands-on debugging help and feedback.',
    },
  ];

  await prisma.siteSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      schoolName: 'Beyond AI University',
      tagline: 'Preparing Kids to Thrive in a World Beyond AI',
      contactEmail: 'admissions@beyondai.edu',
      contactPhone: '(555) 204-8890',
      campusAddress: '420 Innovation Way, Discovery Campus, CA 94107',
      announcementEnabled: true,
      announcementText: 'Spring 2026 Admissions Open — Limited hands-on studio cohorts for ages 8–18.',
      announcementLinkLabel: 'Explore Open House',
      announcementLinkUrl: '/news/spring-open-house-2026',
      heroEyebrow: 'YOUTH TECH ACADEMY  •  AGES 8–18',
      heroHeadline: 'Preparing kids to thrive in a world <twinkle>beyond</twinkle> AI.',
      heroSubheadline:
        'Hands-on pathways in critical computing, autonomous robotics, hardware circuits, and ethical technology — built for curious young creators.',
      heroPrimaryCtaLabel: 'Explore programs',
      heroPrimaryCtaUrl: '#programs',
      heroSecondaryCtaLabel: 'Upcoming Open House',
      heroSecondaryCtaUrl: '/news/spring-open-house-2026',
      heroImageUrl: null,
      heroImageAlt: 'Students collaborating at the Beyond AI University robotics and computing lab',
      heroConfig: defaultHeroConfig,
      aboutHeading: 'Why Beyond AI University?',
      aboutBody:
        'AI tools change every few months, but engineering intuition, critical thinking, hardware literacy, and ethical judgment last a lifetime. Our project-based studios empower students ages 8 to 18 to understand how technology works under the hood—and to shape it responsibly.',
      admissionsCtaLabel: 'Explore Learning Tracks',
      admissionsCtaUrl: '#programs',
      faqItems: defaultFaqItems,
      footerNote: '© Beyond AI University. Youth-safe campus portal — zero third-party ad trackers.',
    },
  });

  // 3. Seed Landing Sections (8 core blocks in live showcase order)
  const sections = [
    {
      key: SectionKey.ANNOUNCEMENT,
      label: 'Announcement Banner',
      heading: null,
      subtitle: null,
      isVisible: true,
      sortOrder: 0,
    },
    {
      key: SectionKey.HERO,
      label: 'Hero Banner',
      heading: null,
      subtitle: null,
      isVisible: true,
      sortOrder: 1,
    },
    {
      key: SectionKey.PROGRAMS,
      label: 'Featured Programs',
      heading: 'Learning Tracks by Age Group',
      subtitle: 'Hands-on curricula designed for every stage from curious beginners to teen builders.',
      isVisible: true,
      sortOrder: 2,
    },
    {
      key: SectionKey.STATS,
      label: 'Campus Metrics Strip',
      heading: 'Built for Young Builders',
      subtitle: 'Small studio cohorts guided by working engineers and educators.',
      isVisible: true,
      sortOrder: 3,
    },
    {
      key: SectionKey.NEWS,
      label: 'News & Events',
      heading: 'Campus News, Workshops & Events',
      subtitle: 'See what our students are building and join upcoming family showcases.',
      isVisible: true,
      sortOrder: 4,
    },
    {
      key: SectionKey.ABOUT_CTA,
      label: 'About & Admissions CTA',
      heading: 'Why Beyond AI University?',
      subtitle: 'Teaching foundational computing and human judgment alongside modern AI.',
      isVisible: true,
      sortOrder: 5,
    },
    {
      key: SectionKey.FAQ,
      label: 'Frequently Asked Questions',
      heading: 'Common questions before we chat',
      subtitle: 'Frequently Asked Questions',
      isVisible: true,
      sortOrder: 6,
    },
    {
      key: SectionKey.CONTACT,
      label: 'Contact Us',
      heading: "Let's Chat!",
      subtitle:
        'Questions about Spring 2026 cohorts, open houses, or fellowships? Send our campus mentors a message and we will get right back to you.',
      isVisible: true,
      sortOrder: 7,
    },
  ];

  for (const section of sections) {
    await prisma.landingSection.upsert({
      where: { key: section.key },
      update: {},
      create: section,
    });
  }

  // 4. Seed Campus Stats (idempotent check by label)
  const starterStats = [
    {
      value: '98%',
      label: 'Parent Satisfaction',
      description: 'Based on annual family surveys across all weekend studios and parent showcase demos.',
      sortOrder: 0,
    },
    {
      value: '12:1',
      label: 'Mentor-to-Student Ratio',
      description: 'Every cohort is led live by practicing engineers and educators—never automated video playlists.',
      sortOrder: 1,
    },
    {
      value: '100%',
      label: 'Hands-On Projects',
      description: 'Every young builder wires real hardware, writes verifiable code, and demos a working creation.',
      sortOrder: 2,
    },
    {
      value: '4',
      label: 'Core Tech Tracks',
      description: 'Age-grouped pathways tailored for curious learners ages 8 through 18, from circuits to AI ethics.',
      sortOrder: 3,
    },
  ];

  const existingStatCount = await prisma.campusStat.count();
  if (existingStatCount === 0) {
    await prisma.campusStat.createMany({
      data: starterStats.map((s) => ({ ...s, isVisible: true })),
    });
  }

  // 5. Seed Programs (4 published + 1 draft for draft-isolation verification)
  const programs = [
    {
      slug: 'junior-inventors-computing-circuits',
      title: 'Junior Inventors: Logic, Code & Circuits',
      ageGroup: 'Ages 8-11',
      summary:
        'A playful studio where young learners discover how computers think through tactile circuits, visual logic, and interactive storytelling.',
      bodyMarkdown: `## What Students Build

Young creators move from being passive screen users to confident builders. Each Saturday studio combines physical microcontrollers with foundational problem solving.

### Core Topics
- Binary thinking and algorithmic puzzles without screens
- Building LED, sensor, and sound projects with safe starter electronics
- Creating interactive mini-games and learning how software instructions execute
- Healthy digital habits and understanding what computers can and cannot decide

### Showcase Day
Every cohort concludes with a family demo morning where students explain how their invention works from scratch.`,
      duration: '10 Weeks • Saturdays',
      format: 'On-Campus Studio',
      imageUrl: '/images/program-circuits.jpg',
      imageAlt: 'Glowing geometric circuit traces and LED microcontroller illustration',
      metadata: {
        enrollmentText: '48 Enrolled • 4 Spots Left',
        rating: 4.9,
        reviewCount: 44,
        mentorRatio: '12:1 Mentor Ratio',
        kitNote: 'Starter Kit Included',
        cohortTitle: 'Spring 2026 Junior Inventors Cohort',
        outcomes: ['Tactile Circuits', 'Visual Logic', 'Family Demo Day'],
        testimonials: [
          {
            quote: 'My 9-year-old now explains how switches and binary logic work at dinner!',
            author: 'Priya M. • Parent, Cohort 03',
            rating: 5,
          },
          {
            quote: 'Building my own flashing doorbell circuit was way cooler than just playing tablet games.',
            author: 'Leo H. • Student (Age 10)',
            rating: 5,
          },
        ],
        useDarkCard: true,
      },
      status: ContentStatus.PUBLISHED,
      isFeatured: true,
      sortOrder: 0,
      publishedAt: new Date('2026-01-15T10:00:00Z'),
    },
    {
      slug: 'autonomous-robotics-embedded-systems',
      title: 'Autonomous Robotics & Sensor Engineering',
      ageGroup: 'Ages 11-14',
      summary:
        'Design, wire, and program wheeled robots that navigate obstacle courses using ultrasonic sensors, feedback loops, and Python.',
      bodyMarkdown: `## From Hardware to Autonomous Motion

Middle-school builders dive into real mechatronics—learning how mechanical frames, motors, sensors, and code work together in the physical world.

### Core Topics
- Mechanical design, torque, and chassis prototyping
- Reading real-world sensor data and filtering noise
- Writing clean Python control loops for autonomous navigation
- Debugging hardware vs. software failures systematically

### Team Challenge
Students partner in pairs to complete the Campus Autonomous Delivery Maze in front of parents and mentors.`,
      duration: '12 Weeks • Saturdays',
      format: 'Robotics Lab',
      imageUrl: '/images/program-robotics.jpg',
      imageAlt: 'Minimalist autonomous wheeled rover with ultrasonic radar waves illustration',
      metadata: {
        enrollmentText: '54 Enrolled • Filling Fast',
        rating: 5.0,
        reviewCount: 51,
        mentorRatio: '10:1 Mentor Ratio',
        kitNote: 'Rover Kit Included',
        cohortTitle: 'Spring 2026 Robotics Studio Cohort',
        outcomes: ['Ultrasonic Sensors', 'Python Control', 'Arena Trials'],
        testimonials: [
          {
            quote: 'Best Saturday program we have ever joined—he built and debugged a working autonomous rover from scratch.',
            author: 'David K. • Parent, Cohort 04',
            rating: 5,
          },
          {
            quote: 'Tuning the ultrasonic sensor until our rover solved the entire obstacle maze was awesome!',
            author: 'Maya R. • Student (Age 13)',
            rating: 5,
          },
        ],
        useDarkCard: false,
      },
      status: ContentStatus.PUBLISHED,
      isFeatured: true,
      sortOrder: 1,
      publishedAt: new Date('2026-01-20T10:00:00Z'),
    },
    {
      slug: 'ethical-ai-critical-computing',
      title: 'Critical Computing & Ethical AI Lab',
      ageGroup: 'Ages 14-18',
      summary:
        'Look beneath the hype of modern AI: train small transparent models, audit dataset bias, and engineer full-stack web tools with real verification.',
      bodyMarkdown: `## Understanding AI From First Principles

High school students learn how machine learning actually works mathematically and architecturally—and where deterministic software engineering is stronger, safer, and more reliable.

### Core Topics
- Data pipelines, classification models, and why hallucinations happen
- Auditing bias, privacy risks, and verification techniques
- Building full-stack TypeScript web apps that integrate tools safely
- Evaluating when *not* to use AI in safety-critical systems

### Capstone Portfolio
Graduates publish a documented open-source engineering project and present a technical design review.`,
      duration: '14 Weeks • Evenings or Saturdays',
      format: 'Hybrid Engineering Lab',
      imageUrl: '/images/program-ethical-ai.jpg',
      imageAlt: 'Luminous geometric prism splitting light into balanced computing nodes illustration',
      metadata: {
        enrollmentText: '46 Enrolled • Open',
        rating: 4.9,
        reviewCount: 39,
        mentorRatio: '12:1 Mentor Ratio',
        kitNote: 'Portfolio Capstone',
        cohortTitle: 'Spring 2026 Critical Computing Cohort',
        outcomes: ['Model Auditing', 'Algorithmic Logic', 'Ethics Capstone'],
        testimonials: [
          {
            quote: 'It taught our teen how to question AI outputs instead of blindly trusting them.',
            author: 'Elena S. • Parent, Cohort 02',
            rating: 5,
          },
          {
            quote: 'Seeing how models fail mathematically made me a much better software builder.',
            author: 'Noah V. • Student (Age 16)',
            rating: 4.9,
          },
        ],
        useDarkCard: false,
      },
      status: ContentStatus.PUBLISHED,
      isFeatured: true,
      sortOrder: 2,
      publishedAt: new Date('2026-01-25T10:00:00Z'),
    },
    {
      slug: 'cybersecurity-digital-defenders',
      title: 'Cybersecurity & Digital Defenders Academy',
      ageGroup: 'Ages 14-18',
      summary:
        'Learn how the internet works, how encryption protects privacy, and how ethical defenders secure websites and networks against attacks.',
      bodyMarkdown: `## Defending the Digital World

Students explore networking, cryptography, and web security through safe sandboxed capture-the-flag challenges guided by security engineers.

### Core Topics
- How HTTP, DNS, TLS, and authentication actually work
- Common web vulnerabilities (XSS, SQL injection, broken access control) and how to fix them
- Threat modeling and responsible disclosure ethics
- Protecting personal and family privacy online`,
      duration: '12 Weeks • Saturdays',
      format: 'On-Campus Lab',
      imageUrl: '/images/program-cybersecurity-key.png',
      imageAlt: 'Glowing emerald and gold geometric key inside a concentric cyan cipher ring on deep space navy',
      metadata: {
        enrollmentText: '38 Enrolled • Open',
        rating: 4.8,
        reviewCount: 34,
        mentorRatio: '12:1 Mentor Ratio',
        kitNote: 'Live Lab Sandbox',
        cohortTitle: 'Spring 2026 Digital Defenders Cohort',
        outcomes: ['Cryptography', 'Web Hardening', 'Ethical CTF'],
        testimonials: [
          {
            quote: 'Finally a teen tech course focused on real systems defense and critical thinking.',
            author: 'Marcus T. • Parent, Cohort 03',
            rating: 5,
          },
          {
            quote: 'The sandboxed capture-the-flag labs made web security click immediately.',
            author: 'Chloe B. • Student (Age 15)',
            rating: 4.8,
          },
        ],
        useDarkCard: false,
      },
      status: ContentStatus.PUBLISHED,
      isFeatured: true,
      sortOrder: 3,
      publishedAt: new Date('2026-02-01T10:00:00Z'),
    },
    {
      slug: 'summer-aerospace-drones-draft',
      title: 'Summer Aerospace & Micro-Drone Telemetry (Draft)',
      ageGroup: 'Ages 14-18',
      summary:
        'Internal curriculum draft for an upcoming summer flight-dynamics and telemetry intensive.',
      bodyMarkdown: `## Internal Draft

This program is still under faculty review and must remain hidden from the public site until published.`,
      duration: '4 Weeks • Summer Intensive',
      format: 'Campus Hangar Studio',
      status: ContentStatus.DRAFT,
      isFeatured: false,
      sortOrder: 4,
      publishedAt: null,
    },
  ];

  for (const program of programs) {
    await prisma.program.upsert({
      where: { slug: program.slug },
      update: {},
      create: program,
    });
  }

  // 6. Seed News & Events (4 published + 1 draft)
  const newsItems = [
    {
      slug: 'spring-open-house-2026',
      title: 'Spring 2026 Youth Robotics & Computing Open House',
      type: NewsType.EVENT,
      excerpt:
        'Tour our student robotics studios, meet engineering mentors, and let kids try a 20-minute circuit challenge.',
      bodyMarkdown: `## Join Us on Campus

Bring the whole family to explore Beyond AI University's hands-on studios. No prior coding experience is needed!

### Schedule Highlights
- **10:00 AM** — Welcome talk: *Raising Builders in the Age of AI*
- **10:30 AM** — Live student robotics & web engineering demos
- **11:15 AM** — Interactive mini-labs for ages 8–11, 11–14, and 14–18
- **12:00 PM** — Mentor Q&A for parents`,
      eventDate: new Date('2026-04-18T17:00:00Z'),
      eventLocation: 'Discovery Campus — Main Makerspace Hall',
      imageUrl: '/images/news-open-house.jpg',
      imageAlt: 'Young builders assembling a miniature wheeled rover on a glowing workbench',
      status: ContentStatus.PUBLISHED,
      isFeatured: true,
      publishedAt: new Date('2026-02-10T09:00:00Z'),
    },
    {
      slug: 'middle-school-team-wins-regional-robotics',
      title: 'Beyond AI Middle School Cohort Takes First Place in Regional Robotics Challenge',
      type: NewsType.NEWS,
      excerpt:
        'Our Ages 11–14 Autonomous Robotics students engineered a sensor-guided rover that completed every navigation gate without remote control.',
      bodyMarkdown: `## Autonomous Precision Under Pressure

Twelve students from our Saturday Robotics Lab spent six weeks iterating on sensor calibration, chassis balance, and fallback error recovery.

Judges specifically praised the team's clear engineering notebooks and their ability to diagnose a loose encoder wire between heats in under four minutes.`,
      eventDate: null,
      eventLocation: null,
      imageUrl: '/images/news-robotics-win.jpg',
      imageAlt: 'Autonomous wheeled robot raising a glowing green trophy ribbon with celebratory sparkles',
      status: ContentStatus.PUBLISHED,
      isFeatured: true,
      publishedAt: new Date('2026-02-04T14:30:00Z'),
    },
    {
      slug: 'fall-scholarship-fellowships-open',
      title: 'Community Computing Fellowships Now Open for Fall Cohort',
      type: NewsType.ANNOUNCEMENT,
      excerpt:
        'Need-based studio fellowships cover full lab tuition and take-home hardware kits for motivated young builders.',
      bodyMarkdown: `## Access for Every Curious Learner

We believe every young person deserves access to rigorous, joyful technology education. Fellowships are awarded on curiosity and community need—no prior coding background required.

Contact **admissions@beyondai.edu** for details and dates.`,
      eventDate: null,
      eventLocation: null,
      imageUrl: '/images/news-fellowships.jpg',
      imageAlt: 'Open glowing science textbook launching a miniature paper rocket with emerald sparkles',
      status: ContentStatus.PUBLISHED,
      isFeatured: false,
      publishedAt: new Date('2026-01-28T11:00:00Z'),
    },
    {
      slug: 'winter-cybersecurity-summit-2026',
      title: 'Winter Cybersecurity Summit & Digital Defenders Showcase',
      type: NewsType.EVENT,
      excerpt:
        'Middle and high school defenders present live cryptography demos, web-hardening labs, and a friendly family Capture-the-Flag challenge.',
      bodyMarkdown: `## Defending Tomorrow's Internet

Join our Digital Defenders cohort for an afternoon of hands-on cybersecurity demonstrations built specifically for young learners and their families.

### Summit Highlights
- **1:00 PM** — Opening keynote: *How Encryption Keeps Everyday Life Safe*
- **1:45 PM** — Live sandboxed web-hardening walkthroughs led by student mentors
- **2:30 PM** — Family Capture-the-Flag puzzle arena (beginner-friendly!)
- **3:30 PM** — Take-home digital hygiene checklist & Q&A with security engineers`,
      eventDate: new Date('2026-12-12T18:00:00Z'),
      eventLocation: 'Discovery Campus — Cyber Defense Studio',
      imageUrl: '/images/news-cybersecurity-key.png',
      imageAlt: 'Minimalist space-navy bird holding a glowing emerald key beside a golden padlock on a soft sky background',
      status: ContentStatus.PUBLISHED,
      isFeatured: true,
      publishedAt: new Date('2026-02-14T11:00:00Z'),
    },
    {
      slug: 'autumn-ai-ethics-symposium-draft',
      title: 'Internal Draft: Autumn Youth AI Ethics Symposium',
      type: NewsType.ANNOUNCEMENT,
      excerpt: 'Unpublished announcement draft under review by campus staff.',
      bodyMarkdown: 'Unpublished internal draft that should never appear on the public website.',
      eventDate: null,
      eventLocation: null,
      status: ContentStatus.DRAFT,
      isFeatured: false,
      publishedAt: null,
    },
  ];

  for (const item of newsItems) {
    await prisma.newsItem.upsert({
      where: { slug: item.slug },
      update: {},
      create: item,
    });
  }

  // 7. Seed Default Media Library Folders
  const folders = [
    { name: 'Hero & Banners', slug: 'hero-banners' },
    { name: 'Programs', slug: 'programs' },
    { name: 'News & Events', slug: 'news-events' },
    { name: 'Campus Life', slug: 'campus-life' },
  ];

  for (const folder of folders) {
    await prisma.mediaFolder.upsert({
      where: { slug: folder.slug },
      update: {},
      create: folder,
    });
  }

  // 7b. Seed Built-In Campus Illustrations into Cloud Media Library (idempotent)
  const heroFolder = await prisma.mediaFolder.findUnique({ where: { slug: 'hero-banners' } });
  const programsFolder = await prisma.mediaFolder.findUnique({ where: { slug: 'programs' } });
  const newsFolder = await prisma.mediaFolder.findUnique({ where: { slug: 'news-events' } });
  const campusFolder = await prisma.mediaFolder.findUnique({ where: { slug: 'campus-life' } });
  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });

  const starterMedia: Array<{
    sourceFile: string;
    originalName: string;
    altText: string;
    folderId: string | null;
    programSlug: string | null;
    newsSlug: string | null;
    isHeroBg: boolean;
  }> = [
    {
      sourceFile: 'hero-space-bg.jpg',
      originalName: 'beyond-ai-hero-cosmos.jpg',
      altText: 'Deep space navy horizon with glowing planet and launching rockets',
      folderId: heroFolder?.id ?? null,
      programSlug: null,
      newsSlug: null,
      isHeroBg: true,
    },
    {
      sourceFile: 'metrics-stars-bg.jpg',
      originalName: 'beyond-ai-metrics-stars.jpg',
      altText: 'Deep space navy starry banner with subtle curved cosmic ribbons',
      folderId: heroFolder?.id ?? null,
      programSlug: null,
      newsSlug: null,
      isHeroBg: false,
    },
    {
      sourceFile: 'program-circuits.jpg',
      originalName: 'program-logic-code-circuits.jpg',
      altText: 'Glowing geometric circuit traces and LED microcontroller illustration',
      folderId: programsFolder?.id ?? null,
      programSlug: 'junior-inventors-computing-circuits',
      newsSlug: null,
      isHeroBg: false,
    },
    {
      sourceFile: 'program-robotics.jpg',
      originalName: 'program-autonomous-robotics.jpg',
      altText: 'Minimalist autonomous wheeled rover with ultrasonic radar waves illustration',
      folderId: programsFolder?.id ?? null,
      programSlug: 'autonomous-robotics-embedded-systems',
      newsSlug: null,
      isHeroBg: false,
    },
    {
      sourceFile: 'program-ethical-ai.jpg',
      originalName: 'program-critical-computing-ethical-ai.jpg',
      altText: 'Luminous geometric prism splitting light into balanced computing nodes illustration',
      folderId: programsFolder?.id ?? null,
      programSlug: 'ethical-ai-critical-computing',
      newsSlug: null,
      isHeroBg: false,
    },
    {
      sourceFile: 'program-cybersecurity.jpg',
      originalName: 'program-cybersecurity-defenders.jpg',
      altText: 'Faceted cobalt and emerald crystal shield encircled by glowing orbital rings',
      folderId: programsFolder?.id ?? null,
      programSlug: null,
      newsSlug: null,
      isHeroBg: false,
    },
    {
      sourceFile: 'program-cybersecurity-key.png',
      originalName: 'program-cybersecurity-cipher-key.png',
      altText: 'Glowing emerald and gold geometric key inside a concentric cyan cipher ring on deep space navy',
      folderId: programsFolder?.id ?? null,
      programSlug: 'cybersecurity-digital-defenders',
      newsSlug: null,
      isHeroBg: false,
    },
    {
      sourceFile: 'news-open-house.jpg',
      originalName: 'news-spring-open-house.jpg',
      altText: 'Young builders assembling a miniature wheeled rover on a glowing workbench',
      folderId: newsFolder?.id ?? null,
      programSlug: null,
      newsSlug: 'spring-open-house-2026',
      isHeroBg: false,
    },
    {
      sourceFile: 'news-robotics-win.jpg',
      originalName: 'news-regional-robotics-win.jpg',
      altText: 'Autonomous wheeled robot raising a glowing green trophy ribbon with celebratory sparkles',
      folderId: newsFolder?.id ?? null,
      programSlug: null,
      newsSlug: 'middle-school-team-wins-regional-robotics',
      isHeroBg: false,
    },
    {
      sourceFile: 'news-fellowships.jpg',
      originalName: 'news-community-fellowships.jpg',
      altText: 'Open glowing science textbook launching a miniature paper rocket with emerald sparkles',
      folderId: newsFolder?.id ?? null,
      programSlug: null,
      newsSlug: 'fall-scholarship-fellowships-open',
      isHeroBg: false,
    },
    {
      sourceFile: 'news-cybersecurity-summit.jpg',
      originalName: 'news-winter-cybersecurity-summit.jpg',
      altText: 'Faceted navy and emerald crystal shield with golden padlock and winter encryption nodes over a laptop terminal',
      folderId: newsFolder?.id ?? null,
      programSlug: null,
      newsSlug: null,
      isHeroBg: false,
    },
    {
      sourceFile: 'news-cybersecurity-key.png',
      originalName: 'news-winter-cybersecurity-key.png',
      altText: 'Minimalist space-navy bird holding a glowing emerald key beside a golden padlock on a soft sky background',
      folderId: newsFolder?.id ?? null,
      programSlug: null,
      newsSlug: 'winter-cybersecurity-summit-2026',
      isHeroBg: false,
    },
    {
      sourceFile: 'why-vision-studio.jpg',
      originalName: 'why-us-vision-studio.jpg',
      altText: 'Isometric robotics wheel, glowing emerald microchip, and miniature robotic arm on a studio platform',
      folderId: campusFolder?.id ?? null,
      programSlug: null,
      newsSlug: null,
      isHeroBg: false,
    },
    {
      sourceFile: 'why-mission-arc.png',
      originalName: 'why-us-mission-orbital-arc.png',
      altText: 'Luminous emerald orbital arc with an explorer craft gliding across deep space',
      folderId: campusFolder?.id ?? null,
      programSlug: null,
      newsSlug: null,
      isHeroBg: false,
    },
    {
      sourceFile: 'why-values-birds.png',
      originalName: 'why-us-values-teamwork.png',
      altText: 'Two minimalist geometric birds working together to lift a glowing emerald cube',
      folderId: campusFolder?.id ?? null,
      programSlug: null,
      newsSlug: null,
      isHeroBg: false,
    },
  ];

  for (const item of starterMedia) {
    const srcPath = path.resolve(process.cwd(), 'public', 'images', item.sourceFile);
    if (!fs.existsSync(srcPath)) continue;

    let asset = await prisma.mediaAsset.findFirst({
      where: { originalName: item.originalName },
    });

    if (!asset) {
      const isPng = item.sourceFile.toLowerCase().endsWith('.png');
      const ext = isPng ? 'png' : 'jpg';
      const mimeType = isPng ? 'image/png' : 'image/jpeg';
      const storageKey = `${crypto.randomUUID()}.${ext}`;
      const destPath = path.join(uploadsDir, storageKey);
      fs.copyFileSync(srcPath, destPath);
      const stat = fs.statSync(destPath);

      asset = await prisma.mediaAsset.create({
        data: {
          source: MediaSource.UPLOAD,
          originalName: item.originalName,
          storageKey,
          externalUrl: null,
          mimeType,
          sizeBytes: stat.size,
          altText: item.altText,
          folderId: item.folderId,
          uploadedById: admin.id,
        },
      });
    }

    const mediaUrl = `/api/v1/media/${asset.id}`;
    if (item.programSlug) {
      await prisma.program.updateMany({
        where: {
          slug: item.programSlug,
          OR: [{ imageUrl: null }, { imageUrl: { startsWith: '/images/' } }],
        },
        data: { imageUrl: mediaUrl, imageAlt: item.altText },
      });
    } else if (item.newsSlug) {
      await prisma.newsItem.updateMany({
        where: {
          slug: item.newsSlug,
          OR: [{ imageUrl: null }, { imageUrl: { startsWith: '/images/' } }],
        },
        data: { imageUrl: mediaUrl, imageAlt: item.altText },
      });
    } else if (item.isHeroBg) {
      const currentSettings = await prisma.siteSettings.findUnique({
        where: { id: 'default' },
        select: { heroConfig: true },
      });
      if (
        currentSettings?.heroConfig &&
        typeof currentSettings.heroConfig === 'object' &&
        !Array.isArray(currentSettings.heroConfig)
      ) {
        const hc = currentSettings.heroConfig as Record<string, unknown>;
        if (!hc.bgImageUrl || hc.bgImageUrl === '/images/hero-space-bg.jpg') {
          await prisma.siteSettings.update({
            where: { id: 'default' },
            data: { heroConfig: { ...hc, bgImageUrl: mediaUrl } },
          });
        }
      }
    }
  }

  // 8. Seed Initial Audit Log Entries (only if empty)
  const auditCount = await prisma.auditLog.count();
  if (auditCount === 0) {
    const now = Date.now();
    await prisma.auditLog.createMany({
      data: [
        {
          actorId: admin.id,
          actorEmail: admin.email,
          actorRole: admin.role,
          action: 'SYSTEM_SEEDED',
          entityType: 'SiteSettings',
          entityId: 'default',
          summary: 'Initialized Beyond AI University campus content and staff roles',
          createdAt: new Date(now - 36 * 60 * 60 * 1000),
        },
        {
          actorId: admin.id,
          actorEmail: admin.email,
          actorRole: admin.role,
          action: 'SETTINGS_UPDATED',
          entityType: 'SiteSettings',
          entityId: 'default',
          summary: 'Configured Hero Studio layout, Space Glow canvas, and wave divider',
          createdAt: new Date(now - 18 * 60 * 60 * 1000),
        },
        {
          actorId: admin.id,
          actorEmail: admin.email,
          actorRole: admin.role,
          action: 'PROGRAM_PUBLISHED',
          entityType: 'Program',
          entityId: 'cybersecurity-digital-defenders',
          summary: 'Published Cybersecurity & Digital Defenders Academy live to /',
          createdAt: new Date(now - 9 * 60 * 60 * 1000),
        },
        {
          actorId: admin.id,
          actorEmail: admin.email,
          actorRole: admin.role,
          action: 'NEWS_PUBLISHED',
          entityType: 'NewsItem',
          entityId: 'winter-cybersecurity-summit-2026',
          summary: 'Published Winter Cybersecurity Summit & Digital Defenders Showcase',
          createdAt: new Date(now - 3 * 60 * 60 * 1000),
        },
      ],
    });
  }

  // 9. Seed Rich 28-Day Privacy-First Analytics Data (idempotent: seeds if fewer than 7 active days in last 14 days)
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const recentViews = await prisma.analyticsEvent.findMany({
    where: {
      eventType: AnalyticsEventType.PAGE_VIEW,
      createdAt: { gte: fourteenDaysAgo },
    },
    select: { createdAt: true },
  });
  const activeRecentDays = new Set(recentViews.map((e) => e.createdAt.toISOString().slice(0, 10)));

  if (activeRecentDays.size < 7) {
    // Deterministic PRNG so seeded traffic curves look natural and consistent
    let rngState = 20260418;
    const nextRand = () => {
      rngState = (rngState * 1664525 + 1013904223) % 4294967296;
      return rngState / 4294967296;
    };

    const programTargets = [
      { slug: 'junior-inventors-computing-circuits', weight: 0.31, baseDwell: 86 },
      { slug: 'autonomous-robotics-embedded-systems', weight: 0.30, baseDwell: 108 },
      { slug: 'ethical-ai-critical-computing', weight: 0.22, baseDwell: 94 },
      { slug: 'cybersecurity-digital-defenders', weight: 0.17, baseDwell: 78 },
    ] as const;

    const newsTargets = [
      { slug: 'spring-open-house-2026', weight: 0.38, baseDwell: 72 },
      { slug: 'middle-school-team-wins-regional-robotics', weight: 0.26, baseDwell: 64 },
      { slug: 'winter-cybersecurity-summit-2026', weight: 0.22, baseDwell: 76 },
      { slug: 'fall-scholarship-fellowships-open', weight: 0.14, baseDwell: 58 },
    ] as const;

    function pickWeighted<T extends { weight: number }>(list: readonly T[]): T {
      const r = nextRand();
      let acc = 0;
      for (const item of list) {
        acc += item.weight;
        if (r <= acc) return item;
      }
      return list[list.length - 1]!;
    }

    const analyticsBatch: Array<{
      eventType: AnalyticsEventType;
      path: string;
      contentType: AnalyticsContentType;
      contentSlug: string | null;
      durationSec: number | null;
      deviceType: DeviceType;
      createdAt: Date;
    }> = [];

    const nowMs = Date.now();
    // 28 days of realistic campus traffic with healthy recent growth (~+28% vs prior 14 days)
    for (let daysAgo = 27; daysAgo >= 0; daysAgo--) {
      const dayBase = new Date(nowMs - daysAgo * 24 * 60 * 60 * 1000);
      dayBase.setUTCHours(10, 0, 0, 0);

      // Gentle upward trend + realistic weekday/weekend wave
      const growthFactor = daysAgo < 14 ? 1.32 : 0.94;
      const waveFactor = 0.8 + 0.38 * Math.sin((27 - daysAgo) * 0.75 + 0.6);
      const dailyLandingVisits = Math.max(
        6,
        Math.round((13 + nextRand() * 7) * growthFactor * waveFactor),
      );

      for (let v = 0; v < dailyLandingVisits; v++) {
        const deviceType = nextRand() < 0.67 ? DeviceType.DESKTOP : DeviceType.MOBILE;
        const ts = new Date(dayBase.getTime() + Math.floor(nextRand() * 11 * 60 * 60 * 1000));

        // Landing page view
        analyticsBatch.push({
          eventType: AnalyticsEventType.PAGE_VIEW,
          path: '/',
          contentType: AnalyticsContentType.LANDING,
          contentSlug: null,
          durationSec: null,
          deviceType,
          createdAt: ts,
        });

        // Landing dwell time (~70% of sessions send visibility beacon)
        if (nextRand() < 0.72) {
          analyticsBatch.push({
            eventType: AnalyticsEventType.TIME_ON_PAGE,
            path: '/',
            contentType: AnalyticsContentType.LANDING,
            contentSlug: null,
            durationSec: Math.round(28 + nextRand() * 68),
            deviceType,
            createdAt: new Date(ts.getTime() + 45_000),
          });
        }

        // ~42% of visitors click through to a Program or News card
        if (nextRand() < 0.42) {
          const isProgram = nextRand() < 0.64;
          if (isProgram) {
            const prog = pickWeighted(programTargets);
            const progPath = `/programs/${prog.slug}`;
            analyticsBatch.push({
              eventType: AnalyticsEventType.CONTENT_CLICK,
              path: '/',
              contentType: AnalyticsContentType.PROGRAM,
              contentSlug: prog.slug,
              durationSec: null,
              deviceType,
              createdAt: new Date(ts.getTime() + 18_000),
            });
            analyticsBatch.push({
              eventType: AnalyticsEventType.PAGE_VIEW,
              path: progPath,
              contentType: AnalyticsContentType.PROGRAM,
              contentSlug: prog.slug,
              durationSec: null,
              deviceType,
              createdAt: new Date(ts.getTime() + 20_000),
            });
            analyticsBatch.push({
              eventType: AnalyticsEventType.TIME_ON_PAGE,
              path: progPath,
              contentType: AnalyticsContentType.PROGRAM,
              contentSlug: prog.slug,
              durationSec: Math.round(prog.baseDwell * (0.65 + nextRand() * 0.75)),
              deviceType,
              createdAt: new Date(ts.getTime() + 95_000),
            });
          } else {
            const article = pickWeighted(newsTargets);
            const newsPath = `/news/${article.slug}`;
            analyticsBatch.push({
              eventType: AnalyticsEventType.CONTENT_CLICK,
              path: '/',
              contentType: AnalyticsContentType.NEWS,
              contentSlug: article.slug,
              durationSec: null,
              deviceType,
              createdAt: new Date(ts.getTime() + 15_000),
            });
            analyticsBatch.push({
              eventType: AnalyticsEventType.PAGE_VIEW,
              path: newsPath,
              contentType: AnalyticsContentType.NEWS,
              contentSlug: article.slug,
              durationSec: null,
              deviceType,
              createdAt: new Date(ts.getTime() + 17_000),
            });
            analyticsBatch.push({
              eventType: AnalyticsEventType.TIME_ON_PAGE,
              path: newsPath,
              contentType: AnalyticsContentType.NEWS,
              contentSlug: article.slug,
              durationSec: Math.round(article.baseDwell * (0.65 + nextRand() * 0.7)),
              deviceType,
              createdAt: new Date(ts.getTime() + 80_000),
            });
          }
        }
      }
    }

    await prisma.analyticsEvent.createMany({ data: analyticsBatch });
    console.log(`Seeded ${analyticsBatch.length} privacy-first analytics events across 28 days.`);
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
