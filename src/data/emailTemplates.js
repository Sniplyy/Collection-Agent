export const emailTemplates = {
  intro: (donor) => `Subject: Partnership Inquiry — ${donor.company_name} × [Your NGO Name]

Dear ${donor.contact_name},

I hope this message finds you well. My name is [Your Name], and I represent [Your NGO Name], a non-profit organization dedicated to ${donor.ngo_focus_area.toLowerCase()} across [Your Region].

I've been following ${donor.company_name}'s outstanding commitment to social responsibility — your partnership with ${donor.ngo_name} is a remarkable example of how corporate leadership can drive meaningful change.

Our organization aligns deeply with the values reflected in your CSR program. We believe there is a compelling opportunity for collaboration that would amplify impact for communities in [Target Region]:

  • Our Mission: [Brief NGO mission statement]
  • Impact to Date: [Key metrics — beneficiaries reached, outcomes]
  • Funding Request: [Specific amount or range]
  • Use of Funds: [2–3 bullet points on allocation]

Given ${donor.company_name}'s focus on ${donor.ngo_focus_area}, we believe this partnership could serve as a powerful extension of your existing philanthropic portfolio.

I would welcome a 20-minute call at your convenience to explore how we might work together. Please feel free to reach me at [Your Email] or [Your Phone].

Thank you for your time and for ${donor.company_name}'s continued leadership in corporate philanthropy.

Warm regards,

[Your Full Name]
[Title]
[NGO Name]
[Website] | [Phone]`,

  followup: (donor) => `Subject: Following Up — [Your NGO Name] Partnership Proposal

Dear ${donor.contact_name},

I wanted to follow up on my earlier message regarding a potential partnership between ${donor.company_name} and [Your NGO Name].

I understand how busy your schedule must be, especially given the breadth of ${donor.company_name}'s CSR commitments — your ${new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(donor.csr_budget_usd)} annual sustainability budget reflects impressive dedication.

In case my earlier email got lost in your inbox, here's a quick summary:

  → Who we are: [NGO Name], focused on ${donor.ngo_focus_area}
  → What we're asking for: [Amount/Type of Support]
  → What you get: [Impact metrics, co-branding, reporting, recognition]

I've attached our latest impact brief for your reference. If there's a better person on your team to connect with, I'd greatly appreciate the introduction.

Would a brief 15-minute call this week or next work for you?

Thank you again for considering this partnership.

Best regards,
[Your Name] | [NGO Name] | [Email]`,

  impact: (donor) => `Subject: Impact Report — Year in Review for ${donor.company_name} Supporters

Dear ${donor.contact_name},

Thank you so much for ${donor.company_name}'s generous support of ${donor.ngo_name} in ${donor.donation_year}. Your ${new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(donor.donation_amount_usd)} contribution made a measurable difference.

═══════════════════════════
2024 IMPACT HIGHLIGHTS
═══════════════════════════

  📈 Beneficiaries Reached: [X,XXX individuals]
  🏫 Programs Delivered: [X programs across X locations]
  🌍 Geographic Reach: [Countries / Regions]
  🎯 Key Outcome: [Specific, measurable result]
  💡 Innovation: [Any new approach introduced with this funding]

FINANCIAL TRANSPARENCY
  Total Raised: [Amount]
  Program Expenses: [X%]
  Administrative: [Y%]
  Fundraising: [Z%]

WHAT'S NEXT
We are currently planning our [Year+1] initiatives and would love to continue this partnership. Your support has been transformational.

Attached: Full Audited Impact Report (PDF)

With gratitude,
[Your Name]
[NGO Name] — [Website]`,

  proposal: (donor) => `Subject: Partnership Proposal — [Your NGO] × ${donor.company_name} (${new Date().getFullYear()})

Dear ${donor.contact_name},

Please find enclosed [Your NGO Name]'s formal Partnership Proposal for ${donor.company_name}'s consideration.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
EXECUTIVE SUMMARY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Organization:    [Your NGO Name]
Focus Area:      ${donor.ngo_focus_area}
Request Type:    ${donor.donation_type}
Proposed Amount: [Amount]
Duration:        [1-year / Multi-year]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
THE OPPORTUNITY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[Describe the problem: 2–3 sentences with data]
[Describe your solution and unique approach]
[Explain why ${donor.company_name} is the ideal partner]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
INVESTMENT BREAKDOWN
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Tier 1 ($X): [What donor gets]
  Tier 2 ($Y): [What donor gets]
  Tier 3 ($Z): [What donor gets]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
DONOR BENEFITS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ✓ Logo placement on all materials
  ✓ Quarterly impact reports
  ✓ Media press release co-branded
  ✓ ESG-compliant donation receipts
  ✓ Site visit / employee volunteer days

We are confident this partnership will strengthen ${donor.company_name}'s CSR portfolio and create lasting impact.

[Your Name] | [Title] | [NGO] | [Email] | [Phone]`,

  thank_you: (donor) => `Subject: Thank You — ${donor.company_name}'s Transformative Support

Dear ${donor.contact_name},

On behalf of the entire team at [Your NGO Name] and the communities we serve, I want to extend our deepest gratitude for ${donor.company_name}'s generous ${donor.donation_type.toLowerCase()} of ${new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(donor.donation_amount_usd)}.

This gift is not just a donation — it is a statement of belief in our mission and in the people we serve.

IMMEDIATE IMPACT:
Your support will enable us to:
  • [Specific action 1]
  • [Specific action 2]
  • [Specific action 3]

RECOGNITION:
We will proudly acknowledge ${donor.company_name}'s support in our:
  ★ Annual Report
  ★ Website donor page
  ★ Social media (with your approval)
  ★ Email newsletter reaching [X] subscribers

NEXT STEPS:
  → You will receive a formal tax receipt within 5 business days
  → Our team will schedule an onboarding call within 2 weeks
  → Your first impact update will arrive in [Month]

We look forward to a long and impactful partnership with ${donor.company_name}.

With heartfelt thanks,

[Your Name]
[Title], [NGO Name]
[Email] | [Phone] | [Website]`
};

export const templateOptions = [
  { value: 'intro',    label: '✉️  Introduction / Cold Outreach' },
  { value: 'followup', label: '🔄  Follow-Up Email' },
  { value: 'impact',   label: '📊  Impact Report' },
  { value: 'proposal', label: '📄  Formal Proposal' },
  { value: 'thank_you',label: '🙏  Thank You Letter' },
];
