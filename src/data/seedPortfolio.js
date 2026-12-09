export const INITIAL_PROFILE = {
  name: 'Vimalesh Balachandran',
  handle: 'vimal.dev',
  roleTitle: 'Full-Stack Software Engineer',
  taglineRecruiter:
    'Full-stack developer building reliable web applications and APIs with Java, Spring Boot, React, TypeScript, Node.js, and SQL.',
  taglineFreelance:
    'I build production web apps, REST APIs, and SQL-backed dashboards — delivered fast with clean architecture.',
  availabilityStatus: 'Open to Full-Stack Roles & Freelance',
  availabilityMode: 'available',
  location: 'India · Remote Ready',
  email: 'vimaleshbalachandran@gmail.com',
  github: 'https://github.com/vimaleshbalachandran',
  linkedin: 'https://www.linkedin.com/in/vimaleshbalachandran',
  resumeUrl: '#contact',
  bioRecruiter:
    'I build end-to-end applications across React/TypeScript frontends, Node.js & Spring Boot backends, and relational SQL databases — and I am actively expanding into Data Science.',
  bioFreelance:
    'From MVPs and custom admin dashboards to Java/Spring Boot or Node.js APIs and SQL performance tuning, I help startups and teams ship dependable software with zero-bloat UIs and clear documentation.',
  skills: [
    { name: 'Java', category: 'Backend', level: 88, focus: 'Core' },
    { name: 'Spring Boot', category: 'Backend', level: 84, focus: 'Core' },
    { name: 'Node.js', category: 'Backend', level: 85, focus: 'Core' },
    { name: 'React', category: 'Frontend', level: 88, focus: 'Core' },
    { name: 'TypeScript', category: 'Frontend', level: 82, focus: 'Core' },
    { name: 'JavaScript', category: 'Frontend', level: 90, focus: 'Core' },
    { name: 'SQL', category: 'Data & DB', level: 86, focus: 'Core' },
    { name: 'HTML5 / CSS3', category: 'Frontend', level: 92, focus: 'Core' },
  ],
  services: [
    {
      id: 'srv-fullstack',
      title: 'Full-Stack Web Apps & MVPs',
      turnaround: '2–4 weeks',
      stack: ['React', 'TypeScript', 'Node.js', 'SQL'],
      description: 'End-to-end web applications with auth, role-based dashboards, and responsive UI.',
    },
    {
      id: 'srv-backend',
      title: 'REST APIs & Backend Systems',
      turnaround: '1–3 weeks',
      stack: ['Java', 'Spring Boot', 'Node.js', 'SQL'],
      description: 'Scalable API design, relational schema modeling, and query optimization.',
    },
    {
      id: 'srv-dashboards',
      title: 'Analytics & Admin Dashboards',
      turnaround: '1–2 weeks',
      stack: ['React', 'SQL', 'REST APIs'],
      description: 'Live operational consoles with role filters, metrics telemetry, and zero-downtime data sync.',
    },
  ],
  dsWorkspace: {
    visible: true,
    title: 'Data Science Lab',
    statusBadge: 'Active Track',
    headline: 'Data science notebooks, SQL analytics, datasets, and ML experiments.',
    entries: [],
  },
};

