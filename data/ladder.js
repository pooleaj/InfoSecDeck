// Certification ladder placement: which cert badges appear in which domain column and tier row.
// This is what the "Certifications" ladder grid renders (see renderCertLadder in js/app.js).
// rows[].key: entry | mid | senior | principal | exec. rows[].cols[0..9] follow the column order of
// .cdom-header in index.html (General, Identity, SOC, Engineering, Cloud, AppSec, Offensive, GRC, DFIR, AI Security).
// Each badge: id (a key in certs or certAliases), short (label), tier (tier-* class), kind (vn vendor-neutral | vs vendor-specific),
// full (hover title), desc (hover text). {"more": "..."} renders a muted placeholder.
window.ISD_DATA = window.ISD_DATA || {};
window.ISD_DATA.ladder = {
 "rows": [
  {
   "key": "entry",
   "cols": [
    [
     {
      "id": "sec-plus",
      "short": "Sec+",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "CompTIA Security+",
      "desc": "A common baseline cert. Vendor-neutral and DoD 8140 approved. Relevant across domains. A common first cert."
     },
     {
      "id": "cc",
      "short": "CC",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "ISC² Certified in Cybersecurity (CC)",
      "desc": "Entry cert from ISC². Covers security principles, network security, and incident response. No experience required."
     },
     {
      "id": "gsec",
      "short": "GSEC",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "GIAC Security Essentials (GSEC)",
      "desc": "Vendor-neutral SANS baseline cert. Broader and more technical than Sec+. Covers real-world security skills."
     },
     {
      "id": "isaca-ccs",
      "short": "CCS <span class=\"cb-new\">NEW</span>",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "ISACA Certified Cybersecurity Specialist (CCS)",
      "desc": "New early-career, skills-focused cert from ISACA. Launching soon; confirm details with ISACA."
     },
     {
      "id": "ccst",
      "short": "CCST",
      "tier": "tier-entry",
      "kind": "vs",
      "full": "Cisco Certified Support Technician (CCST) Cybersecurity",
      "desc": "Low-cost entry cybersecurity cert from Cisco."
     }
    ],
    [
     {
      "id": "sc900",
      "short": "SC-900",
      "tier": "tier-entry",
      "kind": "vs",
      "full": "Microsoft SC-900: Security, Compliance & Identity Fundamentals",
      "desc": "Microsoft's entry-level security/identity cert. Ideal starting point for Azure/M365 environments."
     },
     {
      "id": "okta-pro",
      "short": "Okta Pro",
      "tier": "tier-entry",
      "kind": "vs",
      "full": "Okta Certified Professional",
      "desc": "Vendor cert for Okta platform administrators. Highly relevant for IAM roles at Okta-heavy orgs."
     },
     {
      "id": "ciam",
      "short": "CIAM",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "CIAM (Certified Identity & Access Manager)",
      "desc": "Identity Management Institute cert covering IAM principles, governance, and architecture."
     },
     {
      "id": "cist",
      "short": "CIST",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "Certified Identity and Security Technologist (CIST)",
      "desc": "IMI credential for identity and security systems design and implementation. An approachable first IMI cert."
     }
    ],
    [
     {
      "id": "btl1",
      "short": "BTL1",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "Blue Team Labs Level 1 (BTL1)",
      "desc": "Hands-on defensive security cert from Security Blue Team. Covers SIEM, phishing analysis, threat intel, and DFIR. Highly practical."
     },
     {
      "id": "sc200",
      "short": "SC-200",
      "tier": "tier-entry",
      "kind": "vs",
      "full": "Microsoft SC-200: Security Operations Analyst",
      "desc": "Microsoft's SOC analyst cert. Covers Defender, Sentinel, and M365 security stack."
     },
     {
      "id": "ccfa",
      "short": "CCFA",
      "tier": "tier-entry",
      "kind": "vs",
      "full": "CrowdStrike Certified Falcon Administrator (CCFA)",
      "desc": "Administering the CrowdStrike Falcon EDR platform."
     },
     {
      "id": "gsoc",
      "short": "GSOC",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "GIAC Security Operations Certified (GSOC)",
      "desc": "GIAC entry-level security operations cert (new)."
     }
    ],
    [
     {
      "id": "net-plus",
      "short": "Net+",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "CompTIA Network+",
      "desc": "Networking fundamentals required for security engineering. Covers TCP/IP, DNS, routing, and network troubleshooting."
     },
     {
      "id": "linux-plus",
      "short": "Linux+",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "CompTIA Linux+",
      "desc": "Linux administration fundamentals. Useful knowledge for security engineering roles."
     },
     {
      "id": "a-plus",
      "short": "A+",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "CompTIA A+",
      "desc": "IT fundamentals cert. Covers hardware, OS, networking basics. Often the first cert for career changers entering tech."
     },
     {
      "id": "cnd",
      "short": "C|ND",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "EC-Council Certified Network Defender (C|ND)",
      "desc": "Network defense cert listed on DoD 8140."
     }
    ],
    [
     {
      "id": "aws-ccp",
      "short": "AWS CCP",
      "tier": "tier-entry",
      "kind": "vs",
      "full": "AWS Cloud Practitioner (CLF-C02)",
      "desc": "AWS foundational cert. Required knowledge before AWS security specialty. Cloud concepts, services, pricing."
     },
     {
      "id": "az900",
      "short": "AZ-900",
      "tier": "tier-entry",
      "kind": "vs",
      "full": "Azure Fundamentals (AZ-900)",
      "desc": "Microsoft's cloud fundamentals cert. Required baseline before SC-500. Covers Azure services, pricing, SLAs."
     },
     {
      "id": "kcsa",
      "short": "KCSA",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "Kubernetes and Cloud Native Security Associate (KCSA)",
      "desc": "Entry-level Kubernetes and cloud-native security from CNCF."
     },
     {
      "id": "gcld",
      "short": "GCLD",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "GIAC Cloud Security Essentials (GCLD)",
      "desc": "Vendor-neutral cloud security foundation from GIAC."
     }
    ],
    [
     {
      "id": "bscp",
      "short": "BSCP",
      "tier": "tier-entry",
      "kind": "vs",
      "full": "PortSwigger Burp Suite Certified Practitioner (BSCP)",
      "desc": "Hands-on web application security cert. Covers OWASP Top 10, injection, auth bypass. High practical value."
     },
     {
      "id": "gweb",
      "short": "GWEB",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "GIAC Web Application Penetration Tester (GWAPT)",
      "desc": "SANS entry web app security cert. Covers SQL injection, XSS, CSRF, and web pentesting methodology."
     },
     {
      "id": "ewapt",
      "short": "eWPT",
      "tier": "tier-entry",
      "kind": "vs",
      "full": "INE eWPT (Web Application Penetration Tester)",
      "desc": "INE's practical web application pentesting cert. Covers OWASP Top 10 in a fully hands-on lab environment."
     }
    ],
    [
     {
      "id": "ejpt",
      "short": "eJPT",
      "tier": "tier-entry",
      "kind": "vs",
      "full": "INE eJPT (eLearnSecurity Junior Penetration Tester)",
      "desc": "Affordable entry pentesting cert with practical labs. Real-world network and web pentesting scenarios."
     },
     {
      "id": "pentest-plus",
      "short": "PenTest+",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "CompTIA PenTest+",
      "desc": "Vendor-neutral entry pentesting cert. DoD 8140 approved. Covers planning, scoping, and basic exploitation."
     },
     {
      "id": "ceh",
      "short": "CEH",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "EC-Council CEH (Certified Ethical Hacker)",
      "desc": "Widely recognized entry offensive cert. More theory-focused than PNPT or OSCP. Popular in corporate procurement."
     },
     {
      "id": "pjpt",
      "short": "PJPT",
      "tier": "tier-entry",
      "kind": "vs",
      "full": "TCM Security Practical Junior Penetration Tester (PJPT)",
      "desc": "Affordable, hands-on entry pentest cert. A common step before PNPT."
     }
    ],
    [
     {
      "id": "itil4",
      "short": "ITIL 4",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "ITIL 4 Foundation",
      "desc": "IT service management framework cert. Foundational for GRC and security operations roles in ITSM environments."
     },
     {
      "id": "iso27001-a",
      "short": "ISO 27001 A",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "ISO 27001 Associate",
      "desc": "Entry-level ISO 27001 certification for information security management systems. Ideal GRC starting point."
     },
     {
      "id": "cipp-us",
      "short": "CIPP/US",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "IAPP CIPP/US (Certified Information Privacy Professional)",
      "desc": "A well-known U.S. privacy law cert. Useful for GRC roles at companies handling personal data."
     }
    ],
    [
     {
      "id": "cco",
      "short": "CCO",
      "tier": "tier-entry",
      "kind": "vs",
      "full": "Cellebrite Certified Operator for Inseyets (CCO)",
      "desc": "Mobile device forensics entry cert. Cellebrite is the industry standard tool for mobile forensic extraction."
     },
     {
      "id": "btl1",
      "short": "BTL1",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "Blue Team Labs Level 1 (BTL1)",
      "desc": "Hands-on cert covering DFIR basics, phishing analysis, SIEM, and threat intel. Practical and affordable."
     },
     {
      "id": "ace",
      "short": "ACE",
      "tier": "tier-entry",
      "kind": "vn",
      "full": "Exterro ACE (formerly AccessData Certified Examiner)",
      "desc": "Entry digital forensics cert for FTK toolkit. Covers evidence acquisition, analysis, and reporting."
     }
    ],
    [
     {
      "id": "comptia-secaiplus",
      "short": "SecAI+ <span class=\"cb-new\">NEW",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "CompTIA SecAI+ (CY0-001)",
      "desc": "CompTIA's cert bridging AI and security (launched Feb 2026). Covers securing AI systems, using AI for security tasks, and AI governance and risk. Ideal for security pros integrating AI into their workflow."
     },
     {
      "id": "ai-900",
      "short": "AI-901",
      "tier": "tier-entry",
      "kind": "vs",
      "full": "Azure AI Fundamentals (AI-901)",
      "desc": "Microsoft's entry AI cert covering AI/ML concepts, Azure AI services, and responsible AI principles."
     },
     {
      "id": "aws-aif",
      "short": "AWS AIF",
      "tier": "tier-entry",
      "kind": "vs",
      "full": "AWS Certified AI Practitioner (AIF-C01)",
      "desc": "AWS foundational AI/ML and generative AI cert. A low-cost first step for AWS environments."
     }
    ]
   ]
  },
  {
   "key": "mid",
   "cols": [
    [
     {
      "id": "sscp",
      "short": "SSCP",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "SSCP (Systems Security Certified Practitioner)",
      "desc": "ISC² cert for security practitioners with hands-on technical focus. 1 yr experience required. Stepping stone to CISSP."
     },
     {
      "id": "securityx",
      "short": "SecurityX",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "CompTIA SecurityX (formerly CASP+)",
      "desc": "Advanced vendor-neutral cert for senior technical practitioners. No multiple choice — performance-based only."
     },
     {
      "id": "gslc",
      "short": "GSLC",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "GIAC Security Leadership (GSLC)",
      "desc": "SANS cert bridging technical security and management. For practitioners moving into leadership."
     }
    ],
    [
     {
      "id": "sc300",
      "short": "SC-300",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "Microsoft SC-300: Identity & Access Administrator",
      "desc": "Microsoft's primary IAM cert for Azure AD/Entra ID administration."
     },
     {
      "id": "okta-admin",
      "short": "Okta Admin",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "Okta Certified Administrator",
      "desc": "Advanced Okta platform administration cert. Covers SSO, MFA, lifecycle management, and API access management."
     },
     {
      "id": "ca-defender",
      "short": "CA Defender",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "CyberArk Defender (legacy name; now Palo Alto Networks Idira)",
      "desc": "Entry PAM cert from CyberArk. Core privileged access management concepts."
     },
     {
      "id": "cidpro",
      "short": "CIDPRO",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "CIDPRO (Certified Identity & Directory Professional)",
      "desc": "IDPro foundation-level cert covering directory services, federation, and provisioning."
     },
     {
      "id": "cige",
      "short": "CIGE",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "Certified Identity Governance Expert (CIGE)",
      "desc": "IMI credential for identity governance: IGA, access certification, and separation of duties."
     },
     {
      "id": "eiama",
      "short": "eIAMA",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "INE eIAMA (Certified Identity & Access Management Associate)",
      "desc": "Practical, hands-on IAM exam from INE covering the identity lifecycle, federation, authorization and privileged access."
     },
     {
      "id": "ping-pro",
      "short": "Ping Pro",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "Ping Identity Certified Professional",
      "desc": "Ping Identity product exams (PingFederate, PingAccess, PingDirectory, PingOne) for SSO and federation work."
     }
    ],
    [
     {
      "id": "cysa-plus",
      "short": "CySA+",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "CompTIA CySA+ (Cybersecurity Analyst+)",
      "desc": "Vendor-neutral SOC analyst cert. Covers threat detection, behavioral analytics, and incident response. DoD 8140 approved."
     },
     {
      "id": "btl2",
      "short": "BTL2",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "Blue Team Labs Level 2 (BTL2)",
      "desc": "Advanced hands-on defensive cert. Covers advanced SIEM, malware analysis, threat hunting, and forensics."
     },
     {
      "id": "splunk-cu",
      "short": "Splunk CU",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "Splunk Core Certified User / Power User",
      "desc": "Splunk's foundational certs covering search, reports, dashboards, and data onboarding."
     },
     {
      "id": "sc100",
      "short": "SC-100",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "Microsoft SC-100: Cybersecurity Architect",
      "desc": "Microsoft's expert-level security architecture cert. Covers identity, network, endpoint, and governance across Azure."
     },
     {
      "id": "htb-cdsa",
      "short": "CDSA",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "HTB Certified Defensive Security Analyst (CDSA)",
      "desc": "Hands-on, multi-day SOC and incident-response practical from Hack The Box."
     },
     {
      "id": "osda",
      "short": "OSDA",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "OffSec Defense Analyst (OSDA)",
      "desc": "Practical SOC analyst cert from OffSec (SOC-200)."
     },
     {
      "id": "ccfh",
      "short": "CCFH",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "CrowdStrike Certified Falcon Hunter (CCFH)",
      "desc": "Threat hunting in the CrowdStrike Falcon platform."
     },
     {
      "id": "splunk-cda",
      "short": "SPLK-5001",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "Splunk Certified Cybersecurity Defense Analyst (SPLK-5001)",
      "desc": "Splunk SOC analyst exam covering detection and threat hunting."
     },
     {
      "id": "gcda",
      "short": "GCDA",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "GIAC Certified Detection Analyst (GCDA)",
      "desc": "Building and tuning detections. Fits detection engineering roles."
     }
    ],
    [
     {
      "id": "gced",
      "short": "GCED",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "GIAC Certified Enterprise Defender (GCED)",
      "desc": "SANS cert for security engineers. Covers defensive network architecture, endpoint hardening, and security controls."
     },
     {
      "id": "gnfa",
      "short": "GNFA",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "GIAC Network Forensic Analyst (GNFA)",
      "desc": "SANS cert for network forensics and deep packet analysis. Covers Wireshark, Zeek, and network artifact analysis."
     },
     {
      "id": "secot",
      "short": "SecOT+ <span class=\"cb-new\">NEW</span>",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "CompTIA SecOT+",
      "desc": "CompTIA's new OT / industrial security cert. A lower-cost on-ramp to critical-infrastructure security."
     },
     {
      "id": "gmon",
      "short": "GMON",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "GIAC Continuous Monitoring (GMON)",
      "desc": "Security architecture and operations around continuous monitoring."
     },
     {
      "id": "grid",
      "short": "GRID",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "GIAC Response and Industrial Defense (GRID)",
      "desc": "Detecting and responding to threats in ICS and OT environments."
     }
    ],
    [
     {
      "id": "az500",
      "short": "SC-500",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "Microsoft SC-500: Cloud and AI Security Engineer",
      "desc": "Microsoft's primary cloud security cert for Azure (replaced AZ-500 in 2026). Covers identity and governance, securing storage, networking and compute, and security posture monitoring."
     },
     {
      "id": "aws-saa",
      "short": "AWS SAA",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "AWS Solutions Architect Associate (SAA-C03)",
      "desc": "A widely held AWS associate cert. Architectural knowledge that supports the AWS security specialty."
     },
     {
      "id": "gcp-sec",
      "short": "GCP Sec",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "Google Professional Cloud Security Engineer",
      "desc": "Google's cloud security cert. Covers GCP IAM, network security, data protection, and compliance."
     },
     {
      "id": "cka",
      "short": "CKA",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "Certified Kubernetes Administrator (CKA)",
      "desc": "Hands-on Kubernetes administration exam. The base for Kubernetes security work."
     }
    ],
    [
     {
      "id": "csslp",
      "short": "CSSLP",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "ISC² CSSLP (Certified Secure Software Lifecycle Professional)",
      "desc": "Security in the SDLC. Covers secure design, implementation, testing, and deployment. For developers turning security."
     },
     {
      "id": "gweb-a",
      "short": "GWEB-A",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "GIAC GWEB (Advanced Web Application Defender)",
      "desc": "SANS advanced web application security cert. Defense focus: secure code review, WAF, and API security."
     },
     {
      "id": "ghas",
      "short": "GHAS",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "GitHub Advanced Security (GHAS)",
      "desc": "GitHub's DevSecOps cert covering code scanning, secret detection, and supply chain security in CI/CD pipelines."
     },
     {
      "id": "oswa",
      "short": "OSWA",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "OffSec Web Assessor (OSWA)",
      "desc": "24-hour practical web assessment exam. Entry point to OffSec's web track before OSWE."
     },
     {
      "id": "htb-cwes",
      "short": "CWES",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "HTB Certified Web Exploitation Specialist (CWES)",
      "desc": "Hands-on web exploitation practical from Hack The Box."
     }
    ],
    [
     {
      "id": "pnpt",
      "short": "PNPT",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "TCM Security PNPT (Practical Network Penetration Tester)",
      "desc": "Highly practical, affordable pentesting cert with a real-world report assessment. Great OSCP stepping stone."
     },
     {
      "id": "crto",
      "short": "CRTO",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "Certified Red Team Professional (CRTO)",
      "desc": "RastaMouse's C2-focused red team cert using Cobalt Strike. Covers adversary simulation and post-exploitation."
     },
     {
      "id": "ecppt",
      "short": "eCPPT",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "INE eCPPT (Certified Professional Penetration Tester)",
      "desc": "Advanced INE pentesting cert. Covers network pentesting, web attacks, and report writing at professional level."
     },
     {
      "id": "htb-cpts",
      "short": "CPTS",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "HTB Certified Penetration Testing Specialist (CPTS)",
      "desc": "10-day, report-graded pentest from Hack The Box. A strong skills signal and OSCP alternative."
     },
     {
      "id": "crtp",
      "short": "CRTP",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "Altered Security Certified Red Team Professional (CRTP)",
      "desc": "Affordable, hands-on Active Directory attack lab and exam."
     },
     {
      "id": "gmob",
      "short": "GMOB",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "GIAC Mobile Device Security Analyst (GMOB)",
      "desc": "Assessing and securing iOS and Android devices and apps."
     }
    ],
    [
     {
      "id": "cisa",
      "short": "CISA",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "ISACA CISA (Certified Information Systems Auditor)",
      "desc": "A well-known credential for IS audit, control, and assurance. Often requested for audit and compliance roles."
     },
     {
      "id": "crisc",
      "short": "CRISC",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "ISACA CRISC (Certified in Risk & Information Systems Control)",
      "desc": "ISACA's risk management cert. Covers IT risk identification, assessment, and response."
     },
     {
      "id": "cipm",
      "short": "CIPM",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "IAPP CIPM (Certified Information Privacy Manager)",
      "desc": "Privacy program management cert from IAPP. Covers data governance, privacy operations, and compliance programs."
     },
     {
      "id": "cdpse",
      "short": "CDPSE",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "ISACA CDPSE (Certified Data Privacy Solutions Engineer)",
      "desc": "Technical privacy engineering cert from ISACA. Pairs with CIPT."
     },
     {
      "id": "cmmc-ccp",
      "short": "CMMC CCP",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "CMMC Certified Professional (CCP)",
      "desc": "Cyber AB credential for CMMC compliance work with defense contractors."
     },
     {
      "id": "cippe",
      "short": "CIPP/E",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "IAPP CIPP/E (Certified Information Privacy Professional/Europe)",
      "desc": "GDPR and European data protection law."
     }
    ],
    [
     {
      "id": "gcfe",
      "short": "GCFE",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "GIAC Certified Forensic Examiner (GCFE)",
      "desc": "SANS Windows forensics cert. Covers Windows artifact analysis, registry, browser forensics, and timeline analysis."
     },
     {
      "id": "gcfa",
      "short": "GCFA",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "GIAC Certified Forensic Analyst (GCFA)",
      "desc": "SANS advanced forensics cert. Covers memory forensics, timeline super-analysis, and anti-forensics."
     },
     {
      "id": "chfi",
      "short": "C|HFI",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "EC-Council Computer Hacking Forensic Investigator (C|HFI)",
      "desc": "Digital forensics cert listed on DoD 8140."
     }
    ],
    [
     {
      "id": "ai-102",
      "short": "AI-103",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "Azure AI Apps and Agents Developer (AI-103)",
      "desc": "Microsoft's intermediate AI engineering cert. Covers Azure OpenAI, document intelligence, content safety, and responsible AI deployment."
     },
     {
      "id": "aigp",
      "short": "AIGP",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "IAPP AI Governance Professional (AIGP)",
      "desc": "IAPP credential for AI governance and responsible AI programs, including EU AI Act compliance."
     },
     {
      "id": "aws-ml",
      "short": "AWS MLA",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "AWS Machine Learning Engineer – Associate (MLA-C01)",
      "desc": "AWS associate-level cert for building, deploying, and monitoring ML workloads (replaced the retired ML Specialty). Valuable for MLSecOps roles."
     },
     {
      "id": "google-ml",
      "short": "GCP ML",
      "tier": "tier-mid",
      "kind": "vs",
      "full": "Google Professional Machine Learning Engineer",
      "desc": "Google Cloud ML engineering cert using Google Cloud AI services. Covers model building, deployment, and scaling on GCP."
     },
     {
      "id": "isc2-ai",
      "short": "ISC2 AI",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "ISC2 AI Security Certification (coming)",
      "desc": "Coming 2027. ISC2 is piloting a practitioner-level AI security credential. Name, price, and date are not yet announced."
     },
     {
      "id": "agentops-plus",
      "short": "AgentOps+",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "CompTIA AgentOps+ (coming)",
      "desc": "Coming Q2 2027. CompTIA certification for deploying, governing, and monitoring AI agents in production."
     },
     {
      "id": "taise",
      "short": "TAISE",
      "tier": "tier-mid",
      "kind": "vn",
      "full": "CSA Trusted AI Safety Expert (TAISE)",
      "desc": "AI safety and governance credential from the Cloud Security Alliance."
     }
    ]
   ]
  },
  {
   "key": "senior",
   "cols": [
    [
     {
      "id": "cissp",
      "short": "CISSP",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "CISSP (Certified Information Systems Security Professional)",
      "desc": "A widely recognized senior security cert. Covers 8 CBK domains and requires five years of experience (check ISC2 for current rules)."
     },
     {
      "id": "cism",
      "short": "CISM",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "ISACA CISM (Certified Information Security Manager)",
      "desc": "Management-focused cert for security managers and future CISOs. Covers governance, risk, incident mgmt. 5 yrs experience required."
     },
     {
      "id": "gstrt",
      "short": "GSTRT",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "GIAC Strategic Planning, Policy & Leadership (GSTRT)",
      "desc": "SANS cert for security managers developing strategy, policy, and program management skills."
     }
    ],
    [
     {
      "id": "ca-sentry",
      "short": "CA Sentry",
      "tier": "tier-senior",
      "kind": "vs",
      "full": "CyberArk Sentry (legacy name; now Palo Alto Networks Idira)",
      "desc": "Mid-level CyberArk PAM cert. Vault admin, credential rotation, session management."
     },
     {
      "id": "ca-guardian",
      "short": "CA Guardian",
      "tier": "tier-senior",
      "kind": "vs",
      "full": "CyberArk Guardian (legacy name; now Palo Alto Networks Idira)",
      "desc": "Advanced CyberArk cert. Defender for Identity, EPM, Cloud Entitlements Manager."
     },
     {
      "id": "sailpoint",
      "short": "SailPoint",
      "tier": "tier-senior",
      "kind": "vs",
      "full": "SailPoint Certified Identity Professional",
      "desc": "SailPoint IIQ/IdentityNow certification for IGA implementation and administration."
     },
     {
      "id": "ping-expert",
      "short": "Ping Expert",
      "tier": "tier-senior",
      "kind": "vs",
      "full": "Ping Identity Certified Expert (PingFederate)",
      "desc": "Advanced PingFederate exam for architects and senior administrators."
     }
    ],
    [
     {
      "id": "gcih",
      "short": "GCIH",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "GIAC Certified Incident Handler (GCIH)",
      "desc": "SANS cert for incident responders. Covers attack techniques, containment, eradication, and recovery."
     },
     {
      "id": "gcia",
      "short": "GCIA",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "GIAC Certified Intrusion Analyst (GCIA)",
      "desc": "SANS cert for network intrusion analysts. Covers traffic analysis, IDS/IPS, and protocol analysis."
     },
     {
      "id": "splunk-esa",
      "short": "Splunk ESA",
      "tier": "tier-senior",
      "kind": "vs",
      "full": "Splunk Enterprise Security Certified Admin",
      "desc": "Advanced Splunk cert for Enterprise Security SIEM administration and content development."
     }
    ],
    [
     {
      "id": "gicsp",
      "short": "GICSP",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "GIAC Industrial Cyber Security Professional (GICSP)",
      "desc": "SANS cert for ICS/OT/SCADA security. Critical for energy, utilities, and manufacturing security engineering roles."
     },
     {
      "id": "togaf",
      "short": "TOGAF",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "TOGAF Enterprise Architecture Practitioner (10th Edition)",
      "desc": "A common enterprise architecture framework cert. Relevant for senior security architects."
     },
     {
      "id": "sabsa",
      "short": "SABSA",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "SABSA Practitioner",
      "desc": "SABSA security architecture methodology. A security architecture methodology used by enterprise architects."
     }
    ],
    [
     {
      "id": "aws-sec",
      "short": "AWS Sec",
      "tier": "tier-senior",
      "kind": "vs",
      "full": "AWS Certified Security – Specialty (SCS-C03)",
      "desc": "AWS's advanced security cert. A widely held cloud security credential. Covers all AWS security services."
     },
     {
      "id": "ccsp",
      "short": "CCSP",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "CCSP (Certified Cloud Security Professional)",
      "desc": "ISC² vendor-neutral cloud security cert. Architecture, operations, and governance. Requires 5 yrs experience."
     },
     {
      "id": "ccsk",
      "short": "CCSK",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "CSA CCSK (Certificate of Cloud Security Knowledge)",
      "desc": "Cloud Security Alliance's foundational cloud security cert. Vendor-neutral. Good stepping stone to CCSP."
     },
     {
      "id": "gcpn",
      "short": "GCPN",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "GIAC Cloud Penetration Tester (GCPN)",
      "desc": "Penetration testing cloud environments."
     }
    ],
    [
     {
      "id": "case",
      "short": "CASE",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "EC-Council CASE (Certified Application Security Engineer)",
      "desc": "Application security engineering cert covering threat modeling, SAST, DAST, and secure SDLC integration."
     },
     {
      "id": "gpen",
      "short": "GPEN",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "GIAC Penetration Tester (GPEN)",
      "desc": "SANS cert for penetration testers. Covers network and web app exploitation techniques."
     }
    ],
    [
     {
      "id": "oscp",
      "short": "OSCP",
      "tier": "tier-senior",
      "kind": "vs",
      "full": "OSCP (Offensive Security Certified Professional)",
      "desc": "A widely recognized hands-on pentesting cert. 24-hour practical exam with a \"Try Harder\" culture."
     },
     {
      "id": "gpen",
      "short": "GPEN",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "GIAC Penetration Tester (GPEN)",
      "desc": "SANS pentesting cert. Covers network exploitation, password attacks, and web app exploitation."
     },
     {
      "id": "gwapt",
      "short": "GWAPT",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "GIAC Web Application Penetration Tester (GWAPT)",
      "desc": "SANS web application pentesting cert. OWASP methodology, injection attacks, and exploitation."
     },
     {
      "id": "osep",
      "short": "OSEP",
      "tier": "tier-senior",
      "kind": "vs",
      "full": "OffSec Experienced Penetration Tester (OSEP)",
      "desc": "Advanced evasion and Active Directory attacks. The usual step after OSCP."
     }
    ],
    [
     {
      "id": "iso-la",
      "short": "ISO LA",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "ISO 27001 Lead Auditor",
      "desc": "ISMS audit leadership cert. Required for leading ISO 27001 certification audits."
     },
     {
      "id": "iso-li",
      "short": "ISO LI",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "ISO 27001 Lead Implementer",
      "desc": "ISMS implementation leadership cert. For those building ISO 27001-compliant programs."
     },
     {
      "id": "cgeit",
      "short": "CGEIT",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "ISACA CGEIT (Certified in Governance of Enterprise IT)",
      "desc": "IT governance cert for senior GRC professionals. Covers enterprise IT governance frameworks."
     }
    ],
    [
     {
      "id": "gcti",
      "short": "GCTI",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "GIAC Cyber Threat Intelligence (GCTI)",
      "desc": "SANS threat intelligence cert. Covers structured analysis, collection, and dissemination for DFIR and threat intel teams."
     },
     {
      "id": "mcfe",
      "short": "MCFE",
      "tier": "tier-senior",
      "kind": "vs",
      "full": "Magnet Certified Forensics Examiner (MCFE)",
      "desc": "Magnet Axiom platform cert. Covers forensic acquisition, analysis, and reporting using Magnet tools."
     },
     {
      "id": "osed",
      "short": "OSED",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "OffSec OSED (Exploit Developer)",
      "desc": "OffSec's exploit development cert. Stack overflows, SEH, heap spray, and Windows user-mode exploit development."
     }
    ],
    [
     {
      "id": "iso-42001-li",
      "short": "ISO 42001",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "ISO/IEC 42001 Lead Implementer",
      "desc": "PECB cert for implementing an AI Management System (AIMS). ISO/IEC 42001 is an international standard for AI management systems. Relevant for GRC roles."
     },
     {
      "id": "isaca-ai",
      "short": "AAISM",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "ISACA AAISM (Advanced in AI Security Management)",
      "desc": "ISACA's advanced AI security management credential. Requires an active CISM or CISSP."
     },
     {
      "id": "aaia",
      "short": "AAIA",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "ISACA AAIA (Advanced in AI Audit)",
      "desc": "ISACA credential for auditing AI systems. Requires CISA, CIA, or CPA."
     },
     {
      "id": "aair",
      "short": "AAIR",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "ISACA AAIR (Advanced in AI Risk)",
      "desc": "ISACA credential for managing AI risk. Launched April 2026."
     },
     {
      "id": "gaiops",
      "short": "GAIPS",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "GIAC AI Platform Security (GAIPS)",
      "desc": "GIAC's credential for auditing and securing generative AI applications and LLM pipelines (SANS SEC545)."
     },
     {
      "id": "gaipt",
      "short": "GAIPT",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "GIAC AI Penetration Tester (GAIPT)",
      "desc": "GIAC credential for pen testing LLM apps, RAG pipelines and agentic systems. General availability Feb 2027."
     },
     {
      "id": "goaa",
      "short": "GOAA",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "GIAC Offensive AI Analyst (GOAA)",
      "desc": "GIAC credential for offensive AI tactics such as deepfake phishing and automated vulnerability discovery."
     },
     {
      "id": "gasae",
      "short": "GASAE",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "GIAC AI Security Automation Engineer (GASAE)",
      "desc": "GIAC credential for applying automation and AI across offensive, defensive and cloud security."
     },
     {
      "id": "osai",
      "short": "OSAI",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "OffSec AI Red Teamer (OSAI, AI-300)",
      "desc": "OffSec hands-on certification for red teaming AI systems."
     },
     {
      "id": "aws-aip",
      "short": "AWS AIP",
      "tier": "tier-senior",
      "kind": "vs",
      "full": "AWS Generative AI Developer – Professional (AIP-C01)",
      "desc": "AWS professional cert for building and deploying generative AI solutions."
     },
     {
      "id": "aaig",
      "short": "AAIG",
      "tier": "tier-senior",
      "kind": "vn",
      "full": "ISACA AAIG – Advanced in AI Governance (coming)",
      "desc": "Coming Feb 2, 2027. ISACA advanced credential for enterprise AI governance."
     }
    ]
   ]
  },
  {
   "key": "principal",
   "cols": [
    [
     {
      "id": "cissp-issmp",
      "short": "CISSP-ISSMP",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "CISSP-ISSMP (Information Security Management Professional)",
      "desc": "CISSP concentration for security program managers and CISOs-in-training. Focuses on leadership and program management."
     },
     {
      "id": "sabsa-scf",
      "short": "SABSA SCF",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "SABSA Chartered Security Architect Fellow (SCF)",
      "desc": "The highest SABSA designation. Enterprise security architecture at program level."
     }
    ],
    [
     {
      "id": "cissp-issap",
      "short": "CISSP-ISSAP",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "CISSP-ISSAP (Information Security Architecture Professional)",
      "desc": "CISSP concentration for security architects. Covers IAM architecture, infrastructure, and governance."
     }
    ],
    [
     {
      "id": "gdat",
      "short": "GDAT",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "GIAC Defending Advanced Threats (GDAT)",
      "desc": "SANS advanced cert for senior defenders. Covers APT hunting, endpoint hardening, and advanced detection engineering."
     },
     {
      "id": "gcti",
      "short": "GCTI",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "GIAC Cyber Threat Intelligence (GCTI)",
      "desc": "SANS cert for threat intel analysts. Covers intelligence frameworks, collection, analysis, and dissemination."
     },
     {
      "id": "gsom",
      "short": "GSOM",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "GIAC Security Operations Manager (GSOM)",
      "desc": "SANS cert for SOC managers. Covers metrics, team management, process improvement, and executive reporting."
     },
     {
      "id": "gse",
      "short": "GSE",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "GIAC Security Expert (GSE)",
      "desc": "GIAC's top-level credential, earned through a portfolio of GIAC certifications. See GIAC for current requirements."
     }
    ],
    [
     {
      "id": "cissp-issap",
      "short": "CISSP-ISSAP",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "CISSP-ISSAP (Information Security Architecture Professional)",
      "desc": "CISSP concentration for security architects. Covers IAM architecture, infrastructure, and governance."
     },
     {
      "id": "grem",
      "short": "GREM",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "GIAC Reverse Engineering Malware (GREM)",
      "desc": "SANS advanced cert for malware analysts and senior security engineers. Covers static and dynamic analysis."
     },
     {
      "id": "cissp-issep",
      "short": "CISSP-ISSEP",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "CISSP-ISSEP",
      "desc": "ISC2 systems security engineering concentration, popular in government and defense programs."
     }
    ],
    [
     {
      "id": "aws-pro",
      "short": "AWS Pro",
      "tier": "tier-principal",
      "kind": "vs",
      "full": "AWS Solutions Architect Professional",
      "desc": "AWS's professional-level architecture cert. Complex, multi-account, enterprise-scale AWS environments."
     }
    ],
    [
     {
      "id": "oswe",
      "short": "OSWE",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "OSWE (Offensive Security Web Expert)",
      "desc": "OffSec's advanced web application security cert. White-box testing, source code review, exploit development."
     }
    ],
    [
     {
      "id": "osce3",
      "short": "OSCE3",
      "tier": "tier-principal",
      "kind": "vs",
      "full": "OSCE3 (Offensive Security Expert — Triple)",
      "desc": "OffSec's advanced designation combining OSED + OSEP + OSWE. Exploit dev, evasion, and web exploitation."
     },
     {
      "id": "crtl",
      "short": "CRTL",
      "tier": "tier-principal",
      "kind": "vs",
      "full": "CRTL – Red Team Lead (Zero-Point Security)",
      "desc": "Zero-Point Security's red team leadership cert. Enterprise red team operations, purple teaming, and program management."
     }
    ],
    [
     {
      "id": "cipt",
      "short": "CIPT",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "IAPP CIPT (Certified Information Privacy Technologist)",
      "desc": "Technical privacy cert for GRC architects. Covers privacy by design, PETs, and technical compliance."
     },
     {
      "id": "cgrc",
      "short": "CGRC",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "ISC² CGRC (formerly CAP — Certified Authorization Professional)",
      "desc": "ISC² cert for RMF/ATO processes. Relevant for GRC practitioners in government or FedRAMP environments."
     }
    ],
    [
     {
      "id": "grem",
      "short": "GREM",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "GIAC Reverse Engineering Malware (GREM)",
      "desc": "SANS advanced malware analysis cert. Static and dynamic analysis, OLE2, JavaScript deobfuscation."
     },
     {
      "id": "gdat",
      "short": "GDAT",
      "tier": "tier-principal",
      "kind": "vn",
      "full": "GIAC Defending Advanced Threats (GDAT)",
      "desc": "Advanced threat detection and hunting cert. For senior DFIR and threat intel professionals."
     }
    ],
    [
     {
      "more": "More coming"
     }
    ]
   ]
  },
  {
   "key": "exec",
   "cols": [
    [
     {
      "id": "cciso",
      "short": "CCISO",
      "tier": "tier-exec",
      "kind": "vs",
      "full": "EC-Council CCISO (Certified Chief Information Security Officer)",
      "desc": "A cert built for CISOs and aspiring CISOs. Covers all 5 CISO domains: governance, security mgmt, programs, strategy, and finance."
     },
     {
      "id": "nacd",
      "short": "CISO+",
      "tier": "tier-exec",
      "kind": "vn",
      "full": "NACD Cyber-Risk Oversight (Board-level)",
      "desc": "National Association of Corporate Directors cert for board members and CISOs presenting to boards. Non-technical strategic cert."
     }
    ],
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    [],
    []
   ]
  }
 ]
};
