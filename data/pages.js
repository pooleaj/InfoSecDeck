// Per-page browser tab title and meta description. showPage() in js/app.js applies these, so the tab,
// browser history, screen readers and link previews say where you are instead of repeating the home page.
// t: tab title, without the site name (the app appends " — InfoSecDeck"). d: meta description, about 70-160 characters.
// Every .page in index.html needs an entry (node tools/validate-data.js checks). "domain" and "homelab-detail" are
// fallbacks: those views set their own title from the domain or lab being shown.
// p: the page's URL path (no slashes), e.g. "cert-rankings" -> https://infosecdeck.com/cert-rankings. Default is the page id.
// Domain detail lives under /domains/<id> and lab detail under /home-lab/<id>. noindex: keep the page out of search results.
// After changing a path run: node tools/sync-routes.js  (rewrites vercel.json, serve.json and sitemap.xml to match).
window.ISD_DATA = window.ISD_DATA || {};
window.ISD_DATA.pageMeta = {
  "home":            { "t": "Cybersecurity Career Guide", "d": "Map your cybersecurity career path. Explore 9 security domains, 150+ certifications, interview prep, and AI-powered resume feedback — completely free." },
  "ladder":          { "t": "Cybersecurity Career Ladder", "p": "career-ladder", "d": "Six tiers from help desk to CISO, with the job titles at each step and where the path splits into individual contributor and management tracks." },
  "domains":         { "t": "Cybersecurity Domains and Specializations", "p": "domains", "d": "Every major security specialization, from SOC and cloud to GRC and AI security: the skills, tools, certifications and how to break in." },
  "domain":          { "t": "Security Domain", "d": "Skills, tools, certifications, a day in the life and the steps to break into this cybersecurity specialization." },
  "certs":           { "t": "Cybersecurity Certification Roadmap", "p": "certifications", "d": "A grid of security certifications by domain and career stage, with exam details, cost, and how to compare and track them." },
  "certranks":       { "t": "Cybersecurity Cert Rankings", "p": "cert-rankings", "d": "Rank security certifications by demand, pay potential, value for money and beginner friendliness. Estimates are labelled." },
  "training":        { "t": "Cybersecurity Training, Degrees and Bootcamps", "p": "training", "d": "Certificates, degrees, bootcamps and labs for every level, with approximate costs and length. Prices change, so confirm with the provider." },
  "games":           { "t": "Cybersecurity Challenges and Practice Games", "p": "challenges", "d": "Practice security skills with a CTF, a packet detective, a phishing quiz and MITRE ATT&CK rounds." },
  "roaster":         { "t": "AI Resume Roaster for Cybersecurity", "p": "resume-roaster", "d": "Upload a cybersecurity resume, pick a target role, and get an AI score with specific feedback." },
  "blog":            { "t": "Blog: Cybersecurity Career Guides", "p": "blog", "d": "Career guides, certification breakdowns and job-search advice for getting into and moving up in cybersecurity." },
  "salary":          { "t": "Cybersecurity Salary Guide and Calculator", "p": "salary", "d": "Cybersecurity salary ranges by role, domain and tier for the U.S. market, plus a calculator that adjusts for experience and certifications." },
  "interview":       { "t": "Cybersecurity Interview Prep", "p": "interview-prep", "d": "Domain-specific interview questions and model answers for security roles, with AI follow-ups." },
  "homelab":         { "t": "Cybersecurity Home Lab Guide", "p": "home-lab", "d": "Step-by-step labs for building a security practice environment, from a first VM to SIEM, cloud and detection engineering." },
  "homelab-detail":  { "t": "Home Lab Guide", "d": "A step-by-step cybersecurity home lab: what to install, the commands to run, and what you will learn." },
  "glossary":        { "t": "Cybersecurity Glossary", "p": "glossary", "d": "Plain-English definitions for 200+ security terms and acronyms you will meet in job postings, certifications and on the job." },
  "threats":         { "t": "Threat Landscape and Security News", "p": "threat-landscape", "d": "Curated cybersecurity news and advisories to keep current on threats." },
  "news":            { "t": "Personalized Cybersecurity News Briefing", "p": "daily-briefing", "d": "An AI-personalized daily cybersecurity briefing based on your role and interests." },
  "jobs":            { "t": "Cybersecurity Job Board", "p": "jobs", "d": "Curated cybersecurity job listings by domain and level." },
  "recruiters":      { "t": "For Recruiters", "p": "recruiters", "d": "Reach cybersecurity candidates on InfoSecDeck." },
  "career-ladder":   { "t": "My Career Roadmap", "p": "career-roadmap", "d": "Build a personalized cybersecurity career roadmap from where you are now to your target role." },
  "about":           { "t": "About InfoSecDeck", "p": "about", "d": "Who built InfoSecDeck and why: a free cybersecurity career resource." },
  "pivot":           { "t": "Cybersecurity Career Pivot Advisor", "p": "career-pivot", "d": "Thinking of switching security domains? An AI advisor maps what transfers, what to learn, and how long it may take." },
  "tools":           { "t": "Cybersecurity Tool Encyclopedia", "p": "security-tools", "d": "130+ security tools organized by category, with what each does and a link to the official site. Search by name, tag or category." },
  "calendar":        { "t": "CTF and Cybersecurity Conference Calendar", "p": "calendar", "d": "Upcoming security conferences, CTF competitions and webinars. Confirm dates with the organizer before booking." },
  "resume":          { "t": "Cybersecurity Resume Templates and Tips", "p": "resume-templates", "d": "Role-specific resume templates and tips for cybersecurity job seekers." },
  "feedback":        { "t": "Feature Requests and Issues", "p": "feedback", "d": "Vote on what InfoSecDeck builds next and report problems." },
  "profile":         { "t": "My Profile", "p": "profile", "noindex": true, "d": "Your InfoSecDeck profile, certification progress and settings." },
  "ats":             { "t": "ATS Job Match Scanner", "p": "ats-scanner", "d": "Compare your resume with a job description to see keyword and requirement gaps before you apply." },
  "radar":           { "t": "Role Readiness Radar", "p": "readiness-radar", "d": "See how your skills compare with what a target cybersecurity role asks for, and where the gaps are." },
  "cipher":          { "t": "Cipher: AI Career Guide", "p": "cipher", "d": "Talk through your background and goals with Cipher, an AI career guide that recommends cybersecurity paths and certifications." },
  "mock":            { "t": "AI Mock Interview", "p": "mock-interview", "d": "Practice a cybersecurity interview with an AI interviewer and get feedback on your answers." },
  "auth":            { "t": "Sign In or Create an Account", "p": "sign-in", "noindex": true, "d": "Sign in to InfoSecDeck or create a free account to save your progress." },
  "pricing":         { "t": "Pricing", "p": "pricing", "d": "InfoSecDeck is free to start. See what Pro adds for resume, interview and AI career tools." },
  "pro-welcome":     { "t": "Welcome to Pro", "p": "welcome", "noindex": true, "d": "Your InfoSecDeck Pro plan is active. See what is unlocked and where to start." },
  "privacy":         { "t": "Privacy Policy", "p": "privacy", "d": "How InfoSecDeck collects, uses and protects your information." },
  "tos":             { "t": "Terms of Service", "p": "terms", "d": "The terms that apply when you use InfoSecDeck, including accounts, paid plans and acceptable use." }
};