export const INITIAL_PROJECTS = [
  {
    id: 1,
    slug: 'police-akka-portal',
    title: 'Police Portal',
    tagline: 'Rapid-response women & child safety reporting and case coordination platform.',
    summary:
      'A women and child protection ecosystem built for rapid incident reporting, responder coordination, and clear status tracking.',
    category: 'Full-Stack',
    status: 'published',
    featured: true,
    sortOrder: 1,
    techStack: ['React', 'Spring Boot', 'Java', 'MySQL', 'JWT', 'CSS3'],
    metrics: [
      { label: 'Focus', value: 'Safety Ecosystem' },
      { label: 'Origin', value: 'College Hackathon' },
      { label: 'UX Target', value: '< 3-Click Report' },
    ],
    overview: {
      problem:
        'Citizens and campus coordinators lacked a streamlined, low-friction portal to log safety alerts and track responder status in real time.',
      solution:
        'Designed a clean React interface paired with structured incident workflows so reports reach coordinators quickly with clear priority states.',
      impact:
        'Delivered a working end-to-end hackathon prototype demonstrating rapid triage, role clarity, and accessible mobile-first reporting.',
      deliverables: ['Citizen SOS / Report UI', 'Coordinator Triage Board', 'Status Tracking Workflow'],
      timeline: 'Hackathon Sprint · Dec 2025',
      context: 'Civic Tech / Safety Portal',
    },
    architecture: {
      components: [
        'React Client (Report Wizard + Status Tracker)',
        'Spring Boot REST API + JWT Auth (Incident Validation & Dispatch)',
        'MySQL Relational Store (Users, Cases, SOS Alerts, Evidence)',
      ],
      sqlSchema: `CREATE TABLE incidents (
  id INTEGER PRIMARY KEY,
  reporter_hash TEXT NOT NULL,
  severity TEXT CHECK(severity IN ('low','medium','critical')),
  status TEXT DEFAULT 'open',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);`,
      apiEndpoints: [
        { method: 'POST', path: '/api/incidents', purpose: 'Submit encrypted incident payload' },
        { method: 'GET', path: '/api/incidents?status=open', purpose: 'Fetch active triage queue' },
        { method: 'PATCH', path: '/api/incidents/:id', purpose: 'Assign responder & update state' },
      ],
      tradeoffs:
        'Prioritized minimal form fields and fast client validation over heavy onboarding steps so distressed users can submit alerts quickly.',
      challenges:
        'Balancing responder visibility with reporter privacy by separating public tracking tokens from internal coordinator details.',
    },
    liveUrl: '',
    repoUrl: 'https://github.com/vimaleshbalachandran/police-portal',
    screenshots: ['/previews/police-portal-home.png', '/previews/police-portal-dashboard.png'],
  },
  {
    id: 4,
    slug: 'zero-downtime-portfolio-cms',
    title: 'Live Control-Center Portfolio CMS',
    tagline: 'Full-stack engineering portfolio with live PostgreSQL/SQLite persistence and SSE updates.',
    summary:
      'Self-hosted developer dashboard powered by React, Node.js, and relational SQL with real-time Server-Sent Events and dual-audience views.',
    category: 'Full-Stack',
    status: 'published',
    featured: true,
    sortOrder: 4,
    techStack: ['React', 'JavaScript', 'Node.js', 'SQL'],
    metrics: [
      { label: 'Sync', value: 'SSE Real-Time Push' },
      { label: 'Database', value: 'PostgreSQL / SQLite' },
      { label: 'Architecture', value: 'Zero-Framework HTTP' },
    ],
    overview: {
      problem:
        'Static portfolios require editing source code, rebuilding, and redeploying just to add a new project or change availability.',
      solution:
        'Built a modular React control-center UI backed by a zero-framework Node.js HTTP API, persistent relational SQL storage, and live SSE event streams.',
      impact:
        'Delivers sub-second stack filtering, keyboard command palette navigation, and live portfolio synchronization across connected clients.',
      deliverables: ['Recruiter/Freelance Lens UI', 'Ctrl+K Command Palette', 'Node.js REST + SSE API'],
      timeline: 'Live Production Architecture',
      context: 'Developer Platform / Full-Stack Build',
    },
    architecture: {
      components: [
        'React Control Center UI + Command Palette',
        'Node.js HTTP + HMAC Auth + SSE Event Bus',
        'Relational SQL Tables (profile, projects, events, inquiries)',
      ],
      sqlSchema: `CREATE TABLE projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  status TEXT DEFAULT 'published',
  tech_stack TEXT NOT NULL,
  updated_at TEXT NOT NULL
);`,
      apiEndpoints: [
        { method: 'GET', path: '/api/bootstrap', purpose: 'Hydrate dashboard state from SQL' },
        { method: 'GET', path: '/api/stream', purpose: 'Push instant SSE refresh to open tabs' },
        { method: 'POST', path: '/api/projects', purpose: 'Publish new project live without restart' },
      ],
      tradeoffs:
        'Used Node built-in http, crypto, and node:sqlite alongside PostgreSQL support to eliminate fragile native build dependencies while keeping real SQL persistence.',
      challenges:
        'Supporting both live server persistence when hosted full-stack and graceful fallback if previewed as a static frontend.',
    },
    liveUrl: 'https://portfolio-o0wi.onrender.com/',
    repoUrl: 'https://github.com/vimaleshbalachandran/Portfolio',
    screenshots: ['/previews/portfolio-control-center.png'],
  },
  {
    id: 6,
    slug: 'frostline',
    title: 'Frostline',
    tagline: 'Unified AC Service Marketplace Platform',
    summary: 'Unified AC Service Marketplace Platform connecting customers, technicians, and administrators.',
    category: 'Full-Stack',
    status: 'published',
    featured: true,
    sortOrder: 50,
    techStack: [
      'Java 23',
      'Spring Boot 3',
      'React 18',
      'TypeScript',
      'Tailwind CSS',
      'Spring Security',
      'JWT',
      'Spring Data JPA',
      'H2',
      'PostgreSQL support',
      'Maven',
      'Vite',
    ],
    metrics: [
      { label: 'Focus', value: 'HVAC Service Marketplace' },
      { label: 'Core Workflow', value: 'Booking-to-Service Tracking' },
      { label: 'User Roles', value: 'Customer, Technician & Admin' },
    ],
    overview: {
      problem:
        'Fragmented AC repair services, unclear pricing, and inefficient technician coordination create difficulties for customers and service providers.',
      solution:
        'Built a centralized AC service marketplace connecting customers, technicians and administrators through service booking, technician management, itemized quotations and service tracking.',
      impact:
        'Streamlines service booking, improves quotation transparency, enables technician coordination and provides centralized marketplace administration.',
      timeline: 'Full-Stack Marketplace Build',
      context: 'Coimbatore AC Service Platform',
      deliverables: ['Bilingual Customer Marketplace', 'Technician Quotation App', 'Admin Operations Console'],
    },
    architecture: {
      components: [
        'React 18 + TypeScript + Tailwind Role Portals',
        'Spring Boot 3 + Spring Security JWT REST API',
        'Spring Data JPA + H2 / PostgreSQL Persistence',
      ],
      sqlSchema: `SELECT
    b.id,
    u.name AS customer_name,
    b.booking_date,
    b.status
FROM bookings b
JOIN users u
    ON b.customer_id = u.id;`,
      apiEndpoints: [
        { method: 'POST', path: '/api/auth/register', purpose: 'Register customer or technician account' },
        { method: 'POST', path: '/api/auth/login', purpose: 'Authenticate and issue JWT token' },
        { method: 'GET', path: '/api/auth/me', purpose: 'Fetch authenticated user profile' },
        { method: 'POST', path: '/api/bookings', purpose: 'Create zone-validated AC service booking' },
        { method: 'GET', path: '/api/bookings', purpose: 'List bookings for active role' },
        { method: 'GET', path: '/api/bookings/{id}', purpose: 'Inspect booking & quotation details' },
        { method: 'PATCH', path: '/api/bookings/{id}/status', purpose: 'Advance booking workflow status' },
        { method: 'PATCH', path: '/api/bookings/{id}/assign', purpose: 'Assign certified technician' },
        { method: 'PATCH', path: '/api/bookings/{id}/cancel', purpose: 'Cancel active booking' },
        { method: 'GET', path: '/api/catalog/categories', purpose: 'Fetch AC service categories' },
        { method: 'GET', path: '/api/catalog/services', purpose: 'Fetch rate-card AC services' },
        { method: 'POST', path: '/api/quotations', purpose: 'Submit itemized technician quotation' },
      ],
      tradeoffs:
        'Prioritized a structured booking and technician-assignment workflow over unrestricted service availability to ensure service requests are handled within supported locations and technician capacity.',
      challenges:
        'Coordinating multi-role booking state transitions across customer approval, technician assignment, and admin settlement.',
    },
    liveUrl: '',
    repoUrl: 'https://github.com/vimaleshbalachandran/Frostline',
    screenshots: ['/previews/frostline-marketplace.png', '/previews/frostline-admin.png'],
  },
  {
    id: 5,
    slug: 'workforceiq',
    title: 'WorkforceIQ',
    tagline: 'Smart Employee Attendance and Workforce Management System',
    summary: 'Smart Employee Attendance and Workforce Management System.',
    category: 'Full-Stack',
    status: 'published',
    featured: true,
    sortOrder: 50,
    techStack: ['React.js', 'Vite', 'Axios', 'Java 17', 'Spring Boot 3.3.5', 'MySQL'],
    metrics: [
      { label: 'Focus', value: 'Workforce Management' },
      { label: 'Database', value: 'MySQL' },
      { label: 'Integrity', value: '1 Record per Employee per Day' },
    ],
    overview: {
      problem:
        'Manual attendance tracking and fragmented employee management make workforce monitoring and attendance administration difficult.',
      solution:
        'Developed a centralized attendance management platform with automated attendance classification, employee dashboards, leave workflows and workforce analytics.',
      impact:
        'Digitized attendance operations, centralized workforce records and improved visibility into employee attendance and working-hour patterns.',
      timeline: 'Full-Stack Workforce Platform',
      context: 'HR & Attendance Analytics',
      deliverables: ['Employee Health Score Dashboard', 'Admin Team Pulse Console', 'Leave & Correction Workflows'],
    },
    architecture: {
      components: [
        'React + Axios Role-Protected Portals',
        'Spring Boot 3.3.5 + JWT Security Filter',
        'MySQL Relational Schema with Daily Unique Constraints',
      ],
      sqlSchema: `SELECT
    status,
    COUNT(*) AS total
FROM attendance
WHERE attendance_date = CURRENT_DATE
GROUP BY status;`,
      apiEndpoints: [
        { method: 'GET', path: '/api/admin/dashboard', purpose: 'Aggregate Team Pulse & department rates' },
        { method: 'GET', path: '/api/admin/employees', purpose: 'List and search workforce directory' },
        { method: 'POST', path: '/api/admin/employees', purpose: 'Onboard new employee record' },
        { method: 'PATCH', path: '/api/admin/employees/{id}', purpose: 'Update employee status or role' },
        { method: 'GET', path: '/api/admin/departments', purpose: 'Fetch department attendance metrics' },
        { method: 'GET', path: '/api/admin/attendance', purpose: 'Inspect daily attendance logs' },
        { method: 'GET', path: '/api/admin/leaves', purpose: 'Review pending leave requests' },
      ],
      tradeoffs:
        'Prioritized automated attendance tracking and database-level duplicate prevention over flexible multi-shift attendance handling to maintain consistent employee attendance records.',
      challenges:
        'Enforcing atomic once-per-day check-in/check-out invariants and recalculating attendance states on approved corrections.',
    },
    liveUrl: '',
    repoUrl: 'https://github.com/vimaleshbalachandran/WorkforceIQ',
    screenshots: ['/previews/workforceiq-employee.png', '/previews/workforceiq-admin.png'],
  },
  {
    id: 3,
    slug: 'springboot-order-ledger-api',
    title: 'Order & Inventory REST Engine',
    tagline: 'Transactional Java + Spring Boot API with relational SQL integrity.',
    summary:
      'Production-style backend service demonstrating layered Spring Boot architecture, DTO validation, and ACID-safe SQL stock updates.',
    category: 'Backend / API',
    status: 'published',
    featured: false,
    sortOrder: 3,
    techStack: ['Java', 'Spring Boot', 'SQL'],
    metrics: [
      { label: 'Architecture', value: 'Controller → Service → Repo' },
      { label: 'Consistency', value: 'ACID Transactions' },
      { label: 'Validation', value: 'DTO + Global Handler' },
    ],
    overview: {
      problem:
        'Concurrent checkout requests can oversell inventory when stock checks and order writes are not wrapped in atomic database transactions.',
      solution:
        'Structured a Spring Boot REST API using transactional service boundaries, optimistic/row locking in SQL, and clean error contracts.',
      impact:
        'Prevents race-condition stock drift while providing predictable JSON error responses for frontend & freelance client integrations.',
      deliverables: ['REST API Spec', 'Relational SQL Schema', 'Transactional Service Layer'],
      timeline: 'Backend Architecture Showcase',
      context: 'Enterprise Java / Freelance Backend',
    },
    architecture: {
      components: [
        'Spring Web REST Controllers + Bean Validation',
        '@Transactional Service Layer',
        'Spring Data JPA / SQL Relational Schema',
      ],
      sqlSchema: `UPDATE inventory
SET available_qty = available_qty - ?
WHERE sku = ? AND available_qty >= ?;`,
      apiEndpoints: [
        { method: 'POST', path: '/api/v1/orders', purpose: 'Create atomic order & reserve stock' },
        { method: 'GET', path: '/api/v1/inventory/:sku', purpose: 'Check real-time stock level' },
      ],
      tradeoffs:
        'Chose atomic conditional SQL updates over distributed locks to keep deployment simple on a single relational database.',
      challenges:
        'Ensuring idempotent retries and clear 409 Conflict responses when concurrent buyers claim the last unit.',
    },
    liveUrl: '',
    repoUrl: 'https://github.com/vimaleshbalachandran',
    screenshots: [],
  },
];

export const INITIAL_EVENTS = [
  {
    id: 3,
    title: 'Technical Paper Presentation',
    date: 'Sept 2025',
    tag: 'Winner',
    description:
      "Participated in a college-based event held on Engineer's Day (15th Sept) and presented a technical paper on Drone Technology, securing 1st place.",
    link: '',
    status: 'published',
    sortOrder: 3,
  },
  {
    id: 2,
    title: 'AICTE BootCamp',
    date: 'Feb 2026',
    tag: 'Attendee',
    description:
      'Attended an AICTE-conducted bootcamp after clearing early screening rounds, focusing on problem discovery and building connections with entrepreneurs and engineers.',
    link: '',
    status: 'published',
    sortOrder: 2,
  },
  {
    id: 1,
    title: 'Symposium',
    date: 'March 2026',
    tag: 'Winner',
    description:
      'Developed a responsive website within the competition timeframe and secured 1st Prize in the University-level Symposium.',
    link: '',
    status: 'published',
    sortOrder: 1,
  },
  {
    id: 5,
    title: "ENGINEER'S DAY-26",
    date: 'Sept 2026',
    tag: 'Event Co-Ordinator',
    description:
      "Appointed Head of the Organizing Committee for our university's National Engineer's Day celebration, leading coordination, problem-solving, and team execution.",
    link: '',
    status: 'published',
    sortOrder: 50,
  },
  {
    id: 4,
    title: 'StartupTN-Tenkasi Hackathon',
    date: '',
    tag: 'Hackathon',
    description:
      "Selected for the second round of the StartupTN Hackathon (Tamil Nadu Government initiative) and awarded the Jury's Special Appreciation Award.",
    link: '',
    status: 'published',
    sortOrder: 50,
  },
  {
    id: 6,
    title: 'Intellathon 2k26',
    date: '',
    tag: 'Hackathon Organiser',
    description:
      'Served among 15 organizers for Intellathon 2k26 (Dhanalakshmi Srinivasan University & Dongguk University, South Korea), managing participants, jury coordination, and student volunteers.',
    link: '',
    status: 'published',
    sortOrder: 50,
  },
];
